'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const gameTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-wardens-hide-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',bytes=>{output=(output+bytes).slice(-6000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  }).toBe(true);
  await use({url,dir});
 }finally{
  if(child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
  fs.rmSync(dir,{force:true,recursive:true});
 }
}});

async function open(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntime33622);
 await page.evaluate(()=>{
  window.wardenPackets=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){wardenPackets.push(structuredClone(message));return receive.apply(this,arguments)};
 });
}

function prepareHeatMirage({online,severity,sunfall=2,wayglass=false}){
 init(wayglass?'Q063':'Q062',online?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 const start=wayglass?g.tiles['0,0']:structuredClone(g.pool.find(tile=>tile.id==='L207'));
 const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ085');
 if(index<0||start?.id!==(wayglass?'L214':'L207'))throw Error('Missing the authored Desert tile or physical EQ085.');
 if(!wayglass){
  // Prepare the Hero after reaching Q062's Salt Dunes from the opening gate.
  g.tiles['0,0']=start;
  g.pool=g.pool.filter(tile=>tile.id!==start.id);
 }
 if(wayglass){
  g.campaign.questStatus.Q062='Completed';
  g.partyQuestItems=['LT185'];
 }
 deck.splice(index,1);
 const old=g.equipped.Aldric.Armor;
 if(old)addInventoryItem('Aldric',old,'equipment',1);
 g.equipped.Aldric.Armor='EQ085';
 Object.assign(start,{enemies:[],revealed:true,visited:false,revealResolved:true,enc:true});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:'Aldric',actions:3,hp:12,adventureStarted32723:true});
 g.campaign.instanceId32537='heat-mirage-eq085';
 g.campaign.c6Sunfall=sunfall;
 const card=ENCS.find(row=>row.id==='EN091');
 if(!card)throw Error('Missing authored EN091.');
 // A fixed draw makes the audited printed band deterministic.
 g.encDeck=[structuredClone(card)];
 if(severity!==null)g.encDeck[0].fixedSeverity=severity;
 if(!online)lobbySetMultiplayerControls('local','HEAT-MIRAGE','Aldric');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
function heatState(game=g){
 return {hp:game.hp,lyraHp:game.partyHeroes.includes('Lyra')?game.lyra.hp:null,
  actions:game.actions,armor:game.equipped.Aldric.Armor,spent:game.equipmentLoot33612?.eq085Enc||null,
  mirage:!!game.tiles['0,0'].c56Mirage,discard:game.encDiscard.filter(card=>card.id==='EN091').length};
}
async function enterHeatMirage(page,severity,{settleThroughHandler=false}={}){
 await page.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
 await expect(page.locator('#encName')).toContainText('Heat Mirage',{timeout:15000});
 await page.waitForFunction(severity=>severity===null?pEnc?.severityMode==='rolled':pEnc?.severity===severity,severity);
 if(settleThroughHandler)await page.evaluate(()=>resolveEnc());
 else await page.locator('#resolveEnc').click();
}
async function connectHeat(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function savedGame(page){
 const from=await page.evaluate(()=>{const from=wardenPackets.length;mpSend('REQUEST_STATE',{});return from});
 await page.waitForFunction(from=>wardenPackets.slice(from).some(m=>m.type==='ROOM_STATE'),from);
 return page.evaluate(from=>wardenPackets.slice(from).find(m=>m.type==='ROOM_STATE').data.game,from);
}
async function savedHeat(page){return heatState(await savedGame(page))}

gameTest('EN091 Heat Mirage at Severity 4 applies Trailwise to a normal solo Hazard without placing Mirage',async({page,server})=>{
 await open(page,server);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.evaluate(prepareHeatMirage,{online:false,severity:4,sunfall:3});
 const before=await page.evaluate(heatState);
 await enterHeatMirage(page,4);
 await expect.poll(()=>page.evaluate(heatState),{timeout:15000}).toEqual({
  ...before,spent:expect.stringMatching(/^ENC1070-/),discard:1
 });
});

gameTest('EN091 Heat Mirage at Severity 7 places a single Mirage and only damages the unprotected Hero in the room',async({browser,server})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),code=`HEAT-MIRAGE-${Date.now()}`;
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  for(const page of [actor,peer])page.on('dialog',dialog=>dialog.dismiss());
  const state=await actor.evaluate(prepareHeatMirage,{online:true,severity:7});
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await connectHeat(actor,code,'Aldric');await connectHeat(peer,code,'Lyra');
  await expect.poll(async()=>{
   await actor.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
   return actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:18000}).toBe('Aldric');
  const before=await savedHeat(actor);
  await enterHeatMirage(actor,7);
  const expected={...before,lyraHp:before.lyraHp-1,spent:expect.stringMatching(/^ENC1070-/),mirage:true,discard:1};
  for(const page of [actor,peer])await expect.poll(()=>page.evaluate(heatState),{timeout:15000}).toEqual(expected);
  expect(await savedHeat(peer)).toEqual(expected);
  await actor.evaluate(()=>mpSocket.close());
  await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await connectHeat(actor,code,'Aldric');
  expect(await savedHeat(actor)).toEqual(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN091 uses the authenticated rolled Sunfall modifier while retaining the fixed printed band rule',async({page,server})=>{
 test.setTimeout(90000);
 await open(page,server);
 page.on('dialog',dialog=>{
  const noEffect=dialog.message().match(/^([0-9]+)\. No effect$/m);
  return noEffect?dialog.accept(noEffect[1]):dialog.dismiss();
 });
 const code=`HEAT-SUNFALL-${Date.now()}`;
 const state=await page.evaluate(prepareHeatMirage,{online:true,severity:null,sunfall:3});
 fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
 await connectHeat(page,code,'Aldric');
 await expect.poll(async()=>{
  await page.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
  return page.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
 },{timeout:18000}).toBe('Aldric');
 const before=await savedHeat(page);
 await page.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
 await expect(page.locator('#encName')).toContainText('Heat Mirage',{timeout:15000});
 await expect(page.locator('#severity')).toContainText('+1 Sunfall');
 const rolled=await page.evaluate(()=>({mode:pEnc.severityMode,base:pEnc.baseRoll,world:pEnc.worldModifier,result:pEnc.severity}));
 expect(rolled.mode).toBe('rolled');
 expect(rolled.result).toBe(Math.max(1,rolled.base+rolled.world)+1);
 await page.locator('#resolveEnc').click();
 const expected={...before,lyraHp:before.lyraHp-Number(rolled.result>=7),mirage:rolled.result>=5,discard:1,
  spent:rolled.result>=3?expect.stringMatching(/^ENC1070-/):null};
 await expect.poll(()=>page.evaluate(heatState),{timeout:15000}).toEqual(expected);
 expect(await savedHeat(page)).toEqual(expected);
});

function routeAidView(){
 const q=g.campaign.currentQuest;
 return {quest:q,status:g.campaign.questStatus[q]||'Available',actions:g.actions,
  held:g.partyQuestItems,health:g.hp,round:g.round,
  objectives:Object.values(g.campaign.c56Quest?.objectives||{}).map(row=>row.hp),
  marker:g.tiles['0,0'].c56Mirage===true,prevented:g.enemyRules1074?.markerReceipts?.routeAid};
}
function prepareLastRouteItemAction({quest,site,online=false}){
 init(quest,online?['Aldric','Lyra']:['Aldric']);
 lobbySetMultiplayerControls('local','ROUTEAID','Aldric');lobbyClose();
 g.campaign.instanceId32537='route-aid-native-'+quest;
 g.campaign.questStatus[quest]='Available';
 g.partyQuestItems=[];
 const target=LOCS.find(tile=>tile.id===site),existing=g.campaign.c56Quest;
 const slots=Object.values(existing.objectives);
 if(!online&&slots.length!==2)throw Error('Solo recovery needs one supply token and one route item.');
 if(!target||!slots.some(row=>row.loc===site&&row.hp===1))throw Error('The authored recovery is missing.');
 for(const row of slots)if(row.loc!==site)row.hp=0;
 g.tiles['1,0']={...structuredClone(target),revealed:true,visited:true,revealResolved:true,enemies:[]};
 g.hero={x:1,y:0};g.turnHero=g.activeHero='Aldric';g.actions=3;
 render();
 if(online){
  g.adventureStarted32723=true;
  const state=serializableGameState();
  state.adventureStarted32723=true;
  return state;
 }
}
for(const [quest,site,item,follow] of [
 ['Q050','L174','LT179','Q051'],['Q062','L213','LT185','Q063']
]){
 gameTest(quest+' paid recovery carries '+item+' into the normal '+follow+' opening',async({page,server})=>{
  await test.step('Open the last paid objective checkpoint',async()=>{
   await open(page,server);
   page.on('dialog',dialog=>dialog.dismiss());
   await page.evaluate(prepareLastRouteItemAction,{quest,site});
   expect(await page.evaluate(routeAidView)).toMatchObject({quest,status:'Available',held:[]});
  });
  await test.step('Recover the stocked party item and finish the Quest',async()=>{
   // The real handler resolves the final paid objective in the same way as
   // its context-dependent Quest Interaction button.
   await page.evaluate(()=>genericQuestAction('primary'));
   await expect.poll(()=>page.evaluate(routeAidView)).toMatchObject({quest,status:'Completed',held:[item]});
  });
  await test.step('Start the next normal Quest and measure its damaged objective',async()=>{
   await page.evaluate(follow=>startCampaignQuest(follow),follow);
   await expect.poll(()=>page.evaluate(routeAidView)).toMatchObject({quest:follow,status:'Available',
    objectives:[1,2],held:[item]});
  });
  if(item==='LT185'){
   await page.evaluate(()=>{
    g.encDeck=[{...structuredClone(ENCS.find(row=>row.id==='EN091')),fixedSeverity:7}];
    g.encDiscard=[];
   });
   const before=await page.evaluate(routeAidView);
   await enterHeatMirage(page,7,{settleThroughHandler:true});
   await expect.poll(()=>page.evaluate(routeAidView)).toMatchObject({quest:follow,held:[item],
    health:before.health-1,marker:false,prevented:{item,kind:'Mirage',sourceId:'EN091'}});
  }else{
   await page.evaluate(()=>{
    const coast=LOCS.find(tile=>tile.id==='L172');
    g.tiles['0,0'].edges={E:1};
    g.tiles['1,0']={...structuredClone(coast),edges:{W:1},revealed:true,visited:false,revealResolved:true,enemies:[]};
    g.hero={x:1,y:0};
    const tempest=ENCS.find(row=>row.id==='EN085');
    g.encDeck=[{...structuredClone(tempest),fixedSeverity:2}];g.encDiscard=[];
    startEncounter('First Visit',{x:1,y:0,hero:'Aldric',firstVisitTileKey:'1,0'});
   });
   await expect(page.locator('#encName')).toContainText('Tempest Herald',{timeout:8000});
   await page.evaluate(()=>resolveEnc());
   await page.waitForFunction(()=>g.tiles['1,0'].enemies.some(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E104'),null,{timeout:10000});
   await page.evaluate(()=>{
    const buttons=document.querySelectorAll('#firstVisitDialog1061 button');
    const decline=Array.from(buttons).find(button=>button.getClientRects().length&&/Decline this feature|No eligible option/.test(button.textContent));
    decline?.click();
   });
   await page.locator('#pass32521').click({timeout:10000});
   await expect.poll(()=>page.evaluate(routeAidView)).toMatchObject({quest:follow,held:[item],
    prevented:{item,kind:'Flood',sourceId:'E104'}});
   expect(await page.evaluate(()=>g.tiles['0,0'].c56Flood)).toBeUndefined();
  }
 });
}

gameTest('Q063 Wayglass prevents the first native Heat Mirage marker in an authenticated room and survives reconnect',async({browser,server})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),code='WAYGLASS-'+Date.now();
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  const checkpoint=await actor.evaluate(prepareHeatMirage,{online:true,severity:7,wayglass:true});
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:checkpoint}));
  await connectHeat(actor,code,'Aldric');await connectHeat(peer,code,'Lyra');
  await expect.poll(async()=>{
   await actor.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
   return actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  },{timeout:18000}).toBe('Aldric');
  const before=await savedHeat(actor);
  await enterHeatMirage(actor,7);
  const expected={...before,lyraHp:before.lyraHp-1,spent:expect.stringMatching(/^ENC1070-/),mirage:false,discard:1};
  for(const page of [actor,peer]){
   await expect.poll(()=>page.evaluate(heatState)).toEqual(expected);
   expect(await page.evaluate(routeAidView)).toMatchObject({held:['LT185'],prevented:{item:'LT185',kind:'Mirage'}});
  }
  await actor.evaluate(()=>mpSocket.close());
  await actor.waitForFunction(()=>!mpConnected());
  await open(actor,server);await connectHeat(actor,code,'Aldric');
  expect(await savedHeat(actor)).toEqual(expected);
  expect(await actor.evaluate(routeAidView)).toMatchObject({held:['LT185'],prevented:{item:'LT185',kind:'Mirage'}});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

async function canonicalRouteAid(page){
 const from=await page.evaluate(()=>{const from=wardenPackets.length;mpSend('REQUEST_STATE',{});return from});
 await page.waitForFunction(from=>wardenPackets.slice(from).some(m=>m.type==='ROOM_STATE'),from);
 return page.evaluate(from=>{
  const gg=wardenPackets.slice(from).find(m=>m.type==='ROOM_STATE').data.game,c=gg.campaign;
  return {quest:c.currentQuest,status:c.questStatus[c.currentQuest],held:gg.partyQuestItems,downtime:c.downtime,
   actions:gg.actions,objectives:Object.values(c.c56Quest.objectives).map(row=>row.hp),
   stateEpoch:gg.questTransitionAuthority33626?.epoch};
 },from);
}

for(const [quest,site,item,follow] of [
 ['Q050','L174','LT179','Q051'],['Q062','L213','LT185','Q063']
]){
 gameTest(quest+' paid '+item+' recovery and '+follow+' objective aid persist through an authenticated campaign transition',async({browser,server})=>{
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
  const [host,peer]=await Promise.all(contexts.map(context=>context.newPage())),code='ROUTEAID-'+quest+'-'+Date.now();
  try{
   await Promise.all([open(host,server),open(peer,server)]);
   for(const p of [host,peer])p.on('dialog',dialog=>dialog.dismiss());
   const checkpoint=await host.evaluate(prepareLastRouteItemAction,{quest,site,online:true});
   fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:checkpoint}));
   await connectHeat(host,code,'Aldric');await connectHeat(peer,code,'Lyra');
   await expect.poll(async()=>{
    await host.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
    return host.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
   },{timeout:18000}).toBe('Aldric');
   const before=await canonicalRouteAid(host);
   expect(before).toMatchObject({quest,status:'Available',held:[],downtime:false});
   expect(before.actions).toBeGreaterThan(0);
   await host.evaluate(()=>genericQuestAction('primary'));
   await expect.poll(()=>canonicalRouteAid(peer),{timeout:12000}).toMatchObject({quest,status:'Completed',held:[item]});
   await host.waitForFunction(()=>g.campaign.afterQuestExplore32920?.active||g.campaign.downtime);
   if(!await host.evaluate(()=>g.campaign.downtime)){
    await host.getByRole('button',{name:/^Proceed to Downtime/}).click({timeout:10000});
   }
   await expect.poll(()=>canonicalRouteAid(peer),{timeout:12000}).toMatchObject({quest,status:'Completed',held:[item],downtime:true});
   await host.waitForFunction(()=>g.campaign.downtime&&g.partyQuestItems.length===1);
   await host.evaluate(follow=>startCampaignQuest(follow),follow);
   const expected={quest:follow,status:'Available',held:[item],downtime:false,objectives:[1,2,2],stateEpoch:1};
   await expect.poll(()=>canonicalRouteAid(peer),{timeout:12000}).toMatchObject(expected);
   await host.evaluate(()=>mpSocket.close());
   await host.waitForFunction(()=>!mpConnected());
   await open(host,server);await connectHeat(host,code,'Aldric');
   expect(await canonicalRouteAid(host)).toMatchObject(expected);
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

function prepareRegionalBoon({quest,site,otherSite,id,severity,restored,flag,kind,online}){
 const heroes=['Aldric','Lyra','Rowan'];
 init(quest,heroes);
 const card=ENCS.find(row=>row.id===id);
 const tiles=[site,otherSite].map(location=>LOCS.find(row=>row.id===location));
 if(!card||tiles.some(tile=>!tile))throw Error('Expected the authored Encounter and Locations.');
 const [start,other]=tiles.map(tile=>({...structuredClone(tile),enemies:[],revealed:true,revealResolved:true}));
 Object.assign(start,{visited:false,enc:true,edges:{E:true}});
 Object.assign(other,{visited:true,edges:{W:true}});
 g.tiles={'0,0':start,'1,0':other};
 g.pool=g.pool.filter(tile=>![site,otherSite].includes(tile.id));
 g.encDeck=[{...structuredClone(card),fixedSeverity:severity}];
 g.encDiscard=[];
 g.activeEncounter320=null;
 g.campaign.instanceId32537='native-regional-boon-'+id;
 g.campaign[flag]=restored;
 g.round=3;
 g.activeHero='Aldric';
 for(const hero of heroes){
  const unit=ascStatusRules33627.body(g,hero);
  unit.conditions=[];
  delete unit.statusDurations33628;
  const position=hero==='Aldric'?g.hero:unit;
  Object.assign(position,{x:0,y:0});
 }
 start['c56'+kind]=true;
 for(const marker of ['first-marker','second-marker']){
  if(!ascEnemyWorld1074.apply(g,{type:'piece',kind,id:marker,key:'1,0',sourceId:'regional-marker-fixture'}))
   throw Error('Expected two tracked markers on the adjacent Location.');
 }
 if(!online)lobbySetMultiplayerControls('local','REGIONAL-BOON','Aldric');
 lobbyClose();
 g.adventureStarted32723=true;
 render();
 const saved=serializableGameState();
 saved.adventureStarted32723=true;
 return saved;
}

function regionalBoonView({id,kind},game=g){
 return {
  heroes:Object.fromEntries(game.partyHeroes.map(hero=>{
   const unit=hero==='Aldric'?game:hero==='Lyra'?game.lyra:game.heroRuntimeStates[hero];
   const conditions=(unit.conditions||[]).map(value=>typeof value==='string'?value:value.name);
   return [hero,conditions.filter(name=>['Guarded','Inspired'].includes(name)).sort()];
  })),
  markerAtOrigin:!!game.tiles['0,0']['c56'+kind],
  markerAtAdjacent:!!game.tiles['1,0']['c56'+kind],
  physicalMarkers:game.enemyRules1074.pieces.filter(row=>row.kind===kind).map(row=>row.id).sort(),
  action:game.actions,
  deckCopies:game.encDeck.filter(card=>card.id===id).length,
  discardCopies:game.encDiscard.filter(card=>card.id===id).length,
 };
}

const regionalBoons=[
 {id:'EN083',name:'Beacon Flash',quest:'Q057',site:'L186',otherSite:'L189',otherName:'Leviathan Chainworks',
  invalidSite:'L180',kind:'Gale',flag:'c5BeaconRestored'},
 {id:'EN102',name:'First Dawn Ray',quest:'Q068',site:'L221',otherSite:'L226',otherName:'Eclipse Stair',
  invalidSite:'L225',kind:'Mirage',flag:'c6DawnBeaconRestored'},
];
const boonCases=[
 {severity:1,online:false,restored:true,choices:['Lyra'],statuses:{Lyra:['Guarded']}},
 {severity:3,online:true,restored:false,choices:['Rowan'],statuses:{Rowan:['Inspired']}},
 {severity:5,online:false,restored:false,choices:['Lyra','Rowan','Inspired','Guarded'],statuses:{Lyra:['Inspired'],Rowan:['Guarded']}},
 {severity:7,online:true,restored:true,choices:['Inspired','Guarded','Inspired'],
  statuses:{Aldric:['Inspired'],Lyra:['Guarded'],Rowan:['Inspired']}},
];
for(const boon of regionalBoons)for(const scenario of boonCases){
 gameTest(`${boon.id} ${boon.name} Severity ${scenario.severity} resolves its printed boon in ${scenario.online?'a room':'solo'}`,async({browser,server},info)=>{
  const heroes=['Aldric','Lyra','Rowan'],native=[];
  const contexts=await Promise.all((scenario.online?heroes:['Aldric']).map(()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,...peers]=pages;
  const code=`REGIONAL-BOON-${boon.id}-${Date.now()}`, parameters={id:boon.id,kind:boon.kind};
  const view=page=>page.evaluate(({fn,parameters})=>(0,eval)('('+fn+')')(parameters),{fn:regionalBoonView.toString(),parameters});
  try{
   await Promise.all(pages.map(async page=>{
    page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()});
    await open(page,server);
   }));
   const state=await actor.evaluate(prepareRegionalBoon,{...boon,...scenario});
   if(scenario.online){
    fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
    for(const [index,page] of pages.entries())await connectHeat(page,code,heroes[index]);
    await expect.poll(async()=>{
     await actor.evaluate(()=>{const turn=ascRoomTurn33618.state();if(turn&&!turn.turnHero&&!turn.passed.Aldric)ascRoomTurn33618.claim()});
     return actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
    }).toBe('Aldric');
   }
   const initial=await view(actor);
   expect(initial).toMatchObject({deckCopies:1,discardCopies:0,markerAtOrigin:true,markerAtAdjacent:true,
    physicalMarkers:['first-marker','second-marker'],heroes:{Aldric:[],Lyra:[],Rowan:[]}});
   await actor.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
   await actor.waitForFunction(({id,severity})=>pEnc?.card?.id===id&&pEnc.severity===severity,{id:boon.id,severity:scenario.severity});
   await actor.locator('#resolveEnc').click();
   const choice=actor.getByRole('dialog',{name:boon.name,exact:true});
   await expect(choice).toBeVisible();
   for(const peer of peers)await expect(peer.getByRole('dialog',{name:boon.name,exact:true})).toHaveCount(0);
   // Cancellation must leave the same physical draw available for a new decision.
   await choice.getByRole('button',{name:'Cancel',exact:true}).click();
   expect(await view(actor)).toMatchObject({heroes:initial.heroes,discardCopies:0,action:initial.action,physicalMarkers:initial.physicalMarkers});
   expect(await actor.evaluate(()=>pEnc?.card?.id)).toBe(boon.id);
   await actor.locator('#resolveEnc').click();
   for(const label of scenario.choices)await choice.getByRole('button',{name:label,exact:true}).click();
   if(scenario.restored)await choice.getByRole('button',{name:`${boon.otherName} — ${boon.kind}`,exact:true}).click();
   const expected={...initial,deckCopies:0,discardCopies:1,heroes:{...initial.heroes,...scenario.statuses},
    physicalMarkers:scenario.restored?['second-marker']:initial.physicalMarkers};
   for(const page of pages)await expect.poll(()=>view(page)).toEqual(expected);
   if(scenario.online)expect(regionalBoonView(parameters,await savedGame(actor))).toEqual(expected);
   if(scenario.online&&scenario.severity===7){
    await actor.evaluate(()=>mpSocket.close());
    await actor.waitForFunction(()=>!mpConnected());
    await open(actor,server);
    await connectHeat(actor,code,'Aldric');
    expect(regionalBoonView(parameters,await savedGame(actor))).toEqual(expected);
   }
   expect(native).toEqual([]);
   await info.attach('regional-encounter-exact-state',{body:JSON.stringify({boon,scenario,initial,expected}),contentType:'application/json'});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

for(const boon of regionalBoons){
 gameTest(`${boon.id} ${boon.name} stays in the deck at an ineligible Location`,async({page,server},info)=>{
  await open(page,server);
  await page.evaluate(prepareRegionalBoon,{...boon,site:boon.invalidSite,severity:5,restored:false,online:false});
  const outcome=await page.evaluate(()=>{
   const start=g.tiles['0,0'];
   startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'});
   return {location:start.id,pending:pEnc?.card?.id??null,deck:g.encDeck.map(card=>card.id),discard:g.encDiscard.map(card=>card.id)};
  });
  expect(outcome).toEqual({location:boon.invalidSite,pending:null,deck:[boon.id],discard:[]});
  await expect(page.locator('#encPanel')).toBeHidden();
  await info.attach('regional-encounter-ineligible-location',{body:JSON.stringify(outcome),contentType:'application/json'});
 });
}
