'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-beast-rewards-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});


async function openEncounter(page,id,severity,loot,carried){
 page.on('dialog',dialog=>dialog.accept('1'));
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready?.()&&window.ascQuestTransition33626?.ready?.());
 await page.evaluate(({id,severity,loot,carried})=>{
  init('Q003',['Aldric']);
  const forest=g.pool.find(tile=>tile.id==='L001');
  const printed=structuredClone(ENCS.find(card=>card.id===id));
  if(!forest||!printed)throw Error('Expected the printed Forest Path and Encounter.');
  if(g.lootDeck.filter(id=>id==='LT082').length!==2||g.lootDeck.filter(id=>id==='LT084').length!==2||
     g.lootDeck.filter(id=>id==='LT087').length!==2||g.lootDeck.filter(id=>id==='LT086').length!==1)throw Error('Wrong fresh beast material stock.');
  if(id==='EN004'&&['LT079','LT080'].some(item=>g.lootDeck.filter(card=>card===item).length!==1))
   throw Error('Expected one printed Wolf Pelt and Wolf Fang.');
  if(id==='EN025'&&['LT075','LT056','LT065'].some(item=>!g.lootDeck.includes(item)))
   throw Error('Expected physical Raider War Paint, Kingsroot, and Arcane Resin.');
  const placement=legal(forest,heroPos('Aldric')).find(option=>option.dir==='E');
  if(!placement)throw Error('Forest Path must have a printed route from Stonebrook.');
  g.tiles['1,0']={...forest,edges:placement.edges,enc:true,revealed:true,revealResolved:true,visited:false,enemies:[]};
  g.pool=g.pool.filter(tile=>tile!==forest);
  g.encDeck=[{...printed,fixedSeverity:severity}];g.encDiscard=[];
  g.lootDeck=loot;g.lootDiscard=[];
  g.inventory.Aldric=carried.map(([item,qty])=>{
   const kind=item.startsWith('EQ')?'equipment':'loot';
   if(kind==='equipment'){
    const deck=Object.values(g.equipmentDecks).find(deck=>deck.includes(item));
    if(!deck||qty!==1)throw Error('Expected one available equipment ingredient.');
    deck.splice(deck.indexOf(item),1);
   }
   return {id:item,kind,key:kind+':'+item,qty};
  });
  g.gold=400;g.actions=3;
  g.campaign.instanceId32537='native-beast-'+id;
  g.adventureStarted32723=true;
  lobbySetMultiplayerControls('local','LOCAL-BEAST-'+id,'Aldric');lobbyClose();render();
 },{id,severity,loot,carried});
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(id=>pEnc?.card?.id===id,id);
 await page.locator('#resolveEnc').click();
 await page.waitForFunction(()=>!pEnc);
}

async function defeats(page,count,onStep){
 for(let left=count;left>0;left--){
  // Keep the printed Enemy and its receipt identity, using a prepared late-combat Health value.
  await page.evaluate(()=>{for(const enemy of g.tiles['1,0'].enemies)enemy.hp=1;render()});
  const dialog=page.locator('#firstVisitDialog1061');
  if(await dialog.isVisible())await dialog.getByRole('button',{name:'Decline this feature'}).click();
  await expect(page.locator('#attack')).toBeEnabled();
  await page.locator('#attack').click();
  await page.waitForFunction(left=>g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).length===left,left-1);
  if(onStep)await onStep(left-1);
 }
}

async function forge(page,profession,recipe,tool,gold){
 await page.evaluate(profession=>{
  const save=buildSaveFile('Earned beast materials'),game=save.state.game,c=game.campaign;
  const tile=structuredClone(LOCS.find(tile=>tile.id==='L089'));
  game.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[]}};
  game.hero={x:0,y:0};game.actions=3;
  const end={quest:'Q025',event:'WE009',day:1,outcome:'Completed'};
  Object.assign(c,{currentQuest:'Q025',activeEvent:'WE009',day:2,downtime:true,lastQuestOutcome:end,history:[end],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q025:true},serviceAccess:{L089:true},c3SavedFacilities:{L089:true},
   professionMastery3280:{[profession]:7},factionReputation3342:{}});
  c.questStatus.Q025='Completed';
  c.questRewardReceipts33622={[c.instanceId32537+':WE009:Q025:1']:{quest:'Q025',event:'WE009',day:1,outcome:'Completed'}};
  closeInventory();lobbyClose();applyLoadedSave(save);
 },profession);
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).evaluate(button=>button.click());
 await page.locator('#invTabDowntime').evaluate(button=>button.click());
 await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).evaluate(button=>button.click());
 await page.waitForFunction(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type==='Craft');
 await page.locator('#invTabCrafting').evaluate(button=>button.click());
 await page.locator('#craftSearch').fill(recipe);
 const row=page.locator('#craftingList .craftRecipe').filter({hasText:recipe+' —'});
 await expect(row).toContainText('Tool: '+tool);
 expect(await page.evaluate(recipe=>ascDowntimeRules33622.craftState(g,'Aldric',recipe),recipe)).toMatchObject({goldSpent:gold});
 const craft=row.getByRole('button',{name:'Craft',exact:true});
 await expect(craft).toBeEnabled();
 await craft.evaluate(button=>button.click());
}

const held=(page,id)=>page.evaluate(id=>(g.inventory.Aldric||[]).filter(item=>item.id===id).reduce((n,item)=>n+Number(item.qty||0),0),id);
test('Warg Hunt choice earns its physical Fang and opens Warg-Hunter Crossbow at High Forge',async({page})=>{
 await openEncounter(page,'EN005',3,['LT087','LT084'],[['LT087',1],['LT086',1],['LT039',2]]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E029']);
 await expect(page.locator('#beastEncounterReward1061')).toBeHidden();
 await defeats(page,1);
 const dialog=page.locator('#firstVisitDialog1061');
 if(await dialog.isVisible())await dialog.getByRole('button',{name:'Decline this feature'}).click();
 const panel=page.locator('#beastEncounterReward1061');
 await expect(panel.getByRole('button',{name:'Gain 25 Gold'})).toBeEnabled();
 await panel.getByRole('button',{name:'Draw one source-matched Loot card'}).click();
 await expect.poll(()=>held(page,'LT087')).toBe(2);
 expect(await page.evaluate(()=>({gold:g.gold,stock:g.lootDeck}))).toEqual({gold:400,stock:['LT084']});
 await forge(page,'Blacksmithing','CR033','Master Forge',85);
 await expect.poll(()=>held(page,'EQ114')).toBe(1);
 expect(await page.evaluate(()=>({gold:g.gold,actions:g.actions,stock:g.equipmentDecks.Rare.filter(id=>id==='EQ114').length,discard:g.lootDiscard.sort()}))).toEqual({
  gold:315,actions:3,stock:0,discard:['LT039','LT039','LT086','LT087','LT087'],
 });
});

test('Spider Webs draws both stocked Venom Sacs after its high-Severity battle and crafts Venomfang',async({page})=>{
 await openEncounter(page,'EN012',5,['LT084','LT084','LT087'],[['LT064',1],['EQ038',1]]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E022','E022']);
 expect(await held(page,'LT084')).toBe(0);
 await defeats(page,2);
 await expect.poll(()=>held(page,'LT084')).toBe(2);
 expect(await page.evaluate(()=>g.lootDeck)).toEqual(['LT087']);
 await forge(page,'Enchanting','CR114','Arcane Forge',205);
 await expect.poll(()=>held(page,'EQ040')).toBe(1);
 expect(await held(page,'EQ038')).toBe(0);
 expect(await page.evaluate(()=>({gold:g.gold,actions:g.actions,stock:g.equipmentDecks.Epic.filter(id=>id==='EQ040').length,discard:g.lootDiscard.sort()}))).toEqual({
  gold:195,actions:3,stock:0,discard:['LT064','LT084','LT084'],
 });
});

test('LT082 Warg Hunt transfers one physical Thick Beast Hide and Fortress Plate spends it with one Thick Hide',async({page})=>{
 await openEncounter(page,'EN005',3,['LT084','LT082'],[['LT039',6],['LT100',2],['LT050',1]]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E029']);
 await expect(page.locator('#beastEncounterReward1061')).toBeHidden();
 await defeats(page,1);
 const dialog=page.locator('#firstVisitDialog1061');
 if(await dialog.isVisible())await dialog.getByRole('button',{name:'Decline this feature'}).click();
 const draw=page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'});
 await draw.click();
 await expect.poll(()=>held(page,'LT082')).toBe(1);
 expect(await page.evaluate(()=>({gold:g.gold,stock:g.lootDeck}))).toEqual({gold:400,stock:['LT084']});
 await forge(page,'Blacksmithing','CR093','Master Forge',175);
 await expect.poll(()=>held(page,'EQ093')).toBe(1);
 expect(await page.evaluate(()=>({
  gold:g.gold,actions:g.actions,stock:g.equipmentDecks.Epic.filter(id=>id==='EQ093').length,discard:g.lootDiscard
 }))).toEqual({gold:225,actions:3,stock:0,discard:[...Array(6).fill('LT039'),'LT100','LT100','LT050','LT082']});
});

test('LT050 Warg Hunt gives a stocked Thick Hide and Fortress Plate uses both ordinary Hides',async({page})=>{
 await openEncounter(page,'EN005',3,['LT084','LT050'],[['LT039',6],['LT100',2],['LT050',1]]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E029']);
 expect(await held(page,'LT050')).toBe(1);
 await expect(page.locator('#beastEncounterReward1061')).toBeHidden();
 await defeats(page,1);
 const dialog=page.locator('#firstVisitDialog1061');
 if(await dialog.isVisible())await dialog.getByRole('button',{name:'Decline this feature'}).click();
 await page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'}).click();
 await expect.poll(()=>held(page,'LT050')).toBe(2);
 expect(await page.evaluate(()=>g.lootDeck)).toEqual(['LT084']);

 await forge(page,'Blacksmithing','CR093','Master Forge',175);
 await expect.poll(()=>held(page,'EQ093')).toBe(1);
 expect(await held(page,'LT050')).toBe(0);
 expect(await held(page,'LT082')).toBe(0);
 expect(await page.evaluate(()=>g.lootDiscard.filter(id=>id==='LT050'))).toEqual(['LT050','LT050']);
});

test('Wolf Pack naturally awards one stocked Wolf Fang after the second actual Wolf across a saved combat',async({page})=>{
 await openEncounter(page,'EN004',3,['LT080','LT084'],[]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E020','E020']);
 expect(await held(page,'LT080')).toBe(0);
 await defeats(page,2,async left=>{
  if(left!==1)return;
  expect(await held(page,'LT080')).toBe(0);
  const before=await page.evaluate(()=>buildSaveFile('One Wolf remains'));
  expect(before.state.game.lootDeck).toEqual(['LT080','LT084']);
  await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},before);
  expect(await held(page,'LT080')).toBe(0);
 });
 await expect.poll(()=>held(page,'LT080')).toBe(1);
 const finish=await page.evaluate(()=>({stock:g.lootDeck,gold:g.gold,
  reward:Object.values(g.beastEncounterRewards1061).find(row=>row.cardId==='EN004').reward,
  active:g.activeEncounter320?.id??null}));
 expect(finish).toEqual({stock:['LT084'],gold:400,reward:{choice:'loot',gold:0,lootIds:['LT080']},active:null});
 const saved=await page.evaluate(()=>buildSaveFile('Earned Wolf Fang'));
 await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},saved);
 expect(await held(page,'LT080')).toBe(1);
 expect(await page.evaluate(()=>g.lootDeck)).toEqual(['LT084']);
});

test('Beastmaster Hunt pays 35 Gold and earns Raider War Paint for a native Goblinbane Oil craft',async({page})=>{
 await openEncounter(page,'EN025',1,['LT075','LT074'],[['LT056',1],['LT065',1]]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E020','E001']);
 expect(await page.evaluate(()=>g.gold)).toBe(400);
 await defeats(page,2,async left=>{
  if(left===1){expect(await held(page,'LT075')).toBe(0);expect(await page.evaluate(()=>g.gold)).toBe(400);}
 });
 await expect.poll(()=>held(page,'LT075')).toBe(1);
 const earned=await page.evaluate(()=>({gold:g.gold,stock:g.lootDeck,
  receipt:g.goldLedger1067.entries.at(-1),
  reward:Object.values(g.beastEncounterRewards1061).find(row=>row.cardId==='EN025').reward}));
 expect(earned).toMatchObject({gold:435,stock:['LT074'],receipt:{delta:35,source:'Encounter reward',cardId:'EN025'},
  reward:{choice:'loot',gold:35,lootIds:['LT075']}});
 await page.evaluate(()=>{
  const save=buildSaveFile('Earned Raider War Paint'),game=save.state.game,c=game.campaign;
  const town=game.tiles['0,0'];
  if(town?.id!=='L000'||!town.edges)throw Error('The original Stonebrook Location must still be present.');
  game.tiles={'0,0':{...town,revealed:true,visited:true,revealResolved:true,enemies:[]}};
  game.hero={x:0,y:0};game.actions=3;
  const prior={event:'WE001',quest:'Q001',day:1,outcome:'Completed'},end={event:'WE001',quest:'Q003',day:2,outcome:'Completed'};
  Object.assign(c,{currentQuest:'Q003',activeEvent:'WE001',day:3,downtime:true,lastQuestOutcome:end,history:[prior,end],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q003:true},
   professionMastery3280:{Alchemy:7},factionReputation3342:{},defeatedEnemyNames:['Goblin Captain']});
  Object.assign(c.questStatus,{Q001:'Completed',Q003:'Completed'});
  closeInventory();lobbyClose();applyLoadedSave(save);
 });
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).evaluate(button=>button.click());
 await page.locator('#invTabDowntime').evaluate(button=>button.click());
 await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).evaluate(button=>button.click());
 await page.waitForFunction(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type==='Craft');
 await page.locator('#invTabCrafting').evaluate(button=>button.click());await page.locator('#craftSearch').fill('CR176');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR176 —'});
 await expect(recipe).toContainText('Tool: Alchemy Kit');
 expect(await page.evaluate(()=>ascDowntimeRules33622.craftState(g,'Aldric','CR176'))).toMatchObject({goldSpent:30});
 await recipe.getByRole('button',{name:'Craft',exact:true}).evaluate(button=>button.click());
 await expect.poll(()=>page.evaluate(()=>({
  gold:g.gold,actions:g.actions,stock:g.lootDeck,spent:g.lootDiscard,
  oil:g.craftedSpecials?.find(record=>record.recipeId==='CR176')
 }))).toMatchObject({gold:405,actions:3,stock:['LT074'],spent:['LT075','LT056','LT065'],
  oil:{owner:'Aldric',name:'Goblinbane Oil',resultId:'Consumable'}});
 for(const id of ['LT075','LT056','LT065'])expect(await held(page,id)).toBe(0);
});
