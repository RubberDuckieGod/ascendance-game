'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');

function forgeSave(hosted){
 init('Q025',hosted?['Aldric','Lyra']:['Aldric']);
 lobbySetMultiplayerControls('local','DUELIST-FORGE','Aldric');
 lobbyClose();
 g.campaign.instanceId32537='duelist-rapier-craft';
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected Masterworks Downtime.');
 const forge=structuredClone(LOCS.find(row=>row.id==='L089'));
 g.tiles['0,1']={...forge,revealed:true,visited:true,revealResolved:true,enemies:[]};
 g.hero={x:0,y:1};g.gold=100;g.actions=3;g.lootDiscard=[];
 const win={event:'WE009',quest:'Q025',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:win,history:[win],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q025:true},
  professionMastery3280:{Blacksmithing:4},factionReputation3342:{}});
 g.campaign.questStatus.Q025='Completed';
 const visits=ascFirstVisit1061.campaignState(g).used;
 for(const location of ['L088','L089'])visits[location]={hero:'Aldric',quest:'Q025',day:1,declined:true};
 for(const [id,quantity] of [['LT039',2],['LT097',1],['LT051',1]]){
  for(let copy=0;copy<quantity;copy++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing stocked ingredient '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem('Aldric',id,'loot',quantity);
 }
 const rare=g.equipmentDecks.Rare;
 if(!rare.includes('EQ010')){
  const holder=g.partyHeroes.find(hero=>heroInventory(hero).some(item=>item.id==='EQ010'));
  if(!holder||!removeInventoryEntry(holder,'equipment:EQ010'))throw Error('Expected one initially carried or stocked Rare Rapier.');
  rare.push('EQ010');
 }
 if(rare.filter(id=>id==='EQ010').length!==1)throw Error('Expected one Rare Rapier.');
 g.adventureStarted32723=true;
 render();
 return buildSaveFile('Duelist’s Rapier at the Master Forge');
}

function inspect(game=g){
 const rows=game.inventory.Aldric;
 const qty=id=>rows.filter(row=>row.id===id).reduce((total,item)=>total+Number(item.qty||0),0);
 return {gold:game.gold,steel:qty('LT039'),silver:qty('LT097'),leather:qty('LT051'),
  owned:qty('EQ010')+Number(game.equipped.Aldric.Weapon==='EQ010'),
  stock:game.equipmentDecks.Rare.filter(id=>id==='EQ010').length,discard:[...game.lootDiscard],
  weapon:game.equipped.Aldric.Weapon};
}

async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascDowntime33622);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',{},{timeout:12000});
}
async function craftButton(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR021');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:/CR021 — Duelist.s Rapier/});
 await expect(recipe.locator('.craftMeta')).toContainText('Tier III · 5 Actions · 80 Gold · Tool: Master Forge');
 for(const label of ['Steel Ingot x2','Silver Ingot x1','Fine Leather x1'])await expect(recipe).toContainText(label);
 return recipe.getByRole('button',{name:'Craft',exact:true});
}
async function equip(page){
 await page.locator('#invTabInventory').click();
 const item=page.locator('#inventoryList .invCard').filter({hasText:/Duelist.s Rapier/});
 await item.getByRole('button',{name:'Equip',exact:true}).click();
}

const paid={gold:25,steel:0,silver:0,leather:0,owned:1,stock:0,discard:['LT039','LT039','LT097','LT051']};

test('CR021 solo Master Forge crafts the only stocked Duelist’s Rapier at printed Tier III, consumes its exact materials, and reloads equipped',async({page})=>{
 await open(page);
 const save=await page.evaluate(forgeSave,false);
 const unavailable=structuredClone(save);
 unavailable.state.game.campaign.facilityChanges={L089:{disabled:['Master Forge']}};
 await page.evaluate(data=>{applyLoadedSave(data);lobbyClose()},unavailable);
 const before=await page.evaluate(inspect);
 expect(before).toMatchObject({gold:100,steel:2,silver:1,leather:1,owned:0,stock:1,discard:[]});
 await expect(await craftButton(page)).toBeDisabled();
 expect(await page.evaluate(inspect)).toEqual(before);
 await page.evaluate(data=>{closeInventory();applyLoadedSave(data);lobbyClose()},save);
 await (await craftButton(page)).click();
 await expect.poll(()=>page.evaluate(inspect)).toEqual({...paid,weapon:before.weapon});
 await equip(page);
 await expect.poll(()=>page.evaluate(inspect)).toEqual({...paid,weapon:'EQ010'});
 const finished=await page.evaluate(()=>buildSaveFile('Crafted Duelist’s Rapier'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(saved=>{applyLoadedSave(saved);lobbyClose()},finished);
 expect(await page.evaluate(inspect)).toEqual({...paid,weapon:'EQ010'});
});

test('CR021 two owners receive the one physical Rare Duelist’s Rapier and retain it after a room rejoin',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const frames=[];
 try{
  for(const page of [owner,peer])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,frame=>{
    const packet=JSON.parse(String(frame.payload));
    if(packet.type.startsWith('DOWNTIME_'))frames.push({direction,...packet});
   });
  });
  await Promise.all([open(owner),open(peer)]);
  const {state}=await owner.evaluate(forgeSave,true),room='DUELISTCR021'+Date.now();
  const dir=path.join(process.env.TMPDIR||'/tmp',`catalogue-${process.env.CATALOGUE_NATIVE_RUN||'second'}-rooms`);
  const file=path.join(dir,room+'.json');
  await fs.mkdir(dir,{recursive:true});
  await fs.writeFile(file,JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  const before=await owner.evaluate(inspect);
  await (await craftButton(owner)).click();
  for(const page of [owner,peer])await expect.poll(()=>page.evaluate(inspect)).toEqual({...paid,weapon:before.weapon});
  const persisted=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(inspect(persisted)).toEqual({...paid,weapon:before.weapon});
  expect(frames.some(frame=>frame.direction==='framesent'&&frame.data?.recipeId==='CR021')).toBe(true);
  await open(peer);await join(peer,room,'Lyra');
  await expect.poll(()=>peer.evaluate(inspect)).toEqual({...paid,weapon:before.weapon});
 }finally{
  await info.attach('CR021 room craft trace',{contentType:'application/json',body:JSON.stringify(frames)});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
