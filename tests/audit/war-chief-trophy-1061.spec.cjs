'use strict';
const {test,expect}=require('@playwright/test');

function prepareCamp(){
 init('Q005',['Aldric']);
 const camp=structuredClone(g.pool.find(tile=>tile.id==='L019'));
 if(!camp)throw Error('Expected the printed Q005 War Camp.');
 Object.assign(camp,{revealed:true,revealResolved:true,visited:true,enemies:[]});
 g.tiles={'0,0':camp};
 Object.assign(g.hero,{x:0,y:0});g.activeHero='Aldric';g.actions=3;
 g.campaign.instanceId32537='native-q005-trophy';
 g.campaign.activeEvent='WE002';
 g.campaign.questStatus.Q005='Available';
 const makeEnemy=encounterEnemy320,rule=window.ascQ005Supply1061;
 if(!rule.revealQ005Camp(g,'0,0',{makeEnemy}).changed)throw Error('Expected the authored Supply Crates.');
 for(let n=0;n<3;n++){
  g.actions=3;
  const result=rule.resolveQ005Crates(g,'Aldric',{tileKey:'0,0'},{makeEnemy});
  if(result.error)throw Error(result.error);
 }
 const chief=camp.enemies.find(enemy=>enemy.q005WarChief1061);
 if(!chief)throw Error('Expected the actual War Chief from the printed waves.');
 chief.hp=1;
 camp.enemies=[chief];
 g.round=5;g.actions=3;
 g.equipped.Aldric.Weapon='EQ008';
 g.equipmentDecks.Legendary=g.equipmentDecks.Legendary.filter(id=>id!=='EQ008');
 if(g.lootDeck.filter(id=>id==='LT093').length!==1)throw Error('Expected the single physical Signet.');
 lobbySetMultiplayerControls('local','Q005-WAR-CHIEF-TROPHY','Aldric');
 lobbyClose();render();
}
function prepareMasterWorkbenchVisit(){
 const save=buildSaveFile('Awarded War Chief’s Signet'),game=save.state.game,c=game.campaign;
 const site=structuredClone(LOCS.find(tile=>tile.id==='L094'));
 game.tiles={'0,0':{...site,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 for(const hero of [game.hero,game.heroRuntimeStates?.Aldric])if(hero)Object.assign(hero,{x:0,y:0});
 const completion={quest:'Q025',event:'WE009',day:c.day+1,outcome:'Completed'};
 Object.assign(c,{day:completion.day+1,currentQuest:'Q025',activeEvent:'WE009',downtime:true,lastQuestOutcome:completion,
  history:[...(c.history||[]),completion],afterQuestExplore32920:{active:false},afterQuestExploreDismissed32920:{Q025:true},
  serviceAccess:{L088:true},professionMastery3280:{Artificing:7}});
 c.questStatus.Q025='Completed';
 for(const [id,count] of [['LT100',1],['LT073',2]]){
  for(let n=0;n<count;n++){
   const slot=game.lootDeck.indexOf(id);if(slot<0)throw Error('Supporting stock missing: '+id);
   game.lootDeck.splice(slot,1);
  }
  game.inventory.Aldric.push({key:'loot:'+id,kind:'loot',id,qty:count});
 }
 closeInventory();lobbyClose();applyLoadedSave(save);
}
function inspect(){
 const amount=id=>g.inventory.Aldric.filter(item=>item.id===id).reduce((sum,item)=>sum+Number(item.qty),0);
 return {signet:amount('LT093'),steel:amount('LT100'),scraps:amount('LT073'),
  supply:g.lootDeck.filter(id=>id==='LT093').length,
  receipt:g.campaign.q005WarChiefSignet1061,gold:g.gold,actions:g.actions,
  records:(g.craftedSpecials||[]).filter(record=>record.recipeId==='CR186'),
  spent:g.lootDiscard.filter(id=>['LT093','LT100','LT073'].includes(id))};
}
async function activate(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click());}

test('CR186 visits the Master Workbench and saves the Trophy made with the earned physical Signet',async({page},info)=>{
 test.setTimeout(65000);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQ005Supply1061&&window.ascQuestTransition33626?.ready?.()&&window.ascEnemyRuntime1074);
 await page.evaluate(prepareCamp);
 await activate(page.locator('#attack'));
 const strike=page.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true});
 await activate(strike.getByRole('button',{name:'Keep normal Attack',exact:true}));
 await expect.poll(()=>page.evaluate(()=>({proof:!!g.q005WarChiefDefeat1061?.uid,
  boss:g.tiles['0,0'].enemies.find(enemy=>enemy.q005WarChief1061)?.hp??0,
  event:g.campaign.activeEvent,latest:g.adventureLog.slice(0,4)}))).toMatchObject({proof:true,boss:0,event:'WE002'});
 await activate(page.getByRole('button',{name:'Destroy Supply Crate · 1 Action',exact:true}).first());
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({signet:1,supply:0,receipt:{quest:'Q005',status:'awarded',hero:'Aldric'}});
 const earned=await page.evaluate(inspect);
 await page.evaluate(prepareMasterWorkbenchVisit);
 const start=await page.evaluate(inspect);
 expect(start).toMatchObject({signet:1,steel:1,scraps:2,supply:0,receipt:earned.receipt,records:[]});
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 await activate(page.locator('[data-downtime-hero33622="Aldric"]').getByRole('button',{name:'Craft',exact:true}));
 await expect.poll(()=>page.evaluate(()=>ascDowntimeRules33622.state(g).activities.Aldric?.type)).toBe('Craft');
 await activate(page.locator('#invTabCrafting'));
 await page.locator('#craftType').selectOption('Campaign');
 await page.locator('#craftTier').selectOption('IV');
 const recipe=page.locator('#craftingList .craftRecipe').filter({hasText:'CR186 — War Chief Trophy'});
 await expect(recipe.locator('.craftMeta')).toContainText('Tier IV · Downtime · 40 Gold · Tool: Master Workbench');
 const craft=recipe.getByRole('button',{name:'Craft',exact:true});
 await expect(craft).toBeDisabled();
 await activate(page.getByRole('button',{name:'Visit Ironhaven Master Workbench',exact:true}));
 await expect(page.locator('#craftLocation')).toHaveText('Aldric · Ironhaven · Master Workbench');
 await activate(craft);
 await expect.poll(()=>page.evaluate(inspect)).toMatchObject({signet:0,steel:0,scraps:0,supply:0,
  receipt:start.receipt,gold:start.gold-40,actions:start.actions,
  records:[{recipeId:'CR186',resultId:'Campaign',name:'Goblin War Chief Trophy',owner:'Aldric'}],
  spent:['LT093','LT100','LT073','LT073']});
 const result=await page.evaluate(inspect);
 const saved=await page.evaluate(()=>buildSaveFile('War Chief Trophy'));
 await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
 await expect.poll(()=>page.evaluate(inspect)).toEqual(result);
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabInventory'));
 await expect(page.locator('#campaignTrophies1061')).toContainText('Goblin War Chief Trophy');
 await activate(page.locator('#campaignTrophies1061').getByRole('button',{name:'Goblin War Chief Trophy',exact:true}));
 const tree=page.locator('#craftingTreeDialog1061');
 await expect(tree).toContainText(/War Chief['’]s Signet/);
 await info.attach('cr186-earned-war-chief-trophy',{body:JSON.stringify({earned,start,result,reopened:await page.evaluate(inspect)}),contentType:'application/json'});
});
