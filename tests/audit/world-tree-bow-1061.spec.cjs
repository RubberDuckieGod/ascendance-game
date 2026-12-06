'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const isolated = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-world-tree-browser-'));
    const listener = net.createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const url = `http://127.0.0.1:${listener.address().port}/`;
    await new Promise(resolve => listener.close(resolve));
    const child = spawn(process.execPath, ['server.js'], {
      cwd: path.resolve(__dirname, '../..'),
      env: { ...process.env, PORT: new URL(url).port, ASCENDANCE_DATA_DIR: dir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output = (output + data).slice(-6000); });
    try {
      await expect.poll(async () => {
        if (child.exitCode !== null) throw Error(output);
        try { return (await fetch(`${url}health`)).ok; } catch { return false; }
      }, { timeout: 10000 }).toBe(true);
      await use({ dir, url });
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        const ended = once(child, 'exit');
        child.kill('SIGTERM');
        await ended;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
});

async function click(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click());}
async function open(page,server){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisitRuntime1061?.ready()&&window.ascEncounterEffectsRuntime1070?.ready()&&window.ascQuestTransition33626?.ready?.());
}
function stageHollowGrove(online){
 init('Q043',online?['Aldric','Lyra']:['Aldric']);
 const tile=g.tiles['0,0'],cache=g.searchDeck.find(card=>card.id==='SD001');
 if(tile?.id!=='L147'||tile.terrain!=='Ancient Forest'||tile.enemies.some(enemy=>enemy.hp>0)||!cache||!valid(cache,tile))
  throw Error('Use the real clear Hollow Grove Edge and its legal Hidden Cache card.');
 if(g.lootDeck.filter(id=>id==='LT152').length!==1)throw Error('Missing the one printed Heart of the World Tree.');
 // A depleted supply gives a deterministic draw from the real source and card.
 g.lootDiscard.push(...g.lootDeck.filter(id=>id!=='LT152'));
 g.lootDeck=['LT152'];
 g.searchDeck=[cache];g.actions=3;g.activeHero=g.turnHero='Aldric';
 g.campaign.instanceId32537='world-tree-bow-native';
 if(!online){lobbySetMultiplayerControls('local','LOCAL-WORLD-TREE','Aldric');lobbyClose();render()}
 const snapshot=serializableGameState();
 snapshot.adventureStarted32723=snapshot.game.adventureStarted32723=true;
 if(online)snapshot.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:4};
 return snapshot;
}
function inventoryEvidence(game=g){
 const qty=id=>(game.inventory.Aldric||[]).filter(item=>item.id===id).reduce((n,row)=>n+Number(row.qty),0);
 return {heart:qty('LT152'),heartStock:game.lootDeck.filter(id=>id==='LT152').length,
  searches:game.tiles['0,0']?.searchCount,actions:game.roomAuthority3300?.actions?.Aldric??game.actions,gold:game.gold,
  bow:qty('EQ052'),crystal:qty('LT159'),ember:qty('LT155'),bark:qty('LT045'),silk:qty('LT054'),
  spent:game.lootDiscard.filter(id=>['LT152','LT045','LT054'].includes(id)),
  craft:(game.craftedSpecials||[]).find(entry=>entry.recipeId==='CR122')};
}
async function earnHeart(owner,reader=owner){
 const before=await reader.evaluate(inventoryEvidence);
 expect(before).toMatchObject({heart:0,heartStock:1,actions:3});
 await click(owner.locator('#search'));
 await owner.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await click(owner.locator('#resolveSearch'));
 await expect.poll(()=>reader.evaluate(inventoryEvidence),{timeout:8000}).toMatchObject({heart:1,heartStock:0,searches:1,actions:2});
}
function stageEarnedStateAtForge(game=g,reliquary=false){
 const c=game.campaign;
 // Keep the actual Heart acquisition. These saved Campaign III and material
 // prerequisites stage the craft test independently of campaign continuation.
 const q036={quest:'Q036',event:'WE012',day:4,outcome:'Completed',mountainHeartChoice:'Seal'};
 const outcome={quest:'Q043',event:'WE015',day:1,outcome:'Completed'};
 Object.assign(c,{day:2,currentQuest:'Q043',activeEvent:'WE015',downtime:true,campaignEnded:false,lastQuestOutcome:outcome,
  history:[q036,outcome],afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q043:true},
  serviceAccess:{L089:true},c3SavedFacilities:{L089:true},c3CampaignVictory:true,c3MountainHeartChoice:'Seal',
  professionMastery3280:{Enchanting:10},factionReputation3342:{}});
 c.questStatus.Q036=c.questStatus.Q043='Completed';
 c.questRewardReceipts33622={legendary:{...q036,instance:c.instanceId32537,source:'mountain-heart-choice'}};
 const support=reliquary?['LT045','LT045','LT070','LT159']:['LT045','LT054','LT054','LT155','LT159'];
 for(const id of support){
  const index=game.lootDiscard.indexOf(id);
  if(index<0)throw Error('Expected the actual stocked input to prepare '+id);
  game.lootDiscard.splice(index,1);
  const row=game.inventory.Aldric.find(item=>item.id===id);
  if(row)row.qty++;
  else game.inventory.Aldric.push({key:`loot:${id}`,id,kind:'loot',qty:1});
 }
}
function reliquaryEvidence(game=g){
 const watched=['LT152','LT045','LT070','LT159'];
 return {
  held:Object.fromEntries(watched.map(id=>[id,game.inventory.Aldric.filter(row=>row.id===id).reduce((total,row)=>total+row.qty,0)])),
  discarded:Object.fromEntries(watched.map(id=>[id,game.lootDiscard.filter(card=>card===id).length])),
  actions:game.actions,gold:game.gold,equipment:game.equipmentDecks,location:game.tiles['0,0']?.id,questItems:game.partyQuestItems,
  result:game.craftedSpecials?.filter(row=>row.recipeId==='CR194')||[],
 };
}
async function craftWorldTreeBow(page){
 const before=await page.evaluate(inventoryEvidence);
 expect(before).toMatchObject({heart:1,heartStock:0,bow:0,crystal:1,ember:1,bark:1,silk:2,spent:['LT045']});
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabDowntime'));
 await click(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await click(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR122');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR122 — Bow of the World Tree'});
 for(const input of ['Heart of the World Tree x1','Ancient Bark x2','Spider Silk x2','0 Gold','Legendary Forge'])
  await expect(recipe).toContainText(input);
 await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 await click(page.getByRole('button',{name:'Visit Legendary Forge',exact:true}));
 await expect(recipe).toContainText('Crystal of Creation covers one Ancient Bark');
 await click(recipe.getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(inventoryEvidence)).toMatchObject({bow:1,heart:0,crystal:1,ember:1,bark:0,silk:0,
  actions:before.actions,gold:before.gold,spent:[...before.spent,'LT152','LT045','LT054','LT054'],
  craft:{recipeId:'CR122',resultId:'EQ052',owner:'Aldric'}});
 await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 return page.evaluate(inventoryEvidence);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
isolated('Solo Q043 paid Search draws the physical Heart at Hollow Grove Edge, then prepared High Forge crafts one Bow',async({page,server})=>{
 test.setTimeout(55000);
 await open(page,server);
 await page.evaluate(stageHollowGrove,false);
 await earnHeart(page);
 await page.evaluate(forge=>{
  const save=buildSaveFile('Earned World Tree Heart');
  (0,eval)('('+forge+')')(save.state.game);
  closeInventory();lobbyClose();applyLoadedSave(save);
 },stageEarnedStateAtForge.toString());
 const crafted=await craftWorldTreeBow(page);
 const saved=await page.evaluate(()=>buildSaveFile('World Tree artifact'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(()=>page.evaluate(inventoryEvidence)).toEqual(crafted);
});
isolated('Solo Q043 earned World Tree Heart pays for CR194 and displays the saved Reliquary in Campaign Trophies',async({page,server})=>{
 test.setTimeout(55000);
 await open(page,server);
 await page.evaluate(stageHollowGrove,false);
 await earnHeart(page);
 await page.evaluate(forge=>{
  const save=buildSaveFile('Earned Heart for the Reliquary');
  (0,eval)('('+forge+')')(save.state.game,true);
  closeInventory();lobbyClose();applyLoadedSave(save);
 },stageEarnedStateAtForge.toString());
 const before=await page.evaluate(reliquaryEvidence);
 expect(before).toMatchObject({location:'L147',held:{LT152:1,LT045:2,LT070:1,LT159:1},result:[]});
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabDowntime'));
 await click(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await click(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR194');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR194 — World Tree Reliquary'});
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 for(const input of ['Heart of the World Tree x1','Ancient Bark x2','Blessed Silver x1','0 Gold','Legendary Forge']){
  await expect(recipe).toContainText(input);
 }
 await expect(craft).toBeDisabled();
 await click(page.getByRole('button',{name:'Visit Legendary Forge',exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · High Forge · Legendary Forge');
 const cost=await page.evaluate(()=>recipeState(ascDowntimeRules33622.recipe('CR194'),'Aldric').downtimeCraft33622);
 expect(cost).toMatchObject({goldSpent:0,materialSubstitution:null,consumeCrystal:false});
 expect(cost.materials.map(({id,qty})=>[id,qty])).toEqual([['LT152',1],['LT045',2],['LT070',1]]);
 await click(craft);
 await expect(craft).toBeDisabled();
 const crafted=await page.evaluate(reliquaryEvidence);
 expect(crafted).toEqual({...before,held:{LT152:0,LT045:0,LT070:0,LT159:1},
  discarded:{LT152:before.discarded.LT152+1,LT045:before.discarded.LT045+2,LT070:before.discarded.LT070+1,LT159:before.discarded.LT159},
  result:[{recipeId:'CR194',resultId:'Legendary Treasure',name:'World Tree Reliquary',owner:'Aldric',at:expect.any(String)}]});
 const trophy=page.locator('#campaignTrophyList1061 .invCard').filter({hasText:'World Tree Reliquary'});
 const assertTrophy=async()=>{
  await click(page.locator('#invTabInventory'));
  await expect(trophy).toBeVisible();
  await expect(trophy).toContainText('Crafted by');
  await expect(trophy.getByRole('button')).toHaveCount(1);
  await click(trophy.getByRole('button',{name:'World Tree Reliquary',exact:true}));
  const tree=page.locator('#craftingTreeDialog1061');
  await expect(tree).toBeVisible();
  await expect(tree).toContainText('Records the World Tree Reliquary in Campaign Trophies.');
  await page.keyboard.press('Escape');
 };
 await assertTrophy();
 const saved=await page.evaluate(()=>buildSaveFile('Crafted World Tree Reliquary'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready?.());
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 expect(await page.evaluate(reliquaryEvidence)).toEqual(crafted);
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await assertTrophy();
});
isolated('Room Q043 pays for the Heart draw and the conditional CR122 transaction survives rejoin',async({browser,server})=>{
 test.setTimeout(85000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner,server),open(peer,server)]);
  let room=`TREEHEART${Date.now()}`,file=path.join(server.dir,`${room}.json`);
  let state=await owner.evaluate(stageHollowGrove,true);
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await earnHeart(owner,peer);
  state=JSON.parse(fs.readFileSync(file,'utf8')).state;
  state.game=await owner.evaluate(({game,forge})=>{(0,eval)('('+forge+')')(game);return game},
   {game:state.game,forge:stageEarnedStateAtForge.toString()});
  room=`TREEFORGE${Date.now()}`;file=path.join(server.dir,`${room}.json`);
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await Promise.all([owner.reload(),peer.reload()]);
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  const crafted=await craftWorldTreeBow(owner);
  await expect.poll(()=>peer.evaluate(inventoryEvidence)).toEqual(crafted);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.inventory.Aldric.filter(item=>item.id==='EQ052')).toEqual([{key:'equipment:EQ052',kind:'equipment',id:'EQ052',qty:1}]);
  expect(disk.craftedSpecials.filter(record=>record.recipeId==='CR122')).toHaveLength(1);
  await owner.reload();await join(owner,room,'Aldric');
  await expect.poll(()=>owner.evaluate(inventoryEvidence)).toEqual(crafted);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

isolated('Solo CR197 pays its full Legendary Forge recipe and reloads the named Focused Crystal trophy',async({page,server})=>{
 test.setTimeout(55000);
 await open(page,server);
 await page.evaluate(stageHollowGrove,false);
 await page.evaluate(forge=>{
  const save=buildSaveFile('Prepared materials for the Focused Crystal');
  const game=save.state.game;
  (0,eval)('('+forge+')')(game,true);
  for(const [id,qty] of [['LT062',2],['LT069',2],['LT155',1]]){
   for(let count=0;count<qty;count++){
    const at=game.lootDiscard.indexOf(id);
    if(at<0)throw Error(`Expected ${qty} physical copies of ${id} in the prepared save.`);
    game.lootDiscard.splice(at,1);
   }
   game.inventory.Aldric.push({key:`loot:${id}`,id,kind:'loot',qty});
  }
  closeInventory();lobbyClose();applyLoadedSave(save);
 },stageEarnedStateAtForge.toString());
 const read=()=>page.evaluate(()=>{
  const watched=['LT159','LT062','LT069','LT155'];
  return {held:Object.fromEntries(watched.map(id=>[id,g.inventory.Aldric.find(row=>row.id===id)?.qty||0])),
   spent:Object.fromEntries(watched.map(id=>[id,g.lootDiscard.filter(card=>card===id).length])),
   gold:g.gold,actions:g.actions,trophy:g.craftedSpecials?.filter(record=>record.recipeId==='CR197')||[]};
 });
 const before=await read();
 expect(before.held).toEqual({LT159:1,LT062:2,LT069:2,LT155:1});
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabDowntime'));
 await click(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await click(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR197');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR197 — Crystal of Creation Focus'});
 for(const material of ['Crystal of Creation x1','Mana Crystal x2','Runic Ink x2','0 Gold','Legendary Forge'])
  await expect(recipe).toContainText(material);
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(craft).toBeDisabled();
 await click(page.getByRole('button',{name:'Visit Legendary Forge',exact:true}));
 await click(craft);
 await expect(craft).toBeDisabled();
 const after=await read();
 expect(after).toEqual({...before,held:{LT159:0,LT062:0,LT069:0,LT155:1},
  spent:{LT159:before.spent.LT159+1,LT062:before.spent.LT062+2,LT069:before.spent.LT069+2,LT155:before.spent.LT155},
  trophy:[{recipeId:'CR197',resultId:'Legendary Treasure',name:'Focused Crystal of Creation',owner:'Aldric',at:expect.any(String)}]});
 const save=await page.evaluate(()=>buildSaveFile('Crafted Focused Crystal of Creation'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready?.());
 await page.evaluate(saved=>{closeInventory();lobbyClose();applyLoadedSave(saved)},save);
 expect(await read()).toEqual(after);
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabInventory'));
 const trophy=page.locator('#campaignTrophyList1061').getByRole('button',{name:'Focused Crystal of Creation',exact:true});
 await expect(trophy).toBeVisible();
 await click(trophy);
 await expect(page.locator('#craftingTreeDialog1061')).toContainText('Records the Focused Crystal of Creation in Campaign Trophies.');
});
