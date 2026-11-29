const {test,expect}=require('@playwright/test');

test.use({viewport:{width:1280,height:900}});

// These phrases are verified against v10.59 Enemies!P2/P3/P6 and M2/M3/M4.
// Keep concrete source expectations rather than deriving them from the renderer.
const behavior={
 raider:['Target nearest Hero','Move by shortest path','Attack nearest','Continue advancing.'],
 archer:['Target nearest Hero within Range','Maintain ranged distance','Move only to gain valid target','Reposition if engaged.'],
 shaman:['Support wounded Goblins','Stay behind frontline','Use Crude Hex whenever possible.'],
};
function gameSnapshot(){return {lyra:{x:g.lyra.x,y:g.lyra.y,hp:g.lyra.hp,actions:heroActionCount('Lyra')},aldric:{x:g.hero.x,y:g.hero.y,hp:g.hp,actions:heroActionCount('Aldric')},enemies:g.tiles['1,0'].enemies}}
async function centerTile(page,tile){await page.locator('.boardwrap').evaluate(el=>el.scrollIntoView({block:'start',inline:'nearest'}));await tile.evaluate(el=>el.scrollIntoView({block:'center',inline:'center'}))}
async function assertCompactTile(tile){
 const layout=await tile.evaluate(element=>{
  const tile=element.getBoundingClientRect(),list=element.querySelector('.enemyList'),box=list.getBoundingClientRect();
  const contained=rect=>rect.left>=tile.left&&rect.right<=tile.right&&rect.top>=tile.top&&rect.bottom<=tile.bottom;
  return {overflow:getComputedStyle(list).overflowY,listInside:contained(box),badgesInside:[...list.querySelectorAll('.enemyTokenRange1072,.enemyTokenHp1072')].every(el=>contained(el.getBoundingClientRect())),tokens:[...list.querySelectorAll('button')].map(button=>{const r=button.getBoundingClientRect();return {inside:contained(r),width:r.width,height:r.height}})};
 });
 expect(layout.overflow).not.toMatch(/auto|scroll/);expect(layout.listInside).toBe(true);expect(layout.badgesInside).toBe(true);
 expect(layout.tokens).toHaveLength(3);for(const token of layout.tokens){expect(token.inside).toBe(true);expect(token.width).toBeLessThanOrEqual(48);expect(token.height).toBeLessThanOrEqual(48)}
}
async function assertPanelBounds(panel,width,height){const b=await panel.boundingBox();expect(b).not.toBeNull();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);expect(b.y+b.height).toBeLessThanOrEqual(height)}

test('Compact enemy portraits and overflow roster expose v10.59 behavior and reach without changing the game',async({page},testInfo)=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEncounterEffectsRuntime1070?.ready()&&window.ascWorkbookParity33628?.ready);
 await page.evaluate(()=>{
  init('Q003',['Lyra','Aldric']);
  const origin=g.tiles['0,0'];
  Object.assign(origin,{id:'L003',name:'Inspection origin',terrain:'Road',enemies:[],visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'None.',ongoing:'None.',reveal:'None.',edges:{E:true}});
  // Old saves use these aliases without a workbookId; lookup must be display-only.
  const melee=enemy('Raider'),ranged=enemy('Archer');Object.assign(ranged,{hp:4,conditions:['Guarded']});
  g.tiles={'0,0':origin,'1,0':{...structuredClone(origin),id:'L004',name:'Inspection enemies',edges:{W:true},enemies:[melee,ranged,encounterEnemy320('E003'),encounterEnemy320('E005')]}};
  g.round=3;g.phase='Hero Phase';g.activeHero='Lyra';g.actions=3;g.hero={x:0,y:0};
  Object.assign(g.lyra,{x:0,y:0,actions:3,conditions:[],stealth:false});
  lobbyClose();lobbySetMultiplayerControls('local','LOCALENEMYDISPLAY','Lyra');render();
 });
 const before=await page.evaluate(gameSnapshot),tile=page.locator('.tile[data-key="1,0"]');
 // v10.59 also has mixed attacks (E004) and a ranged enemy at numeric Range 0 (E079).
 expect(await page.evaluate(()=>['E004','E079'].map(id=>{const e=encounterEnemy320(id);return {id,range:enemyRange1071(e),label:enemyRangeLabel1072(e)}}))).toEqual([{id:'E004',range:1,label:'Melee/Ranged · Range 1'},{id:'E079',range:0,label:'Ranged · Range 0'}]);
 const melee=tile.getByRole('button',{name:/^Inspect Goblin Raider\./}),ranged=tile.getByRole('button',{name:/^Inspect Goblin Archer\./}),more=tile.locator('.enemyOverflow1072'),panel=page.locator('#enemyPanel');
 await expect(tile.locator('.enemyToken1072')).toHaveCount(2);await expect(more).toHaveText('+2');
 await expect(melee).toHaveAccessibleName(/Melee\. Health 6 of 6/);await expect(ranged).toHaveAccessibleName(/Ranged · Range 1\. Health 4 of 5/);
 await expect(melee.locator('.enemyTokenRange1072')).toHaveText('M');await expect(ranged.locator('.enemyTokenRange1072')).toHaveText('R1');
 for(const [token,id] of [[melee,'e001'],[ranged,'e002']]){await expect(token.locator('img')).toHaveAttribute('src',new RegExp('enemy-'+id+'\\.(jpg|svg)$'));await expect.poll(()=>token.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true)}
 await centerTile(page,tile);await assertCompactTile(tile);
 await page.screenshot({path:testInfo.outputPath('map-desktop.png')});await tile.screenshot({path:testInfo.outputPath('tile-desktop.png')});

 await ranged.click();await expect(panel).toBeVisible();await expect(page.locator('#enemyName')).toHaveText('Goblin Archer');
 await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.archer);
 for(const detail of [/Behavior · Ranged/,/Printed behavior · v10\.59/,/Ranged \(current or connected Location\)/,/Health\s*4\/5/,/Armor\s*1/,/Attack\s*2/,/Move\s*1/,/Volley Fire/,/Humanoid; Goblin/,/Guarded/])await expect(panel).toContainText(detail);
 await page.screenshot({path:testInfo.outputPath('enemy-details-desktop.png')});
 await panel.press('Escape');await expect(panel).toBeHidden();await expect(ranged).toBeFocused();
 await melee.focus();await melee.press('Enter');await expect(page.locator('#enemyName')).toHaveText('Goblin Raider');
 await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.raider);await expect(panel).toContainText('Reckless Assault');
 await panel.press('Escape');await expect(melee).toBeFocused();

 await more.focus();await more.press(' ');await expect(panel.locator('.enemyRosterEntry1072')).toHaveCount(4);
 await expect(panel.locator('.enemyRosterEntry1072 strong')).toHaveText(['Goblin Raider','Goblin Archer','Goblin Spearman','Goblin Shaman']);
 const spearman=panel.getByRole('button',{name:'Inspect Goblin Spearman',exact:true});
 await spearman.focus();await page.evaluate(()=>render());await expect(spearman).toBeFocused();await spearman.press('Enter');
 await expect(panel).toContainText('Melee · Reach 1');await expect(panel).toContainText('Reach (current or connected Location)');
 await panel.press('Escape');await expect(more).toBeFocused();
 await more.click();await panel.getByRole('button',{name:'Inspect Goblin Shaman',exact:true}).click();
 await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.shaman);await expect(panel).toContainText('Behavior · Support');
 await page.getByRole('button',{name:'Close enemy details'}).click();await expect(more).toBeFocused();
 const hudRanged=page.locator('.enemy32920').filter({hasText:'Goblin Archer'});
 await expect(hudRanged).toContainText('Ranged · Range 1');await hudRanged.click();await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.archer);
 await panel.press('Escape');await expect(hudRanged).toBeFocused();

 await page.setViewportSize({width:375,height:812});await centerTile(page,tile);await assertCompactTile(tile);
 await page.screenshot({path:testInfo.outputPath('map-mobile.png')});await tile.screenshot({path:testInfo.outputPath('tile-mobile.png')});
 await more.click();await expect(panel.locator('.enemyRosterEntry1072')).toHaveCount(4);await assertPanelBounds(panel,375,812);
 await page.screenshot({path:testInfo.outputPath('enemy-roster-mobile.png')});
 await panel.getByRole('button',{name:'Inspect Goblin Shaman',exact:true}).click();await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.shaman);await assertPanelBounds(panel,375,812);
 await page.screenshot({path:testInfo.outputPath('enemy-details-mobile.png')});
 await page.getByRole('button',{name:'Close enemy details'}).click();await expect(panel).toBeHidden();await expect(more).toBeFocused();
 expect(await page.evaluate(gameSnapshot)).toEqual(before);
 // A peer may defeat enemies while the roster is open, removing its +N opener.
 await more.click();await page.evaluate(()=>{g.tiles['1,0'].enemies.slice(2).forEach(enemy=>enemy.hp=0);render()});
 await expect(more).toHaveCount(0);await expect(panel.locator('.enemyRosterEntry1072')).toHaveCount(2);
 await panel.press('Escape');await expect(panel).toBeHidden();await expect(melee).toBeFocused();
 await page.evaluate(enemies=>{g.tiles['1,0'].enemies=enemies;render()},before.enemies);
 // All four Heroes may share a Location; the compact enemy row must still fit.
 await page.evaluate(()=>{const enemies=g.tiles['1,0'].enemies;init('Q003',['Lyra','Aldric','Seraphine','Mira']);g.tiles['0,0'].enemies=enemies;lobbyClose();render()});
 const crowded=page.locator('.tile[data-key="0,0"]');await expect(crowded.locator('.heroMark')).toHaveCount(4);await centerTile(page,crowded);await assertCompactTile(crowded);
 await page.screenshot({path:testInfo.outputPath('crowded-mobile.png')});
 // A new adventure must not reopen an inspector for a coordinate from the old one.
 await crowded.locator('.enemyOverflow1072').click();await expect(panel).toBeVisible();
 await page.evaluate(()=>init('Q003',['Lyra','Aldric']));await expect(panel).toBeHidden();
});
