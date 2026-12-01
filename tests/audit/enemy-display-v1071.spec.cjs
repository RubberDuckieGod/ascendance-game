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
async function assertOriginalRows(tile){
 const layout=await tile.evaluate(element=>{
  const tile=element.getBoundingClientRect(),list=element.querySelector('.enemyList'),box=list.getBoundingClientRect(),style=getComputedStyle(list),webkit=getComputedStyle(list,'::-webkit-scrollbar');
  const contained=rect=>rect.left>=tile.left&&rect.right<=tile.right&&rect.top>=tile.top&&rect.bottom<=tile.bottom;
  return {overflow:style.overflowY,scrollbarWidth:style.scrollbarWidth,webkitHidden:webkit.display==='none'||webkit.width==='0px',listInside:contained(box),height:list.clientHeight,scrollHeight:list.scrollHeight,rows:[...list.querySelectorAll('.enemy')].map(row=>({fullWidth:row.getBoundingClientRect().width>=box.width*.85,radius:parseFloat(getComputedStyle(row).borderRadius)}))};
 });
 expect(layout.overflow).toMatch(/auto|scroll/);expect(layout.scrollbarWidth).toBe('none');expect(layout.webkitHidden).toBe(true);
 expect(layout.listInside).toBe(true);expect(layout.height).toBeGreaterThan(0);expect(layout.scrollHeight).toBeGreaterThan(layout.height);
 expect(layout.rows).toHaveLength(4);for(const row of layout.rows){expect(row.fullWidth).toBe(true);expect(row.radius).toBeLessThanOrEqual(8)}
 await expect(tile.locator('.enemyToken1072,.enemyOverflow1072,.enemyList img')).toHaveCount(0);
}
async function assertPanelBounds(panel,width,height){const b=await panel.boundingBox();expect(b).not.toBeNull();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);expect(b.y+b.height).toBeLessThanOrEqual(height)}
async function swipeList(page,list){
 const bounds=await list.boundingBox(),session=await page.context().newCDPSession(page),x=bounds.x+bounds.width/2,start=bounds.y+bounds.height-5,end=bounds.y+5;
 await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start,id:0}]});
 for(let step=1;step<=6;step++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:start+(end-start)*step/6,id:0}]});
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
}

test('Original Location enemy rows hide scrollbar chrome while retaining scrolling, keyboard inspection, and v10.59 behavior',async({page},testInfo)=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 // The runtime installs its render wrapper asynchronously. Seed and take the
 // baseline only after it is installed, so the first ordinary render initializes
 // legacy enemy runtime metadata before the inspection-only comparison.
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEncounterEffectsRuntime1070?.ready()&&window.ascWorkbookParity33628?.ready&&window.ascEnemyRuntime1074?.ready());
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
 expect(await page.evaluate(()=>['E004','E079','E003'].map(id=>{const e=encounterEnemy320(id),badge=document.createElement('span');badge.innerHTML=enemyMapRangeBadge1073(e);return {id,range:enemyRange1071(e),label:enemyRangeLabel1072(e),map:badge.textContent}}))).toEqual([{id:'E004',range:1,label:'Melee/Ranged · Range 1',map:'R1'},{id:'E079',range:0,label:'Ranged · Range 0',map:'R0'},{id:'E003',range:1,label:'Melee · Reach 1',map:'M'}]);
 const list=tile.locator('.enemyList'),melee=tile.getByRole('button',{name:/^Inspect Goblin Raider(?:\.|$)/}),ranged=tile.getByRole('button',{name:/^Inspect Goblin Archer(?:\.|$)/}),spearman=tile.getByRole('button',{name:/^Inspect Goblin Spearman(?:\.|$)/}),shaman=tile.getByRole('button',{name:/^Inspect Goblin Shaman(?:\.|$)/}),panel=page.locator('#enemyPanel');
 await expect(list.locator('.enemy')).toHaveCount(4);await expect(list.locator('.enemy b')).toHaveText(['Goblin Raider','Goblin Archer','Goblin Spearman','Goblin Shaman']);
 await expect(melee.locator('.enemyRange1071')).toHaveText('M');await expect(ranged.locator('.enemyRange1071')).toHaveText('R1');await expect(spearman.locator('.enemyRange1071')).toHaveText('M');
 await expect(melee).toContainText('♥6/6');await expect(melee).toContainText('⚔2');await expect(ranged).toContainText('♥4/5');await expect(ranged).toContainText('🛡1');
 for(const row of [melee,ranged,spearman,shaman])await expect(row).toHaveAttribute('tabindex','0');
 await centerTile(page,tile);await assertOriginalRows(tile);
 await page.screenshot({path:testInfo.outputPath('map-desktop.png')});await tile.screenshot({path:testInfo.outputPath('tile-desktop.png')});
 // Hiding the scrollbar must not disable normal wheel scrolling to later enemies.
 await list.hover();await page.mouse.wheel(0,180);await expect.poll(()=>list.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);

 await ranged.click();await expect(panel).toBeVisible();await expect(page.locator('#enemyName')).toHaveText('Goblin Archer');
 await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.archer);
 for(const detail of [/Behavior · Ranged/,/Printed behavior · v10\.59/,/Ranged \(current or connected Location\)/,/Health\s*4\/5/,/Armor\s*1/,/Attack\s*2/,/Move\s*1/,/Volley Fire/,/Humanoid; Goblin/,/Guarded/])await expect(panel).toContainText(detail);
 await page.screenshot({path:testInfo.outputPath('enemy-details-desktop.png')});
 await panel.press('Escape');await expect(panel).toBeHidden();await expect(ranged).toBeFocused();
 await melee.focus();await melee.press('Enter');await expect(page.locator('#enemyName')).toHaveText('Goblin Raider');
 await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.raider);await expect(panel).toContainText('Reckless Assault');
 await panel.press('Escape');await expect(melee).toBeFocused();

 // Tab reaches every original row, including enemies outside the initial visible area.
 await melee.focus();await melee.press('Tab');await expect(ranged).toBeFocused();await ranged.press('Tab');await expect(spearman).toBeFocused();
 await spearman.press('Enter');
 await expect(panel).toContainText('Melee · Reach 1');await expect(panel).toContainText('Reach (current or connected Location)');
 await panel.press('Escape');await expect(spearman).toBeFocused();await spearman.press('Tab');await expect(shaman).toBeFocused();
 await expect.poll(()=>list.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);await shaman.press(' ');
 await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.shaman);await expect(panel).toContainText('Behavior · Support');
 // Peer updates rebuild map rows; closing inspection must restore focus to the new row.
 await page.evaluate(()=>render());await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.shaman);
 await page.getByRole('button',{name:'Close enemy details'}).click();await expect(shaman).toBeFocused();
 const hudRanged=page.locator('.enemy32920').filter({hasText:'Goblin Archer'});
 await expect(hudRanged).toContainText('Ranged · Range 1');await hudRanged.click();await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.archer);
 await panel.press('Escape');await expect(hudRanged).toBeFocused();

 await page.setViewportSize({width:375,height:812});
 // Phones start at the Hero's Location scene; the minimap opens the retained
 // full map where these original enemy rows and scroll behavior still apply.
 await page.locator('#phoneMiniMap1074').click();
 await centerTile(page,tile);await list.evaluate(el=>el.scrollTop=0);await assertOriginalRows(tile);
 await page.screenshot({path:testInfo.outputPath('map-mobile.png')});await tile.screenshot({path:testInfo.outputPath('tile-mobile.png')});
 await swipeList(page,list);await expect.poll(()=>list.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await shaman.click();await expect(panel.locator('.enemyBehaviorList1072 li')).toHaveText(behavior.shaman);await assertPanelBounds(panel,375,812);
 await page.screenshot({path:testInfo.outputPath('enemy-details-mobile.png')});
 await page.getByRole('button',{name:'Close enemy details'}).click();await expect(panel).toBeHidden();await expect(shaman).toBeFocused();
 expect(await page.evaluate(gameSnapshot)).toEqual(before);
 // A peer may defeat the inspected enemy; closing still returns to a surviving row.
 await shaman.click();await page.evaluate(()=>{g.tiles['1,0'].enemies[3].hp=0;render()});
 await expect(shaman).toHaveCount(0);await expect(list.locator('.enemy')).toHaveCount(3);
 await panel.press('Escape');await expect(panel).toBeHidden();await expect(melee).toBeFocused();
 await page.evaluate(enemies=>{g.tiles['1,0'].enemies=enemies;render()},before.enemies);
 // The original Hero markers and scrollable rows must stay inside a crowded Location.
 await page.evaluate(()=>{const enemies=g.tiles['1,0'].enemies;init('Q003',['Lyra','Aldric','Seraphine','Mira']);g.tiles['0,0'].enemies=enemies;lobbyClose();render()});
 const crowded=page.locator('.tile[data-key="0,0"]');await expect(crowded.locator(':scope > .heroMark')).toHaveCount(4);await expect(crowded.locator('.heroMarkers1072')).toHaveCount(0);await centerTile(page,crowded);await assertOriginalRows(crowded);
 await page.screenshot({path:testInfo.outputPath('crowded-mobile.png')});
 const crowdedShaman=crowded.getByRole('button',{name:/^Inspect Goblin Shaman(?:\.|$)/});await crowdedShaman.focus();await crowdedShaman.press('Enter');await expect(page.locator('#enemyName')).toHaveText('Goblin Shaman');
 // A new adventure must not reopen an inspector for a coordinate from the old one.
 await expect(panel).toBeVisible();
 await page.evaluate(()=>init('Q003',['Lyra','Aldric']));await expect(panel).toBeHidden();
});
