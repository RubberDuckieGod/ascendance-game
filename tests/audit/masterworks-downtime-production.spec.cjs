const {test,expect,devices}=require('@playwright/test');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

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

async function preparationFixture(page,party=['Aldric','Lyra'],{preserveLoot=false}={}){
 return page.evaluate(({party,preserveLoot})=>{
  init('Q027',party);
  const tile=id=>({...structuredClone(LOCS.find(t=>t.id===id)),revealed:true,enemies:[],revealResolved:true});
  g.tiles={'0,0':tile('L088'),'1,0':tile('L094')};
  g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;
  g.campaign.instanceId32537="production-preparation-fixture";
  if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error("Could not opt in the fresh fixture.");
  g.campaign.serviceAccess={L094:true};
  g.campaign.downtime=true;
  g.campaign.lastQuestOutcome={quest:'Q027',day:1,outcome:'Completed'};
  g.campaign.questStatus.Q027='Completed';
  g.campaign.afterQuestExplore32920={active:false};
  g.campaign.afterQuestExploreDismissed32920={Q027:true};
  if(!preserveLoot)g.lootDeck=['LT031','LT031','LT032'];
  g.partyLore1058=1;
  lobbyClose();render();
  const save=serializableGameState();
  save.adventureStarted32723=true;save.game.adventureStarted32723=true;
  return save;
 },{party,preserveLoot});
}

async function join(page,code,hero,enabled=true){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(enabled=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1'&&ascMasterworksDowntimeCapability1061.enabled(g)===enabled,enabled);
}

async function openActivities(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
}

function runeChapelCheckpoint({party,online,materials=[],stormwoven=false}){
 init('Q034',party);
 const cleared = id => ({...structuredClone(LOCS.find(tile=>tile.id===id)),revealed:true,revealResolved:true,enemies:[]});
 const hub = cleared(stormwoven?'L089':'L088'), chapel = cleared('L092');
 g.tiles={'0,0':{...hub,edges:{E:true},visited:true},'1,0':{...chapel,edges:{W:true},visited:false,enc:false}};
 g.pool=g.pool.filter(tile=>![hub.id,'L092'].includes(tile.id));
 g.hero={x:0,y:0};g.actions=3;
 if(party.includes('Lyra'))Object.assign(g.lyra,{x:0,y:0,actions:0});
 g.campaign.instanceId32537='q034-rune-chapel-visit';
 ascFirstVisit1061.campaignState(g).used[hub.id]={hero:'Aldric',quest:'Q025',day:1,declined:true};
 g.campaign.factionReputation3342={stoneSinger:1};
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected fresh Masterworks support.');
 for(const id of ['LT063','LT064'])if(!g.lootDeck.includes(id))throw Error('Standard Loot stock is missing '+id);
 g.gold=120;
 g.campaign.professionMastery3280={Blacksmithing:2,Enchanting:4,Alchemy:4};
 for(const id of materials){
  const index=g.lootDeck.indexOf(id);
  if(index<0)throw Error('The physical Loot supply is missing '+id);
  g.lootDeck.splice(index,1);addInventoryItem('Aldric',id,'loot',1);
 }
 if(stormwoven){
  g.gold=200;g.campaign.professionMastery3280.Enchanting=7;
  g.campaign.questStatus.Q025='Completed';
  g.campaign.questRewardReceipts33622={q025:{quest:'Q025',event:'WE009',instance:g.campaign.instanceId32537,day:1}};
  const scaleMail=g.equipmentDecks.Uncommon.indexOf('EQ087');
  if(scaleMail<0)throw Error('The actual Uncommon Scale Mail must be in stock.');
  g.equipmentDecks.Uncommon.splice(scaleMail,1);addInventoryItem('Aldric','EQ087','equipment',1);
 }
 g.activeHero='Aldric';
 lobbySetMultiplayerControls('local','RUNE-CHAPEL-PROOF','Aldric');lobbyClose();render();
 const save=serializableGameState();
 save.adventureStarted32723=save.game.adventureStarted32723=true;
 if(online)save.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 return save;
}

function runeChapelDowntime(state){
 const c=state.game.campaign;
 const end={quest:'Q034',event:'WE012',day:3,outcome:'Completed'};
 Object.assign(c,{downtime:true,day:4,lastQuestOutcome:end,history:[end],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q034:true}});
 c.questStatus.Q034='Completed';
 state.game.hero={x:0,y:0};
 c.serviceAccess={[state.game.tiles['0,0'].id]:true};
 return state;
}

function spiritCourtRunicDowntime(earned){
 const carried=earned.game;
 if(!carried.inventory.Aldric.some(item=>item.id==='LT064')||carried.campaign.runeChapelGathering1061?.quest!=='Q034'){
  throw Error('Expected the Enchanted Dust gathered at Rune Chapel.');
 }
 init('Q046',carried.partyHeroes);
 const court=LOCS.find(tile=>tile.id==='L129');
 if(g.tiles['0,0']?.id!=='L125'||!court)throw Error('Expected the authored Eldergrove and Spirit Court.');
 g.tiles['1,0']={...court,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.pool=g.pool.filter(tile=>tile.id!==court.id);
 g.hero={x:1,y:0};
 if(g.lyra)Object.assign(g.lyra,{x:1,y:0});
 for(const key of ['gold','lootDeck','lootDiscard','inventory','equipmentDecks','equipped','partyQuestItems']){
  g[key]=structuredClone(carried[key]);
 }
 const completed={quest:'Q046',event:'WE016',day:8,outcome:'Completed'};
 Object.assign(g.campaign,{day:9,downtime:true,
  lastQuestOutcome:completed,history:[completed],questStatus:{Q046:'Completed'},
  professionMastery3280:{Enchanting:2},factionReputation3342:{spiritCourt:1},c4SavedSites:['L129'],
  serviceAccess:{L129:true},afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q046:true}});
 ascMasterworksDowntimeCapability1061.preserve(carried,g);
 if(!ascMasterworksDowntimeCapability1061.enabled(g))throw Error('Expected Masterworks crafting in the resumed campaign.');
 ascFirstVisit1061.campaignState(g).used.L129={hero:'Aldric',quest:'Q046',day:8,declined:true};
 const state=serializableGameState();
 state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

async function openSpiritCourtActivities(page){
 const firstVisit=page.locator('dialog[data-first-visit-feature1061="L125"]');
 await firstVisit.getByRole('button',{name:'Decline this feature',exact:true}).click();
 await expect(firstVisit).not.toBeVisible();
 await openActivities(page);
}

const runeChapelAccess=page=>page.evaluate(()=>g.campaign.runeChapelGathering1061??null);

async function gatherRune(page,id,name,previousQuantity=0){
 await openActivities(page);
 const card=activityCard(page,'Aldric');
 const source=card.getByLabel('Material and source');
 await expect(source.locator('optgroup[label="Rune Chapel"]')).toContainText(/Runestone Fragment.*Enchanted Dust/);
 await source.selectOption({value:`GS07:${id}`});
 await expect(card.getByLabel('Quantity').locator('option')).toHaveCount(1);
 await card.getByRole('button',{name:`Gather 1 × ${name}`,exact:true}).click();
 await expect(card).toContainText('Preparation completed: Gathering.');
 await expect.poll(()=>page.evaluate(id=>g.inventory.Aldric.find(row=>row.id===id)?.qty,id)).toBe(previousQuantity+1);
}

async function craftWithRuneChapelGathering(page,{recipeId,materials,resultId,gold,firstCraft=true}){
 const state=ids=>page.evaluate(ids=>({
  counts:Object.fromEntries(ids.map(id=>[id,g.inventory.Aldric.filter(item=>item.id===id).reduce((qty,item)=>qty+item.qty,0)])),
  discard:g.lootDiscard.filter(id=>ids.includes(id)),gold:g.gold,
 }),ids);
 if(firstCraft){
  const activity=activityCard(page,'Aldric');
  await activity.getByRole('button',{name:'Craft',exact:true}).click();
  await expect(activity).toContainText('Chosen: Craft');
  await page.locator('#invTabCrafting').click({timeout:5000});
 }
 await page.locator('#craftSearch').fill(recipeId);
 const ids=[...new Set([...materials,resultId])];
 const before=await state(ids);
 expect(before.counts).toEqual(Object.fromEntries(ids.map(id=>[id,materials.filter(material=>material===id).length])));
 const resultStock=id=>page.evaluate(id=>(id.startsWith('EQ')?Object.values(g.equipmentDecks).flat():g.lootDeck)
  .filter(entry=>(entry.id||entry)===id).length,id);
 const stockBefore=await resultStock(resultId);expect(stockBefore).toBeGreaterThan(0);
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:recipeId});
 await expect(recipe).toContainText('Ready to craft');
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(craft).toBeEnabled();await craft.click();
 await expect.poll(()=>state(ids)).toEqual({counts:Object.fromEntries(ids.map(id=>[id,Number(id===resultId)])),
  discard:[...before.discard,...materials.filter(id=>id.startsWith('LT'))],gold:before.gold-gold});
 await expect.poll(()=>resultStock(resultId)).toBe(stockBefore-1);
}

async function runeChapelSoloCraft(page,{materialId,materialName,startingMaterials,recipeId,materials,resultId,gold,followUp}){
 const server=await isolatedServer();
 try{
  page.on('dialog',dialog=>dialog.dismiss());await load(page,server);
  await page.evaluate(runeChapelCheckpoint,{party:['Aldric'],online:false,materials:startingMaterials});
  expect(await runeChapelAccess(page)).toBeNull();
  await page.locator('.tile[data-key="1,0"] .tname').click();
  await expect.poll(()=>runeChapelAccess(page)).toMatchObject({quest:'Q034',hero:'Aldric'});
  const save=await page.evaluate(()=>buildSaveFile('Rune Chapel unlocked'));
  runeChapelDowntime(save.state);
  await page.evaluate(file=>{lobbyClose();applyLoadedSave(file)},save);
  await gatherRune(page,materialId,materialName,startingMaterials.filter(id=>id===materialId).length);
  if(followUp){
   const gathered=await page.evaluate(()=>serializableGameState());
   const court=await page.evaluate(spiritCourtRunicDowntime,gathered);
   await page.evaluate(state=>{closeInventory();lobbyClose();applyLoadedSave(state);},court);
   await openSpiritCourtActivities(page);
  }
  await craftWithRuneChapelGathering(page,{recipeId,materials,resultId,gold});
  if(followUp){
   await craftWithRuneChapelGathering(page,{...followUp,firstCraft:false});
   const conserved=page=>page.evaluate(()=>({inventory:g.inventory.Aldric,stock:g.lootDeck,discard:g.lootDiscard,gold:g.gold,actions:g.actions}));
   const before=await conserved(page),finalSave=await page.evaluate(()=>buildSaveFile('Runic Ink and Enchanted Dust'));
   await load(page,server);
   await page.evaluate(file=>{lobbyClose();applyLoadedSave(file)},finalSave);
   await expect.poll(()=>conserved(page)).toEqual(before);
  }
 }finally{await server.close()}
}

for(const row of [
 {recipeId:'CR049',name:'Traveler’s Charm',materialId:'LT063',materialName:'Runestone Fragment',startingMaterials:['LT051','LT047'],materials:['LT051','LT063','LT047'],resultId:'EQ098',gold:30},
 {recipeId:'CR059',name:'Ring of Guarding',materialId:'LT064',materialName:'Enchanted Dust',startingMaterials:['LT097','LT102'],materials:['LT097','LT102','LT064'],resultId:'EQ102',gold:75},
 {recipeId:'CR082',name:'Lantern of True Paths',materialId:'LT063',materialName:'Runestone Fragment',startingMaterials:['LT057','LT057','LT097'],materials:['LT057','LT057','LT063','LT097'],resultId:'EQ103',gold:80},
 {recipeId:'CR084',name:'Staff of Embers',materialId:'LT064',materialName:'Enchanted Dust',startingMaterials:['LT043','LT043','LT103'],materials:['LT043','LT043','LT103','LT064'],resultId:'EQ062',gold:65},
 {recipeId:'CR089',name:'Wand of Shadows',materialId:'LT064',materialName:'Enchanted Dust',startingMaterials:['LT104','LT060','LT064'],materials:['LT104','LT060','LT064','LT064'],resultId:'EQ072',gold:90},
 {recipeId:'CR154',name:'Arcane Resin',materialId:'LT064',materialName:'Enchanted Dust',startingMaterials:['LT048','LT048','LT057'],materials:['LT048','LT048','LT064','LT057'],resultId:'LT065',gold:25},
])test(`Friendly solo Q034 visit takes one stocked ${row.name} for the paid ${row.recipeId} craft`,async({page})=>{
 await runeChapelSoloCraft(page,row);
});

test('LT069 solo pays CR152 and CR153 at Spirit Court with the Rune Chapel supply and reloads',async({page})=>{
 await runeChapelSoloCraft(page,{
  materialId:'LT064',materialName:'Enchanted Dust',startingMaterials:['LT057','LT052','LT061'],
  recipeId:'CR152',materials:['LT057','LT064','LT052'],resultId:'LT069',gold:15,
  followUp:{recipeId:'CR153',materials:['LT061','LT069'],resultId:'LT064',gold:12},
 });
});

test('Friendly hosted Spirit Court spends the Q034 Rune Chapel supply on CR152 and CR153',async({browser})=>{
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  for(const page of [owner,peer])page.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([load(owner,server),load(peer,server)]);
  const saved=await owner.evaluate(runeChapelCheckpoint,{party:['Aldric','Lyra'],online:true,materials:['LT057','LT052','LT061']});
  const room=`RUNECHAPEL${Date.now()}`,file=path.join(server.dir,`${room}.json`);
  fs.writeFileSync(file,JSON.stringify({room,state:saved}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  expect(await runeChapelAccess(owner)).toBeNull();
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await expect.poll(()=>runeChapelAccess(peer)).toMatchObject({quest:'Q034',hero:'Aldric'});
  const runed=JSON.parse(fs.readFileSync(file,'utf8')).state;
  expect(runed.game.campaign.runeChapelGathering1061.quest).toBe('Q034');
  const downtime=room+'DOWNTIME';
  fs.writeFileSync(path.join(server.dir,`${downtime}.json`),JSON.stringify({room:downtime,state:runeChapelDowntime(runed)}));
  await Promise.all([load(owner,server),load(peer,server)]);
  await join(owner,downtime,'Aldric');await join(peer,downtime,'Lyra');
  await gatherRune(owner,'LT064','Enchanted Dust');
  await expect.poll(()=>peer.evaluate(()=>g.inventory.Aldric.find(item=>item.id==='LT064')?.qty)).toBe(1);
  const gathered=JSON.parse(fs.readFileSync(path.join(server.dir,downtime+'.json'),'utf8')).state;
  await Promise.all([load(owner,server),load(peer,server)]);
  const court=await owner.evaluate(spiritCourtRunicDowntime,gathered);
  const courtRoom=room+'COURT',courtFile=path.join(server.dir,`${courtRoom}.json`);
  fs.writeFileSync(courtFile,JSON.stringify({room:courtRoom,state:court}));
  await join(owner,courtRoom,'Aldric');await join(peer,courtRoom,'Lyra');
  await openSpiritCourtActivities(owner);
  await craftWithRuneChapelGathering(owner,{recipeId:'CR152',materials:['LT057','LT064','LT052'],resultId:'LT069',gold:15});
  await expect.poll(()=>peer.evaluate(()=>g.inventory.Aldric.find(item=>item.id==='LT069')?.qty)).toBe(1);
  const persisted=JSON.parse(fs.readFileSync(courtFile,'utf8')).state.game;
  expect(persisted.inventory.Aldric).not.toContainEqual(expect.objectContaining({id:'LT064'}));
  expect(persisted.inventory.Aldric).toContainEqual(expect.objectContaining({id:'LT069',qty:1}));
  await craftWithRuneChapelGathering(owner,{recipeId:'CR153',materials:['LT061','LT069'],resultId:'LT064',gold:12,firstCraft:false});
  await expect.poll(()=>peer.evaluate(()=>g.inventory.Aldric.find(item=>item.id==='LT064')?.qty)).toBe(1);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('Friendly room Q034 visit supplies the second Dust for a stocked Stormwoven Mail',async({browser})=>{
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  for(const page of [owner,peer])page.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([load(owner,server),load(peer,server)]);
  const saved=await owner.evaluate(runeChapelCheckpoint,{party:['Aldric','Lyra'],online:true,stormwoven:true,
   materials:['LT062','LT064','LT102']});
  const room=`RUNECHAPELMAIL${Date.now()}`,file=path.join(server.dir,`${room}.json`);
  fs.writeFileSync(file,JSON.stringify({room,state:saved}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  expect(await runeChapelAccess(owner)).toBeNull();
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await expect.poll(()=>runeChapelAccess(peer)).toMatchObject({quest:'Q034',hero:'Aldric'});
  const runed=JSON.parse(fs.readFileSync(file,'utf8')).state;
  const downtime=room+'DOWNTIME',downtimeFile=path.join(server.dir,`${downtime}.json`);
  fs.writeFileSync(downtimeFile,JSON.stringify({room:downtime,state:runeChapelDowntime(runed)}));
  await Promise.all([load(owner,server),load(peer,server)]);
  await join(owner,downtime,'Aldric');await join(peer,downtime,'Lyra');
  await gatherRune(owner,'LT064','Enchanted Dust',1);
  await craftWithRuneChapelGathering(owner,{recipeId:'CR092',materials:['EQ087','LT062','LT064','LT064','LT102'],resultId:'EQ090',gold:150});
  await expect.poll(()=>peer.evaluate(()=>g.inventory.Aldric.filter(item=>item.id==='EQ090').map(item=>item.qty))).toEqual([1]);
  const persisted=JSON.parse(fs.readFileSync(downtimeFile,'utf8')).state.game;
  expect(persisted.inventory.Aldric.filter(item=>['EQ087','LT064'].includes(item.id))).toEqual([]);
  expect(persisted.equipmentDecks.Epic).not.toContain('EQ090');
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

const activityCard=(page,hero)=>page.locator(`[data-downtime-hero33622="${hero}"]`);

function gatheringForAlchemy({quest,party,hero,materials,output,onlyOne}){
 init('Q003',party);
 const stonebrook=structuredClone(g.tiles['0,0']);
 if(stonebrook?.id!=='L000')throw Error('Expected the printed Stonebrook hub.');
 init(quest,party);
 g.campaign.instanceId32537=`gather-for-alchemy-${quest}-${output}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Masterworks Gathering must be available.');
 const ready=tile=>({...tile,revealed:true,revealResolved:true,visited:true,enemies:[],edges:tile.edges||{}});
 const hub=ready(stonebrook);
 const sites=['L001','L056','L127'].map(id=>{
  const tile=LOCS.find(row=>row.id===id);
  if(!tile)throw Error(`Missing authored Gathering site ${id}.`);
  return ready(structuredClone(tile));
 });
 g.tiles={'0,0':hub,'1,0':sites[0],'2,0':sites[1],'3,0':sites[2]};
 g.hero={x:0,y:0};
 if(party.includes('Lyra'))Object.assign(g.lyra,{x:0,y:0});
 const outcome={quest,day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],afterQuestExplore32920:{active:false},
  afterQuestExploreDismissed32920:{[quest]:true},serviceAccess:{L000:true,L001:true,L056:true,L127:true},
  professionMastery3280:{Alchemy:2}});
 g.campaign.questStatus[quest]='Completed';
 if(quest==='Q003')q003State().resolved=true;
 g.gold=100;
 g.lootDiscard=[];
 for(const [id,quantity] of materials){
  for(let copy=0;copy<quantity;copy++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error(`Missing printed ${id} from ordinary Loot stock.`);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem(hero,id,'loot',quantity);
 }
 if(output&&!g.lootDeck.includes(output))throw Error(`Expected ${output} in the ordinary Loot Deck.`);
 if(onlyOne){
  while(g.lootDeck.filter(id=>id===output).length>1)g.lootDiscard.push(g.lootDeck.splice(g.lootDeck.indexOf(output),1)[0]);
 }
 g.activeHero='Aldric';
 closeInventory();lobbyClose();render();
 const save=serializableGameState();
 save.adventureStarted32723=save.game.adventureStarted32723=true;
 return save;
}

function alchemyStock({hero,id,output},game=g){
 const held=card=>game.inventory[hero].filter(row=>row.id===card).reduce((total,row)=>total+Number(row.qty),0);
 return {herbs:held(id),herbDeck:game.lootDeck.filter(card=>card===id).length,
  output:held(output),outputDeck:game.lootDeck.filter(card=>card===output).length,
  discarded:[...game.lootDiscard],gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions};
}

async function gatherAlchemyMaterial(page,hero,{site,id,name}){
 await openActivities(page);
 const activity=activityCard(page,hero);
 const choice=activity.getByLabel('Material and source');
 await expect(choice.locator(`option[value="${site}:${id}"]`)).toContainText(name);
 await choice.selectOption(`${site}:${id}`);
 await activity.getByLabel('Quantity',{exact:true}).selectOption('1');
 await activity.getByRole('button',{name:`Gather 1 × ${name}`,exact:true}).evaluate(button=>button.click());
 await expect(activity).toContainText('Preparation completed: Gathering.');
}

async function showAlchemyRecipe(page,hero,id){
 const activity=activityCard(page,hero);
 await activity.getByRole('button',{name:'Craft',exact:true}).evaluate(button=>button.click());
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill(id);
 const card=page.locator('#craftingList .craftRecipe').filter({hasText:id});
 await expect(card).toContainText('Tool: Alchemy Kit');
 return {card,craft:card.getByRole('button',{name:'Craft',exact:true})};
}

test('Mapped herbs use physical stock and a solo potion stops at its last available copy',async({page})=>{
 const server=await isolatedServer();
 try{
  await load(page,server);
  const proof={hero:'Aldric',id:'LT055',name:'Moonleaf',site:'GS01',output:'LT001'};
  await page.evaluate(gatheringForAlchemy,{...proof,quest:'Q003',party:['Aldric'],
   materials:[['LT055',1],['LT056',2]],onlyOne:true});
  const before=await page.evaluate(alchemyStock,proof);
  expect(before).toMatchObject({herbs:1,herbDeck:1,output:0,outputDeck:1,gold:100});
  await gatherAlchemyMaterial(page,'Aldric',proof);
  const gathered={...before,herbs:2,herbDeck:0};
  await expect.poll(()=>page.evaluate(alchemyStock,proof)).toEqual(gathered);
  const {card,craft}=await showAlchemyRecipe(page,'Aldric','CR062');
  await expect(card).toContainText('Moonleaf x1');
  await expect(card).toContainText('Kingsroot x1');
  await craft.click();
  const finished={...gathered,herbs:1,output:1,outputDeck:0,gold:95,discarded:[...before.discarded,'LT055','LT056']};
  await expect.poll(()=>page.evaluate(alchemyStock,proof)).toEqual(finished);
  await expect(craft).toBeDisabled();
  await expect(card).toContainText('requires one available card in the Loot Deck');
  const saved=await page.evaluate(()=>buildSaveFile('Last stocked Minor Healing Potion'));
  expect(alchemyStock(proof,saved.state.game)).toEqual(finished);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascMasterworksDowntimeCapability1061);
  await page.evaluate(file=>{applyLoadedSave(file);lobbyClose()},saved);
  expect(await page.evaluate(alchemyStock,proof)).toEqual(finished);
 }finally{await server.close()}
});

test('Two clients gather Bloodflower and spend it on one stocked Smelling Salts',async({browser})=>{
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,actor]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([load(owner,server),load(actor,server)]);
  const proof={hero:'Lyra',id:'LT058',name:'Bloodflower',site:'GS05',output:'LT008'};
  const saved=await owner.evaluate(gatheringForAlchemy,{...proof,quest:'Q013',party:['Aldric','Lyra'],materials:[['LT057',1]]});
  const room=`BREWSTOCK${Date.now()}`,file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state:saved}));
  await join(owner,room,'Aldric');
  await join(actor,room,'Lyra');
  const before=await actor.evaluate(alchemyStock,proof);
  expect(before).toMatchObject({herbs:0,herbDeck:2,output:0,gold:100});
  await gatherAlchemyMaterial(actor,'Lyra',proof);
  const gathered={...before,herbs:1,herbDeck:1};
  await expect.poll(()=>owner.evaluate(alchemyStock,proof)).toEqual(gathered);
  const {card,craft}=await showAlchemyRecipe(actor,'Lyra','CR068');
  await expect(card).toContainText('Bloodflower x1');
  await expect(card).toContainText('Glow Moss x1');
  await craft.click();
  const finished={...gathered,herbs:0,output:1,outputDeck:before.outputDeck-1,gold:90,discarded:['LT057','LT058']};
  for(const client of [actor,owner])await expect.poll(()=>client.evaluate(alchemyStock,proof)).toEqual(finished);
  expect(alchemyStock(proof,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(finished);
  await actor.close();
  const rejoined=await contexts[1].newPage();await load(rejoined,server);await join(rejoined,room,'Lyra');
  expect(await rejoined.evaluate(alchemyStock,proof)).toEqual(finished);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});
const spentState=page=>page.evaluate(()=>({
 copies:g.lootDeck.filter(id=>id==='LT031').length,
 owned:g.inventory.Aldric.filter(row=>row.kind==='loot'&&row.id==='LT031').reduce((total,row)=>total+row.qty,0),
 lore:ascPartyResources1058.balances(g).lore,
 blueprints:g.campaign.knownBlueprints||[],
 activities:ascMasterworksDowntime1061.state(g).receipts.map(({hero,activity})=>({hero,activity})),
}));
const finished={copies:0,owned:2,lore:0,blueprints:['BP-XR001'],activities:[{hero:'Aldric',activity:'DT05'},{hero:'Lyra',activity:'DT04'}]};

const professionState=page=>page.evaluate(()=>{
 const {activities,research}=ascDowntimeRules33622.state(g);
 return {choices:Object.fromEntries(Object.entries(activities).map(([hero,{type,profession}])=>[hero,{type,profession}])),research,
  materials:g.inventory.Aldric.filter(row=>row.kind==='loot').reduce((total,row)=>total+row.qty,0),gold:g.gold,xp:g.xp,day:g.campaign.day};
});

test('Solo Bloodflower Gathering supplies one stocked Smelling Salts craft',async({page})=>{
 const server=await isolatedServer();
 try{
  await load(page,server);
  const proof={hero:'Aldric',id:'LT058',name:'Bloodflower',site:'GS05',output:'LT008'};
  await page.evaluate(gatheringForAlchemy,{...proof,quest:'Q013',party:['Aldric'],materials:[['LT057',1]]});
  const before=await page.evaluate(alchemyStock,proof);
  await gatherAlchemyMaterial(page,'Aldric',proof);
  await expect.poll(()=>page.evaluate(alchemyStock,proof)).toEqual({...before,herbs:1,herbDeck:before.herbDeck-1});
  const {craft}=await showAlchemyRecipe(page,'Aldric','CR068');
  await craft.click();
  await expect.poll(()=>page.evaluate(alchemyStock,proof)).toEqual({...before,herbDeck:before.herbDeck-1,
   output:1,outputDeck:before.outputDeck-1,gold:90,discarded:['LT057','LT058']});
 }finally{await server.close()}
});

test('Solo Kingsroot, Sun Blossom and Nightshade Gathering transfer one physical copy each',async({page})=>{
 const server=await isolatedServer();
 try{
  await load(page,server);
  for(const [id,name,site,quest] of [['LT056','Kingsroot','GS01','Q003'],
   ['LT059','Sun Blossom','GS08','Q038'],['LT060','Nightshade','GS08','Q038']]){
   await test.step(name,async()=>{
    const proof={hero:'Aldric',id,name,site};
    await page.evaluate(gatheringForAlchemy,{...proof,quest,party:['Aldric'],materials:[]});
    const before=await page.evaluate(alchemyStock,proof);
    expect(before).toMatchObject({herbs:0,herbDeck:2,gold:100});
    await gatherAlchemyMaterial(page,'Aldric',proof);
    const expected={...before,herbs:1,herbDeck:1};
    await expect.poll(()=>page.evaluate(alchemyStock,proof)).toEqual(expected);
    const saved=await page.evaluate(()=>buildSaveFile('Gathering physical herb stock'));
    expect(alchemyStock(proof,saved.state.game)).toEqual(expected);
   });
  }
 }finally{await server.close()}
});

async function chooseProfession(page,hero,type,profession){
 const card=activityCard(page,hero);
 await expect(card.getByRole('button',{name:'Craft',exact:true})).toBeEnabled();
 await expect(card.getByRole('button',{name:'Work · +25 Gold',exact:true})).toBeEnabled();
 await card.getByRole('button',{name:`${type} · ${profession}`,exact:true}).click();
 await expect(card).toContainText(`Chosen: ${type} · ${profession}`);
 await expect(card.getByRole('button',{name:'Craft',exact:true})).toHaveCount(0);
 await expect(card.getByRole('button',{name:'Work · +25 Gold',exact:true})).toHaveCount(0);
 await expect(card.getByRole('button',{name:/^(Gather|Research) · (Blacksmithing|Artificing|Alchemy|Enchanting)$/})).toHaveCount(0);
}

test('A disabled Forge blocks Downtime crafting without charging the party',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const owner=await context.newPage();await load(owner,server);
  const saved=await preparationFixture(owner),room=`MWCLOSEDFORGE${Date.now()}`;
  saved.game.gold=100;
  saved.game.inventory.Aldric=[['LT031',2],['LT034',1]].map(([id,qty])=>({key:`loot:${id}`,kind:'loot',id,qty}));
  saved.game.campaign.facilityChanges={L088:{disabled:['Forge']}};
  const file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state:saved}));
  await join(owner,room,'Aldric');await openActivities(owner);
  await activityCard(owner,'Aldric').getByRole('button',{name:'Craft',exact:true}).click();
  await expect(activityCard(owner,'Aldric')).toContainText('Chosen: Craft');
  await owner.locator('#invTabCrafting').click();await owner.locator('#craftSearch').fill('CR001');
  const recipe=owner.locator('#craftingList .craftRecipe').filter({hasText:'CR001 — Iron Shortsword'});
  await expect(recipe).toContainText('Requires Forge');
  await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();

  const refusal=await owner.evaluate(()=>new Promise(resolve=>{
   const id='closed-forge-craft',receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(message.data?.id===id&&/^DOWNTIME_COMMAND_(ACK|REJECTED)$/.test(message.type)){
     mpHandleMessage=receive;resolve({type:message.type,reason:message.data.reason});
    }
    return receive.apply(this,arguments);
   };
   mpSend('DOWNTIME_COMMAND',{id,hero:'Aldric',op:'CRAFT_RECIPE',type:'CraftRecipe',recipeId:'CR001',token:ascDowntimeRules33622.token(g)});
  }));
  expect(refusal).toEqual({type:'DOWNTIME_COMMAND_REJECTED',reason:'Requires Forge'});
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.gold).toBe(100);
  expect(persisted.inventory.Aldric).toEqual(saved.game.inventory.Aldric);
  expect(persisted.campaign.professionCraftedThisDowntime3280?.Blacksmithing).toBeFalsy();
 }finally{await context.close();await server.close()}
});

async function gather(page){
 const card=activityCard(page,'Aldric');
 await expect(card.getByLabel('Material and source')).toContainText('Iron Ore · Common · 2 available');
 await card.getByLabel('Material and source').selectOption('GS06:LT031');
 await card.getByLabel('Quantity').selectOption('2');
 await card.getByRole('button',{name:'Gather 2 × Iron Ore',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Gathering.');
}

async function research(page){
 const card=activityCard(page,'Lyra');
 await card.getByLabel('Blueprint').selectOption('BP-XR001');
 await card.getByRole('button',{name:'Research blueprint · 1 Lore',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Blueprint Research.');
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
  await researchCard.getByRole('button',{name:'Research blueprint · 1 Lore',exact:true}).click();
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
  await strip.click();
  await expect(owner.getByText(/Destroy Eternal Steel and keep .* There is no refund\./)).toBeVisible();
  await owner.getByRole('button',{name:'Keep enhancement',exact:true}).click();
  expect(await state(owner)).toEqual(expected);
  await strip.click();
  await owner.getByRole('button',{name:'Destroy enhancement',exact:true}).click();
  const stripped={...expected,attachment:undefined,ledger:['forge','install','strip']};
  for(const page of [owner,peer])await expect.poll(()=>state(page)).toEqual(stripped);
  expect(await owner.evaluate(()=>({armor:equipmentArmor('Aldric'),equipped:g.equipped.Aldric.Armor}))).toEqual({armor:baseArmor,equipped:'EQ086'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

for(const mode of ['solo','remote'])test(`New Game includes Masterworks Downtime in a fresh ${mode} campaign`,async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  await page.locator('#playerName32714').fill('Masterworks Test');
  await page.getByRole('button',{name:'Enter Ascendance'}).click();
  await page.getByRole('button',{name:/New Game Begin a new campaign/i}).click();
  await expect(page.getByRole('checkbox',{name:/Masterworks & Downtime/i})).toHaveCount(0);
  const code=`MWSTANDARD${Date.now()}`;
  await page.locator('#lobbyNewMode').selectOption(mode);
  if(mode==='remote')await page.locator('#lobbyNewRoom').fill(code);
  await page.locator('.heroSetupBar3299 .heroStart3299').click();
  if(mode==='remote'){
   await page.waitForFunction(()=>mpJoinReady&&mpConnected());
   await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await page.waitForFunction(()=>ascendancePartyLobby32759().players.some(player=>player.hero===mpRole&&player.ready));
   await page.evaluate(()=>partyStart32716());
   await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&mpJoinReady);
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,code+'.json'),'utf8')).state.game.campaign;
   expect(saved.instanceId32537).toBeTruthy();
   expect(saved.masterworksDowntime1061).toBe(true);
   expect(saved.masterworksDowntimeAuthority1061).toBe(saved.instanceId32537);
  }
  await expect.poll(()=>page.evaluate(()=>ascMasterworksDowntimeCapability1061.enabled(g))).toBe(true);
  await expect(page.locator('#gameLobby')).toBeHidden();
 }finally{await context.close();await server.close()}
});

async function chooseNewScenario(page,quest){
 await page.locator('#playerName32714').fill('Downtime Source Test');
 await page.getByRole('button',{name:'Enter Ascendance'}).click();
 await page.getByRole('button',{name:/New Game Begin a new campaign/i}).click();
 await page.locator('#lobbyScenario').selectOption(quest);
 await page.locator('#questNarrativeClose3341').click();
 await page.locator('.heroSetupBar3299 .heroStart3299').click();
 await page.waitForFunction(quest=>g.campaign.currentQuest===quest&&ascMasterworksDowntimeCapability1061.enabled(g),quest);
}

for(const [quest,hub,blockedBlueprint,blueprint] of [
 ['Q025','L088','BP-XR004','BP-XR001'],['Q037','L125','BP-XR001','BP-XR004'],
])test(`Blueprint Research uses ${hub} after the normal ${quest} Retreat in solo and rooms`,async({browser})=>{
 test.slow();
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const solo=await context.newPage();await load(solo,server);await chooseNewScenario(solo,quest);
  await solo.locator('#campaignRetreatTop').click();
  await solo.getByRole('dialog',{name:`Retreat from ${quest}?`,exact:true}).getByRole('button',{name:'Retreat Quest',exact:true}).click();
  await solo.waitForFunction(quest=>g.campaign.downtime===true&&g.campaign.lastQuestOutcome.quest===quest&&
   g.campaign.lastQuestOutcome.outcome==='Retreated',quest);
  if(hub==='L125'){
   const firstVisit=solo.locator('#firstVisitDialog1061');
   await expect(firstVisit).toContainText('Route Sketches');
   await firstVisit.getByRole('button',{name:'Decline this feature',exact:true}).click();
   await expect(firstVisit).toHaveCount(0);
  }
  await openActivities(solo);
  const soloCard=activityCard(solo,'Aldric');
  await expect(soloCard).toContainText('Blueprint Research requires 1 Lore.');
  await solo.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
  const save=await solo.evaluate(()=>{
   g.partyLore1058=1;render();
   const state=serializableGameState();
   state.adventureStarted32723=true;state.game.adventureStarted32723=true;
   return state;
  });
  expect(save.game.tiles['0,0'].id).toBe(hub);
  expect(save.game.campaign.serviceAccess).toBeUndefined();
  const loreBefore={day:save.game.campaign.day,gold:save.game.gold,xp:save.game.xp};
  const learned=page=>page.evaluate(()=>({day:g.campaign.day,gold:g.gold,xp:g.xp,
   balance:ascPartyResources1058.balances(g).lore,known:g.campaign.knownBlueprints}));
  const room=`MWRESEARCH${quest}${Date.now()}`,file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state:save}));
  const remote=await context.newPage();await load(remote,server);await join(remote,room,'Aldric');await openActivities(remote);
  await openActivities(solo);
  for(const page of [solo,remote]){
   const card=activityCard(page,'Aldric'),picker=card.getByLabel('Blueprint');
   await expect(picker.locator(`option[value="${blockedBlueprint}"]`)).toHaveCount(0);
   await picker.selectOption(blueprint);
   await card.getByRole('button',{name:'Research blueprint · 1 Lore',exact:true}).click();
   await expect(card).toContainText('Preparation completed: Blueprint Research.');
   expect(await learned(page)).toEqual({...loreBefore,balance:0,known:[blueprint]});
  }
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.campaign.knownBlueprints).toEqual([blueprint]);
  expect(persisted.partyLore1058).toBe(0);
 }finally{await context.close();await server.close()}
});

test('Existing unmarked rooms retain ordinary Downtime when opened with the new controls',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  const saved=await preparationFixture(page),code=`MWLEGACY${Date.now()}`;
  delete saved.game.campaign.masterworksDowntime1061;
  delete saved.game.campaign.masterworksDowntimeAuthority1061;
  const file=path.join(server.dir,code+'.json'),priorGold=saved.game.gold;
  fs.writeFileSync(file,JSON.stringify({room:code,state:saved}));
  await join(page,code,'Aldric',false);
  await openActivities(page);
  await expect(activityCard(page,'Aldric')).toContainText('gain 2 random materials');
  await expect(activityCard(page,'Aldric').getByRole('button',{name:'Blacksmithing',exact:true})).toHaveCount(2);
  await expect(activityCard(page,'Aldric').getByRole('button',{name:'Gather · Blacksmithing',exact:true})).toHaveCount(0);
  await expect(page.locator('[data-masterworks-preparation]')).toHaveCount(0);
  await expect(page.locator('#invPartyStash1061')).toBeHidden();
  await activityCard(page,'Aldric').getByRole('button',{name:'Work · +25 Gold',exact:true}).click();
  await expect(activityCard(page,'Aldric')).toContainText('Chosen: Work');
  const restored=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(restored.gold).toBe(priorGold+25);
  expect(restored.campaign.masterworksDowntime1061).toBeUndefined();
 }finally{await context.close();await server.close()}
});

for(const mode of ['solo','room']){
 test(`Stonebrook Village Services heal and cleanse in ${mode} Downtime after a preparation is spent`,async({browser})=>{
  const server=await isolatedServer(),context=await browser.newContext(),peerContext=mode==='room'?await browser.newContext():null;
  try{
   const owner=await context.newPage(),peer=await peerContext?.newPage();
   await load(owner,server);
   if(peer)await load(peer,server);
   const saved=await owner.evaluate(()=>{
    init('Q003',['Aldric','Lyra']);
    g.campaign.instanceId32537='stonebrook-village-services';
    if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Fresh campaign was not activated.');
    const outcome={quest:'Q003',event:'WE001',day:1,outcome:'Completed'};
    Object.assign(g.campaign,{downtime:true,day:2,questStatus:{Q003:'Completed'},history:[outcome],lastQuestOutcome:outcome,
     afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q003:true}});
    g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;g.tiles['0,0'].enemies=[];
    g.hp=3;g.maxHp=12;g.actions=2;g.conditions=['Poisoned','Withered','Inspired'];g.inspired=true;g.noHealUntilTurnEnd=true;
    g.lyra.hp=2;g.gold=49;g.inventory.Aldric=[{key:'loot:LT012',kind:'loot',id:'LT012',qty:1}];
    const prep=ascMasterworksDowntime1061;
    prep.recordPreparation(g,'Aldric','DT05',prep.token(g),{sourceId:'GS01',materialId:'LT055',quantity:1});
    lobbyClose();render();
    const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;return state;
   });
   if(peer){
    const room=`MWVILLAGE${Date.now()}`;
    fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state:saved}));
    await join(owner,room,'Aldric');await join(peer,room,'Lyra');
   }
   await owner.waitForFunction(()=>window.ascMechanics33621?.render);
   await expect(owner.getByRole('button',{name:'Rest · 2 Actions',exact:true})).toHaveCount(0);
   await openActivities(owner);
   const card=activityCard(owner,'Aldric');
   const services=card.getByRole('group',{name:'Stonebrook Village Services'});
   await expect(card).toContainText('Preparation completed: Gathering.');
   const recover=services.getByRole('button',{name:'Recover Health',exact:true});
   const cleanse=services.getByRole('button',{name:'Remove Conditions',exact:true});
   const actions=await owner.evaluate(()=>g.actions);
   await cleanse.click();
   await expect(cleanse).toBeDisabled();
   await recover.click();
   await expect(recover).toBeDisabled();
   const state=page=>page.evaluate(()=>({health:g.hp,conditions:g.conditions,peerHealth:g.lyra.hp,gold:g.gold,day:g.campaign.day,
    ration:g.inventory.Aldric.find(item=>item.id==='LT012')?.qty,actions:g.actions,receipts:ascMasterworksDowntime1061.state(g).receipts}));
   const expected={health:12,conditions:[],peerHealth:2,gold:49,day:2,ration:1,actions,receipts:saved.game.campaign.masterworksPreparation1061.receipts};
   await expect.poll(()=>state(owner)).toEqual(expected);
   if(peer)await expect.poll(()=>state(peer)).toEqual(expected);
  }finally{await context.close();await peerContext?.close();await server.close()}
 });
}

test('Leviathan Chainworks Gathering becomes a visible choice after the Q057 Chain Anchors are cleared',async({browser})=>{
 test.slow();
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);await chooseNewScenario(page,'Q057');
  const start=await page.evaluate(()=>({tiles:g.tiles['0,0'].id,anchors:Object.values(g.campaign.c56Quest.objectives).length,
   access:g.campaign.serviceAccess}));
  expect(start).toEqual({tiles:'L189',anchors:3,access:undefined});
  await page.evaluate(()=>{
   const world=ascEnemyWorld1074,quest=g.campaign.c56Quest;
   const trench=g.pool.find(location=>location.id==='L190');
   g.pool=g.pool.filter(location=>location!==trench);
   g.tiles['0,-1']={...trench,revealed:true,visited:true,enemies:[]};
   const reveal=world.q057RevealTrench(g,'0,-1');
   if(!reveal.changed)throw Error('Kraken Trench did not reveal its boss.');
   g.actions=8;
   for(const [anchorId,anchor] of Object.entries(quest.objectives)){
    const y=anchor.loc==='L190'?-1:0;g.hero={x:0,y};
    while(anchor.hp>0){
     const hit=world.resolveQ057Anchor(g,'Aldric',{tileKey:'0,'+y,anchorId},{turnHero:'Aldric'});
     if(hit.error)throw Error(hit.error);
    }
   }
   const boss=world.find(g,reveal.bossUid).en;
   for(const tile of Object.values(g.tiles))tile.enemies=tile.enemies.filter(enemy=>enemy===boss);
   world.damageEnemy(g,boss,boss.hp-1,{attackerId:'Aldric'});
   render();
  });
  await page.locator('#attack').click();
  await expect.poll(()=>page.evaluate(()=>g.campaign.questStatus.Q057)).toBe('Completed');
  await page.locator('#board .tile[data-key="0,0"] .tname').click();
  await page.waitForFunction(()=>g.hero.x===0&&g.hero.y===0);
  await page.evaluate(()=>{g.lootDeck=['LT039','LT031','LT039'];});
  await page.getByRole('button',{name:/Proceed to Downtime/i}).click();
  const baseline=await page.evaluate(()=>({gold:g.gold,day:g.campaign.day,xp:g.xp}));
  await openActivities(page);
  const card=activityCard(page,'Aldric');
  await card.getByLabel('Material and source').selectOption('GS10:LT039');
  await expect(card.getByLabel('Quantity').locator('option')).toHaveCount(1);
  await card.getByRole('button',{name:'Gather 1 × Steel Ingot',exact:true}).click();
  await expect(card).toContainText('Preparation completed: Gathering.');
  expect(await page.evaluate(()=>({gold:g.gold,day:g.campaign.day,xp:g.xp,
   stock:g.lootDeck,receipt:ascMasterworksDowntime1061.state(g).receipts[0].details}))).toEqual({...baseline,
   stock:['LT031','LT039'],receipt:{sourceId:'GS10',materialId:'LT039',quantity:1}});
 }finally{await context.close();await server.close()}
});

test('Solo profession Gather and Research work alongside finite Masterworks preparation',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);
  await preparationFixture(page);
  await openActivities(page);
  const before=await professionState(page);
  await expect(page.locator('#downtimeActivityStatus')).toContainText('Each Hero may choose one Downtime activity and one Masterworks preparation.');
  await expect(page.locator('#downtimeActivityStatus')).toContainText('each party profession that completed a recipe of any unlocked tier gains 1 Mastery');
  await expect(activityCard(page,'Aldric')).toContainText('Profession Gather');
  await expect(activityCard(page,'Lyra')).toContainText('Profession Research');
  await expect(activityCard(page,'Lyra').getByRole('group',{name:'Blueprint Research'})).toBeVisible();
  await chooseProfession(page,'Aldric','Gather','Blacksmithing');
  const gathered=await spentState(page);
  expect(gathered).toMatchObject({copies:2,lore:1,blueprints:[],activities:[]});
  expect(await professionState(page)).toEqual({...before,choices:{Aldric:{type:'Gather',profession:'Blacksmithing'}},materials:before.materials+2});
  await gather(page);
  await expect(activityCard(page,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await research(page);
  await chooseProfession(page,'Lyra','Research','Artificing');
  await expect.poll(()=>spentState(page)).toEqual({...finished,owned:gathered.owned+2});
  expect(await professionState(page)).toEqual({...before,choices:{Aldric:{type:'Gather',profession:'Blacksmithing'},Lyra:{type:'Research',profession:'Artificing'}},
   research:{...before.research,Lyra:{Artificing:1}},materials:before.materials+4});
 }finally{await context.close();await server.close()}
});

test('A room synchronizes original profession choices and Masterworks receipts across two clients and reconnect',async({browser})=>{
 const server=await isolatedServer(),contextA=await browser.newContext(),contextB=await browser.newContext();
 const code=`MWDT${Date.now()}`;
 try{
  const a=await contextA.newPage(),b=await contextB.newPage();await load(a,server);await load(b,server);
  const save=await preparationFixture(a);
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(a,code,'Aldric');await join(b,code,'Lyra');
  await openActivities(a);await openActivities(b);
  const before=await professionState(a);
  await expect(activityCard(b,'Aldric')).toContainText('This Hero’s player chooses their preparation.');
  await expect(activityCard(b,'Aldric').getByRole('button',{name:'Gather · Blacksmithing',exact:true})).toBeDisabled();
  await gather(a);
  await expect(activityCard(b,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await chooseProfession(b,'Lyra','Research','Artificing');
  await expect.poll(()=>spentState(a)).toEqual({...finished,lore:1,blueprints:[],activities:[{hero:'Aldric',activity:'DT05'}]});
  await research(b);
  await chooseProfession(a,'Aldric','Gather','Blacksmithing');
  const finalSpent=await spentState(a);
  const expectedProfession={...before,choices:{Aldric:{type:'Gather',profession:'Blacksmithing'},Lyra:{type:'Research',profession:'Artificing'}},
   research:{...before.research,Lyra:{Artificing:1}},materials:before.materials+4};
  expect(finalSpent).toEqual({...finished,owned:finalSpent.owned});
  for(const page of [a,b]){
   await expect.poll(()=>spentState(page)).toEqual(finalSpent);
   await expect.poll(()=>professionState(page)).toEqual(expectedProfession);
  }
  await b.close();const fresh=await contextB.newPage();await load(fresh,server);await join(fresh,code,'Lyra');
  await expect.poll(()=>spentState(fresh)).toEqual(finalSpent);
  await expect.poll(()=>professionState(fresh)).toEqual(expectedProfession);
 }finally{await contextA.close();await contextB.close();await server.close()}
});

async function salvageFixture(page,fromStash){
 await preparationFixture(page,fromStash?['Aldric','Lyra','Seraphine']:['Aldric','Lyra']);
 return page.evaluate(fromStash=>{
  const equipment=id=>({key:`equipment:${id}`,kind:'equipment',id,qty:1});
  g.tiles['0,0'].visited=true;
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
 const card=activityCard(page,'Aldric'),picker=card.getByLabel('Item to salvage');
 await card.getByRole('searchbox',{name:'Find salvage item'}).fill('Steel Longsword');
 const label=`Steel Longsword · ${source} → 1 × Steel Ingot`;
 await expect(picker.locator('option').filter({hasText:label})).toHaveCount(1);
 await picker.selectOption({label});
 await card.getByRole('button',{name:'Salvage item',exact:true}).click();
 await expect(card).toContainText('Preparation completed: Salvaging.');
 await expect(card.getByRole('button',{name:'Salvage item',exact:true})).toHaveCount(0);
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
  const unavailable=activityCard(page,'Aldric').locator('details').filter({hasText:'Unavailable items'});
  await unavailable.locator('summary').click();
  await expect(unavailable).toContainText('Rusted Shortsword');
  await expect(unavailable).toContainText('Iron Ore');
  await expect(activityCard(page,'Lyra').getByLabel('Item to salvage')).toContainText('Steel Battle Axe');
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
  await expect(activityCard(peer,'Lyra').getByLabel('Item to salvage')).toContainText('Steel Battle Axe');
  const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,before=persisted();
  await confirmSalvage(owner,'Party Stash');
  await expect(activityCard(peer,'Lyra')).toContainText('The party already completed this activity this Downtime.');
  await expect(activityCard(peer,'Lyra').getByRole('button',{name:'Salvage item',exact:true})).toHaveCount(0);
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

for(const {weapon,name,material,materialName,rarity,title} of [
 {weapon:'EQ003',name:'Iron Longsword',material:'LT031',materialName:'Iron Ore',rarity:'Common',
  title:'A carried weapon can be salvaged after a real Unequip and a peer inventory change'},
 {weapon:'EQ074',name:'Wand of Time',material:'LT067',materialName:'Aether Bloom',rarity:'Epic',
  title:'EQ074 Wand of Time salvages the unequipped physical copy for one Aether Bloom'},
 {weapon:'EQ041',name:'Twinfang Blades',material:'LT039',materialName:'Steel Ingot',rarity:'Epic',
  title:'EQ041 Twinfang Blades salvages the unequipped physical copy for one Steel Ingot'},
])test(title,async({browser})=>{
 test.slow();
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const room=`MWSALVAGEWEAPON${Date.now()}`,file=path.join(server.dir,room+'.json');
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([load(owner,server),load(peer,server)]);
  const saved=await owner.evaluate(({weapon,material,rarity})=>{
   init('Q001',['Aldric','Lyra']);
   g.campaign.instanceId32537='salvage-restored-room';
   if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Could not activate fixture.');
   const outcome={quest:'Q001',day:1,event:'WE001',outcome:'Completed'};
   Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q001:true}});
   g.campaign.questStatus.Q001='Completed';
   g.tiles['0,0'].enemies=[];
   g.inventory.Aldric=[{key:'loot:LT002',kind:'loot',id:'LT002',qty:'1'}];
   g.equipped.Aldric={Weapon:null,Accessory:[]};g.equipped.Lyra={Weapon:'EQ037',Accessory:[]};
   g.lootDeck=[material];g.lootDiscard=[];
   const stock=g.equipmentDecks[rarity],index=stock.indexOf(weapon);
   if(index<0&&weapon!=='EQ003')throw Error(`Missing the stocked ${weapon} copy.`);
   if(index>=0)stock.splice(index,1);
   g.equipmentDecks[rarity]=stock.filter(id=>id!==weapon);
   addInventoryItem('Aldric',weapon,'equipment',1);equipInventoryItem('Aldric',`equipment:${weapon}`);
   if(g.equipped.Aldric.Weapon!==weapon)throw Error(`Failed to equip ${weapon}.`);
   lobbyClose();render();
   const save=serializableGameState();
   save.adventureStarted32723=true;save.game.adventureStarted32723=true;
   return save;
  },{weapon,material,rarity});
  fs.writeFileSync(file,JSON.stringify({room,state:saved}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await Promise.all([openActivities(owner),openActivities(peer)]);
  const card=activityCard(owner,'Aldric'),picker=card.getByLabel('Item to salvage');
  await expect(card).toContainText('Unequip eligible gear first.');
  await expect(picker.getByRole('option',{name:new RegExp(name)})).toHaveCount(0);
  const unequip=async page=>{
   await page.locator('#invTabInventory').click();
   await page.locator('#equippedList .invCard').filter({hasText:/^Weapon:/}).getByRole('button',{name:'Unequip',exact:true}).click();
  };
  await unequip(owner);
  await owner.locator('#invTabDowntime').click();
  await expect.poll(()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game.equipped.Aldric.Weapon).toBeNull();
  const search=card.getByRole('searchbox',{name:'Find salvage item'}),label=`${name} · Inventory → 1 × ${materialName}`;
  await search.fill(weapon);
  await expect(picker.locator('option')).toHaveText(['Choose an item',label]);
  await picker.selectOption({label});
  const oldSequence=JSON.parse(await picker.inputValue()).at(-1);
  await search.focus();
  await unequip(peer);
  await expect.poll(()=>owner.evaluate(()=>ascendance3312().resourceSeq)).toBeGreaterThan(oldSequence);
  await expect.poll(async()=>JSON.parse(await picker.inputValue()).at(-1)).toBeGreaterThan(oldSequence);
  await expect(search).toBeFocused();
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksResearch1061);
  await join(owner,room,'Aldric');
  await openActivities(owner);
  await expect(search).toHaveValue(weapon);
  await expect(picker.locator('option:checked')).toHaveText(label);
  await card.getByRole('button',{name:'Salvage item',exact:true}).click();
  await expect(card).toContainText('Preparation completed: Salvaging.');

  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.inventory.Aldric).toEqual([
   {key:'loot:LT002',kind:'loot',id:'LT002',qty:'1'},{key:`loot:${material}`,kind:'loot',id:material,qty:1},
  ]);
  expect(persisted.equipped.Aldric.Weapon).toBeNull();
  expect(persisted.equipped.Lyra.Weapon).toBeNull();
  expect(persisted.equipmentDecks[rarity].at(-1)).toBe(weapon);
  expect(persisted.lootDeck).toEqual([]);
  expect(persisted.gold).toBe(saved.game.gold);
  expect(persisted.campaign.masterworksPreparation1061.receipts).toHaveLength(1);
  expect(persisted.campaign.masterworksPreparation1061.receipts[0]).toMatchObject({hero:'Aldric',activity:'DT09',
   details:{source:'inventory',itemId:weapon,materialId:material,quantity:1}});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));await server.close()}
});

test('Salvaging filters eligible Equipment, including a newly listed accessory, and excludes consumables',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);await salvageFixture(page,true);
  await page.evaluate(()=>{
   g.inventory.Aldric.push({key:'loot:LT002',kind:'loot',id:'LT002',qty:2});
   g.inventory.Aldric.push({key:'equipment:EQ097',kind:'equipment',id:'EQ097',qty:1});
   g.equipmentDecks.Common=g.equipmentDecks.Common.filter(id=>id!=='EQ097');
   g.lootDeck.push('LT055');
   render();
  });
  await openActivities(page);
  const card=activityCard(page,'Aldric'),picker=card.getByLabel('Item to salvage');
  await expect(picker).not.toContainText('Healing Potion');
  await expect(picker).toContainText('Steel Longsword · Party Stash → 1 × Steel Ingot');
  await card.getByRole('searchbox',{name:'Find salvage item'}).fill('consumable');
  await expect(picker.locator('option')).toHaveText(['Choose an item']);
  await expect(card.getByRole('button',{name:'Salvage item',exact:true})).toBeDisabled();
  await card.getByLabel('Item source').selectOption('inventory');
  await card.getByRole('searchbox',{name:'Find salvage item'}).fill('Accessory Moonleaf');
  const label='Amulet of Vigor · Inventory → 1 × Moonleaf';
  await expect(picker.locator('option')).toHaveText(['Choose an item',label]);
  await picker.selectOption({label});
  await card.getByRole('button',{name:'Salvage item',exact:true}).click();
  await expect(card).toContainText('Preparation completed: Salvaging.');
  expect(await page.evaluate(()=>({
   healing:g.inventory.Aldric.find(row=>row.id==='LT002')?.qty,
   moonleaf:g.inventory.Aldric.find(row=>row.id==='LT055')?.qty,
   stock:g.lootDeck.filter(id=>id==='LT055').length,
   returned:g.equipmentDecks.Common.at(-1),
   remainingStash:g.campaign.partyStash1061.items.length,
  }))).toEqual({healing:2,moonleaf:1,stock:0,returned:'EQ097',remainingStash:1});
 }finally{await context.close();await server.close()}
});

test('iPhone Salvaging keeps controls inside Downtime and returns Refined Iron from a Light Crossbow',async({browser},info)=>{
 const server=await isolatedServer(),context=await browser.newContext({...devices['iPhone 13']});
 try{
  const page=await context.newPage();await load(page,server);await salvageFixture(page,true);
  await page.evaluate(()=>{
   const rarity=equipmentById('EQ053').rarity,deck=g.equipmentDecks[rarity];
   const index=deck.indexOf('EQ053');if(index<0)throw Error('Light Crossbow is missing from its physical equipment supply.');
   deck.splice(index,1);
   g.inventory.Aldric.push({key:'equipment:EQ053',kind:'equipment',id:'EQ053',qty:1});
   g.lootDeck.push('LT038');render();
  });
  await page.locator('[data-phone-command="more"]').click({timeout:10000});
  await page.locator('#phoneMore1074').getByRole('button',{name:'Inventory',exact:true}).click();
  await page.locator('#invTabDowntime').click();
  const card=activityCard(page,'Aldric'),picker=card.getByLabel('Item to salvage');
  const search=card.getByRole('searchbox',{name:'Find salvage item'});
  const source=card.getByLabel('Item source');
  await source.selectOption('inventory');await search.fill('Light Crossbow');
  await picker.selectOption({label:'Light Crossbow · Inventory → 1 × Refined Iron'});
  const readLayout=()=>card.evaluate(card=>{
   const box=card.closest('.inventoryBox'),bounds=box.getBoundingClientRect();
   const controls=Array.from(card.querySelectorAll('[data-salvage-control]:not([data-salvage-control="submit"])'));
   return {boxFits:bounds.left>=-1&&bounds.right<=innerWidth+1,horizontalOverflow:box.scrollWidth-box.clientWidth,
    controls:controls.map(control=>{
     const field=control.closest('fieldset').getBoundingClientRect(),rect=control.getBoundingClientRect();
     const labelText=document.createRange();labelText.selectNodeContents(control.parentElement.firstChild);
     return {kind:control.dataset.salvageControl,inside:rect.left>=field.left&&rect.right<=field.right,
      belowLabel:rect.top>=labelText.getBoundingClientRect().bottom};
    })};
  });
  const measurements=[];
  for(const width of [390,320]){
   await page.setViewportSize({width,height:744});
   const layout=await readLayout();measurements.push({width,...layout});
   expect.soft(layout.boxFits,`inventory box at ${width}px`).toBe(true);
   expect.soft(layout.horizontalOverflow,`horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
   expect.soft(layout.controls,`salvage fields at ${width}px`).toEqual(['search','source','item'].map(kind=>({kind,inside:true,belowLabel:true})));
   await expect(card.getByText('Returns 1 × Refined Iron',{exact:true})).toBeVisible();
  }
  await info.attach('iphone-salvage-layout',{body:JSON.stringify(measurements,null,2),contentType:'application/json'});
  await card.getByRole('button',{name:'Salvage item',exact:true}).click();
  await expect(card).toContainText('Preparation completed: Salvaging.');
  expect(await page.evaluate(()=>({
   refined:g.inventory.Aldric.find(row=>row.id==='LT038')?.qty,
   remaining:g.inventory.Aldric.some(row=>row.id==='EQ053'),
   returned:g.equipmentDecks[equipmentById('EQ053').rarity].at(-1),
  }))).toEqual({refined:1,remaining:false,returned:'EQ053'});
 }finally{await context.close();await server.close()}
});

test('Salvaging excludes an installed enhancement and the equipped base Equipment',async({browser})=>{
 const server=await isolatedServer(),context=await browser.newContext();
 try{
  const page=await context.newPage();await load(page,server);await preparationFixture(page);
  const base=await page.evaluate(()=>{
   g.tiles['1,0']={...structuredClone(LOCS.find(tile=>tile.id==='L089')),revealed:true,visited:true,enemies:[]};
   g.hero.x=1;g.hero.y=0;g.gold=200;
   g.campaign.professionMastery3280={Blacksmithing:7};
   g.campaign.c3SavedFacilities={L089:true};
   g.campaign.knownBlueprints=['BP-XR017'];
   g.inventory.Aldric=[['LT100',1],['LT037',1],['LT039',2]].map(([id,qty])=>({key:`loot:${id}`,id,kind:'loot',qty}));
   g.equipped.Aldric={Weapon:'EQ003',Armor:'EQ086',Accessory:[]};
   g.lootDeck=['LT039'];
   const forge=window.ascMasterworksForge1061;
   const quote=forge.playerQuote(g,'Aldric',{recipeId:'XR017'});
   const target=quote.targets?.find(row=>row.source==='equipped'&&row.slot==='Armor');
   const forged=target&&forge.playerCraftAndInstall(g,'Aldric',{recipeId:'XR017',reference:quote.reference,
    targetReference:target.reference,commandId:'salvage-mounted-test-install'});
   if(!forged||forged.error)throw Error(forged?.error||quote.error||'Could not install test enhancement.');
   render();
   return {gold:g.gold,armor:g.equipped.Aldric.Armor};
  });
  await openActivities(page);
  const card=activityCard(page,'Aldric'),picker=card.getByLabel('Item to salvage');
  await card.getByRole('searchbox',{name:'Find salvage item'}).fill('XR017');
  await expect(picker.locator('option')).toHaveText(['Choose an item']);
  await expect(card.getByRole('button',{name:'Salvage item',exact:true})).toBeDisabled();
  await card.getByRole('searchbox',{name:'Find salvage item'}).fill('Chain Shirt');
  await expect(picker.locator('option')).toHaveText(['Choose an item']);
  const unavailable=card.getByText('Unavailable items (1)',{exact:true});
  if(await unavailable.isVisible()&&!(await unavailable.evaluate(node=>node.parentElement.open)))await unavailable.click();
  await expect(card.getByText(/Chain Shirt.*Attached/)).toBeVisible();
  expect(await page.evaluate(()=>({gold:g.gold,armor:g.equipped.Aldric.Armor,
   attached:g.equippedInstances1061.Aldric.Armor.attachment.id,stock:g.lootDeck}))).toEqual({...base,attached:'XR017',stock:['LT039']});
 }finally{await context.close();await server.close()}
});

const arcaneSalvageCases=[
 {materialId:'LT064',materialName:'Enchanted Dust',itemId:'EQ102',itemName:'Ring of Guarding'},
 {materialId:'LT069',materialName:'Runic Ink',itemId:'EQ096',itemName:'Runed Battlerobes'},
];
async function prepareArcaneSalvage(page,fixture,remaining){
 await preparationFixture(page,['Aldric','Lyra'],{preserveLoot:true});
 return page.evaluate(({fixture,remaining})=>{
  const {itemId,materialId}=fixture;
  g.campaign.day=2;
  g.campaign.history=[structuredClone(g.campaign.lastQuestOutcome)];
  g.tiles['0,0'].visited=true;
  const rarity=equipmentById(itemId).rarity,deck=g.equipmentDecks[rarity],index=deck.indexOf(itemId);
  const fresh=g.lootDeck.filter(id=>id===materialId).length;
  if(index<0||fresh!==2)throw Error('The donor and both printed material cards must start in the physical supplies.');
  deck.splice(index,1);
  g.inventory.Aldric=[{key:`equipment:${itemId}`,kind:'equipment',id:itemId,qty:1}];
  g.inventory.Lyra=[];
  for(let i=remaining;i<fresh;i++)g.lootDiscard.push(...g.lootDeck.splice(g.lootDeck.indexOf(materialId),1));
  render();
  const save=serializableGameState();
  save.adventureStarted32723=save.game.adventureStarted32723=true;
  return {save,rarity,fresh};
 },{fixture,remaining});
}

function inspectArcaneSalvage({fixture,rarity},game=g){
 const {itemId,materialId}=fixture;
 const held=id=>game.inventory.Aldric.filter(row=>row.id===id).reduce((qty,row)=>qty+Number(row.qty),0);
 return {donor:held(itemId),stockedDonor:game.equipmentDecks[rarity].filter(id=>id===itemId).length,
  material:held(materialId),stockedMaterial:game.lootDeck.filter(id=>id===materialId).length,
  discardedMaterial:game.lootDiscard.filter(id=>id===materialId).length,
  receipts:game.campaign.masterworksPreparation1061?.receipts||[],gold:game.gold,actions:game.actions};
}

test('LT064 and LT069 System 039 Salvaging transfers its last physical supply and blocks exhausted supply in authenticated rooms',async({browser},info)=>{
 test.setTimeout(150000);
 const server=await isolatedServer(),contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const proof=[];
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  for(const page of [owner,peer])page.on('dialog',dialog=>dialog.dismiss());
  for(const fixture of arcaneSalvageCases)for(const remaining of [1,0])await test.step(`${fixture.materialName}, ${remaining} available`,async()=>{
   await Promise.all([load(owner,server),load(peer,server)]);
   const {save,rarity,fresh}=await prepareArcaneSalvage(owner,fixture,remaining),room=`MWSALVAGE${fixture.materialId}${remaining}${Date.now()}`;
   const file=path.join(server.dir,`${room}.json`),inspect={fixture,rarity};
   fs.writeFileSync(file,JSON.stringify({room,state:save}));
   await join(owner,room,'Aldric');await join(peer,room,'Lyra');
   await openActivities(owner);
   const persisted=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const before=inspectArcaneSalvage(inspect,persisted());
   expect(before).toMatchObject({donor:1,stockedDonor:0,material:0,stockedMaterial:remaining,discardedMaterial:fresh-remaining,receipts:[]});
   const card=activityCard(owner,'Aldric');
   const label=`${fixture.itemName} · Inventory → 1 × ${fixture.materialName}`;
   if(remaining){
    await card.getByRole('searchbox',{name:'Find salvage item'}).fill(fixture.itemName);
    await card.getByLabel('Item to salvage').selectOption({label});
    await card.getByRole('button',{name:'Salvage item',exact:true}).click();
    await expect(card).toContainText('Preparation completed: Salvaging.');
    const expected={...before,donor:0,stockedDonor:1,material:1,stockedMaterial:0,receipts:[{
     hero:'Aldric',activity:'DT09',details:{source:'inventory',itemId:fixture.itemId,materialId:fixture.materialId,quantity:1},
    }]};
    await expect.poll(()=>inspectArcaneSalvage(inspect,persisted())).toEqual(expected);
    await expect.poll(()=>peer.evaluate(inspectArcaneSalvage,inspect)).toEqual(expected);
   }else{
    const unavailable=card.locator('details').filter({hasText:'Unavailable items'});
    await unavailable.locator('summary').click();
    await expect(unavailable).toContainText(fixture.itemName);
    await expect(unavailable).toContainText(fixture.materialName);
    await expect(unavailable).toContainText('available Loot supply');
    await expect(card.getByLabel('Item to salvage').locator('option').filter({hasText:label})).toHaveCount(0);
    expect(inspectArcaneSalvage(inspect,persisted())).toEqual(before);
    expect(await peer.evaluate(inspectArcaneSalvage,inspect)).toEqual(before);
   }
   proof.push({fixture,fresh,before,after:inspectArcaneSalvage(inspect,persisted())});
  });
 }finally{
  await info.attach('arcane-material-salvage',{body:JSON.stringify(proof),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));await server.close();
 }
});
