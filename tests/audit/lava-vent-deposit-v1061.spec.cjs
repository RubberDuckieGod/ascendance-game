const {test, expect} = require('@playwright/test');

async function openDepositGame(page) {
 page.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
 await page.goto('/', {waitUntil:'domcontentloaded'});
 await page.waitForFunction(() => window.ascFirstVisitRuntime1061?.ready() && window.ascEncounterEffectsRuntime1070?.ready()
  && window.ascEnemyRuntime1074?.ready());
 await page.evaluate(() => {
  const prior=init;
  init=function(){
   const result=prior.apply(this,arguments);
   const origin=g.tiles['0,0'],lava=structuredClone(LOCS.find(card=>card.id==='L033'));
   origin.enemies=[];origin.edges.E=true;
   Object.assign(lava,{enc:true,visited:false,revealResolved:true,enemies:[],edges:{W:true}});
   g.tiles['1,0']=lava;
   g.encDeck=[ascEncounterDeckRules33624.catalog(g).find(card=>card.id==='EN020')];
   g.encDiscard=[];
   g.lootDeck=['LT040','LT004'];
   g.equipmentDecks={Common:['EQ001']};
   return result;
  };
 });
}

test('L033 ordinary Move and Encounter lead to separate Fireproof and Obsidian Deposit choices', async ({page}) => {
 test.setTimeout(90000);
 await openDepositGame(page);
 await page.evaluate(() => {
  init('Q003', ['Aldric']);
  lobbySetMultiplayerControls('local', 'LAVA-DEPOSIT-SOLO', 'Aldric');
  lobbyClose();
  g.activeHero='Aldric';
  render();
  move(1,0);
 });
 await expect(page.locator('#encName')).toHaveText('Forest Shrine');
 const pending=await page.evaluate(() => ({roll:pEnc.baseRoll,mode:pEnc.severityMode,source:pEnc.source,
  owned:countInventoryItem('Aldric','LT040'),fireproof:heroHasCondition('Aldric','Fireproof')}));
 expect(pending).toMatchObject({mode:'rolled',source:'First Visit',owned:0,fireproof:false});
 expect(pending.roll).toBeGreaterThanOrEqual(1);
 expect(pending.roll).toBeLessThanOrEqual(6);
 await expect(page.locator('#firstVisitDialog1061')).toHaveCount(0);
 await page.locator('#resolveEnc').click();
 const feature=page.locator('#firstVisitDialog1061');
 await expect(feature.getByRole('heading')).toHaveText('A Screen of Cool Stone');
 await feature.getByRole('button',{name:/Gain Fireproof/}).click();
 await expect(feature.getByRole('heading')).toHaveText('Obsidian Deposit');
 await expect(feature.getByRole('button',{name:/Draw 1 Equipment Card/})).toBeVisible();
 await expect(feature.getByRole('button',{name:/Gain 75 Gold/})).toBeVisible();
 const before=await page.evaluate(() => ({gold:g.gold,hp:g.hp,actions:g.actions,deck:g.equipmentDecks.Common}));
 await feature.getByRole('button',{name:/Take 1 LT040 Obsidian Chunk/}).click();
 await expect(feature).toHaveCount(0);
 expect(await page.evaluate(() => ({
  gold:g.gold,hp:g.hp,actions:g.actions,deck:g.equipmentDecks.Common,
  stock:g.lootDeck.includes('LT040'),owned:countInventoryItem('Aldric','LT040'),
  fireproof:heroHasCondition('Aldric','Fireproof'),receipt:g.firstVisit1061.entries.L033.obsidianDeposit,
 }))).toEqual({...before,stock:false,owned:1,fireproof:true,
  receipt:{stage:'used',hero:'Aldric',option:2,loot:'LT040'}});
});

test('L033 actual room Move and Encounter synchronize the Deposit’s Gold choice on both game clients', async ({browser}) => {
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='LAVADEPOSIT'+Date.now();
 try{
  await Promise.all([openDepositGame(actor),openDepositGame(peer)]);
  await actor.evaluate(code=>{
   init('Q003',['Aldric','Lyra']);
   lobbySetMultiplayerControls('remote',code,'Aldric');
   mpFreshNewGame32529=true;mpConnect();
  },code);
  await actor.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN);
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect();},code);
  await peer.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN);
  for(const page of [actor,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>actor.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await actor.evaluate(()=>partyStart32716());
  for(const page of [actor,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'
   &&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await actor.evaluate(()=>ascRoomTurn33618.claim());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await actor.evaluate(()=>move(1,0));
  await actor.waitForFunction(()=>pEnc?.roomAuthority3305&&pEnc.card?.id==='EN020');
  await expect.poll(()=>peer.evaluate(()=>heroPos('Aldric').x)).toBe(1);
  await expect(actor.locator('#firstVisitDialog1061')).toHaveCount(0);
  await actor.locator('#resolveEnc').click();
  const panel=actor.locator('#firstVisitDialog1061');
  await expect(panel.getByRole('heading')).toHaveText('A Screen of Cool Stone');
  await panel.getByRole('button',{name:/Gain Fireproof/}).click();
  await expect(panel.getByRole('heading')).toHaveText('Obsidian Deposit');
  const before=await actor.evaluate(()=>g.gold);
  await panel.getByRole('button',{name:/Gain 75 Gold/}).click();
  const read=page=>page.evaluate(()=>({
   gold:g.gold,receipt:g.firstVisit1061.entries.L033.obsidianDeposit,stock:g.lootDeck.includes('LT040'),
   equipped:g.equipmentDecks.Common,fireproof:heroHasCondition('Aldric','Fireproof'),
  }));
  const settled={gold:before+75,receipt:{stage:'used',hero:'Aldric',option:1,gold:75},stock:true,
   equipped:['EQ001'],fireproof:true};
  await expect.poll(()=>read(peer)).toEqual(settled);
  await expect.poll(()=>read(actor)).toEqual(settled);
  await expect(peer.locator('#firstVisitDialog1061')).toHaveCount(0);
 }finally{
  await Promise.race([Promise.allSettled(contexts.map(context=>context.close())),
   new Promise(resolve=>setTimeout(resolve,1000))]);
 }
});
