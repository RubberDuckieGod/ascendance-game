'use strict';
const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const {mkdtempSync,writeFileSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const net=require('node:net');

const gems={
 LT101:'Rough Emerald',LT102:'Polished Sapphire',LT103:'Ruby Gemstone',LT104:'Black Pearl',
};
const ruinsMaterials={
 LT057:'Glow Moss',LT061:'Crystal Shard',LT063:'Runestone Fragment',
};
const stockGroups=[
 {label:'LT101–LT104',cards:gems,copies:1},
 {label:'LT057, LT061 and LT063',cards:ruinsMaterials,copies:2},
 {label:'LT064 and LT069',cards:{LT064:'Enchanted Dust',LT069:'Runic Ink'},copies:2,
  sourceTags:{LT064:['Ruins','Arcane','Exploration'],LT069:['Ruins','Scholar','Merchant']}},
];

let server;
test.beforeAll(async()=>{
 const dir=mkdtempSync(join(tmpdir(),'asc-stocked-gems-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(done=>listener.close(done));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-9000)});
 server={dir,url,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return (await fetch(url+'health')).ok}catch(_){return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {dir,child}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 rmSync(dir,{recursive:true,force:true});
});

function prepare({id,ids,copies,online,sourceTags,quest='Q003',locationId='L005',terrain='Ruins'}){
 init(quest,online?['Aldric','Lyra']:['Aldric']);
 const fresh=Object.fromEntries(ids.map(card=>[card,g.lootDeck.filter(entry=>entry===card).length]));
 if(ids.some(card=>fresh[card]!==copies))throw Error(`Each material must have ${copies} printed copies in a fresh campaign.`);
 const tags=Object.fromEntries(ids.map(card=>[card,lootById(card).tags]));
 if(sourceTags&&ids.some(card=>JSON.stringify(tags[card])!==JSON.stringify(sourceTags[card])))throw Error('The original source tags must be preserved.');
 const location=g.pool.find(tile=>tile.id===locationId),hidden=g.searchDeck.find(card=>card.id==='SD001');
 if(!location||location.terrain!==terrain||!hidden||!valid(hidden,location))throw Error(`Expected the authored ${quest} ${locationId} and Hidden Cache.`);
 g.tiles={'0,0':{...location,revealed:true,revealResolved:true,visited:true,searchCount:0,enemies:[]}};
 g.pool=g.pool.filter(tile=>tile!==location);
 g.hero={x:0,y:0};
 if(online)Object.assign(g.lyra,{x:0,y:0,actions:0});
 g.actions=3;g.activeHero='Aldric';g.searchDeck=[hidden];
 // Keep all physical copies accounted for and give the eligible random draw one remaining outcome.
 g.lootDiscard=g.lootDeck.filter(entry=>entry!==id);
 g.lootDeck=g.lootDeck.filter(entry=>entry===id);
 lobbySetMultiplayerControls('local','GEM-CACHE-PROOF','Aldric');lobbyClose();render();
 const save=serializableGameState();
 save.adventureStarted32723=save.game.adventureStarted32723=true;
 return {fresh,save,tags};
}

function inspect(id,game=g){
 const count=rows=>rows.filter(row=>row===id||row.id===id).reduce((sum,row)=>sum+Number(row.qty??1),0);
 return {location:game.tiles['0,0'].id,actions:game.actions,used:game.tiles['0,0'].searchCount||0,
  stock:count(game.lootDeck),held:count(game.inventory.Aldric),discarded:count(game.lootDiscard),
  secondHero:count(game.inventory.Lyra||[])};
}

async function load(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntime33622);
}
async function joinRoom(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
}
async function search(page){
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await page.locator('#resolveSearch').click();
 await page.waitForFunction(()=>!pSearch);
}

test('LT069 solo Scholar’s Row pays one Search Action and takes one stocked Runic Ink',async({page},info)=>{
 const id='LT069',locationId='L068',sourceTags={LT069:['Ruins','Scholar','Merchant']};
 page.on('dialog',dialog=>dialog.dismiss());
 await load(page);
 const {fresh,tags}=await page.evaluate(prepare,{id,ids:[id],copies:2,sourceTags,quest:'Q014',locationId,terrain:'Urban'});
 const before=await page.evaluate(inspect,id);
 expect(before).toEqual({location:locationId,actions:3,used:0,stock:2,held:0,discarded:0,secondHero:0});
 await search(page);
 const after={...before,actions:2,used:1,stock:1,held:1};
 await expect.poll(()=>page.evaluate(inspect,id)).toEqual(after);
 const saved=await page.evaluate(()=>buildSaveFile('Runic Ink from Scholar’s Row'));
 await page.evaluate(file=>{closeInventory();applyLoadedSave(file);lobbyClose()},saved);
 await expect.poll(()=>page.evaluate(inspect,id)).toEqual(after);
 await info.attach('scholars-row-runic-ink',{body:JSON.stringify({fresh,tags,before,after}),contentType:'application/json'});
});

for(const {label,cards,copies,sourceTags} of stockGroups){
 const expected={location:'L005',actions:2,used:1,stock:copies-1,held:1,discarded:0,secondHero:0};

 test(`${label} paid Ancient Ruins Hidden Cache transfers each material from stock in solo`,async({page},info)=>{
  test.setTimeout(80000);
  page.on('dialog',dialog=>dialog.dismiss());
  await load(page);
  const proof=[];
  for(const [id,name] of Object.entries(cards))await test.step(name,async()=>{
   const {fresh,tags}=await page.evaluate(prepare,{id,ids:Object.keys(cards),copies,online:false,sourceTags});
   const before=await page.evaluate(inspect,id);
   expect(before).toEqual({...expected,actions:3,used:0,stock:copies,held:0});
   await search(page);
   await expect.poll(()=>page.evaluate(inspect,id)).toEqual(expected);
   const saved=await page.evaluate(()=>buildSaveFile('Paid Ancient Ruins Gem'));
   await page.evaluate(file=>{closeInventory();applyLoadedSave(file);lobbyClose()},saved);
   await expect.poll(()=>page.evaluate(inspect,id)).toEqual(expected);
   proof.push({id,name,fresh,tags,before,after:await page.evaluate(inspect,id)});
  });
  await info.attach('gem-source-proof',{body:JSON.stringify(proof),contentType:'application/json'});
 });

 test(`${label} paid Ancient Ruins Hidden Cache transfers each material once in two authenticated clients`,async({browser},info)=>{
  test.setTimeout(145000);
  const [owner,peer]=await Promise.all([browser.newPage(),browser.newPage()]);
  const proof=[];
  const messages=[];
  owner.on('websocket',socket=>{
   for(const [event,direction] of [['framesent','sent'],['framereceived','received']])socket.on(event,({payload})=>{
    const message=JSON.parse(String(payload));
    if(message.type.startsWith('EXPLORATION_COMMAND'))messages.push({direction,...message});
   });
  });
  try{
   for(const [id,name] of Object.entries(cards))await test.step(name,async()=>{
    await Promise.all([load(owner),load(peer)]);
    const {fresh,save,tags}=await owner.evaluate(prepare,{id,ids:Object.keys(cards),copies,online:true,sourceTags});
    const code=`GEMCACHE${randomUUID()}`.toUpperCase(),file=join(server.dir,`${code}.json`);
    writeFileSync(file,JSON.stringify({room:code,state:save}));
    await joinRoom(owner,code,'Aldric');await joinRoom(peer,code,'Lyra');
    await owner.evaluate(()=>ascRoomTurn33618.claim());
    await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
    const before=await owner.evaluate(inspect,id),start=messages.length;
    expect(before).toEqual({...expected,actions:3,used:0,stock:copies,held:0});
    await search(owner);
    for(const page of [owner,peer])await expect.poll(()=>page.evaluate(inspect,id)).toEqual(expected);
    const command=messages.slice(start).find(row=>row.direction==='sent'&&row.data.op==='SEARCH_RESOLVE');
    expect(command?.data.canonicalHiddenCache1061).toBe(true);
    const receipt=messages.slice(start).find(row=>row.type==='EXPLORATION_COMMAND_ACK'&&row.data.id===command.data.id);
    expect(receipt?.data.result.hiddenCacheReward.itemId).toBe(id);
    await owner.evaluate(command=>mpSend('EXPLORATION_COMMAND',command),command.data);
    await expect.poll(()=>messages.slice(start).some(row=>row.type==='EXPLORATION_COMMAND_ACK'&&row.data.id===command.data.id&&row.data.duplicate)).toBe(true);
    expect(inspect(id,JSON.parse(readFileSync(file,'utf8')).state.game)).toEqual(expected);
    proof.push({id,name,fresh,tags,before,after:await peer.evaluate(inspect,id),receipt:receipt.data.result.hiddenCacheReward});
   });
  }finally{
   await info.attach('gem-source-proof',{body:JSON.stringify(proof),contentType:'application/json'});
   await Promise.all([owner.close(),peer.close()]);
  }
 });
}

test('LT069 solo paid Q014 Scholar’s Row Search supplies a stocked CR144 Scout’s Kit',async({page},info)=>{
 const keys={site:'0,-1',ink:'LT069',kit:'LT027',materials:['LT052','LT047']};
 await load(page);
 const seeded=await page.evaluate(({site,ink,kit,materials})=>{
  init('Q014',['Aldric']);
  const hub=g.tiles['0,0'],district=g.pool.find(tile=>tile.id==='L068');
  const cache=g.searchDeck.find(card=>card.id==='SD001');
  if(hub?.id!=='L051'||!hub.edges.N||!district?.edges.S||!cache||!valid(cache,district))
   throw Error('Expected the authored Q014 Valewatch, Scholar’s Row, and a legal Hidden Cache.');
  if(g.lootDeck.filter(id=>id===ink).length!==2||g.lootDeck.filter(id=>id===kit).length!==2)
   throw Error('Expected two physical Ink and Scout’s Kit cards in the fresh campaign.');
  g.campaign.instanceId32537='q014-runic-ink-audit';
  if(!ascMasterworksDowntimeCapability1061.activateFresh(g))
   throw Error('Expected a fresh Masterworks campaign.');
  g.campaign.professionMastery3280={Artificing:2};
  g.tiles[site]={...district,revealed:true,revealResolved:true,visited:true,searchCount:0,enemies:[]};
  g.pool=g.pool.filter(tile=>tile!==district);
  g.hero={x:0,y:-1};g.actions=3;g.gold=40;g.searchDeck=[cache];
  for(const id of materials){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing supporting stock '+id);
   g.lootDeck.splice(index,1);
   addInventoryItem('Aldric',id,'loot',1);
  }
  const stock=g.lootDeck.filter(id=>id===ink||id===kit);
  g.lootDiscard.push(...g.lootDeck.filter(id=>id!==ink&&id!==kit));
  g.lootDeck=stock;
  lobbySetMultiplayerControls('local','Q014-RUNIC-INK-CRAFT','Aldric');lobbyClose();render();
  return {stock,hub:hub.id,site:district.id};
 },keys);
 const view=()=>page.evaluate(({site,ink,kit,materials})=>{
  const ids=[ink,kit,...materials];
  return {actions:g.actions,gold:g.gold,used:g.tiles[site]?.searchCount,stock:[...g.lootDeck],
   inventory:g.inventory.Aldric.filter(item=>ids.includes(item.id)).map(({id,qty})=>[id,qty]),
   discarded:g.lootDiscard.filter(id=>ids.includes(id)),outcome:g.campaign.lastQuestOutcome?.outcome||null};
 },keys);
 const before=await view();
 expect(before).toMatchObject({actions:3,gold:40,used:0,inventory:[['LT052',1],['LT047',1]]});
 await search(page);
 const earned=await view();
 expect(earned).toEqual({...before,actions:2,used:1,stock:before.stock.filter((_,i)=>i!==before.stock.indexOf('LT069')),
  inventory:[...before.inventory,['LT069',1]]});
 await page.locator('#campaignRetreatTop').click();
 await page.getByRole('dialog',{name:'Retreat from Q014?',exact:true}).getByRole('button',{name:'Retreat Quest',exact:true}).click();
 await page.waitForFunction(()=>g.campaign.downtime&&g.campaign.lastQuestOutcome?.outcome==='Retreated');
 const beforeStipend=await view();
 expect(beforeStipend).toMatchObject({gold:earned.gold,stock:earned.stock,inventory:earned.inventory});
 const stipend=page.locator('#firstVisitDialog1061[data-first-visit-feature1061="L051"]');
 await expect(stipend.getByRole('heading',{name:"Traveler's Stipend",exact:true})).toBeVisible();
 await stipend.getByRole('button',{name:'Aldric — Choose a printed service',exact:true}).click();
 await stipend.getByRole('button',{name:'Gain 10 Party Gold',exact:true}).click();
 await stipend.getByRole('button',{name:'Confirm selection',exact:true}).click();
 await expect(stipend).toBeHidden();
 await expect.poll(view).toEqual({...beforeStipend,gold:beforeStipend.gold+10});
 const stipendReceipt=await page.evaluate(()=>g.firstVisitCampaign1063?.used?.L051);
 expect(stipendReceipt).toMatchObject({hero:'Aldric',quest:'Q014',declined:false});
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR144');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:/CR144 — Scout.s Kit/});
 for(const label of ['Tool: Camp Kit','15 Gold','Linen Cloth x1','Runic Ink x1','Flexible Reed x1'])
  await expect(recipe).toContainText(label);
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 const resting=await view(),settled={...resting,gold:resting.gold-15,inventory:[['LT027',1]],
  stock:resting.stock.filter((_,i)=>i!==resting.stock.indexOf('LT027')),
  discarded:[...resting.discarded,'LT052','LT069','LT047']};
 await craft.click();
 await expect.poll(view).toEqual(settled);
 await expect(craft).toBeDisabled();
 const save=await page.evaluate(()=>buildSaveFile('Scholar’s Row Ink used to make a Scout’s Kit'));
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},save);
 await expect.poll(view).toEqual(settled);
 await info.attach('earned-runic-ink-stocked-scout-kit',{body:JSON.stringify({seeded,before,earned,stipendReceipt,resting,settled}),
  contentType:'application/json'});
});
