const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {poolIds,locations}=require('../../server/masterworks-recon-locations-1061.json');

async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(tmpdir(),'asc-masterworks-prep-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const selected=listener.address().port;listener.close(()=>resolve(selected))});
 });
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-15000)});
 async function close(){
  if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  return {dir,url,close};
 }catch(error){await close();throw error}
}

async function load(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksResearch1061);
}

async function preparationFixture(page,party=['Aldric','Lyra']){
 return page.evaluate(party=>{
  init('Q027',party);
  const tile=id=>({...structuredClone(LOCS.find(t=>t.id===id)),revealed:true,enemies:[],revealResolved:true});
  g.tiles={'0,0':tile('L088'),'1,0':tile('L094')};
  g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;
  g.campaign.masterworksDowntime1061=true;
  g.campaign.serviceAccess={L094:true};
  g.campaign.downtime=true;
  g.campaign.lastQuestOutcome={quest:'Q027',day:1,outcome:'Completed'};
  g.campaign.questStatus.Q027='Completed';
  g.campaign.afterQuestExplore32920={active:false};
  g.campaign.afterQuestExploreDismissed32920={Q027:true};
  g.lootDeck=['LT031','LT031','LT032'];
  g.partyLore1058=1;
  lobbyClose();render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  return save;
 },party);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1'&&g.campaign.masterworksDowntime1061===true);
}

function expectAuthoredPool(game,quest){
 expect(game.pool.map(tile=>tile.id).sort()).toEqual(poolIds[quest].slice().sort());
 for(const tile of game.pool)expect(tile).toEqual(locations[tile.id]);
 expect(game.explorationDiscard3304).toEqual([]);
}

test('Marked Location pool: real Q002 New Game and Start Adventure both use the authored server deck',async({browser})=>{
 test.setTimeout(90000);
 const server=await isolatedServer(),context=await browser.newContext(),code=`MWPOOLINIT${Date.now()}`;
 const file=path.join(server.dir,code+'.json');
 try{
  const page=await context.newPage();await load(page,server);
  await page.evaluate(()=>{
   window.poolSetupCommands=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(raw){
    const message=JSON.parse(raw);
    const target=message.type==='NEW_GAME_JOIN'?message.data?.game:message.type==='START_ADVENTURE'?message.data?.authoritativeGame?.game:null;
    if(target){
     poolSetupCommands.push(message.type);
     target.pool=[{id:'L001',name:'Client-proposed Location'}];
     target.explorationDiscard3304=[{id:'L047'}];
     return send.call(this,JSON.stringify(message));
    }
    return send.apply(this,arguments);
   };
  });
  await page.locator('#playerName32714').fill('Location Pool Test');
  await page.getByRole('button',{name:'Enter Ascendance'}).click();
  await page.getByRole('button',{name:/New Game Begin a new campaign/i}).click();
  await page.getByRole('checkbox',{name:'Masterworks & Downtime playtest'}).check();
  await page.locator('#lobbyScenario').selectOption('Q002');
  await page.getByRole('dialog').getByRole('button',{name:'Back',exact:true}).click();
  await page.locator('#lobbyNewMode').selectOption('remote');
  await page.locator('#lobbyNewRoom').fill(code);
  await page.locator('.heroSetupBar3299 .heroStart3299').click();
  await page.waitForFunction(()=>mpJoinReady&&mpConnected());
  expectAuthoredPool(JSON.parse(fs.readFileSync(file,'utf8')).state.game,'Q002');
  await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await page.waitForFunction(()=>ascendancePartyLobby32759().players.some(player=>player.hero===mpRole&&player.ready));
  await page.evaluate(()=>partyStart32716());
  await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&g.campaign.currentQuest==='Q002');
  expect(await page.evaluate(()=>poolSetupCommands)).toEqual(['NEW_GAME_JOIN','START_ADVENTURE']);
  expectAuthoredPool(JSON.parse(fs.readFileSync(file,'utf8')).state.game,'Q002');
 }finally{await context.close();await server.close()}
});

test('Marked Location pool: ordinary Q003 Begin Quest ignores the submitted deck without Reconnaissance',async({browser})=>{
 test.setTimeout(90000);
 const server=await isolatedServer(),context=await browser.newContext(),code=`MWPOOLBEGIN${Date.now()}`;
 const file=path.join(server.dir,code+'.json');
 try{
  const page=await context.newPage();await load(page,server);
  const save=await page.evaluate(()=>{
   init('Q002',['Aldric']);
   Object.assign(g.campaign,{instanceId32537:'marked-pool-transition',masterworksDowntime1061:true,downtime:true,day:2,
    lastQuestOutcome:{quest:'Q002',outcome:'Completed',day:1},history:[{quest:'Q002',event:'WE001',outcome:'Completed',day:1}],
    afterQuestExplore32920:{active:false,quest:'Q002'},afterQuestExploreDismissed32920:{Q002:true}});
   g.campaign.questStatus.Q002='Completed';g.campaign.questStatus.Q003='Available';
   g.explorationDiscard3304=[g.pool.pop()];
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(page,code,'Aldric');
  await page.evaluate(()=>{
   window.markedPoolBeginSent=false;
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(raw){
    const message=JSON.parse(raw);
    if(message.type==='QUEST_TRANSITION_33626'&&message.data?.state?.game){
     window.markedPoolBeginSent=true;
     message.data.state.game.pool=[{id:'L001',name:'Client-proposed Location'}];
     message.data.state.game.explorationDiscard3304=[{id:'L017'}];
     return send.call(this,JSON.stringify(message));
    }
    return send.apply(this,arguments);
   };
   startCampaignQuest('Q003');
  });
  await page.waitForFunction(()=>window.ascQuestTransition33626.result(),null,{timeout:15000});
  expect(await page.evaluate(()=>({sent:markedPoolBeginSent,result:ascQuestTransition33626.result()}))).toMatchObject({sent:true,result:{accepted:true}});
  const game=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(game.campaign.currentQuest).toBe('Q003');
  expect(game.round).toBe(1);
  expectAuthoredPool(game,'Q003');
 }finally{await context.close();await server.close()}
});

for(const [quest,objective] of [['Q002','Wagon'],['Q003','Watchtower']])test(`Marked Location pool: real ${quest} ${objective} failure rejects another campaign and seeds the retry on the server`,async({browser})=>{
 test.setTimeout(90000);
 const server=await isolatedServer(),context=await browser.newContext(),code=`MWPOOLRETRY${Date.now()}`;
 const file=path.join(server.dir,code+'.json');
 try{
  const page=await context.newPage();page.on('dialog',dialog=>dialog.dismiss());await load(page,server);
  const save=await page.evaluate(quest=>{
   init(quest,['Aldric']);
   Object.assign(g.campaign,{instanceId32537:'marked-pool-retry',masterworksDowntime1061:true,day:1,history:[]});
   const id=quest==='Q002'?'L047':'L017';
   const objective=g.pool.splice(g.pool.findIndex(tile=>tile.id===id),1)[0];
   g.tiles['1,0']={...objective,revealed:true,enemies:quest==='Q002'?[enemy('Raider')]:[]};
   g.tiles['0,0'].enemies=[];
   if(quest==='Q002'){
    g.campaign.q002.caravanRevealed=true;
    g.campaign.q002.wagons=[{id:1,x:1,y:0,supply:1,rescued:false,destroyed:false},{id:2,x:1,y:0,supply:4,rescued:false,destroyed:false}];
   }else g.campaign.q003={watchtowerRevealed:true,spawned:true,beaconLit:false,emptyRounds:2,resolved:false};
   g.explorationDiscard3304=[g.pool.pop()];g.round=3;
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  },quest);
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(page,code,'Aldric');
  await page.evaluate(()=>{
   window.markedRetryPackets=[];
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type))markedRetryPackets.push({type:message.type,reason:message.data?.reason});
    return receive.apply(this,arguments);
   };
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(raw){
    const message=JSON.parse(raw);
    const state=message.type==='ROUND_RESOLVE_RESULT'?message.data.state.game:null;
    if(state?.campaign.lastQuestOutcome?.outcome==='Failed'){
     state.pool=[];state.explorationDiscard3304=[{id:'L017'}];
     const wrong=structuredClone(message);
     wrong.data.state.game.campaign.instanceId32537='another-campaign';
     send.call(this,JSON.stringify(wrong));
     return send.call(this,JSON.stringify(message));
    }
    return send.apply(this,arguments);
   };
   ascRoomTurn33618.claim();
  });
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await page.getByRole('button',{name:'Pass / Hold Actions',exact:true}).click();
  await page.waitForFunction(()=>markedRetryPackets.some(packet=>packet.type==='ROUND_RESOLVE_ACK')&&g.round===1&&g.campaign.downtime);
  expect(await page.evaluate(()=>markedRetryPackets)).toEqual([
   {type:'ROUND_RESOLVE_REJECTED',reason:'A failed Quest reset must end the active attempt in the same campaign.'},
   {type:'ROUND_RESOLVE_ACK',reason:undefined},
  ]);
  const game=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(game.campaign.lastQuestOutcome).toEqual({quest,outcome:'Failed',day:1});
  expect(game.campaign.day).toBe(2);
  expect(Object.keys(game.tiles)).toEqual(['0,0']);
  expectAuthoredPool(game,quest);
 }finally{await context.close();await server.close()}
});

for(const quest of ['Q002','Q003'])test(`${quest} marked room phase worker preserves the authoritative Location pool when submitting an empty projection`,async({browser})=>{
 test.setTimeout(90000);
 const server=await isolatedServer(),contexts=[await browser.newContext(),await browser.newContext()];
 const code=`MWPHASEPOOL${quest}${Date.now()}`;
 try{
  const [a,b]=await Promise.all(contexts.map(context=>context.newPage()));
  for(const page of [a,b]){page.on('dialog',dialog=>dialog.dismiss());await load(page,server)}
  const save=await a.evaluate(quest=>{
   init(quest,['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   for(const tile of Object.values(g.tiles))tile.enemies=[];
   const discardAt=g.pool.findIndex(tile=>tile.id==='L001');
   if(discardAt<0)throw Error('The authored pool did not contain Forest Path.');
   g.explorationDiscard3304=g.pool.splice(discardAt,1);
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  },quest);
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  for(const page of [a,b])await page.evaluate(()=>{
   window.markedPhasePoolResults=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(raw){
    const message=JSON.parse(raw);
    if(message.type==='ROUND_RESOLVE_RESULT'){
     const state=message.data.state.game;
     markedPhasePoolResults.push({round:state.round,quest:state.campaign.currentQuest,pool:state.pool,discard:state.explorationDiscard3304||[]});
    }
    return send.apply(this,arguments);
   };
  });
  for(const [page,hero] of [[a,'Aldric'],[b,'Lyra']]){
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
   await page.getByRole('button',{name:'Pass / Hold Actions',exact:true}).click();
   await page.waitForFunction(hero=>{const turn=ascRoomTurn33618.state();return turn?.passed?.[hero]||turn?.round===2},hero);
  }
  for(const page of [a,b])await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
  const sent=(await a.evaluate(()=>markedPhasePoolResults)).concat(await b.evaluate(()=>markedPhasePoolResults));
  expect(sent).toEqual([{round:2,quest,pool:[],discard:[]}]);
  const final=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(final.pool).toEqual(save.game.pool);
  expect(final.explorationDiscard3304).toEqual(save.game.explorationDiscard3304);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('marked room hides the Location pool from both Heroes and supports an ordinary paid Explore',async({browser})=>{
 test.setTimeout(120000);
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const code=`MWLOCATIONWIRE${Date.now()}`;
 try{
  const [a,b]=await Promise.all(contexts.map(context=>context.newPage()));
  const wire=new Map([[a,[]],[b,[]]]);
  for(const page of wire.keys()){
   page.on('websocket',socket=>socket.on('framereceived',({payload})=>wire.get(page).push(JSON.parse(String(payload)))));
   page.on('dialog',dialog=>dialog.dismiss());
  }
  await Promise.all([load(a,server),load(b,server)]);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   for(const tile of Object.values(g.tiles))tile.enemies=[];
   const card=(id,marker)=>({...structuredClone(g.pool.find(tile=>tile.id===id)),wirePrivacyMarker1061:marker});
   g.pool=[card('L005','WMW_HIDDEN_SKIPPED'),card('L001','WMW_PRIVATE_DRAW'),card('L036','WMW_HIDDEN_LATER')];
   g.explorationDiscard3304=[card('L043','WMW_HIDDEN_DISCARD')];
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json'),persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  for(const page of [a,b]){
   await page.waitForFunction(()=>g.locationPoolView1061?.canExploreFrom?.['0,0']===true);
   expect(await page.evaluate(()=>({pool:g.pool,discard:g.explorationDiscard3304,remaining:g.locationPoolView1061.remaining}))).toEqual({pool:[],discard:[],remaining:3});
   expect(JSON.stringify(wire.get(page))).not.toMatch(/WMW_/);
  }
  expect(persisted().pool).toEqual(save.game.pool);
  expect(persisted().explorationDiscard3304).toEqual(save.game.explorationDiscard3304);
  await a.evaluate(()=>ascRoomTurn33618.claim());
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await expect(a.locator('#pool')).toHaveText('3');
  await expect(a.locator('#explore')).toBeEnabled();
  await a.locator('#explore').click();
  const panel=a.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L001');
  await expect(b.locator('#locDraw')).toBeHidden();
  const draw=()=>wire.get(a).find(packet=>packet.type==='EXPLORATION_COMMAND_ACK'&&packet.data?.op==='EXPLORE_DRAW');
  await expect.poll(draw).toBeDefined();
  expect(draw().data.result.pending).toMatchObject({hero:'Aldric',tile:{id:'L001',wirePrivacyMarker1061:'WMW_PRIVATE_DRAW'}});
  expect(JSON.stringify(wire.get(a))).not.toMatch(/WMW_HIDDEN_/);
  expect(JSON.stringify(wire.get(b))).not.toMatch(/WMW_/);
  expect(persisted().actions).toBe(2);
  const debug=await (await fetch(server.url+'api/debug/events')).json();
  expect(JSON.stringify(debug.events)).not.toMatch(/WMW_/);
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect.poll(()=>Object.values(persisted().tiles).some(tile=>tile.id==='L001')).toBe(true);
  await b.waitForFunction(()=>Object.values(g.tiles).some(tile=>tile.id==='L001'));
  expect(persisted().pool.map(tile=>tile.id).sort()).toEqual(['L005','L036']);
  expect(persisted().explorationDiscard3304).toEqual(save.game.explorationDiscard3304);
  expect(persisted().actions).toBe(2);
  for(const page of [a,b])expect(JSON.stringify(wire.get(page))).not.toMatch(/WMW_HIDDEN_/);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('marked Quest aftermath displays the hidden count and retains legal Explore availability',async({browser})=>{
 test.setTimeout(90000);
 const server=await isolatedServer(),context=await browser.newContext(),code=`MWAFTERMATHWIRE${Date.now()}`;
 try{
  const page=await context.newPage();page.on('dialog',dialog=>dialog.dismiss());await load(page,server);
  const saved=await page.evaluate(()=>{
   init('Q003',['Aldric']);g.campaign.masterworksDowntime1061=true;
   g.campaign.questStatus.Q003='Completed';g.campaign.q003.resolved=true;
   g.campaign.lastQuestOutcome={quest:'Q003',day:1,outcome:'Completed'};
   g.campaign.afterQuestExplore32920={active:true,quest:'Q003',startedRound:1};
   g.pool=['L001','L036'].map(id=>g.pool.find(tile=>tile.id===id));
   for(const tile of Object.values(g.tiles))tile.enemies=[];
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:saved}));
  await join(page,code,'Aldric');
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await expect(page.locator('#questTransition')).toContainText('Location Pool 2');
  await expect(page.locator('#explore')).toBeEnabled();
  expect(await page.evaluate(()=>g.pool)).toEqual([]);
 }finally{await context.close();await server.close()}
});

async function openActivities(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
}

const activityCard=(page,hero)=>page.locator(`[data-downtime-hero33622="${hero}"]`);
const spentState=page=>page.evaluate(()=>({
 copies:g.lootDeck.filter(id=>id==='LT031').length,
 owned:g.inventory.Aldric.filter(row=>row.kind==='loot'&&row.id==='LT031').reduce((total,row)=>total+row.qty,0),
 lore:ascPartyResources1058.balances(g).lore,
 blueprints:g.campaign.knownBlueprints||[],
 activities:ascMasterworksDowntime1061.state(g).receipts.map(({hero,activity})=>({hero,activity})),
}));
const finished={copies:0,owned:2,lore:0,blueprints:['BP-XR001'],activities:[{hero:'Aldric',activity:'DT05'},{hero:'Lyra',activity:'DT04'}]};

async function gather(page){
 const card=activityCard(page,'Aldric');
 await expect(card.getByRole('button',{name:'Work · +25 Gold',exact:true})).toBeVisible();
 await expect(card.getByLabel('Material and source')).toContainText('Iron Ore · Common · 2 available');
 await card.getByLabel('Material and source').selectOption('GS06:LT031');
 await card.getByLabel('Quantity').selectOption('2');
 await card.getByRole('button',{name:'Gather 2 × Iron Ore',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Gathering.');
}

async function research(page){
 const card=activityCard(page,'Lyra');
 await card.getByLabel('Blueprint').selectOption('BP-XR001');
 await card.getByRole('button',{name:'Research · 1 Lore',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Research.');
}

test('Eternal Steel is researched, forged and installed through authenticated Downtime controls',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([load(owner,server),load(peer,server)]);
  await preparationFixture(owner);
  const save=await owner.evaluate(()=>{
   g.tiles['1,0']={...structuredClone(LOCS.find(tile=>tile.id==='L089')),revealed:true,visited:true,enemies:[]};
   g.hero.x=1;g.hero.y=0;
   g.gold=200;
   g.campaign.instanceId32537='eternal-steel-room';
   g.campaign.professionMastery3280={Blacksmithing:7};
   g.campaign.c3SavedFacilities={L089:true};
   g.campaign.knownBlueprints=[];
   g.inventory.Aldric=[['LT100',1],['LT037',1],['LT039',2]].map(([id,qty])=>({key:`loot:${id}`,id,kind:'loot',qty}));
   g.equipped.Aldric={Weapon:'EQ003',Armor:'EQ086',Accessory:[]};
   g.lootDiscard=[];
   const saved=serializableGameState();
   saved.adventureStarted32723=true;saved.game.adventureStarted32723=true;
   return saved;
  });
  const room=`MWFORGE${Date.now()}`,file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state:save}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await openActivities(peer);
  const researchCard=activityCard(peer,'Lyra');
  await researchCard.getByLabel('Blueprint').selectOption('BP-XR017');
  await researchCard.getByRole('button',{name:'Research · 1 Lore',exact:true}).click();
  await owner.waitForFunction(()=>g.campaign.knownBlueprints?.includes('BP-XR017'));
  const baseArmor=await owner.evaluate(()=>equipmentArmor('Aldric'));
  await openActivities(owner);
  const forge=activityCard(owner,'Aldric').getByRole('group',{name:'Eternal Steel'});
  await expect(forge.getByLabel('Equipment to enhance')).toContainText('Equipped');
  await owner.evaluate(()=>{
   const send=mpSend;
   mpSend=function(type,data){
    if(type==='DOWNTIME_COMMAND'&&data.op==='MASTERWORKS_INSTALL')window.lastForgeCommand=structuredClone(data);
    return send.apply(this,arguments);
   };
  });
  await forge.getByRole('button',{name:'Craft and install · 150 Gold',exact:true}).click();
  const state=page=>page.evaluate(()=>({gold:g.gold,items:g.inventory.Aldric,discard:g.lootDiscard,
   attachment:g.equippedInstances1061?.Aldric?.Armor?.attachment?.id,ledger:g.campaign.masterworksForge1061?.receipts.map(r=>r.operation)}));
  const expected={gold:50,items:[],discard:['LT100','LT037','LT039','LT039'],attachment:'XR017',ledger:['forge','install']};
  for(const page of [owner,peer])await expect.poll(()=>state(page)).toEqual(expected);
  await expect.poll(()=>owner.evaluate(()=>equipmentArmor('Aldric'))).toBe(baseArmor+2);
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.campaign.masterworksForge1061.receipts[1].targetId).toBe(persisted.equippedInstances1061.Aldric.Armor.instanceId);

  const command=await owner.evaluate(()=>window.lastForgeCommand);
  const answer=async(page,data)=>page.evaluate(data=>new Promise(resolve=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(message.data?.id===data.id&&/^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)){
     mpHandleMessage=receive;resolve({type:message.type,duplicate:message.data.duplicate===true});
    }
    return receive.apply(this,arguments);
   };
   mpSend('DOWNTIME_COMMAND',data);
  }),data);
  expect(await answer(peer,{...command,id:command.id+'-wrong-actor'})).toEqual({type:'DOWNTIME_COMMAND_REJECTED',duplicate:false});
  expect(await answer(owner,command)).toEqual({type:'DOWNTIME_COMMAND_ACK',duplicate:true});
  await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());await join(peer,room,'Lyra');
  await expect.poll(()=>state(peer)).toEqual(expected);
  const strip=activityCard(owner,'Aldric').getByRole('button',{name:/Remove Eternal Steel from/});
  owner.once('dialog',dialog=>dialog.dismiss());
  await strip.click();
  expect(await state(owner)).toEqual(expected);
  owner.once('dialog',dialog=>dialog.accept());
  await strip.click();
  const stripped={...expected,attachment:undefined,ledger:['forge','install','strip']};
  for(const page of [owner,peer])await expect.poll(()=>state(page)).toEqual(stripped);
  expect(await owner.evaluate(()=>({armor:equipmentArmor('Aldric'),equipped:g.equipped.Aldric.Armor}))).toEqual({armor:baseArmor,equipped:'EQ086'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('Chrono Core is researched and installed on an equipped accessory at Ironhaven',async({browser})=>{
 test.setTimeout(80000);
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([load(owner,server),load(peer,server)]);
  await preparationFixture(owner);
  const save=await owner.evaluate(()=>{
   g.gold=300;
   g.campaign.instanceId32537='chrono-workshop-room';
   g.campaign.professionMastery3280={Artificing:10};
   g.campaign.knownBlueprints=[];
   g.inventory.Aldric=['LT066','LT062','LT100'].map(id=>({key:`loot:${id}`,id,kind:'loot',qty:1}));
   g.equipped.Aldric={...g.equipped.Aldric,Accessory:['EQ098']};
   g.lootDiscard=[];
   const saved=serializableGameState();
   saved.adventureStarted32723=true;saved.game.adventureStarted32723=true;
   return saved;
  });
  const room=`MWCHRONOWORKSHOP${Date.now()}`,file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state:save}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await openActivities(peer);
  const researchCard=activityCard(peer,'Lyra');
  await researchCard.getByLabel('Blueprint').selectOption('BP-XR018');
  await researchCard.getByRole('button',{name:'Research · 1 Lore',exact:true}).click();
  await owner.waitForFunction(()=>g.campaign.knownBlueprints?.includes('BP-XR018'));
  await openActivities(owner);
  const forge=activityCard(owner,'Aldric').getByRole('group',{name:'Chrono Core'});
  await expect(forge.getByLabel('Equipment to enhance')).toContainText('Equipped');
  await forge.getByRole('button',{name:'Craft and install · 240 Gold',exact:true}).click();
  const state=page=>page.evaluate(()=>({gold:g.gold,inventory:g.inventory.Aldric,discard:g.lootDiscard,
   equipped:g.equipped.Aldric.Accessory,attachment:ascEquipmentInstances1061.equippedAt(g,'Aldric','Accessory')?.attachment?.id,
   ledger:g.campaign.masterworksForge1061?.receipts.map(receipt=>receipt.operation)}));
  const expected={gold:60,inventory:[],discard:['LT066','LT062','LT100'],equipped:['EQ098'],attachment:'XR018',ledger:['forge','install']};
  for(const page of [owner,peer])await expect.poll(()=>state(page)).toEqual(expected);
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.campaign.masterworksForge1061.receipts[1].targetId).toBe(persisted.equippedInstances1061.Aldric['Accessory:0'].instanceId);
  await peer.close();
  const rejoined=await contexts[1].newPage();
  await load(rejoined,server);await join(rejoined,room,'Lyra');
  await expect.poll(()=>state(rejoined)).toEqual(expected);
  const close=owner.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true});
  if(await close.isVisible())await close.click();
  await expect(owner.locator('#questTransition').getByRole('button',{name:/^Begin Q026/})).toBeVisible();
  await beginAfterNarrative(owner,'Q026');
  await expect.poll(()=>owner.evaluate(()=>ascQuestTransition33626.result())).toMatchObject({accepted:true,quest:'Q026'});
  for(const page of [owner,rejoined])await expect.poll(()=>page.evaluate(()=>[g.campaign.currentQuest,g.campaign.downtime])).toEqual(['Q026',false]);
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  const instanceId=persisted.equippedInstances1061.Aldric['Accessory:0'].instanceId;
  await expect.poll(()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game.campaign.masterworksChronoCore1061?.grants?.Aldric)
   .toMatchObject({instanceId,actions:1});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('New Game opts into the Masterworks playtest through the real multiplayer start',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  await page.locator('#playerName32714').fill('Masterworks Test');
  await page.getByRole('button',{name:'Enter Ascendance'}).click();
  await page.getByRole('button',{name:/New Game Begin a new campaign/i}).click();
  const option=page.getByRole('checkbox',{name:'Masterworks & Downtime playtest'});
  await expect(option).not.toBeChecked();
  await option.check();
  const code=`MWOPTIN${Date.now()}`;
  await page.locator('#lobbyNewMode').selectOption('remote');
  await page.locator('#lobbyNewRoom').fill(code);
  await page.locator('.heroSetupBar3299 .heroStart3299').click();
  await page.waitForFunction(()=>mpJoinReady&&mpConnected());
  await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await page.waitForFunction(()=>ascendancePartyLobby32759().players.some(player=>player.hero===mpRole&&player.ready));
  await page.evaluate(()=>partyStart32716());
  await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&g.campaign.masterworksDowntime1061===true);
  const saved=JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game.campaign;
  expect(saved.masterworksDowntime1061).toBe(true);
  expect(saved.instanceId32537).toBeTruthy();
 }finally{await context.close();await server.close()}
});

test('Masterworks solo Gathering and Research share the preparation budget',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  await preparationFixture(page);
  await openActivities(page);
  await gather(page);
  await expect(activityCard(page,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await research(page);
  await expect.poll(()=>spentState(page)).toEqual(finished);
 }finally{await context.close();await server.close()}
});

test('Masterworks room synchronizes exact stock, Lore and receipts across two clients and reconnect',async({browser})=>{
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWDT${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await load(a,server);await load(b,server);
  const save=await preparationFixture(a);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await openActivities(a);await openActivities(b);
  await expect(activityCard(b,'Aldric')).toContainText('This Hero’s player chooses their preparation.');
  await gather(a);
  await expect(activityCard(b,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await research(b);
  for(const page of [a,b])await expect.poll(()=>spentState(page)).toEqual(finished);
  await b.close();const fresh=await contextB.newPage();await load(fresh,server);await join(fresh,code,'Lyra');
  await expect.poll(()=>spentState(fresh)).toEqual(finished);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

async function salvageFixture(page,fromStash){
 await preparationFixture(page,fromStash?['Aldric','Lyra','Seraphine']:['Aldric','Lyra']);
 return page.evaluate(fromStash=>{
  const equipment=id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1});
  g.tiles['0,0'].visited=true;
  g.campaign.instanceId32537='salvage-native-ironhaven';
  g.campaign.day=2;
  g.campaign.history=[structuredClone(g.campaign.lastQuestOutcome)];
  g.lootDeck=['LT034','LT039'];
  g.gold=40;
  g.inventory.Aldric=[equipment('EQ001')];
  g.inventory.Lyra=[equipment('EQ015')];
  g.equipmentDecks.Common=g.equipmentDecks.Common.filter(id=>id!=='EQ001');
  g.equipmentDecks.Uncommon=g.equipmentDecks.Uncommon.filter(id=>!['EQ004','EQ015'].includes(id));
  if(fromStash){
   g.seraphine.hp=0;g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[equipment('EQ004')];
   g.campaign.heroFates.Seraphine={status:'Lost',quest:'Q027',day:1,locationKey:'0,0'};
   const result=ascPartyStash1061.recover(g,'Seraphine',{deathReceiptId:'q027-seraphine',defeatResolved:true,
    definition:(kind,id)=>ascMerchantTerrainRules33627.definition(id,kind)});
   if(result.error)throw Error(result.error);
  }else g.inventory.Aldric.push(equipment('EQ004'));
  render();
  const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;return save;
 },fromStash);
}

async function confirmSalvage(page,source){
 const card=activityCard(page,'Aldric'),picker=card.getByLabel('Equipment to salvage');
 await expect(picker.locator('option')).toHaveText([`Steel Longsword · ${source} → 1 × Steel Ingot`]);
 await card.getByRole('button',{name:'Salvage equipment',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Salvaging.');
 await expect(card.getByRole('button',{name:'Salvage equipment',exact:true})).toHaveCount(0);
}

function inspectSalvage(game){
 return {stock:game.lootDeck,returned:game.equipmentDecks.Uncommon,
  owned:game.inventory.Aldric,other:game.inventory.Lyra,equipped:game.equipped,gold:game.gold,lore:game.partyLore1058,
  stash:game.campaign.partyStash1061,preparation:game.campaign.masterworksPreparation1061};
}

function expectedSalvage(start,source){
 const proof=inspectSalvage(start),stashEntry=proof.stash?.items[0];
 return {...proof,stock:['LT034'],returned:[...proof.returned,'EQ004'],
  owned:[...proof.owned.filter(item=>item.id!=='EQ004'),{key:'loot:LT039',kind:'loot',id:'LT039',qty:1}],
  ...(stashEntry?{stash:{...proof.stash,items:[]}}:{}),
  preparation:{token:JSON.stringify([start.campaign.instanceId32537,'Q027',1,'Completed',1]),receipts:[
   {hero:'Aldric',activity:'DT09',details:{source,itemId:'EQ004',materialId:'LT039',quantity:1,
    ...(stashEntry?{stashEntryId:stashEntry.id}:{})}},
  ]},
 };
}

test('Masterworks solo Salvaging returns an ordinary Inventory copy and uses one finite material',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  const before=(await salvageFixture(page,false)).game;
  await openActivities(page);
  await expect(activityCard(page,'Lyra').getByLabel('Equipment to salvage')).toContainText('Steel Battle Axe');
  await confirmSalvage(page,'Inventory');
  await expect(activityCard(page,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  expect(inspectSalvage(await page.evaluate(()=>g))).toEqual(expectedSalvage(before,'inventory'));
 }finally{await context.close();await server.close()}
});

test('Masterworks room Salvaging transfers an exact Stash copy, synchronizes and survives rejoin',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const code=`MWSALVAGE${Date.now()}`;
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([load(owner,server),load(peer,server)]);
  const save=await salvageFixture(owner,true),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await Promise.all([openActivities(owner),openActivities(peer)]);
  await expect(activityCard(peer,'Aldric')).toContainText('This Hero’s player chooses their preparation.');
  await expect(activityCard(peer,'Lyra').getByLabel('Equipment to salvage')).toContainText('Steel Battle Axe');
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,before=persisted();
  await confirmSalvage(owner,'Party Stash');
  await expect(activityCard(peer,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await expect(activityCard(peer,'Lyra').getByRole('button',{name:'Salvage equipment',exact:true})).toHaveCount(0);
  const expected=expectedSalvage(before,'stash');
  expect(inspectSalvage(persisted())).toEqual(expected);
  await expect.poll(async()=>inspectSalvage(await peer.evaluate(()=>g))).toEqual(expected);
  await owner.close();
  const rejoined=await contexts[0].newPage();await load(rejoined,server);await join(rejoined,code,'Aldric');
  await openActivities(rejoined);
  await expect(activityCard(rejoined,'Aldric')).toContainText('Preparation completed: Salvaging.');
  expect(inspectSalvage(await rejoined.evaluate(()=>g))).toEqual(expected);
  expect(persisted().roomAuthority3300.actions).toEqual(before.roomAuthority3300.actions);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

const authoredRecon=require('../../server/masterworks-recon-locations-1061.json');
const reconPanel=page=>page.locator('#questTransition [data-masterworks-recon]');
async function beginAfterNarrative(page,quest){
 await page.locator('#questTransition').getByRole('button',{name:new RegExp(`^Begin ${quest}`)}).click();
 await page.getByRole('dialog').getByRole('button',{name:`Begin ${quest}`,exact:true}).click();
}
async function reconFixture(page){
 return page.evaluate(()=>{
  init('Q001',['Aldric','Lyra']);
  Object.assign(g.campaign,{
   masterworksDowntime1061:true,downtime:true,day:2,history:[{quest:'Q001',day:1,outcome:'Completed'}],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q001:true},
   lastQuestOutcome:{quest:'Q001',day:1,outcome:'Completed'},
  });
  g.campaign.questStatus.Q001='Completed';
  lobbyClose();render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  return save;
 });
}

test('authored Reconnaissance source matches both production early Quest builders',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  for(const quest of ['Q002','Q003']){
   const actual=await page.evaluate(quest=>{
    init(quest,['Aldric','Lyra']);render();
    return {pool:[...g.pool].sort((a,b)=>a.id.localeCompare(b.id)),start:g.tiles['0,0']};
   },quest);
   expect(actual).toEqual({pool:authoredRecon.poolIds[quest].map(id=>authoredRecon.locations[id]),start:authoredRecon.locations.L000});
  }
 }finally{await context.close();await server.close()}
});

test('Masterworks solo Reconnaissance previews and applies the reserved swap to the next Quest',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage(),transitionScript='**/quest-transition-runtime-33626.js';
  // Render the Downtime board before the actual quest controls install.
  await page.route(transitionScript,route=>route.fulfill({contentType:'application/javascript',body:''}));
  await load(page,server);await reconFixture(page);
  const panel=reconPanel(page);
  await expect(panel).toHaveCount(0);
  await page.unroute(transitionScript);
  await page.addScriptTag({url:new URL('quest-transition-runtime-33626.js?late-install=1',server.url).href});
  await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascQuestCinematics1059);
  await expect(panel.getByRole('button',{name:'Inspect Q003'})).toBeVisible();
  await panel.getByRole('button',{name:'Inspect Q003'}).click();
  await expect(panel).toContainText('Private preview for Q003');
  const offer=await page.evaluate(()=>g.campaign[ascMasterworksRecon1061.key]);
  await beginAfterNarrative(page,'Q003');
  expect(await page.evaluate(()=>g.campaign.downtime)).toBe(true);
  await panel.getByRole('button',{name:'Swap order'}).click();
  await expect(panel).toContainText('Location order confirmed.');
  await beginAfterNarrative(page,'Q003');
  await expect(panel).toBeHidden();
  const actual=await page.evaluate(()=>({quest:g.campaign.currentQuest,pool:g.pool.map(tile=>tile.id),consumed:g.campaign[ascMasterworksRecon1061.key].consumed}));
  const expected=offer.privateSetup.pool.map(tile=>tile.id),[i,j]=offer.indices;
  [expected[i],expected[j]]=[expected[j],expected[i]];
  expect(actual).toEqual({quest:'Q003',pool:expected,consumed:true});
 }finally{await context.close();await server.close()}
});

test('Masterworks room shows its remote Reconnaissance only to the authenticated player',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWRECON${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await load(a,server);await load(b,server);
  const save=await reconFixture(a);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await reconPanel(a).getByRole('button',{name:'Inspect Q002'}).click();
  await expect(reconPanel(a)).toContainText('Private preview for Q002');
  await expect(reconPanel(b)).toContainText('Reconnaissance is reserved for Q002.');
  await expect(reconPanel(b).getByRole('button',{name:'Swap order'})).toHaveCount(0);
  expect(await b.evaluate(()=>Object.hasOwn(g.campaign,ascMasterworksRecon1061.key))).toBe(false);
  await a.close();const fresh=await contextA.newPage();await load(fresh,server);await join(fresh,code,'Aldric');
  const reopen=reconPanel(fresh).getByRole('button',{name:'View private preview for Q002'});
  await expect(reopen).toBeEnabled();
  await reopen.dispatchEvent('click');
  await expect(reconPanel(fresh)).toContainText('Private preview for Q002');
  await reconPanel(fresh).getByRole('button',{name:'Keep order'}).click();
  await expect(reconPanel(fresh)).toContainText('Location order confirmed.');
  const host=await b.evaluate(()=>window.ascendancePartyLobby32759?.().players.find(player=>player.hero==='Lyra')?.isHost)?b:fresh;
  await beginAfterNarrative(host,'Q002');
  for(const page of [fresh,b])await expect.poll(()=>page.evaluate(()=>({quest:g.campaign.currentQuest,downtime:g.campaign.downtime}))).toEqual({quest:'Q002',downtime:false});
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Masterworks Scout’s Kit opens an owner-only Explore choice and places the selected Location',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWSCOUT${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.inventory.Aldric.push({id:'LT027',key:'loot:LT027',kind:'loot',qty:1});
   g.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-for-scouting',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const used=await a.evaluate(()=>useConsumable('Aldric','loot:LT027'));
  expect(used).toBe(true);
  const offer=a.locator('#locDraw');
  await expect(offer).toContainText('Scout’s Kit',{timeout:20000});
  expect(await offer.locator('#placements button').allTextContents()).toEqual([
   `Choose ${authoredRecon.locations.L002.name}`,`Choose ${authoredRecon.locations.L001.name}`,
  ]);
  await expect(b.locator('#locDraw')).toBeHidden();
  await offer.getByRole('button',{name:`Choose ${authoredRecon.locations.L001.name}`}).click();
  const place=offer.getByRole('button',{name:/^Place /}).first();
  await expect(place).toBeVisible({timeout:20000});
  await place.click();
  await expect.poll(()=>a.evaluate(()=>({selected:Object.values(g.tiles).some(t=>t.id==='L001'),actions:g.actions,hasKit:g.inventory.Aldric.some(row=>row.id==='LT027'),discard:g.explorationDiscard3304})),{timeout:20000}).toEqual({selected:true,actions:2,hasKit:false,discard:[]});
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.explorationDiscard3304.map(tile=>tile.id)).toEqual(['L002']);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Masterworks Tome offers its private top Location after a real Explore and leaves the placed Location alone',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWTOME${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage(),dialogs=[];
  a.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.inventory.Aldric.push({id:'LT145',key:'loot:LT145',kind:'loot',qty:1});
   g.pool=['L001','L002','L003','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-for-tome',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.locator('#explore').click();
  const panel=a.locator('#locDraw'),place=panel.getByRole('button',{name:/^Place /}).first();
  await expect(place).toBeVisible({timeout:20000});await place.click();
  const inspect=panel.getByRole('button',{name:'Inspect top Location'});
  await expect(inspect).toBeVisible({timeout:20000});
  await expect(b.getByRole('button',{name:'Inspect top Location'})).toHaveCount(0);
  const before=JSON.parse(fs.readFileSync(file,'utf8')).state.game.pool.map(tile=>tile.id);
  await inspect.click();
  await expect(panel).toContainText(authoredRecon.locations[before[0]].name,{timeout:20000});
  await panel.getByRole('button',{name:'Move to bottom'}).click();
  await expect(panel).toBeHidden({timeout:20000});
  await expect.poll(()=>{
   const current=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   return {board:Object.values(current.tiles).map(tile=>tile.id),order:current.pool.map(tile=>tile.id),actions:current.actions,tome:current.inventory.Aldric.some(row=>row.id==='LT145')};
  }).toEqual({board:['L000','L001'],order:[...before.slice(1),before[0]],actions:2,tome:true});
  expect(dialogs.filter(text=>text.includes('Tome of Forgotten Lore'))).toEqual([]);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Masterworks Explorer’s Compass uses the room’s replacement and normal placement controls',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWCOMPASS${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage(),dialogs=[];
  a.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.inventory.Aldric.push({id:'LT136',key:'loot:LT136',kind:'loot',qty:1});
   g.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-for-compass',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.locator('#explore').click();
  const panel=a.locator('#locDraw'),button=panel.getByRole('button',{name:/Explorer’s Compass/});
  await expect(button).toBeVisible({timeout:20000});
  await expect(panel.locator('#locName')).toContainText('L002');
  await expect(b.getByRole('button',{name:/Explorer’s Compass/})).toHaveCount(0);
  await button.click();
  await expect(panel.locator('#locName')).toContainText('L001',{timeout:20000});
  await expect(button).toHaveCount(0);
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect.poll(()=>{
   const game=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   return {board:Object.values(game.tiles).map(tile=>tile.id),discard:game.explorationDiscard3304?.map(tile=>tile.id),actions:game.actions,compass:game.inventory.Aldric.some(row=>row.id==='LT136')};
  },{timeout:20000}).toEqual({board:['L000','L001'],discard:['L002'],actions:2,compass:true});
  expect(dialogs.filter(value=>value.includes("Explorer's Compass"))).toEqual([]);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Battlefield Assessment’s Reveal choice uses the marked room draw and places that exact Location',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWASSESS${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();
  a.on('dialog',dialog=>dialog.type()==='prompt'&&dialog.message().includes('Battlefield Assessment')?dialog.accept('2'):dialog.dismiss());
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   const card=[...g.heroHand,...g.heroDeck].find(card=>card.id==='H001-017');
   g.heroHand=[{...card,uid:'assessment-browser'}];g.heroDeck=g.heroDeck.filter(copy=>copy.id!=='H001-017');
   g.inventory.Aldric.push({kind:'loot',id:'LT136',key:'loot:LT136',qty:1},{kind:'loot',id:'LT145',key:'loot:LT145',qty:1});
   g.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-assessment',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.locator('#hand').getByRole('button',{name:/Battlefield Assessment/}).click();
  const panel=a.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L002',{timeout:20000});
  await expect(panel.getByRole('button',{name:/Explorer’s Compass/})).toHaveCount(0);
  await expect(b.locator('#locDraw')).toBeHidden();
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect(panel).toBeHidden({timeout:20000});
  await expect.poll(()=>{
   const game=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   return {revealed:Object.values(game.tiles).find(tile=>tile.id==='L002')?.revealResolved,cards:game.heroDiscard.map(card=>card.uid),actions:game.actions,position:game.hero};
  },{timeout:20000}).toEqual({revealed:true,cards:['assessment-browser'],actions:2,position:{x:0,y:0}});
  await expect(a.getByRole('button',{name:'Inspect top Location'})).toHaveCount(0);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Rowan Scout Ahead privately reveals the verified connected Location on the final Action',async({browser})=>{
 test.setTimeout(120000);
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWROWAN${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();
  a.on('dialog',dialog=>dialog.dismiss());
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Rowan','Lyra']);g.campaign.masterworksDowntime1061=true;
   const rowan=runtimeHeroState('Rowan'),card=[...rowan.hand,...rowan.deck].find(card=>card.id==='H005-013');
   rowan.hand=[{...card,uid:'rowan-scout-browser'}];rowan.deck=rowan.deck.filter(copy=>copy.id!=='H005-013');rowan.discard=[];
   g.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Rowan');await join(b,code,'Lyra');
  await a.evaluate(()=>ascRoomTurn33618.claim());
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await a.evaluate(()=>ascRoomTurn33618.adjust(-2));
  await expect.poll(()=>a.evaluate(()=>heroActionCount('Rowan'))).toBe(1);
  await a.locator('#runtimeHeroHand').getByRole('button',{name:/Scout Ahead/}).click();
  const panel=a.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L002',{timeout:20000});
  await expect(b.locator('#locDraw')).toBeHidden();
  expect(await b.evaluate(()=>ascendance3305().pending.Rowan)).toBeUndefined();
  const pending=JSON.parse(fs.readFileSync(file,'utf8')).state.explorationAuthority3305.pendingByHero.Rowan;
  expect(pending).toMatchObject({tile:{id:'L002'},cardReveal1061:{cardId:'H005-013',cardUid:'rowan-scout-browser'}});
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await panel.getByRole('button',{name:'Skip Trailblazer'}).click({timeout:20000});
  await expect(panel).toBeHidden({timeout:20000});
  await expect.poll(()=>{
   const state=JSON.parse(fs.readFileSync(file,'utf8')).state,game=state.game,rowan=game.heroRuntimeStates.Rowan;
   return {revealed:Object.values(game.tiles).some(tile=>tile.id==='L002'&&tile.revealResolved),
    actions:rowan.actions,cards:rowan.discard.map(card=>card.uid),position:{x:rowan.x,y:rowan.y},
    pending:state.explorationAuthority3305.pendingByHero.Rowan};
  },{timeout:20000}).toEqual({revealed:true,actions:0,cards:['rowan-scout-browser'],position:{x:0,y:0},pending:undefined});
  await expect.poll(()=>b.evaluate(()=>Object.values(g.tiles).some(tile=>tile.id==='L002'&&tile.revealResolved))).toBe(true);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

for(const {quest,deck,choice,field} of [
 {quest:'Q002',deck:'search',choice:'1',field:'searchDeck'},
 {quest:'Q003',deck:'location',choice:'2',field:'pool'},
])test(`${quest} Decipher quotes three ${deck} cards privately and reorders them for 2 Lore`,async({browser})=>{
 test.setTimeout(120000);
 const server=await isolatedServer(),owner=await browser.newContext(),ally=await browser.newContext();
 const code=`MWDECIPHER${quest}${Date.now()}`;
 try{
  const a=await owner.newPage(),b=await ally.newPage(),dialogs=[],received=new Map([[a,[]],[b,[]]]);
  for(const page of received.keys()){
   page.on('websocket',socket=>socket.on('framereceived',({payload})=>received.get(page).push(JSON.parse(String(payload)))));
  }
  a.on('dialog',dialog=>{
   dialogs.push(dialog.message());
   if(dialog.message().startsWith('Decipher which stack?'))return dialog.accept(choice);
   if(dialog.message().startsWith('Return cards in order'))return dialog.accept('3,1,2');
   return dialog.dismiss();
  });
  b.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([load(a,server),load(b,server)]);
  const save=await a.evaluate(quest=>{
   init(quest,['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;g.partyLore1058=6;
   g.searchDeck=['SD004','SD021','SD044','SD049'].map(id=>structuredClone(SEARCH.find(card=>card.id===id)));
   g.lootDeck=['LT001','LT031','LT002','LT032'];
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  },quest);
  const file=path.join(server.dir,code+'.json'),persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>ascRoomTurn33618.claim());
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const before=persisted(), control=page=>page.getByRole('button',{name:'Decipher · 2 Lore',exact:true});
  const idMap=cards=>cards.map(card=>card.id);
  const reply=(page,id)=>received.get(page).find(packet=>packet.data?.id===id&&packet.type.startsWith('PARTY_LORE_'));
  const command=async (page,args)=>{
   await page.evaluate(args=>mpSend('PARTY_LORE_COMMAND',{round:g.round,scope:ascPartyResources1058.scope(g),use:'DECIPHER',...args}),args);
   await expect.poll(()=>reply(page,args.id)).toBeDefined();
   return reply(page,args.id);
  };
  await expect(control(a)).toBeEnabled();
  await expect(control(b)).toBeDisabled();
  expect(before[field].length).toBeGreaterThan(3);
  expect(await command(a,{id:'decipher-loot',hero:'Aldric',op:'PEEK',deck:'loot'})).toMatchObject({type:'PARTY_LORE_REJECTED'});
  expect(await command(b,{id:'decipher-inactive',hero:'Lyra',op:'PEEK',deck})).toMatchObject({type:'PARTY_LORE_REJECTED'});
  expect(await command(b,{id:'decipher-impersonated',hero:'Aldric',op:'PEEK',deck})).toMatchObject({type:'PARTY_LORE_REJECTED'});
  expect(persisted()).toEqual(before);

  await control(a).click();
  const peek=()=>received.get(a).find(packet=>packet.type==='PARTY_LORE_ACK'&&packet.data?.pending);
  await expect.poll(()=>peek()?.data.cards.map(card=>card.id)).toEqual(idMap(before[field].slice(0,3)));
  await expect.poll(()=>persisted().partyLore1058).toBe(4);
  await expect(control(a)).toBeDisabled();
  await expect.poll(()=>b.evaluate(()=>g.partyLore1058)).toBe(4);
  expect(received.get(b).some(packet=>packet.type==='PARTY_LORE_ACK')).toBe(false);
  expect(received.get(b).some(packet=>JSON.stringify(packet).includes(peek().data.token))).toBe(false);
  expect(dialogs.filter(title=>title.startsWith('Return cards in order'))).toHaveLength(1);
  const after=persisted(),other=field==='pool'?'searchDeck':'pool';
  expect(idMap(after[field])).toEqual(idMap([before[field][2],before[field][0],before[field][1],...before[field].slice(3)]));
  expect(after[other]).toEqual(before[other]);
  expect(after.lootDeck).toEqual(before.lootDeck);
  expect(after.lootDiscard).toEqual(before.lootDiscard);
  expect(after.roomAuthority3300.actions).toEqual(before.roomAuthority3300.actions);
  expect(after.tiles).toEqual(before.tiles);
  expect(await command(a,{id:'decipher-retry',hero:'Aldric',op:'PEEK',deck:deck==='search'?'location':'search'})).toMatchObject({
   type:'PARTY_LORE_REJECTED',data:{reason:'This Lore use is already spent for this Quest.'},
  });
  expect(persisted()).toEqual(after);
 }finally{await owner.close();await ally.close();await server.close()}
});

test('Improved Trailblazer restores the same two private Locations after Rowan reconnects',async({browser})=>{
 test.setTimeout(120000);
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWTRAILBLAZER${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();
  a.on('dialog',dialog=>dialog.dismiss());
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Rowan','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.xp.Rowan=HERO_LEVEL_XP[2];g.levels.Rowan=3;
   g.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  const room=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  await join(a,code,'Rowan');await join(b,code,'Lyra');
  await a.evaluate(()=>ascRoomTurn33618.claim());
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await a.locator('#explore').click();
  const panel=a.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L002',{timeout:20000});
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect(panel.locator('#locName')).toHaveText('Improved Trailblazer',{timeout:20000});
  await expect(b.locator('#locDraw')).toBeHidden();
  const order=room().pool;
  await panel.getByRole('button',{name:'Inspect with Trailblazer'}).click();
  await expect(panel.locator('#placeInfo')).toContainText(order[0].name);
  await expect(panel.locator('#placeInfo')).toContainText(order[1].name);
  await expect(b.locator('#locDraw')).toBeHidden();
  const inspected=room(),activation=inspected.roomAuthority3300.startSeqByHero.Rowan;
  const token=inspected.rowanTrailblazer1061.token;
  await a.close();
  const restored=await contextA.newPage();await load(restored,server);await join(restored,code,'Rowan');
  const restoredPanel=restored.locator('#locDraw');
  await expect(restoredPanel.locator('#locName')).toHaveText('Improved Trailblazer',{timeout:20000});
  await expect(restoredPanel.locator('#placeInfo')).toContainText(order[0].name);
  await expect(restoredPanel.locator('#placeInfo')).toContainText(order[1].name);
  expect(room().rowanTrailblazer1061.token).toBe(token);
  await expect(b.locator('#locDraw')).toBeHidden();
  await restoredPanel.getByRole('button',{name:`Keep ${order[1].name} on top`,exact:true}).click();
  await expect(restoredPanel).toBeHidden({timeout:20000});
  expect(room().pool.map(tile=>tile.id)).toEqual([...order.slice(1).map(tile=>tile.id),order[0].id]);
  expect(room().heroRuntimeStates.Rowan.actions).toBe(2);
  expect(room().roomAuthority3300.startSeqByHero.Rowan).toBe(activation);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Fallen Watchtower Commanding View shows face-down choices and returns one Location unrevealed',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWVIEW${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage(),dialogs=[];
  a.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.tiles['1,0']=structuredClone(g.pool.find(tile=>tile.id==='L003'));g.tiles['1,0'].visited=true;g.hero={x:1,y:0};
   g.pool=['L017','L002','L001','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-for-watchtower',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.locator('#explore').click();
  const panel=a.locator('#locDraw');await expect(panel.locator('#locName')).toContainText('L017',{timeout:20000});
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect(panel.locator('#locName')).toHaveText('Commanding View',{timeout:20000});
  const before=JSON.parse(fs.readFileSync(file,'utf8')).state.game.pool;
  expect(await panel.locator('#placements button').allTextContents()).toEqual([...before.map((_,i)=>`Inspect Location ${i+1}`),'Skip']);
  await expect(b.getByRole('button',{name:'Inspect Location 2'})).toHaveCount(0);
  await panel.getByRole('button',{name:'Inspect Location 2'}).click();
  await expect(panel.locator('#placeInfo')).toContainText(`${before[1].id} — ${before[1].name}`,{timeout:20000});
  await expect(panel.getByRole('button',{name:/Inspect Location/})).toHaveCount(0);
  await panel.getByRole('button',{name:'Return unrevealed'}).click();
  await expect(panel).toBeHidden({timeout:20000});
  const after=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(after.pool).toEqual(before);
  expect(after.actions).toBe(2);
  expect(dialogs.filter(text=>text.includes('Commanding View'))).toEqual([]);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

for(const severity of [2,3]){
 test(`Rootwarden Patrol severity ${severity} privately shows its printed Location inspection in the room`,async({browser})=>{
  test.slow();
  const server=await isolatedServer(),owner=await browser.newContext(),peer=await browser.newContext();
  const code=`MWROOTWARDEN${severity}${Date.now()}`;
  try{
   const a=await owner.newPage(),b=await peer.newPage(),ownerDialogs=[],peerDialogs=[];
   a.on('dialog',dialog=>{ownerDialogs.push(dialog.message());return dialog.dismiss()});
   b.on('dialog',dialog=>{peerDialogs.push(dialog.message());return dialog.dismiss()});
   await load(a,server);await load(b,server);
   const save=await a.evaluate(severity=>{
    init('Q037',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
    g.campaign.currentQuest='Q037';g.campaign.activeEvent='WE013';g.campaign.downtime=false;g.campaign.questStatus.Q037='Available';
    g.tiles={'0,0':{...structuredClone(LOCS.find(tile=>tile.id==='L125')),enemies:[],visited:true}};
    g.hero={x:0,y:0};
    g.pool=['L126','L127','L129','L132'].map(id=>structuredClone(LOCS.find(tile=>tile.id===id)));
    g.encDeck=[{...ascEncounterDeckRules33624.catalog(g).find(card=>card.id==='EN067'),fixedSeverity:severity}];
    lobbyClose();render();
    const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
   },severity);
   const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
   await join(a,code,'Aldric');await join(b,code,'Lyra');
   await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-rootwarden',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
   await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await a.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
   await expect(a.locator('#encName')).toHaveText('Rootwarden Patrol');
   await a.locator('#resolveEnc').click();
   await expect(a.locator('#encPanel')).toBeHidden();
   const expected='Rootwarden Patrol\n'+save.game.pool.slice(0,severity).map(tile=>tile.name).join('\n');
   await expect.poll(()=>ownerDialogs).toContain(expected);
   expect(peerDialogs).toEqual([]);
   const stored=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(stored.pool).toEqual(save.game.pool);
   expect(stored.encDiscard.map(card=>card.id)).toContain('EN067');
   expect((stored.adventureLog||[]).some(message=>String(message).includes(save.game.pool[0].name))).toBe(false);
  }finally{await owner.close();await peer.close();await server.close()}
 });
}

test('A marked room refreshes stale placements and uses only its authoritative Explore commands',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext(),sent=[];
 const code=`MWROOMDRAW${Date.now()}`;
 try{
  const page=await context.newPage();page.on('dialog',dialog=>dialog.dismiss());
  page.on('websocket',socket=>socket.on('framesent',event=>sent.push(JSON.parse(event.payload.toString()))));
  await load(page,server);
  const save=await page.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.pool=['L001','L002','L003','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(page,code,'Aldric');
  await page.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-authoritative-placement',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const previous=sent.length;
  await page.evaluate(()=>{
   pLoc=structuredClone(LOCS.find(tile=>tile.id==='L036'));
   return place(legal(pLoc,activePos())[0]);
  });
  await expect.poll(()=>sent.slice(previous).some(packet=>packet.type==='REQUEST_EXPLORATION_STATE')).toBe(true);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.pool.map(tile=>tile.id)).toEqual(['L001','L002','L003','L036','L043']);
  await page.locator('#explore').click();
  const panel=page.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L001');
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect(panel).toBeHidden();
  await expect.poll(()=>sent.filter(packet=>packet.type==='EXPLORATION_COMMAND').map(packet=>packet.data.op)).toContain('REVEAL_RESOLVE');
  expect(sent.filter(packet=>packet.type==='EXPLORATION_COMMAND').map(packet=>packet.data.op)).toEqual(['EXPLORE_DRAW','EXPLORE_PLACE','REVEAL_RESOLVE']);
  expect(await page.evaluate(()=>g.actions)).toBe(2);
 }finally{await context.close();await server.close()}
});

test('Old Ranger Signal opens a private free Reveal and awards both printed Goblin Encampment draws',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWRANGER${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();
  a.on('dialog',dialog=>dialog.dismiss());
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q002',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.tiles['1,0']=structuredClone(g.pool.find(tile=>tile.id==='L003'));g.tiles['1,0'].visited=true;g.hero={x:1,y:0};
   g.pool=['L013','L010','L001','L047'].map(id=>g.pool.find(tile=>tile.id===id));
   g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD021'))];
   g.lootDeck=['LT001','LT123','LT001'];g.inventory.Aldric=[];
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-ranger-signal',op:'CLAIM_TURN',hero:'Aldric',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await a.locator('#search').click();
  await expect(a.locator('#searchName')).toHaveText('Old Ranger Signal');
  await a.locator('#resolveSearch').click();
  await expect(a.locator('#searchDraw')).toBeHidden();
  const panel=a.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L010',{timeout:20000});
  await expect(panel.locator('#placeInfo')).toContainText('Old Ranger Signal · Free Reveal');
  await expect(b.locator('#locDraw')).toBeHidden();
  expect(await b.evaluate(()=>ascendance3305().pending.Aldric)).toMatchObject({kind:'explore',hero:'Aldric'});
  expect(await b.evaluate(()=>ascendance3305().pending.Aldric.tile)).toBeUndefined();
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect(panel).toBeHidden({timeout:20000});
  const verify=page=>page.evaluate(()=>({
   placed:Object.values(g.tiles).some(tile=>tile.id==='L010'&&tile.revealResolved),actions:g.actions,
   loot:g.inventory.Aldric.find(row=>row.id==='LT001')?.qty,deck:g.lootDeck,position:g.hero,
   searchCount:g.tiles['1,0'].searchCount,pool:g.pool,remaining:g.locationPoolView1061?.remaining,
  }));
  const expected={placed:true,actions:2,loot:2,deck:['LT123'],position:{x:1,y:0},searchCount:1,pool:[],remaining:3};
  await expect.poll(()=>verify(a),{timeout:20000}).toEqual(expected);
  await expect.poll(()=>verify(b),{timeout:20000}).toEqual(expected);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.pool.map(tile=>tile.id).sort()).toEqual(['L001','L013','L047']);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

test('Solo Old Ranger Signal does not award Loot for the Goblin Camp being searched',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();page.on('dialog',dialog=>dialog.dismiss());await load(page,server);
  await page.evaluate(()=>{
   init('Q002',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;
   g.tiles['1,0']=structuredClone(g.pool.find(tile=>tile.id==='L010'));g.tiles['1,0'].visited=true;g.hero={x:1,y:0};
   g.pool=['L013','L001','L047'].map(id=>g.pool.find(tile=>tile.id===id));
   g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD021'))];
   g.lootDeck=['LT001'];g.inventory.Aldric=[];
   lobbyClose();render();
  });
  await page.locator('#search').click();
  await expect(page.locator('#searchName')).toHaveText('Old Ranger Signal');
  await page.locator('#resolveSearch').click();
  const panel=page.locator('#locDraw');
  await expect(panel.locator('#locName')).toContainText('L001');
  await panel.getByRole('button',{name:/^Place /}).first().click();
  await expect(panel).toBeHidden();
  expect(await page.evaluate(()=>({
   placed:Object.values(g.tiles).some(tile=>tile.id==='L001'&&tile.revealResolved),actions:g.actions,
   loot:g.inventory.Aldric,deck:g.lootDeck,position:g.hero,
   searchCount:g.tiles['1,0'].searchCount,pool:g.pool.map(tile=>tile.id).sort(),
  }))).toEqual({placed:true,actions:2,loot:[],deck:['LT001'],position:{x:1,y:0},searchCount:1,pool:['L013','L047']});
 }finally{await context.close();await server.close()}
});

test('Lyra’s Stealth cards use the room hand, Encounter order and a second Case the Area placement',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWLYRA${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();
  a.on('dialog',dialog=>dialog.type()==='prompt'&&/^(Scout Ahead|Case the Area) — choose:/.test(dialog.message())?dialog.accept('3'):dialog.dismiss());
  await load(a,server);await load(b,server);
  const save=await a.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);g.campaign.masterworksDowntime1061=true;Object.assign(g.lyra,{x:0,y:0,stealth:true});
   const actual=[...g.lyraHand,...g.lyraDeck];
   g.lyraHand=['H002-012','H002-019'].map((id,i)=>({...actual.find(card=>card.id===id),uid:`special-${i+1}`}));
   g.lyraDeck=['H002-001','H002-002','H002-003','H002-004','H002-005','H002-006'].map((id,i)=>({...actual.find(card=>card.id===id),uid:`deal-${i+1}`}));
   g.pool=['L005','L001','L002','L009','L003','L017','L036','L043'].map(id=>g.pool.find(tile=>tile.id===id));
   g.encDeck=Array.from({length:4},(_,i)=>({id:`EN00${i+1}`,name:`Encounter ${i+1}`}));
   lobbyClose();render();
   const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
  });
  const file=path.join(server.dir,code+'.json');fs.writeFileSync(file,JSON.stringify({room:code,state:save}));
  await join(a,code,'Lyra');await join(b,code,'Aldric');
  await a.evaluate(()=>mpSend('TURN_COMMAND',{id:'claim-lyra-cards',op:'CLAIM_TURN',hero:'Lyra',round:g.round}));
  await a.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  const choice=a.locator('#locDraw'),placement=choice.getByRole('button',{name:/^Place /}).first();
  await a.locator('#lyraHand').getByRole('button',{name:/Scout Ahead/}).first().click();
  await expect(choice.locator('#placeInfo')).toContainText('Choose a Hero card to discard.',{timeout:20000});
  await expect(b.getByRole('button',{name:/^Discard /})).toHaveCount(0);
  await choice.getByRole('button',{name:/^Discard (?!Case the Area)/}).first().click();
  await expect(choice.locator('#locName')).toContainText('L001',{timeout:20000});await placement.click();
  await expect(choice).toBeHidden({timeout:20000});
  await a.locator('#lyraHand').getByRole('button',{name:/Case the Area/}).first().click();
  await expect(choice.getByRole('button',{name:'Next: Encounter 3'})).toBeVisible({timeout:20000});
  for(const number of [3,1,2])await choice.getByRole('button',{name:`Next: Encounter ${number}`}).click();
  await choice.getByRole('button',{name:'Return Encounters'}).click();
  await expect(placement).toBeVisible({timeout:20000});await placement.click();
  await expect(choice.getByRole('button',{name:'Reveal another Location'})).toBeVisible({timeout:20000});
  await choice.getByRole('button',{name:'Reveal another Location'}).click();
  await expect(placement).toBeVisible({timeout:20000});await placement.click();
  await expect(choice).toBeHidden({timeout:20000});
  await expect.poll(()=>{
   const g=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   return {tiles:Object.keys(g.tiles).length,actions:g.lyra.actions,retired:g.lyraDiscard.filter(card=>card.uid.startsWith('special')).map(card=>card.uid),encounters:g.encDeck.map(card=>card.id)};
  },{timeout:20000}).toEqual({tiles:4,actions:1,retired:['special-1','special-2'],encounters:['EN003','EN001','EN002','EN004']});
 }finally{await contextA.close();await contextB.close();await server.close()}
});
