const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
async function isolated(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-merchant-terrain-33627-'));
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of[child.stdout,child.stderr])s.on('data',v=>log=(log+v).slice(-20000));
 const url=`http://127.0.0.1:${port}/`;const close=async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})};
 try{await expect.poll(async()=>{try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return{url,dir,close,log:()=>log}}catch(e){await close();throw e}
}
async function open(page,server){page.on('dialog',d=>d.type()==='prompt'?d.accept('1'):d.dismiss());await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascEncounterDeck33624&&window.ascRoomTurn33618&&window.ascMerchantTerrain33627&&window.ascEncounterEffectsRuntime1070?.ready());await page.evaluate(()=>{window.effect33627Packets=[];const old=mpHandleMessage;mpHandleMessage=function(m){effect33627Packets.push(m);return old.apply(this,arguments)}})}
async function fixture(page,server,room,{hero='Aldric',merchant=true,settlement=false,charm=false,aftermath=false,encounterCard='EN011',searchCard=null,actions=3,lostStock=null,lostStockEvent=null,guardedTrade=null,travelingTrade=null,downtimeSettlementStock=false,adventureCaravanStock=false,runicInkSale=false}={}){
 const snapshot=await page.evaluate(({hero,merchant,settlement,charm,aftermath,encounterCard,searchCard,actions,lostStock,lostStockEvent,guardedTrade,travelingTrade,downtimeSettlementStock,adventureCaravanStock,runicInkSale})=>{
  const quest=guardedTrade?'Q007':travelingTrade?'Q001':(downtimeSettlementStock||runicInkSale)?'Q003':lostStockEvent==='WE002'?'Q004':'Q002';
  init(quest,guardedTrade?.solo||travelingTrade&&!travelingTrade.hosted?[hero]:[hero,'Rowan']);lobbySetMultiplayerControls('local','LOCAL33627',hero);lobbyClose();if(aftermath)resolveQuestAttempt('Completed');
  if(lostStockEvent)Object.assign(g.campaign,{activeEvent:lostStockEvent,questStatus:{[quest]:'Available'}});
  for(const t of Object.values(g.tiles))t.enemies=[];
  const base={name:'Audit Road',terrain:'Road',type:'Road',traits:settlement?['Settlement']:['Outdoor','Road'],can:['Road','Forest'],edges:{N:1,E:1,S:1,W:1},enemies:[],visited:true,reveal:'None.',ongoing:'None.',special:'None.',searchLimit:2,searchCount:0,enc:false};
  g.tiles={'0,0':{...structuredClone(base),id:'L001'},'1,0':{...structuredClone(base),id:'L002',name:'Audit Difficult Terrain',traits:['Outdoor','Difficult Terrain']},'2,0':{...structuredClone(base),id:'L003'}};
  g.round=10;g.phase='Hero Phase';g.activeHero=hero;g.turnHero=hero;g.gold=100;g.reputation=0;g.activeMerchant=null;g.pendingMerchant320=null;
  for(const h of partyHeroes()){const st=searchHeroState(h);st.actions=h===hero?actions:0;st.hp=heroMaxHp(h);st.difficultPrepared=false;st.travelersCharmUsed=false;if(h==='Aldric')g.hero={x:0,y:0};else{st.x=0;st.y=0}g.equipped[h].Accessory=charm&&h===hero?['EQ098']:[];g.inventory[h]=[]}
  if(downtimeSettlementStock){
   if(g.equipmentDecks.Common.filter(id=>id==='EQ143').length!==1)throw Error('Expected one physical Common Duelist’s Token.');
   Object.assign(g.tiles['0,0'],{id:'L000',name:'Stonebrook',terrain:'Village',type:'Village',traits:['Settlement']});
   resolveQuestAttempt('Retreated');
   if(!g.campaign.downtime||g.campaign.activeEvent!=='WE001')throw Error('Expected Stonebrook between Quests during Goblin Raids.');
   g.equipmentDecks={Common:['EQ143']};
   g.lootDeck=[];
  }
  if(runicInkSale){
   Object.assign(g.tiles['0,0'],{id:'L000',name:'Stonebrook',terrain:'Village',type:'Village',traits:['Settlement']});
   resolveQuestAttempt('Retreated');
   if(!g.campaign.downtime)throw Error('Expected an active Stonebrook Downtime.');
   for(const _ of [1,2]){
    const index=g.lootDeck.indexOf('LT069');
    if(index<0)throw Error('Expected both actual stocked Runic Ink cards.');
    g.lootDeck.splice(index,1);
    addInventoryItem(hero,'LT069','loot',1);
   }
   render();
  }
  if(adventureCaravanStock){
   const caravan=LOCS.find(tile=>tile.id==='L047');
   if(!caravan||g.equipmentDecks.Uncommon.filter(id=>id==='EQ015').length!==1)
    throw Error('Expected the authored Merchant Caravan and one physical Steel Battle Axe.');
   g.tiles['0,0']={...structuredClone(caravan),visited:true,revealed:true,revealResolved:true,enemies:[]};
   g.equipmentDecks={Common:['EQ014'],Uncommon:['EQ015','EQ004'],Rare:['EQ016']};
   g.lootDeck=['LT001'];
   g.gold=300;
  }
  if(lostStock){
   const origin=LOCS.find(tile=>tile.id==='L001');
   if(!origin||lostStock.loot.some(id=>!g.lootDeck.includes(id))||lostStock.equipment.some(id=>!g.equipmentDecks.Common.includes(id)))throw new Error('Expected the authored Forest Path and available merchant cards.');
   g.tiles['0,0']={...origin,visited:true,revealed:true,revealResolved:true,searchCount:0,enemies:[]};
   g.lootDeck=lostStock.loot;
   g.equipmentDecks={Common:lostStock.equipment};
  }
  if(guardedTrade){
   const location=LOCS.find(tile=>tile.id==='L047');
   if(!location)throw new Error('The authored Q007 Merchant Caravan is unavailable.');
   g.tiles['0,0']={...structuredClone(location),revealed:true,revealResolved:true,visited:true,enemies:[]};
   g.equipmentDecks={Common:['EQ097','EQ001'],Uncommon:['EQ004'],Rare:['EQ005']};
   g.equipped[hero].Weapon='EQ020';
   g.gold=1000;
  }
  if(merchant){g.encDeck=[structuredClone(ENCS.find(c=>c.id===encounterCard))];g.encDiscard=[]}
  if(guardedTrade)g.encDeck[0].fixedSeverity=guardedTrade.severity;
  if(searchCard){
   const copy=structuredClone(SEARCH.find(c=>c.id===searchCard));
   if(searchCard==='SD080')copy.uid='lost-merchant-search-copy';
   g.searchDeck=[copy];
  }
  if(travelingTrade){
   const tileId=travelingTrade.severity===7?'L000':'L047';
   const site=tileId==='L000'?{...g.tiles['0,0'],id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement'],type:'Village'}:LOCS.find(tile=>tile.id===tileId);
   if(!site)throw new Error('Expected the authored merchant Location.');
   g.tiles['0,0']={...structuredClone(site),visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1};
   g.gold=1200;
   g.lootDeck=['LT001',{id:'LT001',qty:1,sealed:true},'LT003'];
   g.equipmentDecks={Common:['EQ001','EQ097'],Uncommon:['EQ004'],Rare:['EQ005'],Epic:['EQ011']};
   g.encDeck=[{...structuredClone(ENCS.find(card=>card.id==='EN029')),fixedSeverity:travelingTrade.severity}];
   g.searchDeck=[structuredClone(SEARCH.find(card=>card.id===(tileId==='L000'?'SD057':'SD061')))];
   if(travelingTrade.severity===4)g.inventory[hero]=[
    {id:'EQ010',key:'equipment:EQ010',kind:'equipment',qty:1},
    {id:'LT004',key:'loot:LT004',kind:'loot',qty:1},
   ];
   render();
  }
  const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  save.game.roomAuthority3300={version:'3.36.21',round:10,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Rowan:false},actions:{[hero]:actions,Rowan:0},startSeqByHero:{[hero]:1,Rowan:0},passed:{[hero]:false,Rowan:false},activationSeq:1,seq:4};
  save.explorationAuthority3305={version:'3.30.7',seq:6,pendingByHero:{}};return save;
 },{hero,merchant,settlement,charm,aftermath,encounterCard,searchCard,actions,lostStock,lostStockEvent,guardedTrade,travelingTrade,downtimeSettlementStock,adventureCaravanStock,runicInkSale});
 fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));return snapshot;
}
async function join(page,room,hero){await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpConnect()},{room,hero});await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1',null,{timeout:15000})}
async function canonical(page){const at=await page.evaluate(()=>{const n=effect33627Packets.length;mpSend('REQUEST_STATE',{});return n});await page.waitForFunction(n=>effect33627Packets.slice(n).some(m=>m.type==='ROOM_STATE'),at);return page.evaluate(n=>effect33627Packets.slice(n).find(m=>m.type==='ROOM_STATE').data.game,at)}
async function move(page,x){await page.evaluate(x=>{const h=controlledHero();if(h==='Aldric')window.move(x,0);else if(h==='Lyra')moveLyra(x,0);else if(h==='Seraphine')moveSeraphine(x,0);else runtimeHeroMove(x,0)},x)}
const qty=(game,hero,id)=>(game.inventory?.[hero]||[]).filter(r=>r.id===id).reduce((n,r)=>n+r.qty,0);
for(const mode of ['solo','multiplayer'])for(const settlement of [false,true])test(`Merchant 33627: ${mode} EN011 discounted Amulet purchase${settlement?' at Settlement':''} is carried and equipped`,async({browser},info)=>{
 test.setTimeout(45000);const server=await isolated(),contexts=[],pages=[],room=`MERCHANT33627${Date.now()}`;
 try{
  for(let i=0;i<(mode==='multiplayer'?2:1);i++){const context=await browser.newContext();contexts.push(context);const p=await context.newPage();pages.push(p);await open(p,server)}
  const actor=pages[0];await fixture(actor,server,room,{settlement});if(mode==='multiplayer'){await join(actor,room,'Aldric');await join(pages[1],room,'Rowan');await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric')}
  await actor.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Aldric',fixedSeverity:2}));await actor.waitForFunction(()=>pEnc?.card?.id==='EN011');await actor.locator('#resolveEnc').click();await actor.waitForFunction(()=>!pEnc);
  const before=await actor.evaluate(()=>({gold:g.gold,max:heroMaxHp('Aldric'),inventory:structuredClone(g.inventory.Aldric),merchant:structuredClone(g.activeMerchant)}));
  expect(before.merchant.discount).toBe(10);expect(before.inventory.some(r=>r.id==='EQ097')).toBe(false);
  await actor.evaluate(()=>openInventoryScreen('merchant'));await actor.locator('#merchantSearch3351').fill('EQ097');const item=actor.locator('#merchantList .invCard').filter({hasText:'EQ097'});await expect(item.getByRole('button',{name:'Buy 55',exact:true})).toBeVisible();await item.getByRole('button',{name:'Buy 55',exact:true}).click();
  await expect.poll(()=>actor.evaluate(()=>heroInventory('Aldric').filter(r=>r.id==='EQ097').reduce((n,r)=>n+r.qty,0))).toBe(1);expect(await actor.evaluate(()=>g.gold)).toBe(45);
  if(mode==='multiplayer'){const saved=await canonical(actor);expect(saved.gold).toBe(45);expect(qty(saved,'Aldric','EQ097')).toBe(1);for(const p of pages)await expect.poll(()=>p.evaluate(()=>g.gold)).toBe(45)}
  await actor.locator('#invTabInventory').click();await actor.locator('#inventoryList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Equip',exact:true}).click();await expect.poll(()=>actor.evaluate(()=>heroMaxHp('Aldric'))).toBe(before.max+2);
  if(mode==='multiplayer'){const saved=await canonical(actor);expect(saved.equipped.Aldric.Accessory).toContain('EQ097');expect(qty(saved,'Aldric','EQ097')).toBe(0);expect(saved.gold).toBe(45)}
  await info.attach('merchant-evidence',{body:JSON.stringify({mode,settlement,before,after:await actor.evaluate(()=>({gold:g.gold,max:heroMaxHp('Aldric'),inventory:g.inventory.Aldric,equipped:g.equipped.Aldric,merchant:g.activeMerchant}))}),contentType:'application/json'});
 }finally{for(const p of pages)if(!p.isClosed())await info.attach('merchant-debug',{body:JSON.stringify(await p.evaluate(()=>({state:g&&{gold:g.gold,inventory:g.inventory,equipped:g.equipped,activeMerchant:g.activeMerchant},events:effect33627Packets.slice(-8),debug:ascDebug3271.events.slice(-15)})).catch(e=>({error:e.message}))),contentType:'application/json'});await Promise.allSettled(contexts.map(c=>c.close()));await server.close()}
});
for(const hosted of [false,true])test(`Stonebrook Downtime EQ143 native ${hosted?'room':'solo'} buys the one 50 Gold Token and stays sold out after reload`,async({browser},info)=>{
 test.setTimeout(60000);
 const server=await isolated(),room='DOWNTIME-TOKEN'+Date.now(),wire=[];
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 if(peer)actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
  const packet=JSON.parse(String(payload));
  if(packet.type==='RESOURCE_COMMAND')wire.push(packet.data);
 }));
 const read=client=>client.evaluate(()=>{
  const rows=g.inventory.Aldric.filter(row=>row.id==='EQ143');
  return {gold:g.gold,actions:g.actions,stock:g.equipmentDecks.Common,held:rows.map(({id,qty})=>({id,qty})),
   downtime:g.campaign.downtime,event:g.campaign.activeEvent,outcome:g.campaign.lastQuestOutcome?.outcome};
 });
 const reconnect=async()=>{
  if(peer){await open(actor,server);await join(actor,room,'Aldric')}
  else{
   const save=await actor.evaluate(()=>buildSaveFile('Stonebrook between Quests'));
   await open(actor,server);
   await actor.evaluate(save=>{applyLoadedSave(save);lobbyClose()},save);
  }
 };
 const buyButton=async()=>{
  await actor.evaluate(()=>openInventoryScreen('merchant'));
  await expect(actor.locator('#merchantStatus')).toContainText('Settlement Shop: Stonebrook');
  await actor.locator('#merchantSearch3351').fill('EQ143');
  return actor.locator('#merchantList .invCard').filter({hasText:'EQ143'}).getByRole('button',{name:'Buy 50',exact:true});
 };
 try{
  for(const page of [actor,...(peer?[peer]:[])])await open(page,server);
  await fixture(actor,server,room,{merchant:false,downtimeSettlementStock:true});
  if(peer){await join(actor,room,'Aldric');await join(peer,room,'Rowan')}
  const opening=await read(actor);
  expect(opening).toMatchObject({gold:100,stock:['EQ143'],held:[],downtime:true,event:'WE001',outcome:'Retreated'});
  expect(await actor.evaluate(()=>({lucienInParty:partyHeroes().includes('Lucien'),lucienTemplate:g.equipped.Lucien.Accessory})))
   .toEqual({lucienInParty:false,lucienTemplate:['EQ143']});
  await expect(await buyButton()).toBeVisible();
  await reconnect();
  await expect.poll(()=>read(actor)).toEqual(opening);
  await (await buyButton()).click();
  const settled={...opening,gold:50,stock:[],held:[{id:'EQ143',qty:1}]};
  for(const page of [actor,...(peer?[peer]:[])])await expect.poll(()=>read(page)).toEqual(settled);
  if(peer){
   const purchase=wire.find(packet=>packet.resources?.inventory?.Aldric?.some(row=>row.id==='EQ143'));
   expect(purchase?.resources?.equipmentDecks?.Common).toEqual(['EQ143']);
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'),'utf8')).state.game;
   expect(saved.equipmentDecks.Common).toEqual([]);
   expect(qty(saved,'Aldric','EQ143')).toBe(1);
  }
  await reconnect();
  await expect(await buyButton()).toHaveCount(0);
  await expect(actor.locator('#merchantList')).toContainText('No merchant items match those filters.');
  const repeat=await actor.evaluate(()=>merchantBuyEquipment('Aldric','EQ143'));
  expect(repeat.error).toContain('no eligible copy');
  await expect.poll(()=>read(actor)).toEqual(settled);
  await info.attach('downtime-settlement-stock-rejoin',{body:JSON.stringify({opening,settled,repeat,wire}),contentType:'application/json'});
 }catch(error){
  await info.attach('downtime-settlement-stock-debug',{body:JSON.stringify(await actor.evaluate(()=>{
   const item='EQ143',R=window.ascDowntimeResourceRules33622;
   return {downtime:g?.campaign?.downtime,phase:g?.phase,party:g?.partyHeroes,away:g?.awayHeroes32534,
    shop:merchantAccess('Aldric'),stock:g?.equipmentDecks?.Common,
    equipped:Object.fromEntries(Object.entries(g?.equipped||{}).filter(([,slots])=>Object.values(slots||{}).flat().includes(item))),
    candidates:window.ascFirstVisit1061?.ordinaryRewardEquipment(g),plan:R?.buyPlan(g,'Aldric',equipmentById(item)),
    packets:effect33627Packets.slice(-5).map(m=>[m.type,m.data?.reason])};
  }).catch(failure=>({error:failure.message}))),contentType:'application/json'});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

for(const hosted of [false,true])test(`EQ015 Merchant Caravan native ${hosted?'room':'solo'} transfers one 140 Gold Axe and stays sold out after reload`,async({browser},info)=>{
 test.setTimeout(50000);
 const server=await isolated(),room='CARAVAN-AXE-'+Date.now(),wire=[];
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 if(peer)actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
  const packet=JSON.parse(String(payload));
  if(packet.type==='MECHANICS_COMMAND'&&packet.data.op==='MERCHANT_BUY')wire.push(packet.data);
 }));
 const read=client=>client.evaluate(()=>({
  gold:g.gold,actions:g.actions,stock:g.equipmentDecks.Uncommon,
  alder:g.inventory.Aldric.filter(row=>row.id==='EQ015').map(({id,qty})=>({id,qty})),
  rowan:g.inventory.Rowan.filter(row=>row.id==='EQ015').map(({id,qty})=>({id,qty})),
  active:(g.activeMerchant?.sourceCard??null),quest:g.campaign.currentQuest,
 }));
 const listing=actor.locator('#merchantList .invCard').filter({hasText:'EQ015'});
 const search=async text=>{
  await actor.evaluate(()=>openInventoryScreen('merchant'));
  await expect(actor.locator('#merchantStatus')).toContainText('Traveling Merchant: Merchant Caravan');
  await actor.locator('#merchantSearch3351').fill(text);
 };
 try{
  for(const page of [actor,...(peer?[peer]:[])])await open(page,server);
  await fixture(actor,server,room,{merchant:false,adventureCaravanStock:true});
  if(peer){await join(actor,room,'Aldric');await join(peer,room,'Rowan')}
  const opening={gold:300,actions:3,stock:['EQ015','EQ004'],alder:[],rowan:[],active:null,quest:'Q002'};
  await expect.poll(()=>read(actor)).toEqual(opening);
  await search('EQ017');
  await expect(actor.locator('#merchantList .invCard')).toHaveCount(0);
  await search('LT002');
  await expect(actor.locator('#merchantList .invCard')).toHaveCount(0);
  await search('EQ015');
  const buy=listing.getByRole('button',{name:'Buy 140',exact:true});
  await expect(buy).toBeVisible();
  await buy.click();
  const settled={...opening,gold:160,stock:['EQ004'],alder:[{id:'EQ015',qty:1}]};
  for(const page of [actor,...(peer?[peer]:[])])await expect.poll(()=>read(page)).toEqual(settled);
  await expect(listing).toHaveCount(0);
  if(peer){
   expect(wire).toHaveLength(1);
   expect(wire[0]).toMatchObject({itemId:'EQ015',kind:'equipment',quotedPrice:140});
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'),'utf8')).state.game;
   expect(saved.equipmentDecks.Uncommon).toEqual(settled.stock);
   expect(qty(saved,'Aldric','EQ015')).toBe(1);
   await open(actor,server);await join(actor,room,'Aldric');
  }else{
   const save=await actor.evaluate(()=>buildSaveFile('Merchant Caravan after purchase'));
   await open(actor,server);await actor.evaluate(file=>{applyLoadedSave(file);lobbyClose()},save);
  }
  await expect.poll(()=>read(actor)).toEqual(settled);
  await search('EQ015');
  await expect(listing).toHaveCount(0);
  await search('EQ004');
  await expect(actor.locator('#merchantList .invCard').filter({hasText:'EQ004'}).getByRole('button',{name:'Buy 125',exact:true})).toBeVisible();
  await info.attach('caravan-axe-stock',{body:JSON.stringify({opening,settled,wire}),contentType:'application/json'});
 }catch(error){
  await info.attach('caravan-axe-debug',{body:JSON.stringify(await actor.evaluate(()=>({
   state:{gold:g.gold,stock:g.equipmentDecks.Uncommon,items:g.inventory.Aldric,position:g.hero},
   shop:merchantAccess('Aldric'),offer:g.activeMerchant,packets:effect33627Packets.slice(-8).map(m=>[m.type,m.data?.reason]),
  })).catch(failure=>({error:failure.message}))),contentType:'application/json'});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

for(const hero of ['Aldric','Lyra','Seraphine','Garruk'])test(`Terrain 33627: ${hero}'s equipped Charm applies once when leaving Difficult Terrain`,async({browser},info)=>{
 const server=await isolated(),context=await browser.newContext(),page=await context.newPage();
 try{await open(page,server);await fixture(page,server,'TERRAIN33627'+Date.now(),{hero,merchant:false,charm:true});
  await move(page,1);expect(await page.evaluate(()=>heroPos(controlledHero()))).toEqual({x:1,y:0});expect(await page.evaluate(()=>heroActionCount(controlledHero()))).toBe(2);
  await move(page,2);expect(await page.evaluate(()=>heroPos(controlledHero()))).toEqual({x:2,y:0});expect(await page.evaluate(()=>heroActionCount(controlledHero()))).toBe(1);
  await page.evaluate(()=>{const h=controlledHero(),s=searchHeroState(h);if(h==='Aldric')g.hero={x:1,y:0};else{s.x=1;s.y=0}s.actions=2;s.difficultPrepared=false});await move(page,2);expect(await page.evaluate(()=>heroPos(controlledHero()))).toEqual({x:1,y:0});expect(await page.evaluate(()=>heroActionCount(controlledHero()))).toBe(1);await move(page,2);expect(await page.evaluate(()=>heroPos(controlledHero()))).toEqual({x:2,y:0});expect(await page.evaluate(()=>heroActionCount(controlledHero()))).toBe(0);
  await info.attach('terrain-evidence',{body:JSON.stringify(await page.evaluate(()=>({hero:controlledHero(),position:heroPos(controlledHero()),actions:heroActionCount(controlledHero()),equipped:g.equipped[controlledHero()]}))),contentType:'application/json'});
 }finally{await context.close();await server.close()}
});
test('Terrain 33627: unequipped Lyra pays the additional Move Action',async({browser})=>{
 const server=await isolated(),context=await browser.newContext(),page=await context.newPage();try{await open(page,server);await fixture(page,server,'UNEQUIP33627'+Date.now(),{hero:'Lyra',merchant:false,charm:false});await move(page,1);await move(page,2);expect(await page.evaluate(()=>heroPos('Lyra'))).toEqual({x:1,y:0});expect(await page.evaluate(()=>heroActionCount('Lyra'))).toBe(1)}finally{await context.close();await server.close()}
});

async function command33627(page,type,data={}){const id=data.id||`EFFECT33627-${Date.now()}-${Math.random()}`,at=await page.evaluate(({type,data,id})=>{const n=effect33627Packets.length;mpSend(type,{hero:mpRole,round:g.round,...data,id});return n},{type,data,id});await page.waitForFunction(({id,at})=>effect33627Packets.slice(at).some(m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type)),{id,at});return page.evaluate(({id,at})=>effect33627Packets.slice(at).find(m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type)),{id,at})}
for(const mode of ['solo','multiplayer'])test(`Merchant 33627: ${mode} post-Q002 offer commits the purchased Amulet and preserves its cost`,async({browser},info)=>{
 test.setTimeout(45000);const server=await isolated(),contexts=[],pages=[],room=`AFTERMATH33627${Date.now()}`,frames=[];
 try{
  for(let i=0;i<(mode==='multiplayer'?2:1);i++){const c=await browser.newContext();contexts.push(c);const p=await c.newPage();pages.push(p);p.on('websocket',ws=>ws.on('framesent',f=>{try{const m=JSON.parse(String(f.payload));if(m.type==='MECHANICS_COMMAND')frames.push(m)}catch(_){}}));await open(p,server)}
  const actor=pages[0];await fixture(actor,server,room,{aftermath:true});if(mode==='multiplayer'){await join(actor,room,'Aldric');await join(pages[1],room,'Rowan');await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric')}
  expect(await actor.evaluate(()=>({status:g.campaign.questStatus.Q002,aftermath:g.campaign.afterQuestExplore32920?.active,downtime:g.campaign.downtime}))).toEqual({status:'Completed',aftermath:true,downtime:false});
  await actor.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Aldric',fixedSeverity:2}));await actor.waitForFunction(()=>pEnc?.card?.id==='EN011');await actor.locator('#resolveEnc').click();await actor.waitForFunction(()=>!pEnc);await actor.evaluate(()=>openInventoryScreen('merchant'));await actor.locator('#merchantSearch3351').fill('EQ097');await actor.locator('#merchantList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Buy 55',exact:true}).click();
  try{await expect.poll(()=>actor.evaluate(()=>({gold:g.gold,count:heroInventory('Aldric').filter(r=>r.id==='EQ097').reduce((n,r)=>n+r.qty,0)}))).toEqual({gold:45,count:1});}
  catch(error){const state=await actor.evaluate(()=>({gold:g.gold,offer:g.activeMerchant,seq:ascendance3312().resourceSeq,turn:ascRoomTurn33618.state(),pending:ascMerchantTerrain33627.pending(),packets:effect33627Packets.filter(m=>/MECHANICS_COMMAND_(ACK|REJECTED)/.test(m.type)).slice(-6).map(m=>({type:m.type,id:m.data?.id,reason:m.data?.reason,code:m.data?.code})),log:g.adventureLog.slice(0,10)}));console.log('MERCHANT1069 '+JSON.stringify({frames,state}));throw error}
  if(mode==='multiplayer'){
   const first=await canonical(actor);expect(first.gold).toBe(45);expect(qty(first,'Aldric','EQ097')).toBe(1);expect(first.activeMerchant.discountUsed).toBe(true);expect(first.activeMerchant.closed).toBe(true);
   const sent=frames.find(m=>m.data.op==='MERCHANT_BUY');expect(sent).toBeTruthy();const replay=await command33627(actor,'MECHANICS_COMMAND',sent.data);expect(replay.type).toBe('MECHANICS_COMMAND_ACK');expect(replay.data.duplicate).toBe(true);const afterReplay=await canonical(actor);expect(afterReplay.gold).toBe(45);expect(qty(afterReplay,'Aldric','EQ097')).toBe(1);
   const stale=await command33627(actor,'MECHANICS_COMMAND',{...sent.data,id:undefined,itemId:'EQ098'});expect(stale.type).toBe('MECHANICS_COMMAND_REJECTED');const afterStale=await canonical(actor);expect(afterStale.gold).toBe(45);expect(qty(afterStale,'Aldric','EQ098')).toBe(0);
   for(const p of pages)await expect.poll(()=>p.evaluate(()=>({gold:g.gold,owned:(g.inventory.Aldric||[]).some(r=>r.id==='EQ097'),closed:g.activeMerchant.closed}))).toEqual({gold:45,owned:true,closed:true});
  }
  await actor.locator('#invTabInventory').click();await actor.locator('#inventoryList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Equip',exact:true}).click();await expect.poll(()=>actor.evaluate(()=>heroMaxHp('Aldric'))).toBe(14);
  const final=mode==='multiplayer'?await canonical(actor):await actor.evaluate(()=>g);await info.attach('post-Q002-purchase',{body:JSON.stringify({mode,frames,final:{gold:final.gold,inventory:final.inventory.Aldric,equipped:final.equipped.Aldric,maximumHealth:await actor.evaluate(()=>heroMaxHp('Aldric')),merchant:final.activeMerchant,quest:final.campaign.currentQuest,status:final.campaign.questStatus.Q002,aftermath:final.campaign.afterQuestExplore32920}}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(c=>c.close()));await server.close()}
});
test('Terrain 33627: a multiplayer Charm use survives canonical state and reconnect in the same Round',async({browser},info)=>{
 test.setTimeout(45000);const server=await isolated(),contexts=[await browser.newContext(),await browser.newContext()],pages=await Promise.all(contexts.map(c=>c.newPage())),room=`CHARMREJOIN33627${Date.now()}`;
 try{
  for(const p of pages)await open(p,server);const actor=pages[0];await fixture(actor,server,room,{merchant:false,charm:true});await join(actor,room,'Aldric');await join(pages[1],room,'Rowan');await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await move(actor,1);await expect.poll(()=>actor.evaluate(()=>heroActionCount('Aldric'))).toBe(2);await move(actor,2);await expect.poll(()=>actor.evaluate(()=>heroActionCount('Aldric'))).toBe(1);
  const used=await canonical(actor);expect(used.hero).toEqual({x:2,y:0});expect(used.travelersCharmRound).toBe(10);for(const p of pages)await expect.poll(()=>p.evaluate(()=>g.travelersCharmRound)).toBe(10);
  expect((await command33627(actor,'HERO_COMMAND',{changes:[{hero:'Aldric',to:{x:1,y:0}}]})).type).toBe('HERO_COMMAND_ACK');expect((await command33627(actor,'TURN_COMMAND',{op:'ADJUST_ACTIONS',delta:1})).type).toBe('TURN_COMMAND_ACK');
  await actor.evaluate(()=>mpSocket.close());await actor.waitForFunction(()=>!mpSocket||mpSocket.readyState===WebSocket.CLOSED);await join(actor,room,'Aldric');await actor.waitForFunction(()=>ascRoomTurn33618.state()?.phase==='Hero Phase');const resumed=await actor.evaluate(()=>({turn:ascRoomTurn33618.state(),stamp:g.travelersCharmRound,actions:heroActionCount('Aldric')}));await info.attach('charm-reconnect-resume',{body:JSON.stringify(resumed),contentType:'application/json'});expect(resumed.stamp).toBe(10);expect(resumed.actions).toBe(2);const reclaimed=await command33627(actor,'TURN_COMMAND',{op:'CLAIM_TURN'});expect(reclaimed.type).toBe('TURN_COMMAND_ACK');expect(reclaimed.data.heroTurnStarted).toBe(false);await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');expect(await actor.evaluate(()=>g.travelersCharmRound)).toBe(10);
  await move(actor,2);await expect.poll(()=>actor.evaluate(()=>({position:heroPos('Aldric'),actions:heroActionCount('Aldric'),stamp:g.travelersCharmRound,prepared:g.difficultPrepared}))).toEqual({position:{x:1,y:0},actions:1,stamp:10,prepared:true});
  const charged=await canonical(actor);expect(charged.hero).toEqual({x:1,y:0});expect(charged.actions).toBe(1);expect(charged.travelersCharmRound).toBe(10);expect(charged.difficultPrepared).toBe(true);await info.attach('charm-reconnect',{body:JSON.stringify({used:{round:used.round,position:used.hero,actions:used.actions,stamp:used.travelersCharmRound},charged:{round:charged.round,position:charged.hero,actions:charged.actions,stamp:charged.travelersCharmRound,prepared:charged.difficultPrepared}}),contentType:'application/json'});
 }finally{const debug=await Promise.race([Promise.all(pages.map(p=>p.evaluate(()=>({turn:window.ascRoomTurn33618?.state?.(),connected:typeof mpSocket!=='undefined'&&mpSocket?.readyState,stamp:g?.travelersCharmRound,actions:g?.actions,position:g?.hero,packets:effect33627Packets.slice(-12).map(m=>({type:m.type,data:m.data?.reason||m.data?.id||m.data?.turnHero||null})),events:window.ascDebug3271?.events?.slice(-12)})).catch(e=>({error:e.message})))),new Promise(resolve=>setTimeout(()=>resolve([{error:'Debug collection timed out'}]),2000))]);await info.attach('charm-reconnect-debug',{body:JSON.stringify({debug,server:server.log()}),contentType:'application/json'});await Promise.allSettled(contexts.map(c=>c.close()));await server.close()}
});

async function nativeMerchant33627(browser,options={}){const server=await isolated(),contexts=[await browser.newContext(),await browser.newContext()],pages=await Promise.all(contexts.map(c=>c.newPage())),room=`EXTRAMERCHANT33627${Date.now()}${Math.floor(Math.random()*1000)}`;try{for(const p of pages)await open(p,server);await fixture(pages[0],server,room,options);await join(pages[0],room,'Aldric');await join(pages[1],room,'Rowan');await pages[0].waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');return {pages,server,close:async()=>{await Promise.allSettled(contexts.map(c=>c.close()));await server.close()}}}catch(e){await Promise.allSettled(contexts.map(c=>c.close()));await server.close();throw e}}
function lostMerchantState(game=g){
 return {gold:game.gold,inventory:game.inventory.Aldric,loot:game.lootDeck,equipment:game.equipmentDecks.Common,
  searchDeck:game.searchDeck.map(card=>card.uid),searchDiscard:(game.partySearchDiscard1058||[]).map(card=>card.uid),
  offer:game.activeMerchant,actions:game.actions,searches:game.tiles['0,0'].searchCount};
}
for(const row of [
 {mode:'room',id:'LT096',kind:'loot',price:8,actions:1},
 {mode:'room',id:'LT001',kind:'loot',price:10,actions:3},
 {mode:'solo',id:'EQ097',kind:'equipment',price:55,actions:3},
 {mode:'solo',id:'EQ097',kind:'equipment',price:72,actions:3,event:'WE002'},
 {mode:'room',id:'EQ097',kind:'equipment',price:72,actions:3,event:'WE002'},
 {mode:'room',decline:true,actions:1},
 {mode:'solo',empty:true,actions:2},
])test(`SD080 Lost Merchant ${row.mode} ${row.id|| (row.decline?'decline':'stock exhaustion')}${row.event?' during '+row.event:''}`,async({browser},info)=>{
 test.setTimeout(65000);
 const server=await isolated(),contexts=[],pages=[],room=`LOSTMERCHANT${Date.now()}`;
 const lostStock=row.empty?{loot:[],equipment:[]}:{loot:row.id==='LT001'?['LT001']:['LT096'],equipment:['EQ097']};
 try{
  for(const hero of (row.mode==='room'?['Aldric','Rowan']:['Aldric'])){
   const context=await browser.newContext();contexts.push(context);
   const page=await context.newPage();pages.push(page);await open(page,server);
  }
  const [actor,peer]=pages;
  await fixture(actor,server,room,{merchant:false,searchCard:'SD080',actions:row.actions,lostStock,lostStockEvent:row.event});
  if(peer){await join(actor,room,'Aldric');await join(peer,room,'Rowan')}
  await actor.locator('#search').click();await actor.waitForFunction(()=>pSearch?.card?.id==='SD080');
  await actor.locator('#resolveSearch').click();await actor.waitForFunction(()=>!pSearch&&g.activeMerchant?.sourceCard==='SD080');
  const overlay=actor.locator('#inventoryOverlay');
  if(row.empty){
   await expect(overlay).toBeHidden();
  }else{
   await expect(overlay).toBeVisible();
   if(peer)await expect(peer.locator('#inventoryOverlay')).toBeHidden();
   if(row.decline){
    await overlay.getByRole('button',{name:'Close',exact:true}).click();
   }else{
    await actor.locator('#merchantSearch3351').fill(row.id==='LT001'?'LT096':'LT001');
    await expect(actor.locator('#merchantList .invCard')).toHaveCount(0);
    await actor.locator('#merchantSearch3351').fill(row.id);
    await actor.locator('#merchantList .invCard').filter({hasText:row.id}).getByRole('button',{name:`Buy ${row.price}`,exact:true}).click();
   }
  }
  const expected={gold:100-(row.price||0),inventory:row.id?[{key:`${row.kind}:${row.id}`,id:row.id,kind:row.kind,qty:1}]:[],
   loot:lostStock.loot.filter(id=>id!==row.id),equipment:lostStock.equipment.filter(id=>id!==row.id),
   searchDeck:[],searchDiscard:['lost-merchant-search-copy'],
   actions:row.actions-1,searches:1,offer:expect.objectContaining({sourceCard:'SD080',closed:true})};
  for(const page of pages)await expect.poll(()=>page.evaluate(lostMerchantState)).toMatchObject(expected);
  if(peer){
   expect(await actor.evaluate(lostMerchantState,await canonical(actor))).toMatchObject(expected);
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'),'utf8')).state.game;
   expect(await actor.evaluate(lostMerchantState,saved)).toMatchObject(expected);
   await actor.reload({waitUntil:'domcontentloaded'});
   await actor.waitForFunction(()=>window.ascMerchantTerrain33627&&window.ascRoomTurn33618);
   await join(actor,room,'Aldric');
   await expect.poll(()=>actor.evaluate(lostMerchantState)).toMatchObject(expected);
  }
  await info.attach('lost-merchant-stock',{body:JSON.stringify({row,result:await actor.evaluate(lostMerchantState)}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(c=>c.close()));await server.close()}
});
for(const hosted of [false,true])test(`EQ129 Iron Greatsword transfers stocked Equipment and excludes a Shield in ${hosted?'an authenticated room':'solo'}`,async({browser},info)=>{
 const server=await isolated(),room=`GREATSWORD${Date.now()}`;
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 try{
  const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await open(actor,server);
  await fixture(actor,server,room,{merchant:false,searchCard:'SD080',lostStock:{loot:[],equipment:['EQ129']}});
  if(peer){await open(peer,server);await join(actor,room,'Aldric');await join(peer,room,'Rowan')}
  const starting=await actor.evaluate(()=>structuredClone(g.equipped.Aldric));
  expect(starting).toMatchObject({Weapon:'EQ003',Shield:'EQ078'});
  await actor.locator('#search').click();
  await actor.waitForFunction(()=>pSearch?.card?.id==='SD080');
  await actor.locator('#resolveSearch').click();
  await actor.waitForFunction(()=>!pSearch&&g.activeMerchant?.sourceCard==='SD080');
  await actor.locator('#merchantSearch3351').fill('Iron Greatsword');
  const offer=actor.locator('#merchantList .invCard').filter({hasText:'EQ129'});
  await offer.getByRole('button',{name:'Buy 55',exact:true}).click();
  await expect.poll(()=>actor.evaluate(()=>({gold:g.gold,stock:g.equipmentDecks.Common,count:heroInventory('Aldric').filter(row=>row.id==='EQ129').length}))).toEqual({gold:45,stock:[],count:1});
  await actor.locator('#invTabInventory').click();
  const equip=id=>actor.locator('#inventoryList .invCard').filter({hasText:id}).getByRole('button',{name:'Equip',exact:true}).click();
  await equip('EQ129');
  const view=(state=g)=>({weapon:state.equipped.Aldric.Weapon,shield:state.equipped.Aldric.Shield,carried:state.inventory.Aldric.map(row=>[row.id,row.qty]).sort()});
  const greatsword={weapon:'EQ129',shield:null,carried:[['EQ003',1],['EQ078',1]]};
  await expect.poll(()=>actor.evaluate(view)).toEqual(greatsword);
  await equip('EQ078');
  await expect.poll(()=>actor.evaluate(()=>g.adventureLog.some(line=>line.includes('cannot equip a Shield while using Iron Greatsword')))).toBe(true);
  expect(await actor.evaluate(view)).toEqual(greatsword);
  if(peer){
   await expect.poll(async()=>actor.evaluate(view,await canonical(actor))).toEqual(greatsword);
   await expect.poll(()=>peer.evaluate(view)).toEqual(greatsword);
   await open(actor,server);
   await join(actor,room,'Aldric');
   if(await actor.evaluate(()=>ascRoomTurn33618.state()?.turnHero)!=='Aldric'){
    await actor.locator('#startTurn33618').click();
    await actor.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric');
   }
  }else{
   const save=await actor.evaluate(()=>buildSaveFile('Iron Greatsword without Shield'));
   await open(actor,server);
   await actor.evaluate(file=>{applyLoadedSave(file);lobbyClose()},save);
  }
  await expect.poll(()=>actor.evaluate(view)).toEqual(greatsword);
  await actor.evaluate(()=>openInventoryScreen('inventory'));
  await equip('EQ003');
  const oneHanded={weapon:'EQ003',shield:null,carried:[['EQ078',1],['EQ129',1]]};
  if(peer)await expect.poll(()=>peer.evaluate(view)).toEqual(oneHanded);
  await equip('EQ078');
  const swordAndShield={weapon:'EQ003',shield:'EQ078',carried:[['EQ129',1]]};
  await expect.poll(()=>(peer||actor).evaluate(view)).toEqual(swordAndShield);
  if(peer)expect(await actor.evaluate(view,await canonical(actor))).toEqual(swordAndShield);
  await info.attach('physical-greatsword',{body:JSON.stringify({gold:45,stock:[],greatsword,swordAndShield}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('Merchant 33627: EN029 free Item grants one Consumable while Equipment keeps its listed price',async({browser},info)=>{
 const r=await nativeMerchant33627(browser,{encounterCard:'EN029'}),actor=r.pages[0];
 try{
  await actor.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Aldric',fixedSeverity:5}));await actor.waitForFunction(()=>pEnc?.card?.id==='EN029');await actor.locator('#resolveEnc').click();await actor.waitForFunction(()=>!pEnc&&g.activeMerchant?.sourceCard==='EN029');await actor.evaluate(()=>openInventoryScreen('merchant'));
  await actor.locator('#merchantSearch3351').fill('EQ097');await expect(actor.locator('#merchantList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Buy 65',exact:true})).toBeVisible();await actor.locator('#merchantSearch3351').fill('LT001');await actor.locator('#merchantList .invCard').filter({hasText:'LT001'}).getByRole('button',{name:'Buy FREE',exact:true}).click();
  await expect.poll(()=>actor.evaluate(()=>({gold:g.gold,count:heroInventory('Aldric').filter(row=>row.id==='LT001').reduce((n,row)=>n+row.qty,0),used:g.activeMerchant.freeUsed}))).toEqual({gold:100,count:1,used:true});
  const saved=await canonical(actor);expect(saved.gold).toBe(100);expect(qty(saved,'Aldric','LT001')).toBe(1);expect(qty(saved,'Aldric','EQ097')).toBe(0);expect(saved.activeMerchant.freeUsed).toBe(true);await actor.locator('#merchantSearch3351').fill('EQ097');await expect(actor.locator('#merchantList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Buy 65',exact:true})).toBeVisible();
  for(const p of r.pages)await expect.poll(()=>p.evaluate(()=>({gold:g.gold,inventory:g.inventory.Aldric,used:g.activeMerchant.freeUsed}))).toEqual({gold:saved.gold,inventory:saved.inventory.Aldric,used:true});await info.attach('traveling-merchant-free-item',{body:JSON.stringify({gold:saved.gold,inventory:saved.inventory,merchant:saved.activeMerchant}),contentType:'application/json'});
 }finally{await r.close()}
});
test('Merchant 33627: malformed EN011 guards preserve the prompt, and defeating the real group unlocks its discount',async({browser},info)=>{
 const r=await nativeMerchant33627(browser),actor=r.pages[0];
 try{
  await actor.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Aldric',fixedSeverity:5}));await actor.waitForFunction(()=>pEnc?.card?.id==='EN011');
  const invalid=await command33627(actor,'EXPLORATION_COMMAND',{op:'ENCOUNTER_RESOLVE',spawnedEnemies:[1,2,3].map(n=>({tileKey:'9999,9999',clientSpawnId:'INVALID'+n,enemy:{hp:6,encounterToken:'INVALID',roomSpawnNonce3306:'INVALID'+n}}))});expect(invalid.type).toBe('EXPLORATION_COMMAND_REJECTED');
  const rejected=await canonical(actor);expect(rejected.encDiscard).toEqual([]);expect(Object.values(rejected.tiles).flatMap(t=>t.enemies||[])).toHaveLength(0);expect(rejected.activeMerchant).toBeNull();expect(await actor.evaluate(()=>ascendance3305().pending.Aldric?.card?.id)).toBe('EN011');
  await actor.locator('#resolveEnc').click();await actor.waitForFunction(()=>!pEnc&&g.pendingMerchant320?.sourceCard==='EN011');const guarded=await canonical(actor),enemies=Object.values(guarded.tiles).flatMap(t=>t.enemies||[]);expect(enemies).toHaveLength(3);expect(guarded.activeMerchant).toBeNull();expect(guarded.pendingMerchant320.discount).toBe(20);
  const killed=await command33627(actor,'COMBAT_COMMAND',{changes:enemies.map(e=>({enemyId:e.roomEnemyId3301,remove:true}))});expect(killed.type).toBe('COMBAT_COMMAND_ACK');await actor.waitForFunction(()=>g.activeMerchant?.sourceCard==='EN011'&&g.activeMerchant.discount===20);await actor.evaluate(()=>openInventoryScreen('merchant'));await actor.locator('#merchantSearch3351').fill('EQ097');await actor.locator('#merchantList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Buy 45',exact:true}).click();await expect.poll(()=>actor.evaluate(()=>g.gold)).toBe(55);
  const saved=await canonical(actor);expect(saved.gold).toBe(55);expect(qty(saved,'Aldric','EQ097')).toBe(1);expect(saved.pendingMerchant320).toBeNull();expect(saved.activeMerchant.closed).toBe(true);expect(Object.values(saved.tiles).flatMap(t=>t.enemies||[])).toHaveLength(0);for(const p of r.pages)await expect.poll(()=>p.evaluate(()=>({gold:g.gold,inventory:g.inventory.Aldric,closed:g.activeMerchant.closed}))).toEqual({gold:saved.gold,inventory:saved.inventory.Aldric,closed:true});await info.attach('guarded-merchant',{body:JSON.stringify({rejected:{gold:rejected.gold,discard:rejected.encDiscard},guarded:{pending:guarded.pendingMerchant320,enemies},saved:{gold:saved.gold,inventory:saved.inventory,merchant:saved.activeMerchant}}),contentType:'application/json'});
 }finally{await r.close()}
});

test('Merchant 33627: stale resource rejection refreshes and retries the same purchase exactly once after Q002',async({browser})=>{
 test.setTimeout(60000);
 const r=await nativeMerchant33627(browser,{aftermath:true}),actor=r.pages[0];
 try{
  await actor.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Aldric',fixedSeverity:2}));await actor.waitForFunction(()=>pEnc?.card?.id==='EN011');await actor.locator('#resolveEnc').click();await actor.waitForFunction(()=>!pEnc&&g.activeMerchant?.sourceCard==='EN011');
  const initial=await canonical(actor);expect(initial.gold).toBe(100);expect(initial.activeMerchant.discountUsed).toBe(false);
  const before=await actor.evaluate(()=>{const original=mpSend;window.merchantRetryCommands=[];mpSend=function(type,data){if(type==='MECHANICS_COMMAND'&&data?.op==='MERCHANT_BUY'){const outgoing=window.merchantRetryCommands.length?data:{...data,baseResourceSeq:Number(data.baseResourceSeq)-1};window.merchantRetryCommands.push(structuredClone(outgoing));return original.call(this,type,outgoing)}return original.apply(this,arguments)};return {actions:heroActionCount('Aldric'),seq:ascendance3312().resourceSeq}});
  expect(before.seq).toBeGreaterThan(0);
  await actor.evaluate(()=>openInventoryScreen('merchant'));await actor.locator('#merchantSearch3351').fill('EQ097');await actor.locator('#merchantList .invCard').filter({hasText:'EQ097'}).getByRole('button',{name:'Buy 55',exact:true}).click();
  for(const p of r.pages)await expect.poll(()=>p.evaluate(()=>({gold:g.gold,count:(g.inventory.Aldric||[]).filter(x=>x.id==='EQ097').reduce((n,x)=>n+x.qty,0),closed:g.activeMerchant?.closed,actions:heroActionCount('Aldric')}))).toEqual({gold:45,count:1,closed:true,actions:before.actions});
  const observed=await actor.evaluate(()=>({commands:merchantRetryCommands,packets:effect33627Packets.filter(m=>merchantRetryCommands.some(c=>c.id===m.data?.id)&&/MECHANICS_COMMAND_(ACK|REJECTED)/.test(m.type)).map(m=>({type:m.type,code:m.data.code,id:m.data.id}))}));
  console.log('MERCHANT-RETRY1069 '+JSON.stringify(observed));expect(observed.commands).toHaveLength(2);expect(observed.packets.map(m=>m.type)).toEqual(['MECHANICS_COMMAND_REJECTED','MECHANICS_COMMAND_ACK']);expect(observed.packets[0].code).toBe('STALE_MERCHANT_RESOURCE');
  const saved=await canonical(actor);expect(saved.gold).toBe(45);expect(qty(saved,'Aldric','EQ097')).toBe(1);expect(saved.goldLedger1067.entries.filter(e=>e.cardId==='EQ097'&&e.delta===-55)).toHaveLength(1);
  const replay=await command33627(actor,'MECHANICS_COMMAND',observed.commands[1]);expect(replay.type).toBe('MECHANICS_COMMAND_ACK');expect(replay.data.duplicate).toBe(true);expect((await canonical(actor)).gold).toBe(45);
 }finally{await r.close()}
});

for(const scenario of [
 {severity:1,solo:true,enemies:[],item:'EQ097',price:55},
 {severity:3,enemies:['E001'],item:'EQ004',price:125},
 {severity:5,solo:true,enemies:['E001','E004'],item:'EQ004',price:105},
 {severity:7,enemies:['E006','E001','E001'],item:'EQ005',price:310},
])test(`EN011 Merchant Under Guard trades stocked Equipment at Severity ${scenario.severity} in ${scenario.solo?'solo':'two clients'}`,async({browser},info)=>{
 test.setTimeout(50000);
 const server=await isolated(),room=`GUARDEDMERCHANT${scenario.severity}`;
 const ownerContext=await browser.newContext(),peerContext=scenario.solo?null:await browser.newContext();
 const actor=await ownerContext.newPage(),peer=peerContext?await peerContext.newPage():null;
 const hero='Garruk';
 try{
  await open(actor,server);
  if(peer)await open(peer,server);
  await fixture(actor,server,room,{hero,actions:6,guardedTrade:scenario});
  if(peer){await join(actor,room,hero);await join(peer,room,'Rowan');await actor.waitForFunction(h=>ascRoomTurn33618.state()?.turnHero===h,hero);}
  const read=async()=>{
   const game=peer?await canonical(peer):await actor.evaluate(()=>g);
   return {gold:game.gold,enemies:game.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemy.enemyId||enemy.type,hp:enemy.hp})),
    active:game.activeMerchant?.sourceCard??null,pending:game.pendingMerchant320?.sourceCard??null,stock:Object.values(game.equipmentDecks).flat(),
    owner:qty(game,hero,scenario.item),peer:qty(game,'Rowan',scenario.item)};
  };
  await actor.evaluate(h=>startEncounter('Travel',{x:0,y:0,hero:h}),hero);
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN011',null,{timeout:5000});
  expect(await actor.evaluate(()=>pEnc.severity)).toBe(scenario.severity);
  await actor.locator('#resolveEnc').click();
  await expect.poll(async()=>(await read()).enemies.map(enemy=>enemy.id)).toEqual(scenario.enemies);
  if(scenario.enemies.length){
   const occupied=await read();
   expect(occupied).toMatchObject({gold:1000,active:null,pending:'EN011',owner:0,peer:0});
   expect(await actor.evaluate(({hero,item})=>!!ascMerchantTerrainRules33627.quote(g,hero,item).error,{hero,item:scenario.item})).toBe(true);
   for(let attack=0;attack<6&&(await read()).enemies.length;attack++){
    const before=(await read()).enemies.reduce((sum,e)=>sum+e.hp,0);
    await actor.locator('#attack').click();
    await expect.poll(async()=>(await read()).enemies.reduce((sum,e)=>sum+e.hp,0)).toBeLessThan(before);
    const between=await read();
    if(between.enemies.length)expect(between).toMatchObject({gold:1000,active:null,pending:'EN011',owner:0});
   }
  }
  await expect.poll(read).toMatchObject({gold:1000,enemies:[],active:'EN011',pending:null,owner:0,peer:0});
  await actor.evaluate(()=>openInventoryScreen('merchant'));
  await actor.locator('#merchantSearch3351').fill('EQ002');
  await expect(actor.locator('#merchantList .invCard')).toHaveCount(0);
  await actor.locator('#merchantSearch3351').fill(scenario.item);
  await actor.locator('#merchantList .invCard').getByRole('button',{name:`Buy ${scenario.price}`,exact:true}).click();
  await expect.poll(read).toMatchObject({gold:1000-scenario.price,enemies:[],active:'EN011',pending:null,owner:1,peer:0});
  const result=await read();
  expect(result.stock).not.toContain(scenario.item);
  await info.attach('guarded-merchant-purchase',{body:JSON.stringify(result),contentType:'application/json'});
 }finally{await ownerContext.close();if(peerContext)await peerContext.close();await server.close()}
});

for(const scenario of [{severity:4,hosted:false},{severity:6,hosted:true},{severity:7,hosted:true}])
test(`Traveling Merchant EN029 native ${scenario.hosted?'hosted':'solo'} uses exact Severity ${scenario.severity} stock and terms`,async({browser},info)=>{
 test.setTimeout(70000);
 const server=await isolated(),room='TRAVELINGMARKET'+Date.now();
 const contexts=await Promise.all(Array.from({length:scenario.hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await open(owner,server);if(peer)await open(peer,server);
  await fixture(owner,server,room,{travelingTrade:scenario});
  if(peer){await join(owner,room,'Aldric');await join(peer,room,'Rowan');await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric')}
  const find=async id=>{
   await owner.locator('#merchantSearch3351').fill(id);
   return owner.locator('#merchantList .invCard').filter({hasText:id});
  };
  const buy=async(id,price)=>{
   const item=await find(id);
   await item.getByRole('button',{name:price===0?'Buy FREE':'Buy '+price,exact:true}).click();
   await expect.poll(()=>owner.evaluate(id=>(g.inventory.Aldric||[]).some(row=>row.id===id),id)).toBe(true);
  };
  const observe=(game=g)=>({gold:game.gold,loot:game.lootDeck,stock:game.equipmentDecks,offer:game.activeMerchant,
   held:game.inventory.Aldric.map(item=>item.id),actions:game.actions,discard:game.encDiscard.map(card=>card.id)});
  await expect(owner.locator('#search')).toBeEnabled();
  await owner.locator('#search').click();
  await owner.waitForFunction(id=>pSearch?.card?.id===id,scenario.severity===7?'SD057':'SD061');
  await owner.locator('#resolveSearch').click();
  await owner.waitForFunction(severity=>pEnc?.card?.id==='EN029'&&pEnc.severity===severity,scenario.severity);
  await owner.locator('#resolveEnc').click();
  await owner.waitForFunction(()=>!pEnc&&g.activeMerchant?.sourceCard==='EN029');
  await owner.evaluate(()=>openInventoryScreen('merchant'));
  if(scenario.severity===4){
   await expect(await find('EQ005')).toHaveCount(0);
   await buy('EQ004',125);
   await owner.locator('#invTabInventory').click();
   await expect(owner.locator('#inventoryList .invCard').filter({hasText:'EQ010'}).getByRole('button',{name:/^Sell /})).toHaveCount(0);
   await expect(owner.locator('#inventoryList .invCard').filter({hasText:'LT004'}).getByRole('button',{name:/^Sell /})).toHaveCount(0);
   await owner.locator('#inventoryList .invCard').filter({hasText:'EQ004'}).getByRole('button',{name:'Sell 60',exact:true}).click();
   await expect.poll(async()=>(await owner.evaluate(observe)).gold).toBe(1135);
  }
  if(scenario.severity===6){
   await expect(await find('LT003')).toHaveCount(0);
   await expect(await find('EQ011')).toHaveCount(0);
   await buy('EQ005',335);
   await buy('LT001',0);
   await expect(await find('LT001')).toHaveCount(0);
   const result=await owner.evaluate(observe);
   expect(result.loot).toEqual([{id:'LT001',qty:1,sealed:true},'LT003']);
   expect(result.offer.freeUsed).toBe(true);
   expect(result.gold).toBe(865);
  }
  if(scenario.severity===7){
   await expect(await find('EQ012')).toHaveCount(0);
   await buy('EQ097',40);
   await buy('EQ011',600);
   const result=await owner.evaluate(observe);
   expect(result.offer.discountUsed).toBe(true);
   expect(result.gold).toBe(570);
  }
  const ownerResult=await owner.evaluate(observe);
  expect(ownerResult.actions).toBe(2);
  expect(ownerResult.discard).toEqual(['EN029']);
  await info.attach('traveling-merchant-terms',{body:JSON.stringify(ownerResult),contentType:'application/json'});
  if(peer)await expect.poll(()=>peer.evaluate(observe),{timeout:8000}).toEqual(ownerResult);
 }finally{
  await info.attach('traveling-merchant-server',{body:server.log(),contentType:'text/plain'});
  await Promise.allSettled(contexts.map(context=>context.close()));await server.close();
 }
});

for(const hosted of [false,true])test(`LT069 ${hosted?'hosted':'solo'} native Stonebrook sells each physical Runic Ink for 10 Gold`,async({browser},info)=>{
 test.setTimeout(60000);
 const server=await isolated(),room='RUNICINKSALE'+Date.now();
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const pages=peer?[owner,peer]:[owner],dialogs=[];
 const observeDialogs=page=>{
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 };
 const view=game=>({gold:game.gold,actions:game.actions,downtime:game.campaign.downtime,
  held:game.inventory.Aldric.filter(row=>row.id==='LT069').reduce((count,row)=>count+row.qty,0),
  deck:game.lootDeck.map(row=>typeof row==='string'?row:row.id),discard:game.lootDiscard.map(row=>typeof row==='string'?row:row.id)});
 const read=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),view.toString());
 const item=owner.locator('#materialsList .invCard').filter({hasText:'Runic Ink'});
 const sale=item.getByRole('button',{name:'Sell 10',exact:true});
 const showInventory=()=>owner.evaluate(()=>openInventoryScreen('inventory'));
 const check=async expected=>{
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(expected);
 };
 try{
  for(const page of pages){await open(page,server);observeDialogs(page);}
  await fixture(owner,server,room,{merchant:false,runicInkSale:true});
  if(peer){await join(owner,room,'Aldric');await join(peer,room,'Rowan');}
  const before=await read(owner);
  expect(before).toMatchObject({gold:100,downtime:true,held:2});
  expect(before.deck).not.toContain('LT069');
  expect(before.discard).not.toContain('LT069');
  await showInventory();
  await expect(sale).toBeVisible();await sale.click();
  const first={...before,gold:110,held:1};await check(first);
  await sale.click();
  const settled={...first,gold:120,held:0};await check(settled);
  await expect(sale).toHaveCount(0);
  if(peer){
   expect(view(await canonical(owner))).toEqual(settled);
   expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room+'.json'),'utf8')).state.game)).toEqual(settled);
   await open(owner,server);await join(owner,room,'Aldric');
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Runic Ink sale completed'));
   await open(owner,server);await owner.evaluate(saved=>{applyLoadedSave(saved);lobbyClose()},save);
  }
  observeDialogs(owner);
  await check(settled);await showInventory();await expect(sale).toHaveCount(0);
  expect(dialogs).toEqual([]);
  await info.attach('runic-ink-stonebrook-ordinary-sale',{body:JSON.stringify({before,first,settled,reloaded:await read(owner)}),contentType:'application/json'});
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));await server.close();
 }
});
