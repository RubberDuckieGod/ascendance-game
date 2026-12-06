'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const portalTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-ancient-portal-browser-'));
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
function prepareAncientRuins(){
 init('Q003',['Aldric']);
 const ruins=g.pool.find(tile=>tile.id==='L005');
 if(!ruins||ruins.terrain!=='Ruins')throw Error('Ancient Ruins must be the actual Q003 card.');
 if(g.lootDeck.filter(id=>id==='LT105').length!==2||g.campaign.moonstoneStock1061!==2)throw Error('Fresh campaign needs exactly two physical Moonstones.');
 const encounter=g.encDeck.find(card=>card.id==='EN020');
 if(!encounter||!g.searchDeck.some(card=>card.id==='SD001'&&valid(card,ruins)))throw Error('Missing authored Encounter or Search cards.');
 g.encDeck=[{...encounter,fixedSeverity:1}];g.encDiscard=[];
 g.searchDeck=[g.searchDeck.find(card=>card.id==='SD001')];
 // Order the actual finite stock. The ordinary cache and Search still choose by source.
 g.lootDeck=[...g.lootDeck.filter(id=>id==='LT105'),...g.lootDeck.filter(id=>id!=='LT105')];
 const forest=g.pool.find(tile=>tile.id==='L003'),approach=forest&&legal(forest,g.hero)[0];
 if(!approach)throw Error('The actual Woodland Clearing must have a legal link from the Q003 start.');
 g.tiles[`${approach.x},${approach.y}`]={...forest,edges:approach.edges,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.hero={x:approach.x,y:approach.y};
 g.pool=[ruins,...g.pool.filter(tile=>tile!==ruins&&tile!==forest)];
 if(!legal(ruins,g.hero).length)throw Error('The actual Ancient Ruins card must connect to the placed Woodland Clearing.');
 g.actions=7;g.gold=350;g.campaign.instanceId32537='native-ancient-portal-orb';
 g.adventureStarted32723=true;
 lobbySetMultiplayerControls('local','LOCAL-ANCIENT-PORTAL','Aldric');lobbyClose();render();
}
function inspect(game=g){
 const count=(rows,id)=>(rows||[]).reduce((total,row)=>total+(typeof row==='string'?Number(row===id):row.id===id?Number(row.qty??1):0),0);
 return {cached:game.firstVisitCacheSolo1061?.entries?.L005?.reward,actions:game.actions,gold:game.gold,
  moonstone:count(game.inventory.Aldric,'LT105'),stock:count(game.lootDeck,'LT105'),orbStock:count(game.lootDeck,'LT156'),
  discard:game.lootDiscard.filter(id=>['LT105','LT156','LT037'].includes(id)),orb:count(game.inventory.Aldric,'LT156'),
  ember:count(game.inventory.Aldric,'LT155'),crystal:count(game.inventory.Aldric,'LT159'),ore:count(game.inventory.Aldric,'LT037'),
  works:(game.craftedSpecials||[]).filter(row=>row.recipeId==='CR193').map(({recipeId,resultId,name,owner})=>({recipeId,resultId,name,owner}))};
}
function prepareLegendaryForge(){
 const save=buildSaveFile('Earned Ancient Ruins Moonstones'),game=save.state.game,c=game.campaign;
 const highForge=structuredClone(LOCS.find(tile=>tile.id==='L089'));
 game.tiles={'0,0':{...highForge,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 game.hero={x:0,y:0};
 const prior={quest:'Q025',event:'WE009',day:1,outcome:'Completed'},finale={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
 Object.assign(c,{day:5,currentQuest:'Q036',activeEvent:'WE012',downtime:true,lastQuestOutcome:finale,history:[prior,finale],
  afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q036:true},serviceAccess:{L089:true},c3SavedFacilities:{L089:true},
  c3CampaignVictory:true,campaignEnded:false,professionMastery3280:{Enchanting:10},factionReputation3342:{}});
 Object.assign(c.questStatus,{Q025:'Completed',Q036:'Completed'});
 c.questRewardReceipts33622={arcane:{...prior,instance:c.instanceId32537},legendary:{...finale,instance:c.instanceId32537,source:'mountain-heart-choice',mountainHeartChoice:'Seal'}};
 // These supporting items are prepared from actual physical copies. The Orb and both Moonstones were already earned in Q003.
 for(const id of ['LT037','LT155','LT159']){
  const index=game.lootDeck.indexOf(id);if(index<0)throw Error(`Missing prepared physical supporting card ${id}.`);
  game.lootDeck.splice(index,1);game.inventory.Aldric.push({key:`loot:${id}`,kind:'loot',id,qty:1});
 }
 closeInventory();lobbyClose();applyLoadedSave(save);
}
portalTest('Q003 Ancient Ruins opens its optional Ancient Portal and earns the real Orb for CR193',async({page,server})=>{
 await open(page,server);
 await page.evaluate(prepareAncientRuins);
 await click(page.locator('#explore'));
 await page.waitForFunction(()=>pLoc?.id==='L005');
 await click(page.locator('#placements button').first());
 await click(page.getByRole('dialog',{name:'Forgotten Remains',exact:true}).getByRole('button',{name:'Skip Search',exact:true}));
 await page.waitForFunction(()=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id==='L005'&&tile.revealResolved));
 const ruinKey=await page.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L005'));
 await page.evaluate(()=>{window.savedPortalRandom=Math.random;Math.random=()=>0});
 try{
  await page.locator(`.tile[data-key="${ruinKey}"] .tname`).click();
  await page.waitForFunction(()=>pEnc?.card?.id==='EN020');
  await click(page.locator('#resolveEnc'));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({cached:{name:'Forgotten Cache',lootId:'LT105'},moonstone:1,stock:1,orbStock:1});
  await click(page.locator('#search'));
  await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
  await click(page.locator('#resolveSearch'));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({moonstone:2,stock:0,orbStock:1,discard:[],orb:0});
  await page.evaluate(()=>{
   const portal=g.pool.find(tile=>tile.id==='L049');
   const forest=Object.keys(g.tiles).find(key=>g.tiles[key].id==='L003').split(',').map(Number);
   if(!portal||g.pool.filter(tile=>tile.id==='L049').length!==1||legal(portal,{x:forest[0],y:forest[1]}).length||!legal(portal,g.hero).length)
    throw Error('Only the current real Ancient Ruins can connect the one optional Portal.');
   g.pool=[portal,...g.pool.filter(tile=>tile!==portal)];
   const encounter=g.encDiscard.findIndex(card=>card.id==='EN020');
   if(encounter<0||g.encDeck.length)throw Error('The one previously used encounter must be in discards.');
   g.encDeck=g.encDiscard.splice(encounter,1);
   const orb=g.lootDeck.indexOf('LT156');
   if(orb<0)throw Error('The one printed physical Orb must still be in the Loot Deck.');
   g.lootDeck.unshift(...g.lootDeck.splice(orb,1));
   g.hp=7;
  });
  await click(page.locator('#explore'));
  await page.waitForFunction(()=>pLoc?.id==='L049');
  await click(page.locator('#placements button').first());
  const portalKey=await page.evaluate(()=>Object.keys(g.tiles).find(key=>g.tiles[key].id==='L049'));
  expect(portalKey).toBeTruthy();
  const lostRunes=page.locator('#ancientPortalForgottenRunes1061');
  await expect(lostRunes).toHaveCount(0);
  await click(page.locator(`.tile[data-key="${portalKey}"] .tname`));
  await page.waitForFunction(()=>pEnc?.card?.id==='EN020');
  await expect(lostRunes).toContainText('Finish the First Visit Encounter');
  await expect(lostRunes.locator('[data-ancient-portal-reward]')).toHaveCount(0);
  await click(page.locator('#resolveEnc'));
  await expect(lostRunes).toContainText('for 1 Action');
  const before=await page.evaluate(()=>({hp:g.hp,actions:g.actions,gold:g.gold,orb:g.lootDeck.filter(id=>id==='LT156').length}));
  expect(before.orb).toBe(1);
  await click(lostRunes.locator('[data-ancient-portal-reward="loot"]'));
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({actions:before.actions-1,gold:before.gold,moonstone:2,orbStock:0,orb:1});
  const settled=await page.evaluate(key=>({hp:g.hp,activated:g.tiles[key].gatewayActivated1063,
   outcome:g.campaign.questStatus.Q003,beacon:!!g.campaign.q003?.beaconLit,
   reward:g.firstVisitCacheSolo1061.entries.L049.reward}),portalKey);
  expect(settled).toMatchObject({hp:before.hp+2,activated:true,outcome:'Available',beacon:false,
   reward:{name:'Forgotten Runes',itemIds:['LT156'],recovery:{hero:'Aldric',healed:2}}});
  await expect(lostRunes).toContainText('Reward claimed.');
  await expect(lostRunes.locator('[data-ancient-portal-reward]')).toHaveCount(0);
 }finally{await page.evaluate(()=>{Math.random=window.savedPortalRandom;delete window.savedPortalRandom});}
 await page.evaluate(prepareLegendaryForge);
 await click(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await click(page.locator('#invTabDowntime'));
 await click(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await click(page.locator('#invTabCrafting'));
 await page.locator('#craftSearch').fill('CR193');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR193 — Celestial Orb Frame'});
 await expect(recipe).toContainText('Tool: Legendary Forge');
 for(const item of ['Orb of the Celestial Gate x1','Mythril Ore x1','Moonstone x2'])await expect(recipe).toContainText(item);
 const before=await page.evaluate(inspect);
 expect(before).toMatchObject({stock:0,moonstone:2,orbStock:0,orb:1,ore:1,ember:1,crystal:1,works:[]});
 expect(await page.evaluate(()=>ascDowntimeRules33622.craftState(g,'Aldric','CR193',null,'L089'))).toMatchObject({
  goldSpent:0,materialSubstitution:null,consumeCrystal:false});
 await click(recipe.getByRole('button',{name:'Craft',exact:true}));
 const finished={...before,moonstone:0,orb:0,ore:0,discard:['LT156','LT037','LT105','LT105'],
  works:[{recipeId:'CR193',resultId:'Legendary Treasure',name:'Framed Orb of the Celestial Gate',owner:'Aldric'}]};
 await expect.poll(()=>page.evaluate(inspect)).toEqual(finished);
 await expect(recipe.getByRole('button',{name:'Craft',exact:true})).toBeDisabled();
 const save=await page.evaluate(()=>buildSaveFile('Framed Orb earned at the Ancient Portal'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},save);
 await expect.poll(()=>page.evaluate(inspect)).toEqual(finished);
});
