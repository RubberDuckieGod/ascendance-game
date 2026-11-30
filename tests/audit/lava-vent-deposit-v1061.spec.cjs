const {test, expect} = require('@playwright/test');

test('L033 ordinary Move and Encounter lead to separate Fireproof and Obsidian Deposit choices', async ({page}) => {
 test.setTimeout(90000);
 page.on('dialog', dialog => dialog.type() === 'prompt' ? dialog.accept('1') : dialog.dismiss());
 await page.goto('/', {waitUntil:'domcontentloaded'});
 await page.waitForFunction(() => window.ascFirstVisitRuntime1061?.ready() && window.ascEncounterEffectsRuntime1070?.ready()
  && window.ascEnemyRuntime1074?.ready());
 await page.evaluate(() => {
  init('Q003', ['Aldric']);
  lobbySetMultiplayerControls('local', 'LAVA-DEPOSIT-SOLO', 'Aldric');
  lobbyClose();
  g.activeHero='Aldric';
  const origin=g.tiles['0,0'],lava=structuredClone(LOCS.find(card=>card.id==='L033'));
  origin.enemies=[];origin.edges.E=true;
  Object.assign(lava,{enc:true,visited:false,revealResolved:true,enemies:[],edges:{W:true}});
  g.tiles['1,0']=lava;
  g.encDeck=[ascEncounterDeckRules33624.catalog(g).find(card=>card.id==='EN020')];
  g.encDiscard=[];
  g.lootDeck=['LT040','LT004'];
  g.equipmentDecks={Common:['EQ001']};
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
