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


async function openEncounter(page,id,severity,loot,carried,weapon=null,{quest='Q003',prior=null,actions=3,soloParty=['Aldric']}={}){
 page.on('dialog',dialog=>dialog.accept('1'));
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready?.()&&window.ascQuestTransition33626?.ready?.());
 await page.evaluate(stageBeastEncounter,{id,severity,loot,carried,weapon,quest,prior,actions,soloParty});
 await enterBeastEncounter(page,id);
}

function stageBeastEncounter({id,severity,loot,carried,weapon,quest='Q003',prior,hosted=false,actions=3,soloParty=['Aldric'],siteId}){
  init(quest,hosted?['Aldric','Lyra']:soloParty);
  const locationId=siteId||(id==='EN007'?'L047':'L001'),source=g.pool.find(tile=>tile.id===locationId);
  const printed=structuredClone(ENCS.find(card=>card.id===id));
  if(!source||!printed)throw Error('Expected the printed Encounter Location and card.');
  if(g.lootDeck.filter(id=>id==='LT082').length!==2||g.lootDeck.filter(id=>id==='LT084').length!==2||
     g.lootDeck.filter(id=>id==='LT087').length!==2||g.lootDeck.filter(id=>id==='LT086').length!==2)throw Error('Wrong fresh beast material stock.');
  if(loot.includes('LT085')&&g.lootDeck.filter(card=>card==='LT085').length!==1)throw Error('Expected one printed Beast Heart.');
  if(loot.includes('LT078')&&g.lootDeck.filter(card=>card==='LT078').length!==1)throw Error('Expected one printed Captain Crest.');
  if(loot.includes('LT091')&&g.lootDeck.filter(card=>card==='LT091').length!==1)throw Error('Expected one printed Spider Matriarch Fang.');
  if(id==='EN007'){
   if(['LT075','LT077'].some(item=>g.lootDeck.filter(card=>card===item).length!==1))
    throw Error('Expected one printed Raider War Paint and one Archer Bowstring.');
   g.tiles['0,0'].enemies=[];
  }
  if(id==='EN004'&&['LT079','LT080'].some(item=>g.lootDeck.filter(card=>card===item).length!==1))
   throw Error('Expected one printed Wolf Pelt and Wolf Fang.');
  if(id==='EN025'&&(g.lootDeck.filter(item=>item==='LT075').length!==1||['LT056','LT065'].some(item=>!g.lootDeck.includes(item))))
   throw Error('Expected physical Raider War Paint, Kingsroot, and Arcane Resin.');
  const placement=legal(source,heroPos('Aldric')).find(option=>option.dir==='E');
  if(!placement)throw Error('The Encounter Location must have a printed route from Stonebrook.');
  g.tiles['1,0']={...source,edges:placement.edges,enc:true,revealed:true,revealResolved:true,visited:false,enemies:[]};
  g.pool=g.pool.filter(tile=>tile!==source);
  g.encDeck=[{...printed,fixedSeverity:severity}];g.encDiscard=[];
  g.lootDeck=prior?.stock??loot;g.lootDiscard=[];
  g.inventory.Aldric=prior?.items??carried.map(([item,qty])=>{
   const kind=item.startsWith('EQ')?'equipment':'loot';
   if(kind==='equipment'){
    const deck=Object.values(g.equipmentDecks).find(deck=>deck.includes(item));
    if(!deck||qty!==1)throw Error('Expected one available equipment ingredient.');
    deck.splice(deck.indexOf(item),1);
   }
   return {id:item,kind,key:kind+':'+item,qty};
  });
  if(weapon){
   const deck=Object.values(g.equipmentDecks).find(stock=>stock.includes(weapon));
   if(!deck)throw Error('Expected the stocked Weapon '+weapon+'.');
   deck.splice(deck.indexOf(weapon),1);
   addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
   g.equipped.Aldric.Weapon=weapon;
  }
  g.gold=400;g.actions=actions;
  g.campaign.instanceId32537='native-beast-'+id;
  g.adventureStarted32723=true;
  if(!hosted)lobbySetMultiplayerControls('local','LOCAL-BEAST-'+id,'Aldric');
  lobbyClose();render();
  if(hosted)return serializableGameState();
}

async function enterBeastEncounter(page,id){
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
  const targetNames=await page.evaluate(()=>basicAttackTargetOptions('Aldric').map(target=>target.en.name));
  await page.locator('#attack').click();
  if(targetNames.length>1){
   const targetDialog=page.getByRole('dialog',{name:'Choose attack target',exact:true});
   await targetDialog.getByRole('button',{name:targetNames[0]}).first().click();
  }
  const normalAttack=page.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true})
   .getByRole('button',{name:'Keep normal Attack',exact:true});
  const remaining=()=>page.evaluate(()=>g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).length);
  await expect.poll(async()=>await normalAttack.isVisible()||(await remaining())===left-1).toBe(true);
  if(await normalAttack.isVisible())await normalAttack.click();
  await expect.poll(remaining).toBe(left-1);
  if(onStep)await onStep(left-1);
 }
}

async function forge(page,profession,recipe,tool,gold,{siteId='L089',mastery=7}={}){
 await page.evaluate(({profession,siteId,mastery})=>{
  const save=buildSaveFile('Earned beast materials'),game=save.state.game,c=game.campaign;
  const tile=structuredClone(LOCS.find(tile=>tile.id===siteId));
  game.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[]}};
  game.hero={x:0,y:0};game.actions=3;
  const end={quest:'Q025',event:'WE009',day:1,outcome:'Completed'};
  Object.assign(c,{currentQuest:'Q025',activeEvent:'WE009',day:2,downtime:true,lastQuestOutcome:end,history:[end],
   afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q025:true},serviceAccess:{[siteId]:true},c3SavedFacilities:{[siteId]:true},
   professionMastery3280:{[profession]:mastery},factionReputation3342:{}});
  c.questStatus.Q025='Completed';
  c.questRewardReceipts33622={[c.instanceId32537+':WE009:Q025:1']:{quest:'Q025',event:'WE009',day:1,outcome:'Completed'}};
  closeInventory();lobbyClose();applyLoadedSave(save);
 },{profession,siteId,mastery});
 await page.locator('#questTransition').getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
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

function stageSalveFight({earned,room=false}){
 init('Q004',room?['Aldric','Lyra']:['Aldric']);
 const forest=g.pool.find(tile=>tile.id==='L001');
 g.tiles={'0,0':{...forest,edges:{E:true},revealed:true,revealResolved:true,visited:true,enemies:[encounterEnemy320('E029')]}};
 if(room){
  const offsite=g.pool.find(tile=>tile.id==='L002');
  g.tiles['1,0']={...offsite,edges:{W:true},revealed:true,revealResolved:true,visited:true,enemies:[]};
  Object.assign(g.lyra,{x:1,y:0,hp:8,actions:0});
 }
 g.pool=g.pool.filter(tile=>!Object.values(g.tiles).some(site=>site.id===tile.id));
 g.equipped.Aldric={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 Object.assign(g,{hp:14,actions:3,heroHand:[],activeHero:'Aldric',adventureStarted32723:true});
 g.campaign.instanceId32537=room?'salve-room-fixture':'salve-solo-fixture';
 g.inventory.Aldric=earned?.inventory.Aldric||[{id:'LT194',kind:'loot',key:'loot:LT194',qty:1}];
 g.lootDiscard=earned?.lootDiscard||[];
 g.craftedSpecials=earned?.craftedSpecials||[{recipeId:'CR177',resultId:'LT194',name:'Warg-Hunter Salve',owner:'Aldric',at:'2026-01-01T00:00:00.000Z'}];
 if(!room)lobbySetMultiplayerControls('local','SALVE-SOLO','Aldric');
 lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return state;
}

function salveFightState(game=g){
 const log=game.adventureLog||[],hits=log.filter(row=>row.includes('ENEMY ATTACK — Warg')&&row.includes('Aldric'));
 return {round:game.round,phase:game.phase,hp:game.hp,actions:game.actions,
  owned:game.inventory.Aldric.filter(row=>row.id==='LT194').reduce((sum,row)=>sum+row.qty,0),
  discards:game.lootDiscard.filter(row=>row==='LT194').length,ready:!!game.wargHunterSalve1061?.Aldric,
  raw:Number(hits[0]?.match(/Pre-Reaction Damage (\d+)/)?.[1]||0),
  reductions:log.filter(row=>row.includes('Warg-Hunter Salve: Aldric prevents')).length};
}

async function useSalve(page){
 await page.evaluate(()=>openInventory());
 const salve=page.locator('#inventoryList .invCard').filter({hasText:'Warg-Hunter Salve'}).getByRole('button',{name:'Use',exact:true});
 await salve.click();
 await expect.poll(()=>page.evaluate(salveFightState)).toMatchObject({actions:3,owned:0,discards:1,ready:true});
 await expect(page.locator('#inventoryList')).toContainText('ready against the next damaging Warg Attack');
 await page.evaluate(()=>closeInventory());
}

function verifySalveHit(result){
 expect(result.raw).toBeGreaterThan(0);
 expect(result).toMatchObject({round:2,ready:false,owned:0,discards:1,reductions:1,
  hp:14-Math.max(0,result.raw-2)});
}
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

test('Two real Warg Hunts transfer one stocked Warg Hide each on their own defeat',async({page})=>{
 const read=()=>page.evaluate(()=>({stock:g.lootDeck,items:g.inventory.Aldric,
  marker:g.campaign.wargHideStock1061,quest:g.campaign.currentQuest}));
 let prior=null;
 for(const [index,quest] of ['Q003','Q004'].entries()){
  page.removeAllListeners('dialog');
  await openEncounter(page,'EN005',3,['LT086','LT086','LT084'],[],null,{quest,prior});
  const stockAtStart=await read();
  expect(stockAtStart.marker).toBe(2);
  expect(stockAtStart.stock.filter(id=>id==='LT086')).toHaveLength(2-index);
  expect(await held(page,'LT086')).toBe(index);
  expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E029']);
  await expect(page.locator('#beastEncounterReward1061')).toBeHidden();
  await defeats(page,1);
  const dialog=page.locator('#firstVisitDialog1061');
  if(await dialog.isVisible())await dialog.getByRole('button',{name:'Decline this feature'}).click();
  await page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'}).click();
  await expect.poll(()=>held(page,'LT086')).toBe(index+1);
  prior=await read();
  expect(prior.quest).toBe(quest);
  expect(prior.stock.filter(id=>id==='LT086')).toHaveLength(1-index);
 }
 expect(prior.stock).toEqual(['LT084']);
 const saved=await page.evaluate(()=>buildSaveFile('Two Warg Hides from two hunts'));
 await page.evaluate(payload=>{lobbyClose();applyLoadedSave(payload)},saved);
 expect(await read()).toEqual(prior);
});

test('CR177 solo loads a legacy Salve history without restoring spent Loot or giving a usable Salve',async({page},info)=>{
 await openBear(page);
 const history={recipeId:'CR177',resultId:'Consumable',name:'Warg-Hunter Salve',owner:'Aldric',at:'2026-01-01T00:00:00.000Z'};
 const spent=['LT087','LT055','LT085'];
 const legacy=await page.evaluate(stageSalveFight,{earned:{inventory:{Aldric:[]},lootDiscard:spent,craftedSpecials:[history]}});
 legacy.game.lootDeck=legacy.game.lootDeck.filter(id=>id!=='LT085'&&id!=='LT194');
 const load=save=>page.evaluate(save=>{lobbySetMultiplayerControls('local','SALVE-SOLO','Aldric');applyLoadedSave(save);lobbyClose()},save);
 const read=()=>page.evaluate(()=>({history:g.craftedSpecials,spent:g.lootDiscard,actions:g.actions,
  stock:g.lootDeck.filter(id=>id==='LT085'||id==='LT194'),
  salve:g.inventory.Aldric.filter(item=>item.id==='LT194'),ready:!!g.wargHunterSalve1061?.Aldric}));
 await load(legacy);
 await page.evaluate(()=>openInventory());
 await expect(page.locator('#inventoryList .invCard').filter({hasText:'Warg-Hunter Salve'})).toHaveCount(0);
 const absent={history:[history],spent,actions:3,stock:[],salve:[],ready:false};
 expect(await read()).toEqual(absent);
 const saved=await page.evaluate(()=>buildSaveFile('Legacy Salve craft history'));
 await openBear(page);
 await load(saved);
 const reloaded=await read();
 expect(reloaded).toEqual(absent);
 await info.attach('cr177-legacy-record-without-physical-salve',{contentType:'application/json',
  body:JSON.stringify({loaded:absent,reloaded})});
});

test('Warg Hunt earns the single physical Beast Heart and pays the Greataxe or Warg-Hunter Salve recipe',async({page},info)=>{
 await openEncounter(page,'EN005',3,['LT085','LT084'],[['LT039',4],['LT050',1],['LT087',1],['LT055',1]]);
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E029']);
 expect(await held(page,'LT085')).toBe(0);
 await expect(page.locator('#beastEncounterReward1061')).toBeHidden();
 await defeats(page,1);
 const dialog=page.locator('#firstVisitDialog1061');
 if(await dialog.isVisible())await dialog.getByRole('button',{name:'Decline this feature'}).click();
 await page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'}).click();
 await expect.poll(()=>held(page,'LT085')).toBe(1);
 const earned=await page.evaluate(()=>buildSaveFile('Earned Beast Heart'));
 expect(earned.state.game).toMatchObject({gold:400,lootDeck:['LT084'],campaign:{defeatedEnemyNames:['Warg']}});
 await forge(page,'Blacksmithing','CR022','Master Forge',80);
 await expect.poll(()=>held(page,'EQ016')).toBe(1);
 const axe=await page.evaluate(()=>({gold:g.gold,actions:g.actions,rare:g.equipmentDecks.Rare.includes('EQ016'),discard:g.lootDiscard}));
 expect(axe).toEqual({gold:320,actions:3,rare:false,discard:['LT039','LT039','LT039','LT039','LT085','LT050']});
 expect(await held(page,'LT085')).toBe(0);
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},earned);
 await forge(page,'Alchemy','CR177','Alchemy Kit',30);
 await expect.poll(()=>page.evaluate(()=>g.craftedSpecials?.some(row=>row.recipeId==='CR177'&&row.name==='Warg-Hunter Salve'))).toBe(true);
 const salve=await page.evaluate(()=>({gold:g.gold,actions:g.actions,discard:g.lootDiscard,record:g.craftedSpecials.find(row=>row.recipeId==='CR177')}));
 expect(salve).toMatchObject({gold:370,actions:3,discard:['LT087','LT055','LT085'],record:{owner:'Aldric',resultId:'LT194'}});
 expect(await held(page,'LT194')).toBe(1);
 expect(await held(page,'LT085')).toBe(0);
 await info.attach('beast-heart-source-and-recipe-payments',{contentType:'application/json',body:JSON.stringify({source:earned.state.game.beastEncounterRewards1061,axe,salve})});
 const crafted=await page.evaluate(()=>serializableGameState());
 await page.evaluate(()=>closeInventory());
 await page.evaluate(stageSalveFight,{earned:crafted.game});
 await useSalve(page);
 const prepared=await page.evaluate(()=>buildSaveFile('Salve prepared'));
 await openBear(page);
 await page.evaluate(save=>{lobbySetMultiplayerControls('local','SALVE-SOLO','Aldric');applyLoadedSave(save);lobbyClose()},prepared);
 expect(await page.evaluate(salveFightState)).toMatchObject({ready:true,owned:0,discards:1});
 await page.locator('#pass32521').click();
 await page.locator('#declineReaction').click();
 await expect.poll(()=>page.evaluate(()=>g.round)).toBe(2);
 const resolved=await page.evaluate(salveFightState);
 verifySalveHit(resolved);
 await info.attach('cr177-earned-physical-salve-use',{contentType:'application/json',
  body:JSON.stringify({prepared:prepared.state.game.wargHunterSalve1061.Aldric,resolved})});
});

test('EN009 pays two source-matched Loot cards at the actual Forest Path First Visit',async({page},info)=>{
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
 await page.evaluate(stageBeastEncounter,{id:'EN009',severity:5,loot:['LT017','LT073','LT006','LT001'],carried:[]});
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN009');
 await expect(page.locator('#encEffect')).toHaveText('Draw 2 source-matched Loot cards.');
 await page.locator('#resolveEnc').click();
 const read=()=>page.evaluate(()=>({pending:pEnc?.card?.id??null,actions:g.actions,site:g.tiles['1,0'].visited,
  deck:g.lootDeck,inventory:g.inventory.Aldric.map(item=>item.id),discard:g.encDiscard.map(card=>card.id)}));
 const result={pending:null,actions:2,site:true,deck:['LT017','LT001'],inventory:['LT073','LT006'],discard:['EN009']};
 await expect.poll(read).toEqual(result);
 const save=await page.evaluate(()=>buildSaveFile('Abandoned Goblin Camp paid Loot'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
 await page.evaluate(saved=>{lobbySetMultiplayerControls('local','LOCAL-EN009','Aldric');applyLoadedSave(saved);lobbyClose()},save);
 await expect.poll(read).toEqual(result);
 await info.attach('goblin-camp-physical-loot',{body:JSON.stringify(result),contentType:'application/json'});
});

test('EN009 Saboteur attacks at the printed bonus only during its first activation',async({page},info)=>{
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(stageBeastEncounter,{id:'EN009',severity:7,loot:['LT017','LT001'],carried:[]});
 await page.evaluate(()=>{
  g.equipmentDecks={Rare:['EQ005']};g.heroHand=[];g.hp=g.maxHp=20;render();
 });
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN009');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(()=>g.tiles['1,0'].enemies.map(e=>[e.workbookId,e.encounterFirstAttack1070]))).toEqual([['E011',1]]);
 const state=()=>page.evaluate(()=>{
  const enemy=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).find(entry=>entry.workbookId==='E011');
  return {round:g.round,bonus:enemy?.encounterFirstAttack1070??0,
   attacks:g.adventureLog.filter(line=>typeof line==='string'&&/ENEMY ATTACK — Goblin Saboteur.*Enemy Attack/.test(line)),
   loot:g.inventory.Aldric.map(row=>row.id)};
 });
 expect((await state()).loot).toEqual(['LT001','EQ005']);
 const arrival=page.locator('#firstVisitDialog1061');
 await expect(arrival).toBeVisible();
 await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
 for(const round of [1,2]){
  await expect(page.locator('#pass32521')).toBeEnabled();
  await page.locator('#pass32521').click();
  const decline=page.locator('#declineReaction');
  await expect.poll(async()=>await decline.isVisible()||(await state()).round===round+1).toBe(true);
  if(await decline.isVisible())await decline.click();
  await expect.poll(async()=>{const current=await state();return [current.round,current.bonus,current.attacks.length]}).toEqual([round+1,0,round]);
  const current=await state();
  expect(current.attacks[0]).toMatch(new RegExp('Enemy Attack '+(round===1?4:3)+' ·'));
  await info.attach(`goblin-camp-saboteur-activation-${round}`,{body:JSON.stringify(current),contentType:'application/json'});
 }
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

test('LT091 solo Spider Webs awards the stocked Spider Matriarch Fang for a 30-Gold Stonebrook sale',async({page},info)=>{
 test.setTimeout(50000);
 const item={id:'LT091',name:'Spider Matriarch Fang',price:30,encounterId:'EN012'};
 const unrelated=['LT030','LT037','LT062','LT066','LT103'],stock=[...unrelated,'LT091','LT083'];
 await openEncounter(page,'EN012',7,stock,[],'EQ008');
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E022','E022','E023']);
 expect(await held(page,item.id)).toBe(0);
 const round=await page.evaluate(()=>g.round);
 await defeats(page,3,async left=>{
  if(left!==1)return;
  expect(await held(page,item.id)).toBe(0);
  expect(await page.evaluate(()=>g.lootDeck)).toEqual(stock);
  await expect.poll(async()=>{
   const decline=page.locator('#reactionOverlay #declineReaction');
   if(await decline.isVisible())await decline.click();
   return page.evaluate(()=>g.phase==='Hero Phase'?g.round:0);
  }).toBeGreaterThan(round);
 });
 const earned=await page.evaluate(()=>buildSaveFile('Earned the Spider Matriarch Fang'));
 const observation=trophyState({game:earned.state.game,item});
 expect(observation).toMatchObject({owner:1,stock:unrelated,reward:{choice:'loot',gold:0,lootIds:expect.arrayContaining([item.id,'LT083'])}});
 const sale=await page.evaluate(beastMaterialSaleCheckpoint,earned.state);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},{...earned,state:sale});
 const before=await page.evaluate(trophyState,{item});
 await tradeBeastTrophy(page,item);
 const sold={...before,owner:0,gold:before.gold+item.price};
 await expect.poll(()=>page.evaluate(trophyState,{item})).toEqual(sold);
 const saved=await page.evaluate(()=>buildSaveFile('Sold the earned Spider Matriarch Fang'));
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},saved);
 expect(await page.evaluate(trophyState,{item})).toEqual(sold);
 await info.attach('matriarch-fang-earned-and-sold',{contentType:'application/json',body:JSON.stringify({observation,before,sold})});
});

test('LT076 solo Scout Patrol awards its stocked Map through the normal Encounter and saves the copy',async({page},info)=>{
 const stock=['LT066','LT076'];
 await openEncounter(page,'EN003',3,stock,[],'EQ008');
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(['E004']);
 expect(await held(page,'LT076')).toBe(0);
 expect(await page.evaluate(()=>g.lootDeck)).toEqual(stock);
 await defeats(page,1);
 const read=()=>page.evaluate(()=>({held:countInventoryItem('Aldric','LT076'),stock:g.lootDeck,
  gold:g.gold,discard:g.encDiscard.map(card=>card.id),lines:g.adventureLog.filter(line=>line.startsWith('Scout Patrol: The party recovers the Scout Tracking Map.'))}));
 const won=await read();
 expect(won).toMatchObject({held:1,stock:['LT066'],gold:410,discard:['EN003'],
  lines:[expect.stringContaining('Scout Patrol: The party recovers the Scout Tracking Map.')]});
 const saved=await page.evaluate(()=>buildSaveFile('Earned the Scout Tracking Map'));
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
 expect(await read()).toEqual(won);
 await page.locator('#inventoryBtn').click();
 await expect(page.locator('#materialsList .invCard').filter({hasText:'Scout Tracking Map'})
  .getByRole('button',{name:'Explore with Scout Tracking Map',exact:true})).toBeVisible();
 await info.attach('scout-patrol-earned-map',{contentType:'application/json',body:JSON.stringify(won)});
});

for(const {id,name,price,roster,severity} of [
 {id:'LT077',name:'Archer Bowstring',price:5,roster:['E014','E002'],severity:7},
 {id:'LT075',name:'Raider War Paint',price:0,roster:['E001'],severity:3},
])test(`${id} solo Burning Cart awards the stocked ${name} for a ${price}-Gold Stonebrook sale`,async({page},info)=>{
 const item={id,name,price,encounterId:'EN007'},otherId=id==='LT075'?'LT077':'LT075',stock=['LT066',otherId,id];
 await openEncounter(page,'EN007',severity,stock,[],'EQ008',{quest:'Q001',actions:5});
 expect(await page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>enemy.workbookId))).toEqual(roster);
 const firstVisit=page.locator('#firstVisitDialog1061');
 if(await firstVisit.isVisible())await firstVisit.getByRole('button',{name:'Decline this feature'}).click();
 const fires=page.getByRole('button',{name:'Extinguish Fire Token (1 Action)',exact:true});
 await expect(fires).toHaveCount(roster.length);
 const beforeFire=await page.evaluate(()=>g.actions);
 for(let remaining=roster.length-1;remaining>=0;remaining--){
  await fires.first().click();
  await expect(fires).toHaveCount(remaining);
  expect(await page.evaluate(()=>g.actions)).toBe(beforeFire-roster.length+remaining);
 }
 expect(await held(page,item.id)).toBe(0);
 expect(await page.evaluate(()=>g.lootDeck)).toEqual(stock);
 await defeats(page,roster.length,async left=>{
  if(left===1){
   expect(await held(page,item.id)).toBe(0);
   expect(await page.evaluate(()=>g.lootDeck)).toEqual(stock);
  }
 });
 const earned=await page.evaluate(name=>buildSaveFile('Earned '+name),name);
 const observation=trophyState({game:earned.state.game,item});
 expect(observation).toMatchObject({owner:1,stock:['LT066',otherId],gold:425});
 const sale=await page.evaluate(beastMaterialSaleCheckpoint,earned.state);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},{...earned,state:sale});
 const before=await page.evaluate(trophyState,{item});
 await tradeBeastTrophy(page,item);
 const sold={...before,owner:0,gold:425+price};
 await expect.poll(()=>page.evaluate(trophyState,{item})).toEqual(sold);
 const saved=await page.evaluate(name=>buildSaveFile('Sold the earned '+name),name);
 await page.evaluate(save=>{closeInventory();applyLoadedSave(save);lobbyClose()},saved);
 expect(await page.evaluate(trophyState,{item})).toEqual(sold);
 const attachment=id==='LT077'?'archer-bowstring-earned-and-sold':'raider-war-paint-earned-and-sold';
 await info.attach(attachment,{contentType:'application/json',body:JSON.stringify({observation,before,sold})});
});

test('EN007 solo Forest First Visit keeps Burning Cart and resolves the next eligible card',async({page},info)=>{
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready?.()&&window.ascQuestTransition33626?.ready?.());
 await page.evaluate(stageBeastEncounter,{id:'EN019',severity:1,loot:['LT075','LT077'],carried:[],quest:'Q004',actions:3});
 await page.evaluate(()=>{
  const cart=ENCS.find(card=>card.id==='EN007');
  g.encDeck[0].uid='eligible-lost-child';
  g.encDeck.unshift({...cart,uid:'road-only-burning-cart',fixedSeverity:1});
 });
 const before=await page.evaluate(()=>({quest:g.campaign.currentQuest,gold:g.gold,actions:g.actions,reputation:g.reputation}));
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>!!pEnc?.card);
 expect(await page.evaluate(()=>({location:g.tiles['1,0'].id,terrain:g.tiles['1,0'].terrain,
  card:pEnc.card.uid,stock:g.encDeck.map(card=>card.uid),source:pEnc.source}))).toEqual({
  location:'L001',terrain:'Forest',card:'eligible-lost-child',stock:['road-only-burning-cart'],source:'First Visit',
 });
 await page.locator('#resolveEnc').click();
 await page.waitForFunction(()=>!pEnc);
 const after=await page.evaluate(()=>({quest:g.campaign.currentQuest,gold:g.gold,actions:g.actions,reputation:g.reputation,
  visited:g.tiles['1,0'].visited,stock:g.encDeck.map(card=>card.uid),discard:g.encDiscard.map(card=>card.uid),
  loot:g.lootDeck,enemies:g.tiles['1,0'].enemies.length}));
 expect(after).toEqual({quest:'Q004',gold:before.gold,actions:before.actions-1,reputation:Number(before.reputation||0)+1,
  visited:true,stock:['road-only-burning-cart'],discard:['eligible-lost-child'],loot:['LT075','LT077'],enemies:0});
 await info.attach('forest-first-visit-skips-burning-cart',{contentType:'application/json',body:JSON.stringify({before,after})});
});

test('EN025 solo Fallen Watchtower First Visit preserves Beastmaster Hunt and opens Watchtower Patrol',async({page},info)=>{
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready?.()&&window.ascQuestTransition33626?.ready?.());
 const destination=await page.evaluate(()=>{
  init('Q003',['Aldric']);
  // Resume after the Dense Woods First Visit. Fallen Watchtower is revealed and unvisited.
  const woods=g.pool.find(tile=>tile.id==='L002');
  const woodsPlacement=legal(woods,g.hero).find(option=>option.dir==='N');
  if(!woodsPlacement)throw Error('Expected the printed northern connection to Dense Woods.');
  g.hero={x:woodsPlacement.x,y:woodsPlacement.y};
  g.tiles[`${g.hero.x},${g.hero.y}`]={...woods,edges:woodsPlacement.edges,enc:false,revealed:true,revealResolved:true,visited:true,enemies:[]};
  const tower=g.pool.find(tile=>tile.id==='L017');
  const placement=legal(tower,g.hero)[0];
  if(!placement)throw Error('Expected a printed connection from Dense Woods to Fallen Watchtower.');
  const key=`${placement.x},${placement.y}`;
  g.tiles[key]={...tower,edges:placement.edges,enc:true,revealed:true,revealResolved:true,visited:false,enemies:[]};
  g.pool=g.pool.filter(tile=>tile!==tower&&tile!==woods);
  const hunt=ENCS.find(card=>card.id==='EN025');
  const patrol=ENCS.find(card=>card.id==='EN022');
  g.encDeck=[{...hunt,uid:'forest-or-road-beastmaster-hunt',fixedSeverity:2},
   {...patrol,uid:'eligible-watchtower-patrol',fixedSeverity:2}];
  g.encDiscard=[];g.lootDeck=['LT075','LT077'];g.gold=400;g.actions=3;
  g.campaign.instanceId32537='native-beastmaster-watchtower';g.adventureStarted32723=true;
  lobbySetMultiplayerControls('local','LOCAL-BEAST-WATCHTOWER','Aldric');lobbyClose();render();
  return key;
 });
 const before=await page.evaluate(()=>({gold:g.gold,actions:g.actions,position:g.hero}));
 const watchtower=page.locator(`.tile[data-key="${destination}"] .tname`);
 await watchtower.click();
 const preparation=()=>page.evaluate(()=>({actions:g.actions,position:g.hero,prepared:g.difficultPrepared,card:pEnc?.card?.id??null}));
 await expect.poll(preparation).toEqual({actions:before.actions-1,position:before.position,prepared:true,card:null});
 const prepared=await preparation();
 await watchtower.click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN022');
 const state=await page.evaluate(key=>({location:g.tiles[key].id,terrain:g.tiles[key].terrain,
  gold:g.gold,actions:g.actions,card:pEnc.card.uid,stock:g.encDeck.map(card=>card.uid),source:pEnc.source,
  discard:g.encDiscard.map(card=>card.uid),loot:g.lootDeck}),destination);
 expect(state).toEqual({location:'L017',terrain:'Ruins',gold:before.gold,actions:before.actions-2,
  card:'eligible-watchtower-patrol',stock:['forest-or-road-beastmaster-hunt'],source:'First Visit',
  discard:[],loot:['LT075','LT077']});
 await info.attach('watchtower-first-visit-skips-beastmaster-hunt',{contentType:'application/json',body:JSON.stringify({before,prepared,state})});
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

test('LT082 solo Beastmaster Hunt pays 35 Gold and one physical Hide only after all four enemies',async({page},info)=>{
 const stock=['LT084','LT082','LT082'];
 await openEncounter(page,'EN025',7,stock,[],null,{actions:6});
 let target='Warg';
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const line=dialog.message().split('\n').find(line=>line.includes(target));
  const option=line?.match(/^\s*(\d+)/)?.[1];
  return option?dialog.accept(option):dialog.dismiss();
 });
 const read=()=>page.evaluate(()=>{
  const hunt=Object.values(g.beastEncounterRewards1061).find(row=>row.cardId==='EN025');
  return {stock:[...g.lootDeck],gold:g.gold,held:g.inventory.Aldric.filter(item=>item.id==='LT082'),
   enemies:g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.workbookId),
   actions:g.actions,stage:hunt.stage,reward:hunt.reward,active:g.activeEncounter320?.id??null};
 });
 const before=await read();
 expect(before).toMatchObject({stock,gold:400,held:[],enemies:['E007','E029','E001','E001'],actions:5,stage:'combat',active:'EN025'});
 let partial;
 await defeats(page,4,async left=>{
  if(left===3){
   partial=await read();
   expect(partial).toEqual({...before,enemies:['E007','E001','E001'],actions:4});
   const saved=await page.evaluate(()=>buildSaveFile('Warg defeated, Hunt still active'));
   await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},saved);
   expect(await read()).toEqual(partial);
   target='Goblin';
  }
  if(left>0)expect(await read()).toMatchObject({stock,gold:400,held:[],stage:'combat'});
 });
 const expected={stock:['LT084','LT082'],gold:435,held:[{id:'LT082',kind:'loot',key:'loot:LT082',qty:1}],
  enemies:[],stage:'resolved',active:null,actions:1,reward:{choice:'loot',gold:35,lootIds:['LT082']}};
 await expect.poll(read).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('One stocked Thick Beast Hide'));
 await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},saved);
 expect(await read()).toEqual(expected);
 await info.attach('thick-hide-native-beastmaster',{body:JSON.stringify({before,partial,after:await read()},null,2),contentType:'application/json'});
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

test('CR048 spends the last earned Thick Hide for stocked Iron Plate at the Ironhaven Forge',async({page},info)=>{
 await openEncounter(page,'EN005',3,['LT084','LT050','LT039','LT039'],[['LT039',4],['LT050',1]]);
 const inspect=()=>page.evaluate(()=>({instance:g.campaign.instanceId32537,gold:g.gold,actions:g.actions,
  site:g.tiles['0,0'].id,stock:g.equipmentDecks.Uncommon.filter(id=>id==='EQ091').length,
  carried:g.inventory.Aldric.filter(item=>['LT039','LT050','EQ091'].includes(item.id)).map(item=>[item.id,item.qty]),
  discard:g.lootDiscard,deck:g.lootDeck}));
 const before=await inspect();
 expect(before).toMatchObject({stock:1,carried:[['LT039',4],['LT050',1]]});
 await defeats(page,1);
 const firstVisit=page.locator('#firstVisitDialog1061');
 if(await firstVisit.isVisible())await firstVisit.getByRole('button',{name:'Decline this feature'}).click();
 await page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'}).click();
 await expect.poll(inspect).toMatchObject({carried:[['LT039',4],['LT050',2]],deck:['LT084','LT039','LT039']});
 const earned=await inspect();
 await forge(page,'Blacksmithing','CR048','Forge',55,{siteId:'L088',mastery:2});
 await expect.poll(inspect).toMatchObject({instance:before.instance,site:'L088',gold:earned.gold-55,actions:3,
  stock:0,carried:[['EQ091',1]],discard:[...earned.discard,'LT039','LT039','LT039','LT039','LT050','LT050'],deck:earned.deck});
 const settled=await inspect();
 const save=await page.evaluate(()=>buildSaveFile('Earned Iron Plate'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntimeRules33622?.craftState);
 await page.evaluate(data=>{lobbyClose();applyLoadedSave(data)},save);
 expect(await inspect()).toEqual(settled);
 await info.attach('cr048-iron-plate-thick-hide',{contentType:'application/json',body:JSON.stringify({before,earned,settled,reopened:await inspect()})});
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

test('EN004 solo Wolf defeat waits for Aldric to discard one named physical Consumable',async({page},info)=>{
 await openEncounter(page,'EN004',1,['LT080'],[['LT001',2],['LT002',1],['LT079',1]],null,{soloParty:['Aldric','Lyra']});
 const firstVisit=page.locator('#firstVisitDialog1061');
 if(await firstVisit.isVisible())await firstVisit.getByRole('button',{name:'Decline this feature'}).click();
 await page.evaluate(()=>{
  const [wolf]=g.tiles['1,0'].enemies;
  const [pack]=Object.values(g.beastEncounterRewards1061);
  if(wolf.workbookId!=='E020'||!pack.enemyIds.includes(wolf.roomEnemyId3301))throw Error('The actual physical Wolf Pack must be active.');
  g.hp=1;Object.assign(g.lyra,{...heroPos('Aldric'),actions:0});
  g.equipped.Aldric.Armor=null;g.equipped.Aldric.Shield=null;
  g.heroDiscard.push(...g.heroHand.splice(0));g.lyraDiscard.push(...g.lyraHand.splice(0));
  g.passedHeroes32521={Lyra:true};
  Math.random=()=>0.25;
  render();
 });
 const state=()=>page.evaluate(()=>({hp:g.hp,round:g.round,fate:g.campaign.heroFates.Aldric?.status??null,stock:g.lootDeck,
  held:g.inventory.Aldric.map(({id,qty})=>[id,qty]),discard:g.lootDiscard,
  loss:Object.values(g.wolfPackDefeatLosses1061?.rows||{}),
  log:g.adventureLog.filter(line=>/^Wolf Pack: .* discards /.test(line)),
  parry:g.adventureLog.find(line=>/^Iron Longsword — Parry:/.test(line))??null}));
 const fresh=await state();
 expect(fresh).toMatchObject({hp:1,stock:['LT080'],held:[['LT001',2],['LT002',1],['LT079',1]],discard:[],loss:[]});
 await expect(page.locator('#pass32521')).toBeEnabled();
 await page.locator('#pass32521').click();
 const defense=page.locator('#reactionOverlay');
 await expect(defense).toContainText('Wolf is attacking Aldric');
 await expect(defense).toContainText('Roll 2 + Attack 3 − Armor 3 = 2 damage.');
 await defense.getByRole('button',{name:'Decline',exact:true}).click();
 const picker=page.getByRole('dialog',{name:'Wolf Pack — Discard a Consumable',exact:true});
 await expect.poll(async()=>(await state()).hp).toBe(0);
 await expect(picker).toBeVisible();
 await expect(picker.getByRole('button')).toHaveCount(2);
 await expect(picker.getByRole('button',{name:'Healing Potion',exact:true})).toBeEnabled();
 await page.keyboard.press('Escape');
 await expect(picker).toBeVisible();
 const offered=await state();
 expect(offered).toMatchObject({hp:0,fate:'Downed',round:fresh.round,held:fresh.held,discard:[],loss:[{hero:'Aldric',stage:'pending'}],
  parry:'Iron Longsword — Parry: reduced melee Attack damage by 1.'});
 await picker.getByRole('button',{name:'Minor Healing Potion',exact:true}).click();
 await expect.poll(async()=>(await state()).round).toBe(fresh.round+1);
 const settled=await state();
 expect(settled).toMatchObject({hp:0,fate:'Downed',held:[['LT001',1],['LT002',1],['LT079',1]],stock:fresh.stock,
  discard:['LT001'],loss:[{id:offered.loss[0].id,hero:'Aldric',stage:'resolved',itemId:'LT001'}],
  log:['Wolf Pack: Aldric discards Minor Healing Potion before recovering.']});
 const saved=await page.evaluate(()=>buildSaveFile('Wolf Pack discard completed'));
 await page.evaluate(save=>{lobbyClose();applyLoadedSave(save)},saved);
 expect(await state()).toEqual(settled);
 await expect(picker).toHaveCount(0);
 await info.attach('EN004 physical Wolf defeat and chosen carried Consumable',{contentType:'application/json',body:JSON.stringify({fresh,offered,settled})});
});

test('LT078 solo defeats the actual Elite Beastmaster and receives one source-matched Captain Crest',async({page},info)=>{
 await openEncounter(page,'EN025',3,['LT075','LT078'],[],null,{actions:4});
 let target='Wolf';
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const line=dialog.message().split('\n').find(line=>line.includes(target));
  const option=line?.match(/^\s*(\d+)/)?.[1];
  return option?dialog.accept(option):dialog.dismiss();
 });
 const read=()=>page.evaluate(()=>{
  const hunt=Object.values(g.beastEncounterRewards1061).find(row=>row.cardId==='EN025');
  return {stock:[...g.lootDeck],gold:g.gold,held:g.inventory.Aldric.filter(item=>item.id==='LT078'),
   enemies:g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.workbookId),
   actions:g.actions,stage:hunt.stage,reward:hunt.reward,active:g.activeEncounter320?.id??null};
 });
 const before=await read();
 expect(before).toMatchObject({stock:['LT075','LT078'],gold:400,held:[],enemies:['E007','E020'],actions:3,stage:'combat',active:'EN025'});
 let partial;
 await defeats(page,2,async left=>{
  if(left!==1)return;
  partial=await read();
  expect(partial).toEqual({...before,enemies:['E007'],actions:before.actions-1});
  const saved=await page.evaluate(()=>buildSaveFile('The Wolf fell and the Elite Goblin remains'));
  await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},saved);
  expect(await read()).toEqual(partial);
  target='Goblin Beastmaster';
 });
 const expected={stock:['LT075'],gold:435,held:[{id:'LT078',kind:'loot',key:'loot:LT078',qty:1}],enemies:[],
  stage:'resolved',active:null,actions:before.actions-2,reward:{choice:'loot',gold:35,lootIds:['LT078']}};
 await expect.poll(read).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('Earned the Captain Crest from its matched draw'));
 await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},saved);
 expect(await read()).toEqual(expected);
 await info.attach('captain-crest-native-encounter',{body:JSON.stringify({before,partial,after:await read()},null,2),contentType:'application/json'});
});

test('Beastmaster Hunt pays 35 Gold and earns Raider War Paint for a native Goblinbane Oil craft',async({page},info)=>{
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
 const craftState=()=>page.evaluate(()=>({
  gold:g.gold,actions:g.actions,stock:g.lootDeck,spent:g.lootDiscard,
  oil:g.inventory.Aldric.find(item=>item.id==='LT193')
 }));
 await expect.poll(craftState).toMatchObject({gold:405,actions:3,stock:['LT074'],spent:['LT075','LT056','LT065'],
  oil:{id:'LT193',kind:'loot',qty:1}});
 for(const id of ['LT075','LT056','LT065'])expect(await held(page,id)).toBe(0);
 const crafted=await craftState();
 await page.evaluate(()=>{
  const {state:{game:crafted}}=buildSaveFile('Crafted from the Beastmaster’s War Paint');
  closeInventory();init('Q003',['Aldric']);lobbyClose();
  g.tiles['0,0'].enemies=[{...encounterEnemy320('E001'),hp:35,maxHp:35,armor:0}];
  g.equipped.Aldric={Weapon:'EQ003',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!=='EQ003');
  Object.assign(g,{inventory:crafted.inventory,lootDeck:crafted.lootDeck,lootDiscard:crafted.lootDiscard,gold:crafted.gold,actions:3});
  render();openInventory();
 });
 const combatState=()=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies[0].hp,actions:g.actions,
  oil:g.inventory.Aldric.find(item=>item.id==='LT193')?.qty||0,discard:g.lootDiscard,stock:g.lootDeck}));
 const initial=await combatState();
 await page.locator('#inventoryList .invCard').filter({hasText:'Goblinbane Oil'}).getByRole('button',{name:'Use',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>!!ascGoblinbaneOil1061.selection(g,'Aldric'))).toBe(true);
 expect(await combatState()).toEqual(initial);
 await page.evaluate(()=>closeInventory());
 const attack=page.locator('#attack');
 await expect(attack).toBeEnabled();await attack.click();
 await expect.poll(combatState).toMatchObject({actions:2,oil:0,discard:['LT075','LT056','LT065','LT193'],stock:['LT074']});
 const paid=await combatState();
 await expect(attack).toBeEnabled();await attack.click();
 await expect.poll(combatState).toMatchObject({actions:1,oil:0,discard:paid.discard,stock:paid.stock});
 const ordinary=await combatState();
 expect(initial.hp-paid.hp).toBe(paid.hp-ordinary.hp+2);
 const saved=await page.evaluate(()=>buildSaveFile('Goblinbane Oil spent from the earned Paint'));
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
 expect(await combatState()).toEqual(ordinary);
 await info.attach('raider-war-paint-source-craft-and-use',{body:JSON.stringify({earned,crafted,initial,paid,ordinary}),contentType:'application/json'});
});

async function openBear(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready()&&window.ascEnemyRuntime1074?.ready());
}
function stageBear({online=false,craftMaterials=false,lootId='LT088',preserveStock=false}={}){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 const forest=g.pool.find(tile=>tile.id==='L001'),card=ENCS.find(row=>row.id==='EN014');
 const placement=legal(forest,heroPos('Aldric')).find(row=>row.dir==='E');
 g.tiles['1,0']={...forest,edges:placement.edges,enc:false,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.pool=g.pool.filter(tile=>tile!==forest);
 g.hero={x:1,y:0};g.actions=3;g.gold=400;
 const weapons=g.equipmentDecks.Legendary;
 if(!weapons.includes('EQ008'))throw Error('The prepared Hero needs the one physical Dragonsteel Longsword.');
 weapons.splice(weapons.indexOf('EQ008'),1);
 if(g.equipped.Aldric.Weapon)addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
 g.equipped.Aldric.Weapon='EQ008';
 const stockedLoot=g.lootDeck.filter(id=>id===lootId);
 if(stockedLoot.length!==1)throw Error('Expected the one stocked '+lootId+' card.');
 if(craftMaterials)for(const [id,quantity] of [['LT039',4],['LT040',2]]){
  for(let count=0;count<quantity;count++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing physical material '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem('Aldric',id,'loot',quantity);
 }
 // Put the chosen physical copy first for a deterministic matching draw.
 g.lootDeck=preserveStock?[...stockedLoot,...g.lootDeck.filter(id=>id!==lootId)]:['LT084',...stockedLoot,'LT001'];
 g.lootDiscard=[];
 g.encDeck=[{...structuredClone(card),fixedSeverity:3}];g.encDiscard=[];
 g.campaign.instanceId32537='native-bear-territory';g.adventureStarted32723=true;
 if(!online)lobbySetMultiplayerControls('local','LOCAL-BEAR-TERRITORY','Aldric');
 lobbyClose();render();
 return serializableGameState();
}
async function bearDraw(page){
 await page.evaluate(()=>startEncounter('Travel',{x:1,y:0,hero:'Aldric'}));
 await expect(page.locator('#encName')).toHaveText('Bear Territory');
 await expect(page.locator('#severity')).toContainText('3 (Fixed');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>[enemy.workbookId,enemy.hp]))).toEqual([['E025',18]]);
 await expect(page.locator('#beastEncounterReward1061')).toBeHidden();
}
const bearHealth=page=>page.evaluate(()=>g.tiles['1,0'].enemies.find(enemy=>enemy.workbookId==='E025')?.hp||0);
async function bearAttack(page,witness=page){
 const keepNormalAttack=page.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true})
  .getByRole('button',{name:'Keep normal Attack',exact:true});
 for(let last=18,i=0;i<3&&last>0;i++){
  await expect(page.locator('#attack')).toBeEnabled();
  await page.locator('#attack').click();
  await expect.poll(async()=>await keepNormalAttack.isVisible()||await bearHealth(witness)<last).toBe(true);
  if(await keepNormalAttack.isVisible())await keepNormalAttack.click();
  await expect.poll(()=>bearHealth(witness)).toBeLessThan(last);
  last=await bearHealth(witness);
 }
 expect(await bearHealth(witness)).toBe(0);
}
const bearReceipt=page=>page.evaluate(()=>Object.values(g.beastEncounterRewards1061).find(row=>row.cardId==='EN014'));
async function bearJoin(page,room,hero,{highForge=false,downtimeAt=highForge?'L089':null}={}){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(downtimeAt=>mpJoinReady&&mpConnected()&&mpRoomRevision>0&&(downtimeAt
  ?g.campaign.downtime===true&&g.tiles['0,0']?.id===downtimeAt
  :document.body.dataset.ascAdventureActive==='1'),downtimeAt,{timeout:15000});
 if(downtimeAt)await page.evaluate(()=>lobbyClose());
}

test('Bear Territory pays 30 Gold after a normal solo Cave Bear fight and restores the settled choice',async({page})=>{
 await openBear(page);await page.evaluate(stageBear,{});
 await bearDraw(page);
 await bearAttack(page);
 const reward=page.locator('#beastEncounterReward1061');
 await expect(reward).toContainText('Bear Territory reward');
 await reward.getByRole('button',{name:'Gain 30 Gold',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>g.gold)).toBe(430);
 await expect(reward).toBeHidden();
 expect((await bearReceipt(page)).reward).toEqual({choice:'gold',gold:30,lootIds:[]});
 expect(await page.evaluate(()=>g.lootDeck)).toEqual(['LT084','LT088','LT001']);
 const saved=await page.evaluate(()=>buildSaveFile('Bear Territory settled'));
 await page.evaluate(state=>{lobbyClose();applyLoadedSave(state)},saved);
 await expect(reward).toBeHidden();
 expect(await page.evaluate(()=>g.gold)).toBe(430);
 expect((await bearReceipt(page)).stage).toBe('resolved');
});

const bearCraftResult=(page,resultId,rarity)=>page.evaluate(([resultId,rarity])=>({gold:g.gold,actions:g.actions,stock:g.lootDeck,
 materials:g.inventory.Aldric.filter(row=>['LT039','LT040','LT088'].includes(row.id)).map(({id,qty})=>[id,qty]),
 result:g.inventory.Aldric.find(row=>row.id===resultId)||null,
 resultStock:g.equipmentDecks[rarity].filter(id=>id===resultId).length,discard:[...g.lootDiscard].sort()}),[resultId,rarity]);
const pawPayment=['LT039','LT039','LT039','LT039','LT040','LT040','LT088'];

test('Bear Territory awards a physical Paw that CR024 spends for the stocked Maul of the Mountain',async({page})=>{
 test.setTimeout(60000);
 await openBear(page);await page.evaluate(stageBear,{craftMaterials:true});
 await bearDraw(page);await bearAttack(page);
 await page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'}).click();
 expect((await bearReceipt(page)).reward).toEqual({choice:'loot',gold:0,lootIds:['LT088']});
 expect(await bearCraftResult(page,'EQ023','Rare')).toMatchObject({gold:400,result:null,resultStock:1,materials:[['LT039',4],['LT040',2],['LT088',1]]});
 await forge(page,'Blacksmithing','CR024','Master Forge',85);
 expect(await bearCraftResult(page,'EQ023','Rare')).toEqual({gold:315,actions:3,stock:['LT084','LT001'],materials:[],
  result:{id:'EQ023',key:'equipment:EQ023',kind:'equipment',qty:1},resultStock:0,discard:pawPayment});
});

function bearForgeCheckpoint(state){
 const game=state.game,c=game.campaign;
 const tile=structuredClone(LOCS.find(tile=>tile.id==='L089'));
 game.tiles={'0,0':{...tile,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 Object.assign(game,{hero:{x:0,y:0},adventureStarted32723:true});
 const end={quest:'Q025',event:'WE009',day:1,outcome:'Completed'};
 Object.assign(c,{currentQuest:'Q025',activeEvent:'WE009',day:2,downtime:true,lastQuestOutcome:end,history:[end],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q025:true},serviceAccess:{L089:true},c3SavedFacilities:{L089:true},
  professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
 c.questStatus.Q025='Completed';
 return {...state,adventureStarted32723:true};
}

test('Bear Territory grants one Paw only to its room owner and CR039 preserves the paid Skullcrusher on rejoin',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const stamp=Date.now().toString(36).toUpperCase(),room='NATIVE-BEAR-'+stamp,forgeRoom='BEAR-FORGE-'+stamp;
 const roomFile=path.join(server.dir,room+'.json'),forgeFile=path.join(server.dir,forgeRoom+'.json');
 try{
  await Promise.all([openBear(owner),openBear(peer)]);
  const state=await owner.evaluate(stageBear,{online:true,craftMaterials:true});
  fs.writeFileSync(roomFile,JSON.stringify({room,state}));
  await bearJoin(owner,room,'Aldric');await bearJoin(peer,room,'Lyra');
  await expect.poll(async()=>{
   await owner.evaluate(()=>{if(!ascRoomTurn33618.state()?.turnHero)ascRoomTurn33618.claim()});
   return owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  }).toBe('Aldric');
  await bearDraw(owner);
  await expect.poll(()=>bearHealth(peer)).toBe(18);
  await bearAttack(owner,peer);
  const reward=owner.locator('#beastEncounterReward1061');
  await expect(reward.getByRole('button',{name:'Gain 30 Gold',exact:true})).toBeEnabled();
  await expect(peer.locator('#beastEncounterReward1061')).toBeHidden();
  await reward.getByRole('button',{name:'Draw one source-matched Loot card',exact:true}).click();
  await expect.poll(()=>held(peer,'LT088')).toBe(1);
  await expect(reward).toBeHidden();
  expect((await bearReceipt(peer)).reward).toEqual({choice:'loot',gold:0,lootIds:['LT088']});
  expect(await peer.evaluate(()=>({gold:g.gold,stock:g.lootDeck}))).toEqual({gold:400,stock:['LT084','LT001']});
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  await bearJoin(owner,room,'Aldric');
  await expect(owner.locator('#beastEncounterReward1061')).toBeHidden();
  expect(await held(owner,'LT088')).toBe(1);
  expect((await bearReceipt(owner)).stage).toBe('resolved');
  const earned=JSON.parse(fs.readFileSync(roomFile,'utf8')).state;
  expect(earned.game.inventory.Aldric.some(row=>row.id==='LT088'&&row.qty===1)).toBe(true);
  await Promise.all([openBear(owner),openBear(peer)]);
  const forgeState=await owner.evaluate(bearForgeCheckpoint,earned);
  fs.writeFileSync(forgeFile,JSON.stringify({room:forgeRoom,state:forgeState}));
  await bearJoin(owner,forgeRoom,'Aldric',{highForge:true});await bearJoin(peer,forgeRoom,'Lyra',{highForge:true});
  const before=await bearCraftResult(peer,'EQ025','Epic');
  expect(before).toMatchObject({gold:400,result:null,resultStock:1,materials:[['LT039',4],['LT040',2],['LT088',1]]});
  await owner.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click({timeout:10000});
  await owner.locator('#invTabDowntime').click();
  await owner.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).click();
  await owner.waitForFunction(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type==='Craft');
  await owner.locator('#invTabCrafting').click();
  await owner.locator('#craftSearch').fill('CR039');
  const recipe=owner.locator('#craftingList .craftRecipe').filter({hasText:'CR039 — Skullcrusher'});
  await expect(recipe).toContainText('Cave Bear Paw x1');
  await recipe.getByRole('button',{name:'Craft',exact:true}).click();
  const after={...before,gold:255,result:{id:'EQ025',key:'equipment:EQ025',kind:'equipment',qty:1},resultStock:0,materials:[],discard:pawPayment};
  for(const player of [owner,peer])await expect.poll(()=>bearCraftResult(player,'EQ025','Epic')).toEqual(after);
  const committed=JSON.parse(fs.readFileSync(forgeFile,'utf8')).state.game;
  expect(committed.gold).toBe(after.gold);
  expect(committed.inventory.Aldric.find(row=>row.id==='EQ025')).toEqual(after.result);
  expect(committed.equipmentDecks.Epic).not.toContain('EQ025');
  await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
  await openBear(peer);await bearJoin(peer,forgeRoom,'Lyra',{highForge:true});
  expect(await bearCraftResult(peer,'EQ025','Epic')).toEqual(after);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});


function bearClawState(game=g){
 const qty=hero=>(game.inventory[hero]||[]).filter(item=>item.id==='LT081').reduce((sum,item)=>sum+item.qty,0);
 const reward=Object.values(game.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN014')?.reward;
 return {gold:game.gold,actions:game.actions,owner:qty('Aldric'),peer:qty('Lyra'),deck:game.lootDeck,
  discard:game.lootDiscard,reward};
}

function beastMaterialSaleCheckpoint({roomTrophySale=false,...state}){
 const game=state.game,c=game.campaign,town=game.tiles['0,0'];
 if(town?.id!=='L000'||!town.edges)throw Error('Expected existing Stonebrook.');
 const completed={quest:c.currentQuest,event:c.activeEvent,day:c.day,outcome:'Completed'};
 Object.assign(c,{day:c.day+1,downtime:true,lastQuestOutcome:completed,history:[completed],serviceAccess:{L000:true},
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{[c.currentQuest]:true}});
 c.questStatus[c.currentQuest]='Completed';
 game.tiles={'0,0':{...town,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 game.hero={x:0,y:0};game.activeHero='Aldric';game.actions=3;game.passedHeroes32521={};
 if(game.lyra)game.lyra.actions=3;
 if(roomTrophySale){
  Object.assign(c,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:c.instanceId32537});
  Object.assign(game.lyra,{x:0,y:0});
 }
 return state;
}

test('Bear Territory transfers the one stocked Bear Claw, which Stonebrook buys for 10 Gold',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room='NATIVE-BEAR-CLAW-'+Date.now().toString(36).toUpperCase(),file=path.join(server.dir,room+'.json');
 try{
  await Promise.all([openBear(owner),openBear(peer)]);
  const state=await owner.evaluate(stageBear,{online:true,lootId:'LT081'});
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await bearJoin(owner,room,'Aldric');await bearJoin(peer,room,'Lyra');
  await expect.poll(async()=>{
   await owner.evaluate(()=>{if(!ascRoomTurn33618.state()?.turnHero)ascRoomTurn33618.claim()});
   return owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  }).toBe('Aldric');
  await bearDraw(owner);
  await expect.poll(()=>bearHealth(peer)).toBe(18);
  expect(await peer.evaluate(bearClawState)).toMatchObject({gold:400,owner:0,peer:0,deck:['LT084','LT081','LT001']});
  await bearAttack(owner,peer);
  await expect(peer.locator('#beastEncounterReward1061')).toBeHidden();
  const reward=owner.locator('#beastEncounterReward1061');
  await expect(reward.getByRole('button',{name:'Gain 30 Gold',exact:true})).toBeEnabled();
  await reward.getByRole('button',{name:'Draw one source-matched Loot card',exact:true}).click();
  await expect(reward).toBeHidden();
  const won={gold:400,owner:1,peer:0,deck:['LT084','LT001'],discard:[],reward:{choice:'loot',gold:0,lootIds:['LT081']}};
  await expect.poll(()=>peer.evaluate(bearClawState)).toMatchObject(won);
  await openBear(owner);await bearJoin(owner,room,'Aldric');
  expect(await owner.evaluate(bearClawState)).toMatchObject(won);
  await expect(owner.locator('#beastEncounterReward1061')).toBeHidden();
  const earned=JSON.parse(fs.readFileSync(file,'utf8')).state;
  const sale=await peer.evaluate(beastMaterialSaleCheckpoint,earned);
  await openBear(owner);
  await owner.evaluate(state=>{lobbySetMultiplayerControls('local','BEAR-CLAW-SALE','Aldric');applyLoadedSave({format:'ascendance-save',saveFileVersion:1,name:'Earned Bear Claw',state});lobbyClose()},sale);
  const before=await owner.evaluate(bearClawState);
  expect(before).toMatchObject(won);
  await owner.locator('#questTransition').getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await owner.locator('#invTabInventory').click();
  const card=owner.locator('#materialsList .invCard').filter({hasText:'Bear Claw'});
  await card.getByRole('button',{name:'Sell 10',exact:true}).click({timeout:10000});
  await expect(card).toHaveCount(0);
  const sold={...before,owner:0,gold:410};
  expect(await owner.evaluate(bearClawState)).toEqual(sold);
  const saved=await owner.evaluate(()=>buildSaveFile('Sold the earned Bear Claw'));
  await openBear(owner);
  await owner.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
  expect(await owner.evaluate(bearClawState)).toEqual(sold);
  await info.attach('bear-claw-earned-and-sold',{contentType:'application/json',body:JSON.stringify({before,sold})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});


const wolfTrophies=[{id:'LT079',name:'Wolf Pelt',price:5},{id:'LT080',name:'Wolf Fang',price:0}];
for(const {id,name,price} of wolfTrophies){
 test(`Wolf Pack awards the physical ${name} over unrelated Forest stock and Stonebrook pays ${price} Gold`,async({page},info)=>{
  const otherStock=['LT041','LT001','LT084'];
  await openEncounter(page,'EN004',3,[...otherStock,id],[],'EQ008');
  const arrival=page.locator('#firstVisitDialog1061');
  await expect(arrival.getByRole('heading',{name:'Trailside Bearings'})).toBeVisible();
  await arrival.getByRole('button',{name:'Decline this feature'}).click();
  const tally=()=>page.evaluate(id=>({
   pack:g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>[enemy.workbookId,enemy.hp]),
   held:g.inventory.Aldric.filter(item=>item.id===id).reduce((sum,item)=>sum+item.qty,0),
   stock:g.lootDeck,reward:Object.values(g.beastEncounterRewards1061).find(row=>row.cardId==='EN004').reward||null,
  }),id);
  expect(await tally()).toMatchObject({pack:[['E020',7],['E020',7]],held:0,stock:[...otherStock,id],reward:null});
  await page.evaluate(()=>{window.savedWolfRandom=Math.random;Math.random=()=>0});
  try{
   await page.locator('#attack').click();
   await expect.poll(tally).toMatchObject({pack:[['E020',7]],held:0,stock:[...otherStock,id],reward:null});
   await page.locator('#attack').click();
   await expect.poll(tally).toEqual({pack:[],held:1,stock:otherStock,reward:{choice:'loot',gold:0,lootIds:[id]}});
  }finally{await page.evaluate(()=>{Math.random=window.savedWolfRandom})}
  const earned=await page.evaluate(name=>buildSaveFile('Earned '+name),name);
  const sale=await page.evaluate(beastMaterialSaleCheckpoint,earned.state);
  await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},{...earned,state:sale});
  const gold=await page.evaluate(()=>g.gold),actions=await page.evaluate(()=>g.actions);
  await page.locator('#questTransition').getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
  await page.locator('#invTabInventory').click();
  const material=page.locator('#materialsList .invCard').filter({hasText:name});
  await material.getByRole('button',{name:`Sell ${price}`,exact:true}).click({timeout:10000});
  await expect(material).toHaveCount(0);
  expect(await page.evaluate(()=>({gold:g.gold,actions:g.actions,stock:g.lootDeck}))).toEqual({gold:gold+price,actions,stock:otherStock});
  expect(await held(page,id)).toBe(0);
  await info.attach('wolf-material-source-and-sale',{contentType:'application/json',body:JSON.stringify({id,price,earned:earned.state.game.beastEncounterRewards1061,goldBeforeSale:gold,goldAfterSale:gold+price})});
 });
}

function trophyState({item:{id,encounterId},game=g}){
 const count=hero=>(game.inventory[hero]||[]).filter(row=>row.id===id).reduce((sum,row)=>sum+row.qty,0);
 const receipt=Object.values(game.beastEncounterRewards1061||{}).find(row=>row.cardId===encounterId);
 return {gold:game.gold,actions:game.actions,owner:count('Aldric'),peer:count('Lyra'),stock:game.lootDeck,
  reward:receipt?.reward||null};
}

async function tradeBeastTrophy(page,{name,price}){
 await page.locator('#questTransition').getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabInventory').click();
 const material=page.locator('#materialsList .invCard').filter({hasText:name});
 await material.getByRole('button',{name:`Sell ${price}`,exact:true}).click();
 await expect(material).toHaveCount(0);
}

const bearClaw={id:'LT081',name:'Bear Claw',price:10,encounterId:'EN014'};
const roomTrophies=[...wolfTrophies.map(item=>({...item,encounterId:'EN004'})),bearClaw];
for(const item of roomTrophies)test(`Finite beast trophy room: ${item.id} ${item.name} earns and sells one physical copy`,async({browser},info)=>{
 test.setTimeout(70000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const stamp=Date.now().toString(36).toUpperCase(),room=`TROPHY-${item.id}-${stamp}`,market=`MARKET-${item.id}-${stamp}`;
 const file=code=>path.join(server.dir,code+'.json');
 const observe=page=>page.evaluate(trophyState,{item});
 const isBear=item.encounterId==='EN014';
 const stock=isBear?['LT084','LT001']:['LT041','LT001','LT084'];
 try{
  owner.on('dialog',dialog=>dialog.accept('1'));
  await Promise.all([openBear(owner),openBear(peer)]);
  const state=isBear?await owner.evaluate(stageBear,{online:true,lootId:item.id}):await owner.evaluate(stageBeastEncounter,{
   id:item.encounterId,severity:3,loot:[...stock,item.id],carried:[],weapon:'EQ008',hosted:true});
  fs.writeFileSync(file(room),JSON.stringify({room,state}));
  await bearJoin(owner,room,'Aldric');
  await bearJoin(peer,room,'Lyra');
  await expect.poll(async()=>{
   await owner.evaluate(()=>{if(!ascRoomTurn33618.state()?.turnHero)ascRoomTurn33618.claim()});
   return owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
  }).toBe('Aldric');
  expect(await observe(peer)).toMatchObject({gold:400,owner:0,peer:0,reward:null});
  if(isBear){
   await bearDraw(owner);
   await expect.poll(()=>bearHealth(peer)).toBe(18);
   await bearAttack(owner,peer);
   await expect(peer.locator('#beastEncounterReward1061')).toBeHidden();
   await owner.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card',exact:true}).click();
  }else{
   await enterBeastEncounter(owner,'EN004');
   const arrival=owner.locator('#firstVisitDialog1061');
   await expect(arrival.getByRole('heading',{name:'Trailside Bearings'})).toBeVisible();
   await arrival.getByRole('button',{name:'Decline this feature'}).click();
   const pack=()=>peer.evaluate(()=>g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>[enemy.workbookId,enemy.hp]));
   await expect.poll(pack).toEqual([['E020',7],['E020',7]]);
   await owner.evaluate(()=>{window.savedTrophyRandom=Math.random;Math.random=()=>0});
   try{
    await owner.locator('#attack').click();
    await expect.poll(pack).toEqual([['E020',7]]);
    expect(await observe(peer)).toMatchObject({owner:0,peer:0,stock:[...stock,item.id],reward:null});
    await owner.locator('#attack').click();
    await expect.poll(pack).toEqual([]);
   }finally{await owner.evaluate(()=>{Math.random=window.savedTrophyRandom})}
  }
  const won={gold:400,owner:1,peer:0,stock,reward:{choice:'loot',gold:0,lootIds:[item.id]}};
  await expect.poll(()=>observe(peer)).toMatchObject(won);
  await openBear(owner);await bearJoin(owner,room,'Aldric');
  expect(await observe(owner)).toMatchObject(won);
  const earned=JSON.parse(fs.readFileSync(file(room),'utf8')).state;
  expect(trophyState({game:earned.game,item})).toMatchObject(won);

  // Load the earned inventory at an ordinary completed-Quest Stonebrook Downtime in a second room.
  const sale=await owner.evaluate(beastMaterialSaleCheckpoint,{...earned,roomTrophySale:true});
  fs.writeFileSync(file(market),JSON.stringify({room:market,state:sale}));
  await Promise.all([openBear(owner),openBear(peer)]);
  await bearJoin(owner,market,'Aldric',{downtimeAt:'L000'});
  await bearJoin(peer,market,'Lyra',{downtimeAt:'L000'});
  const before=await observe(peer);
  expect(before).toMatchObject({gold:400,owner:1,peer:0,stock});
  await tradeBeastTrophy(owner,item);
  const sold={...before,owner:0,gold:400+item.price};
  await expect.poll(()=>observe(peer)).toEqual(sold);
  await openBear(owner);await bearJoin(owner,market,'Aldric',{downtimeAt:'L000'});
  await expect.poll(()=>observe(owner)).toEqual(sold);
  expect(trophyState({game:JSON.parse(fs.readFileSync(file(market),'utf8')).state.game,item})).toEqual(sold);
  await info.attach('finite-beast-trophy-room',{contentType:'application/json',body:JSON.stringify({item,won,before,sold})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('Finite beast trophy solo: LT081 Bear Claw earns and sells one physical copy',async({page},info)=>{
 await openBear(page);await page.evaluate(stageBear,{lootId:bearClaw.id});
 await bearDraw(page);await bearAttack(page);
 const reward=page.locator('#beastEncounterReward1061');
 await reward.getByRole('button',{name:'Draw one source-matched Loot card',exact:true}).click();
 await expect.poll(()=>held(page,bearClaw.id)).toBe(1);
 expect((await bearReceipt(page)).reward).toEqual({choice:'loot',gold:0,lootIds:[bearClaw.id]});
 const earned=await page.evaluate(()=>buildSaveFile('Earned the Cave Bear Claw in solo'));
 const sale=await page.evaluate(beastMaterialSaleCheckpoint,earned.state);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},{...earned,state:sale});
 await tradeBeastTrophy(page,bearClaw);
 const sold=await page.evaluate(()=>buildSaveFile('Sold the only Cave Bear Claw in solo'));
 const receipt=trophyState({game:sold.state.game,item:bearClaw});
 expect(receipt).toMatchObject({gold:410,actions:sale.game.actions,owner:0,stock:['LT084','LT001']});
 await openBear(page);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},sold);
 const restored=await page.evaluate(()=>buildSaveFile('Reloaded the sold Cave Bear Claw'));
 expect(trophyState({game:restored.state.game,item:bearClaw})).toEqual(receipt);
 await info.attach('finite-beast-trophy-solo',{contentType:'application/json',body:JSON.stringify(receipt)});
});

test('EN004 hosted Wolf defeat reserves one carried Consumable for its owner through reconnect before revival',async({browser},info)=>{
 test.setTimeout(75000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room=`WOLFPACK-${Date.now()}`,file=path.join(server.dir,`${room}.json`),outcomes=[];
 const picker=page=>page.getByRole('dialog',{name:'Wolf Pack — Discard a Consumable',exact:true});
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const read=g=>({round:g.round,hp:g.hp,fate:g.campaign.heroFates.Aldric?.status??null,stock:g.lootDeck,
  held:g.inventory.Aldric.filter(row=>row.kind==='loot').map(({id,qty})=>[id,qty]),
  equipment:g.inventory.Aldric.filter(row=>row.kind==='equipment').map(({id,qty})=>[id,qty]),weapon:g.equipped.Aldric.Weapon,
  ally:g.inventory.Lyra.filter(row=>row.id==='LT002').map(({id,qty})=>[id,qty]),
  discard:g.lootDiscard,loss:Object.values(g.wolfPackDefeatLosses1061?.rows||{})});
 const ensureTurn=async(page,hero)=>{
  if(await page.evaluate(()=>ascRoomTurn33618.state()?.turnHero)===hero)return;
  await expect.poll(()=>page.evaluate(()=>ascRoomTurn33618.state()?.turnHero??null)).toBe(null);
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await expect.poll(async()=>page.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe(hero);
 };
 try{
  for(const page of [owner,peer]){
   page.on('websocket',socket=>socket.on('framereceived',({payload})=>{
    const m=JSON.parse(String(payload));
    if(/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(m.type)||/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(m.type))
     outcomes.push({type:m.type,reason:m.data?.reason,id:m.data?.id});
   }));
  }
  await Promise.all([openBear(owner),openBear(peer)]);
  const state=await owner.evaluate(stageBeastEncounter,{id:'EN004',severity:1,loot:['LT080'],
   carried:[['LT001',2],['LT002',1],['LT079',1]],weapon:'EQ001',hosted:true});
  const staged=state.game;
  staged.hp=1;Object.assign(staged.lyra,{x:1,y:0});
  staged.equipped.Aldric.Armor=null;staged.equipped.Aldric.Shield=null;
  staged.heroDiscard.push(...staged.heroHand.splice(0));staged.lyraDiscard.push(...staged.lyraHand.splice(0));
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await bearJoin(owner,room,'Aldric');await bearJoin(peer,room,'Lyra');
  await ensureTurn(owner,'Aldric');
  await enterBeastEncounter(owner,'EN004');
  const arrival=owner.locator('#firstVisitDialog1061');
  await arrival.getByRole('button',{name:'Decline this feature'}).click();
  await expect.poll(()=>saved().tiles['1,0'].enemies.map(enemy=>enemy.workbookId)).toEqual(['E020']);
  const fresh=read(saved());
  expect(fresh).toMatchObject({hp:1,held:[['LT001',2],['LT002',1],['LT079',1]],equipment:[['EQ003',1]],weapon:'EQ001',
   ally:[['LT002',1]],discard:[],loss:[]});
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await ensureTurn(peer,'Lyra');await peer.evaluate(()=>ascRoomTurn33618.end());
  const resolver=await Promise.any([owner,peer].map(async page=>{
   const defense=page.locator('#reactionOverlay');
   await expect(defense).toBeVisible({timeout:18000});
   await expect(defense).toContainText(/Wolf (?:targets|is attacking) Aldric/);
   const forecast=(await defense.innerText()).match(/(?:would deal |= )(\d+) damage/);
   if(forecast)expect(Number(forecast[1])).toBeGreaterThanOrEqual(fresh.hp);
   return defense;
  }));
  await resolver.getByRole('button',{name:'Decline',exact:true}).click();
  await expect.poll(()=>outcomes.findLast(row=>row.type.startsWith('ROUND_RESOLVE_'))).toMatchObject({type:'ROUND_RESOLVE_ACK'});
  await expect(picker(owner)).toBeVisible();
  await expect(picker(peer)).toHaveCount(0);
  const pending=read(saved()),[loss]=pending.loss;
  expect(pending).toMatchObject({hp:0,round:2,fate:'Downed',held:fresh.held,equipment:fresh.equipment,weapon:fresh.weapon,ally:fresh.ally,stock:fresh.stock,discard:[],
   loss:[{hero:'Aldric',stage:'pending'}]});
  await openBear(owner);await bearJoin(owner,room,'Aldric');
  await expect(picker(owner)).toBeVisible();
  await owner.keyboard.press('Escape');await expect(picker(owner)).toBeVisible();
  expect(read(saved())).toEqual(pending);
  await peer.evaluate(lossId=>mpSend('MECHANICS_COMMAND',{op:'WOLF_PACK_DISCARD_1061',id:'not-the-defeated-owner',hero:'Aldric',
   round:g.round,lossId,itemId:'loot:LT001'}),loss.id);
  await expect.poll(()=>outcomes.find(row=>row.id==='not-the-defeated-owner')).toMatchObject({type:'MECHANICS_COMMAND_REJECTED',reason:/defeated Hero/});
  await ensureTurn(peer,'Lyra');
  const actionsBefore=await peer.evaluate(()=>heroActionCount('Lyra'));
  const usePotion=()=>peer.evaluate(()=>ascMechanics33621.command('HEALING_POTION_1082',{itemKey:'loot:LT002',targetHero:'Aldric'},'Lyra'));
  const blocked=await usePotion();
  expect(blocked.error).toMatch(/eligible injured or Downed|No injured or Downed Hero/);
  expect(await peer.evaluate(()=>heroActionCount('Lyra'))).toBe(actionsBefore);
  expect(read(saved())).toEqual(pending);
  await picker(owner).getByRole('button',{name:'Minor Healing Potion',exact:true}).click();
  await expect.poll(()=>read(saved())).toMatchObject({hp:0,held:[['LT001',1],['LT002',1],['LT079',1]],equipment:fresh.equipment,weapon:fresh.weapon,ally:fresh.ally,
   stock:fresh.stock,discard:['LT001'],loss:[{id:loss.id,stage:'resolved',itemId:'LT001'}]});
  const discarded=read(saved());
  await expect.poll(()=>peer.evaluate(()=>ascEncounterEffects1070.pendingWolfPackLoss(g,'Aldric'))).toBeNull();
  const revived=await usePotion();
  expect(revived.heal).toBe(4);
  await expect.poll(()=>read(saved())).toMatchObject({hp:4,held:discarded.held,equipment:fresh.equipment,weapon:fresh.weapon,ally:[],stock:fresh.stock,discard:['LT001','LT002'],
   loss:[{id:loss.id,stage:'resolved',itemId:'LT001'}]});
  expect(await peer.evaluate(()=>heroActionCount('Lyra'))).toBe(actionsBefore-1);
  await openBear(owner);await bearJoin(owner,room,'Aldric');
  await expect(picker(owner)).toHaveCount(0);
  await expect.poll(()=>owner.evaluate(()=>g.hp)).toBe(4);
  await info.attach('EN004 hosted physical loss and recovery',{contentType:'application/json',
   body:JSON.stringify({fresh,pending,blocked,actionsBefore,discarded,revived,final:read(saved()),outcomes})});
 }finally{
  if(fs.existsSync(file))await info.attach('EN004 saved room state at test exit',{contentType:'application/json',
   body:JSON.stringify({saved:read(saved()),outcomes})});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});

test('LT194 room Salve discards before rejoin and reduces one actual Warg Attack for its owner',async({browser})=>{
 test.setTimeout(70000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room=`SALVE${Date.now()}`,file=path.join(server.dir,`${room}.json`),outcomes=[];
 try{
  for(const page of [owner,peer])page.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const message=JSON.parse(String(payload));
   if(/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type))outcomes.push({type:message.type,reason:message.data?.reason});
  }));
  await Promise.all([openBear(owner),openBear(peer)]);
  const state=await owner.evaluate(stageSalveFight,{room:true});
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await bearJoin(owner,room,'Aldric');await bearJoin(peer,room,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await useSalve(owner);
  await expect.poll(()=>peer.evaluate(salveFightState)).toMatchObject({owned:0,discards:1,ready:true});
  await openBear(owner);await bearJoin(owner,room,'Aldric');
  expect(await owner.evaluate(salveFightState)).toMatchObject({owned:0,discards:1,ready:true});
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await peer.evaluate(()=>ascRoomTurn33618.end());
  const resolver=await Promise.any([owner,peer].map(async page=>{
   await page.locator('#declineReaction').waitFor({state:'visible',timeout:15000});return page;
  }));
  await resolver.locator('#declineReaction').click();
  await expect.poll(()=>outcomes.at(-1)).toMatchObject({type:'ROUND_RESOLVE_ACK'});
  const saved=salveFightState(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  verifySalveHit(saved);
  for(const page of [owner,peer])await expect.poll(()=>page.evaluate(salveFightState)).toEqual(saved);
  await openBear(owner);await bearJoin(owner,room,'Aldric');
  expect(await owner.evaluate(salveFightState)).toEqual(saved);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function prepareTitansMaulFinale(){
 const heldPaw=g.inventory.Aldric.find(item=>item.kind==='loot'&&item.id==='LT088');
 const instance=g.campaign.instanceId32537;
 if(heldPaw?.qty!==1||g.lootDeck.includes('LT088'))throw Error('The physical Bear Territory Paw has not been earned.');
 const carry=Object.fromEntries(['gold','inventory','equipped','lootDeck','lootDiscard','equipmentDecks'].map(key=>[key,structuredClone(g[key])]));
 init('Q036',['Aldric']);
 Object.assign(g,carry);
 const descent={event:'WE012',quest:'Q035',day:2,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:instance,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:instance,
  currentQuest:'Q036',activeEvent:'WE012',day:3,downtime:false,questStatus:{Q034:'Available',Q035:'Completed',Q036:'Available'},
  history:[descent],lastQuestOutcome:descent,campaignEnded:false,afterQuestExplore32920:{active:false,quest:'Q035'},
  afterQuestExploreDismissed32920:{Q035:true},c3SavedFacilities:{L089:true},professionMastery3280:{Blacksmithing:10},factionReputation3342:{}});
 g.campaign.c34Quest={id:'Q036',resolved:false,counters:{},
  flags:{transformed:true,heartforgedSurge:true,optional:{},revealed:{L124:true}},
  objectives:{'L124#0':{loc:'L124',hp:0,max:2},'L124#1':{loc:'L124',hp:0,max:2}}};
 const king=encounterEnemy320('E068');
 g.tiles['0,0'].enemies=[Object.assign(king,{enemyId:'E068',hp:1,armor:0})];
 g.round=10;g.phase='Hero Phase';g.actions=3;
 const unfinished=g.equipmentDecks.Legendary.indexOf('EQ027');
 if(unfinished<0||g.equipmentDecks.Legendary.length<2)throw Error('Expected physical Legendary result and distinct quest reward stock.');
 g.equipmentDecks.Legendary.push(...g.equipmentDecks.Legendary.splice(unfinished,1));
 for(let i=0;i<3;i++){
  const index=g.lootDeck.indexOf('LT100');
  if(index<0)throw Error('Expected three physical Dwarven Steel Bars.');
  g.lootDeck.splice(index,1);
  addInventoryItem('Aldric','LT100','loot',1);
 }
 if(g.lootDeck.filter(id=>id==='LT155').length!==1)throw Error('The Eternal Forge Ember must remain in quest reward stock.');
 lobbyClose();render();
}

function inspectTitansMaul(game=g){
 const ids=['LT100','LT088','LT155','LT159','EQ027'];
 const held=Object.fromEntries(ids.map(id=>[id,(game.inventory.Aldric||[]).filter(item=>item.id===id).reduce((sum,item)=>sum+item.qty,0)]));
 const c=game.campaign;
 return {held,gold:game.gold,actions:game.actions,discard:game.lootDiscard,
  equipmentStock:game.equipmentDecks.Legendary.filter(id=>id==='EQ027').length,
  pawStock:game.lootDeck.filter(id=>id==='LT088').length,emberStock:game.lootDeck.filter(id=>id==='LT155').length,
  position:game.hero,locations:Object.values(game.tiles).map(tile=>tile.id),choice:c.c3MountainHeartChoice||null};
}

test('CR108 forges Titan’s Maul with the earned Cave Bear Paw and Q036 Eternal Forge Ember',async({page},info)=>{
 test.setTimeout(75000);
 await openBear(page);await page.evaluate(stageBear,{preserveStock:true});
 await bearDraw(page);await bearAttack(page);
 await page.evaluate(()=>{window.rollbackBearRoll=Math.random;Math.random=()=>0});
 try{await page.locator('#beastEncounterReward1061').getByRole('button',{name:'Draw one source-matched Loot card'}).click()}
 finally{await page.evaluate(()=>{Math.random=window.rollbackBearRoll;delete window.rollbackBearRoll})}
 const hunt=await bearReceipt(page);
 expect(hunt.reward).toEqual({choice:'loot',gold:0,lootIds:['LT088']});
 await page.evaluate(prepareTitansMaulFinale);
 expect(await page.evaluate(()=>ascDowntimeRules33622.legendaryForgeUnlocked(g))).toBe(false);
 const beforeFinale=await page.evaluate(inspectTitansMaul);
 expect(beforeFinale).toMatchObject({choice:null,emberStock:1,equipmentStock:1,pawStock:0,held:{LT088:1,LT100:3,LT155:0,EQ027:0}});
 await page.locator('#attack').click();
 const ending=page.getByRole('group',{name:'Mountain Heart choice'}).getByRole('button',{name:'Harmonize the Mountain Heart',exact:true});
 await expect(ending).toBeEnabled();await ending.click();
 await expect.poll(()=>page.evaluate(inspectTitansMaul)).toMatchObject({choice:'Harmonize',emberStock:0,equipmentStock:1,held:{LT155:1,LT159:1,EQ027:0}});
 await expect(page.locator('#lootNotice')).toContainText('Eternal Forge Ember and Crystal of Creation');
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 await page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}).click();
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill('CR108');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR108 —'});
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 for(const text of ['Titan\'s Maul','Dwarven Steel Bar x3','Cave Bear Paw x1','Eternal Forge Ember x1','300 Gold'])await expect(recipe).toContainText(text);
 await expect(craft).toBeDisabled();
 await page.getByRole('button',{name:'Visit Legendary Forge',exact:true}).click();
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · High Forge · Legendary Forge');
 const ready=await page.evaluate(inspectTitansMaul);
 const quote=await page.evaluate(()=>ascDowntimeRules33622.craftState(g,'Aldric','CR108',null,'L089'));
 expect(quote).toMatchObject({goldSpent:295,forgeDiscount:5});
 await expect(craft).toBeEnabled();await craft.click();
 const paid={...ready,gold:ready.gold-295,held:{LT100:0,LT088:0,LT155:0,LT159:1,EQ027:1},
  discard:['LT100','LT100','LT100','LT088','LT155'],equipmentStock:0};
 await expect.poll(()=>page.evaluate(inspectTitansMaul)).toEqual(paid);
 await expect(craft).toBeDisabled();
 const saved=await page.evaluate(()=>buildSaveFile('Titan’s Maul from Bear Territory and Heart of the Mountain'));
 await page.evaluate(state=>{closeInventory();lobbyClose();applyLoadedSave(state)},saved);
 expect(await page.evaluate(inspectTitansMaul)).toEqual(paid);
 await info.attach('titans-maul-earned-inputs',{body:JSON.stringify({hunt,beforeFinale,ready,quote,paid}),contentType:'application/json'});
});

test('Shamanic Totem has one printed Severity 2 destruction payout',async({page})=>{
 await openEncounter(page,'EN018',2,['LT092','LT100'],[]);
 const result=await page.evaluate(()=>({
  gold:g.gold,actions:g.actions,stock:g.lootDeck,discards:g.encDiscard.filter(card=>card.id==='EN018').length,
  enemies:g.tiles['1,0'].enemies,armed:ascEncounterEffects1070.shamanicTotemAttack(g)
 }));
 expect(result).toEqual({gold:410,actions:2,stock:['LT092','LT100'],discards:1,enemies:[],armed:[]});
});

test('Shamanic Totem weakens only the first native Attack and pays after the bound Goblin Shaman is defeated',async({page},info)=>{
 await openEncounter(page,'EN018',4,['LT092','LT100'],[],'EQ001');
 await page.locator('#firstVisitDialog1061').getByRole('button',{name:'Decline this feature',exact:true}).click();
 const read=()=>page.evaluate(()=>({
  gold:g.gold,round:g.round,actions:g.actions,base:activeAttackValue(),conditions:g.conditions,
  enemies:g.tiles['1,0'].enemies.map(enemy=>({id:enemy.workbookId,hp:enemy.hp})),
  armed:ascEncounterEffects1070.shamanicTotemAttack(g),stock:g.lootDeck,
  attacks:g.adventureLog.filter(line=>line.startsWith('ATTACK —')),
  penalties:g.adventureLog.filter(line=>line.includes('first Hero Attack this Round suffers')),
  discard:g.encDiscard.filter(card=>card.id==='EN018').length
 }));
 const before=await read();
 expect(before).toMatchObject({gold:400,round:1,actions:2,enemies:[{id:'E005',hp:5}],discard:0});
 expect(before.armed).toHaveLength(1);
 await page.locator('#attack').click();
 const first=await read();
 expect(first.penalties).toHaveLength(1);
 expect(first.attacks[0]).toContain(`Base/Equipment Attack ${before.base-1} `);
 expect(first.armed).toHaveLength(0);
 expect(first.gold).toBe(400);
 await page.locator('#attack').click();
 const second=await read();
 expect(second.attacks[0]).toContain(`Base/Equipment Attack ${before.base} `);
 expect(second.penalties).toHaveLength(1);
 if(second.enemies.some(enemy=>enemy.hp>0)){
  await expect.poll(()=>page.evaluate(()=>g.round)).toBe(2);
  const next=await read();
  expect(next.armed).toHaveLength(1);
  await page.locator('#attack').click();
 }
 await expect.poll(async()=>(await read()).gold).toBe(425);
 const settled=await read();
 expect(settled).toMatchObject({gold:425,stock:['LT092','LT100'],enemies:[],armed:[],discard:1});
 expect(settled.conditions).not.toContain('Weakened');
 await info.attach('shamanic-totem-native',{body:JSON.stringify({before,first,second,settled}),contentType:'application/json'});
});
