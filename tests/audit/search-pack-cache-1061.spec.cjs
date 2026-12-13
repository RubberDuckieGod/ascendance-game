const {test,expect}=require('@playwright/test');
const matched={id:'LT002',qty:2},sealed={id:'LT002',qty:1,sealed:true};
const stock=[matched,sealed,'LT033'];
const controls={
 desktop:{search:'#search',resolve:'#resolveSearch',payment:'#packSearchPayment1061',confirm:'#packSearchConfirm1061'},
 mobile:{search:'[data-phone-command="search"]',resolve:'#ascMobileSearchResolve3369',payment:'#ascMobilePackPayment1061',confirm:'#ascMobilePackConfirm1061'}
};
function checkpoint({id,site='L001',quest='Q003',hp=4,conditions=[],actions=1}){
 const tile=structuredClone(LOCS.find(row=>row.id===site));
 Object.assign(tile,{visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:2});
 g.tiles['0,0']=tile;
 Object.assign(runtimeHeroState('Rowan'),{actions,hp,conditions,x:0,y:0});
 const rowan=runtimeHeroState('Rowan'),name=rowan.hand[0]?.name||'Strike';
 rowan.hand=[{...rowan.hand[0],name,uid:'actual-copy-one'},{...rowan.hand[0],name,uid:'actual-copy-two'},...rowan.hand.slice(2)];
 rowan.discard=[];
 g.inventory.Rowan=[];g.gold=17;g.lootDeck=[{id:'LT002',qty:2},{id:'LT002',qty:1,sealed:true},'LT033'];
 g.searchDeck=[structuredClone(SEARCH.find(row=>row.id===id))];
 g.campaign.instanceId32537||='search-catalogue-'+id;
 if(quest==='Q002')g.campaign.q002={...g.campaign.q002,caravanRevealed:true,manifestClaimed:false};
 delete g.goldLedger1067;
}
function physical(){
 const rowan=runtimeHeroState('Rowan'),tile=g.tiles['0,0'];
 return {hp:rowan.hp,conditions:(rowan.conditions||[]).map(c=>c?.name||c),gold:g.gold,stock:g.lootDeck,manifest:g.partyQuestItems,
  hand:rowan.hand.map(c=>c.uid),discard:rowan.discard.map(c=>c.uid),
  inventory:g.inventory.Rowan.map(row=>[row.id,row.qty]),search:tile.searchCount,cabin:!!tile.wellStockedCabinUsed,pending:pSearch?.packChoice1061?.token||null};
}
async function search(page,ui,id){
 await expect(page.locator(ui.search)).toBeEnabled();
 await page.locator(ui.search).click();
 await expect.poll(()=>page.evaluate(()=>pSearch?.card?.id)).toBe(id);
 await page.locator(ui.resolve).click();
}
async function prepare(page){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascSearchPackCache1061&&window.ascRoomTurn33618);
 return errors;
}
async function local(page,fixture){
 await page.evaluate(({source,fixture})=>{
  init(fixture.quest||'Q003',['Rowan']);
  lobbySetMultiplayerControls('local','','Rowan');lobbyClose();
  (0,eval)('('+source+')')(fixture);
  render();
 },{source:checkpoint.toString(),fixture});
}
test('SD003 solo opens the Pack before counting Search and keeps the exact discard choice through a campaign save',async({page})=>{
 const errors=await prepare(page),ui=controls.desktop;
 await local(page,{id:'SD003',site:'L036'});
 await search(page,ui,'SD003');
 await expect(page.locator(ui.payment)).toBeVisible();
 const before=await page.evaluate(physical);
 expect(before).toMatchObject({gold:17,stock:[{id:'LT002',qty:1},sealed,'LT033'],inventory:[['LT002',1]],
  discard:[],search:0,cabin:false});
 expect(before.hand).toEqual(expect.arrayContaining(['actual-copy-one','actual-copy-two']));
 expect(before.pending).toBeTruthy();
 expect(await page.evaluate(()=>ascendanceCampaignSaves32542.save(true))).toBe(true);
 await page.evaluate(()=>ascendanceCampaignSaves32542.open());
 await page.locator('#saveBody32542 [data-act="continue"]').first().click();
 await expect(page.locator(ui.payment)).toBeVisible();
 expect(await page.evaluate(physical)).toEqual(before);
 await page.locator(ui.payment).selectOption('card:actual-copy-two');
 await page.locator(ui.confirm).click();
 await expect.poll(()=>page.evaluate(physical)).toMatchObject({gold:17,stock:[sealed,'LT033'],inventory:[['LT002',2]],
  hand:expect.arrayContaining(before.hand.filter(uid=>uid!=='actual-copy-two')),discard:['actual-copy-two'],search:1,cabin:true,pending:null});
 expect((await page.evaluate(physical)).hand).not.toContain('actual-copy-two');
 expect(errors).toEqual([]);
});

test('SD003 solo offers Gold with a full hand and preserves the Q002 first Search Manifest substitution',async({page})=>{
 const errors=await prepare(page),ui=controls.desktop;
 await local(page,{id:'SD003'});
 await search(page,ui,'SD003');
 const hand=await page.evaluate(()=>runtimeHeroState('Rowan').hand.map(c=>c.uid));
 await page.locator(ui.payment).selectOption('gold');
 await page.locator(ui.confirm).click();
 await expect.poll(()=>page.evaluate(physical)).toMatchObject({gold:12,stock:[{id:'LT002',qty:1},sealed,'LT033'],
  hand:expect.arrayContaining(hand),discard:[],search:1,pending:null});
 await local(page,{id:'SD003',site:'L047',quest:'Q002'});
 await search(page,ui,'SD003');
 await expect.poll(()=>page.evaluate(physical)).toMatchObject({gold:17,stock,manifest:['LT123'],
  hand:expect.arrayContaining(['actual-copy-one','actual-copy-two']),discard:[],search:1,pending:null});
 expect(errors).toEqual([]);
});

test('SD008 solo restores one injured Health or spends Scorched, then draws one matching physical Loot',async({page})=>{
 const errors=await prepare(page),ui=controls.desktop;
 for(const conditions of [[],['Scorched']]){
  await local(page,{id:'SD008',conditions});
  await search(page,ui,'SD008');
  await expect.poll(()=>page.evaluate(physical)).toMatchObject({hp:conditions.length?4:5,conditions:[],
   stock:[{id:'LT002',qty:1},sealed,'LT033'],inventory:[['LT002',1]],search:1,pending:null});
 }
 expect(errors).toEqual([]);
});

async function connect(page,room,hero,fresh){
 await page.evaluate(({room,hero,fresh})=>{
  lobbySetMultiplayerControls('remote',room,hero);
  mpFreshNewGame32529=fresh;mpConnect();
 },{room,hero,fresh});
 await page.waitForFunction(hero=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&
  ascendancePartyLobby32759().players.some(player=>player.hero===hero),hero);
}
test('SD027 hosted keeps the exact Ancient Ruins Search card through live owner rejoin',async({browser})=>{
 const first=await browser.newContext(),second=await browser.newContext();
 const owner=await first.newPage(),peer=await second.newPage(),room='FORGOTTENKEY'+Date.now();
 try{
  const errors=[...await prepare(owner),...await prepare(peer)];
  owner.on('pageerror',error=>errors.push(error.message));peer.on('pageerror',error=>errors.push(error.message));
  await owner.evaluate(source=>{
   const seed=(0,eval)('('+source+')'),previous=init;
   init=function(){
    const result=previous.apply(this,arguments);
    seed({id:'SD027',site:'L005',actions:3});
    g.searchDeck[0].uid='native-forgotten-key';
    return result;
   };
   init('Q003',['Rowan']);lobbyClose();
  },checkpoint.toString());
  await connect(owner,room,'Rowan',true);
  await connect(peer,room,'Aldric',false);
  for(const page of [owner,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(row=>row.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of [owner,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await owner.getByRole('button',{name:'Decline this feature'}).click({timeout:5000});
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'Prepared final Search Action'}));
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.actions.Rowan===1);
  await search(owner,controls.desktop,'SD027');
  const state=()=>({
   held:g.campaign.keptForgottenKey1061,actions:runtimeHeroState('Rowan').actions,search:g.tiles['0,0'].searchCount,
   duplicate:[...g.searchDeck,...(g.partySearchDiscard1058||[])].some(card=>card.id==='SD027')
  });
  const expected={held:{hero:'Rowan',card:{id:'SD027',uid:'native-forgotten-key'}},actions:0,search:1,duplicate:false};
  await expect.poll(()=>owner.evaluate(state)).toMatchObject(expected);
  await expect.poll(()=>peer.evaluate(state)).toMatchObject(expected);
  await owner.close();
  const rejoined=await first.newPage();
  rejoined.on('pageerror',error=>errors.push(error.message));
  await prepare(rejoined);
  await connect(rejoined,room,'Rowan',false);
  await expect.poll(()=>rejoined.evaluate(state)).toMatchObject(expected);
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled([first.close(),second.close()])}
});

test('SD009 solo Old Battlefield returns one drawn Rare Equipment to the bottom for 25 Gold',async({page})=>{
 const errors=await prepare(page),ui=controls.desktop;
 await local(page,{id:'SD009',site:'L039',actions:2});
 const equipment={Rare:['EQ005','EQ010'],'Legendary Artifact':['EQ012']};
 await page.evaluate(stock=>{
  g.equipmentDecks=stock;
  g.searchDeck.push(structuredClone(SEARCH.find(card=>card.id==='SD002')));
  g.partySearchDiscard1058=[];
  ascFirstVisit1061.store(g).entries.L039={id:'L039',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
  render();
 },equipment);
 await page.locator(ui.search).click();
 await page.locator('#scatteredDebrisOptions1061').getByRole('button',{name:/Lost Weapon Bundle/}).click();
 await expect.poll(()=>page.evaluate(()=>pSearch?.card?.id)).toBe('SD009');
 await page.locator(ui.resolve).click();
 await expect.poll(()=>page.evaluate(()=>({
  paid:runtimeHeroState('Rowan').actions,search:g.tiles['0,0'].searchCount,gold:g.gold,
  inventory:g.inventory.Rowan,discard:g.partySearchDiscard1058.map(card=>card.id)
 }))).toMatchObject({paid:1,search:1,gold:42,inventory:[],discard:['SD002','SD009']});
 const after=await page.evaluate(()=>g.equipmentDecks);
 expect(after['Legendary Artifact']).toEqual(['EQ012']);
 expect(after.Rare.slice().sort()).toEqual(['EQ005','EQ010']);
 expect(await page.evaluate(()=>g.goldLedger1067.entries.filter(entry=>entry.cardId==='SD009').length)).toBe(1);
 expect(errors).toEqual([]);
});

for(const decision of ['Keep','Leave'])test(`SD009 solo Road can ${decision} a stocked Uncommon Equipment after a Campaign Save reload`,async({page})=>{
 const errors=await prepare(page),ui=controls.desktop;
 const dialogs=[];
 page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 await local(page,{id:'SD009',site:'L052',quest:'Q013',actions:2});
 await page.evaluate(()=>{g.equipmentDecks={Uncommon:['EQ004'],'Legendary Artifact':['EQ012']};render()});
 await search(page,ui,'SD009');
 const choice=page.getByRole('dialog',{name:'Lost Weapon Bundle',exact:true});
 const equipment=choice.getByRole('button',{name:`${decision} Steel Longsword`,exact:true});
 await expect(equipment).toBeVisible();
 await choice.getByRole('button',{name:'Decide later',exact:true}).click();
 const state=()=>({
  actions:runtimeHeroState('Rowan').actions,gold:g.gold,search:g.tiles['0,0'].searchCount,
  inventory:g.inventory.Rowan,stock:g.equipmentDecks,
  pending:pSearch?.forgottenArmoryOffer1061??null,discard:(g.partySearchDiscard1058||[]).map(card=>card.id)
 });
 const before=await page.evaluate(state);
 expect(before).toMatchObject({actions:1,gold:17,search:0,inventory:[],stock:{Uncommon:[],'Legendary Artifact':['EQ012']},
  pending:{token:expect.any(String),cards:[{id:'EQ004',rarity:'Uncommon',index:0}]}});
 expect(await page.evaluate(()=>ascendanceCampaignSaves32542.save(true))).toBe(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascendanceCampaignSaves32542);
 await page.evaluate(()=>{lobbySetMultiplayerControls('local','','Rowan');lobbyClose();ascendanceCampaignSaves32542.open()});
 await page.locator('#saveBody32542 [data-act="continue"]').first().click();
 await expect.poll(()=>page.evaluate(state)).toEqual(before);
 await page.locator(ui.resolve).click();
 await equipment.click();
 const expected={...before,search:1,inventory:decision==='Keep'?[{key:'equipment:EQ004',kind:'equipment',id:'EQ004',qty:1}]:[],
  stock:{...before.stock,Uncommon:decision==='Leave'?['EQ004']:[]},pending:null,discard:[...before.discard,'SD009']};
 await expect.poll(()=>page.evaluate(state)).toEqual(expected);
 expect(dialogs).toEqual([]);
 expect(errors).toEqual([]);
});

for(const decision of ['Keep','Leave'])test(`SD009 hosted Fortress reserves Common Equipment until its owner chooses ${decision}`,async({browser})=>{
 const first=await browser.newContext(),second=await browser.newContext();
 const owner=await first.newPage(),peer=await second.newPage(),room='LOSTBUNDLE'+Date.now();
 try{
  const errors=[...await prepare(owner),...await prepare(peer)];
  owner.on('pageerror',error=>errors.push(error.message));peer.on('pageerror',error=>errors.push(error.message));
  await owner.evaluate(source=>{
   const seed=(0,eval)('('+source+')'),previous=init;
   init=function(){
    const result=previous.apply(this,arguments);
    seed({id:'SD009',site:'L020',quest:'Q006',actions:3});
    g.equipmentDecks={Common:['EQ001']};
    return result;
   };
   init('Q006',['Rowan']);lobbyClose();
  },checkpoint.toString());
  await connect(owner,room,'Rowan',true);
  await connect(peer,room,'Aldric',false);
  for(const page of [owner,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(row=>row.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of [owner,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  const opening=owner.getByRole('button',{name:'Decline this feature'});
  if(await opening.isVisible())await opening.click();
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'Prepared final Search Action'}));
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.actions.Rowan===1);
  await search(owner,controls.desktop,'SD009');
  const choice=owner.getByRole('dialog',{name:'Lost Weapon Bundle'});
  const equipment=choice.getByRole('button',{name:`${decision} Rusted Shortsword`,exact:true});
  await expect(equipment).toBeVisible();
  await expect(peer.getByRole('dialog',{name:'Lost Weapon Bundle'})).toBeHidden();
  await choice.getByRole('button',{name:'Decide later',exact:true}).click();
  expect(await owner.evaluate(()=>[g.tiles['0,0'].searchCount,g.inventory.Rowan.length,g.equipmentDecks.Common])).toEqual([0,0,[]]);
  await owner.locator(controls.desktop.resolve).click();
  await equipment.click();
  const state=()=>({
   paid:runtimeHeroState('Rowan').actions,search:g.tiles['0,0'].searchCount,gold:g.gold,
   items:g.inventory.Rowan.map(row=>row.id),stock:g.equipmentDecks.Common,discard:g.partySearchDiscard1058.map(card=>card.id)
  });
  const expected={paid:0,search:1,gold:17,items:decision==='Keep'?['EQ001']:[],stock:decision==='Leave'?['EQ001']:[],discard:['SD009']};
  await expect.poll(()=>owner.evaluate(state)).toEqual(expected);
  await expect.poll(()=>peer.evaluate(state)).toEqual(expected);
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled([first.close(),second.close()])}
});

for(const id of ['SD003','SD008'])test(`${id} hosted ${id==='SD003'?'mobile choice survives rejoin':'desktop recovery reaches the peer'} after the final paid Search Action`,async({browser})=>{
 const mobile=id==='SD003',ui=controls[mobile?'mobile':'desktop'];
 const first=await browser.newContext(mobile?{viewport:{width:390,height:780},isMobile:true,hasTouch:true}:{}),second=await browser.newContext();
 const owner=await first.newPage(),peer=await second.newPage(),room='PACKCACHE'+id+Date.now();
 try{
  const errors=[...await prepare(owner),...await prepare(peer)];
  owner.on('pageerror',error=>errors.push(error.message));peer.on('pageerror',error=>errors.push(error.message));
  await owner.evaluate(({source,id})=>{
   const seed=(0,eval)('('+source+')'),previous=init;
   init=function(){
    const result=previous.apply(this,arguments);
    seed({id,actions:3});
    return result;
   };
   init('Q003',['Rowan']);lobbyClose();
  },{source:checkpoint.toString(),id});
  await connect(owner,room,'Rowan',true);
  await connect(peer,room,'Aldric',false);
  for(const page of [owner,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(row=>row.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of [owner,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await owner.getByRole('button',{name:'Decline this feature'}).click({timeout:5000});
  // Prepare the final-Action checkpoint in an authenticated room before using the normal Search controls.
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'Prepared final Search Action'}));
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.actions.Rowan===1);
  await search(owner,ui,id);
  const after={gold:17,stock:[{id:'LT002',qty:1},sealed,'LT033'],inventory:[['LT002',1]],search:1,pending:null};
  if(mobile){
   await expect(owner.locator(ui.payment)).toBeVisible();
   const before=await owner.evaluate(physical);
   expect(before).toMatchObject({...after,search:0,hand:expect.arrayContaining(['actual-copy-one','actual-copy-two']),pending:expect.any(String)});
   expect(before.pending).toBeTruthy();
   await owner.close();
   const rejoined=await first.newPage();
   rejoined.on('pageerror',error=>errors.push(error.message));
   await prepare(rejoined);
   await connect(rejoined,room,'Rowan',false);
   await expect(rejoined.locator(ui.payment)).toBeVisible();
   await expect.poll(()=>rejoined.evaluate(physical)).toEqual(before);
   await rejoined.locator(ui.payment).selectOption('card:actual-copy-two');
   await rejoined.locator(ui.confirm).click();
   const settled={...after,hand:before.hand.filter(uid=>uid!=='actual-copy-two'),discard:['actual-copy-two']};
   await expect.poll(()=>rejoined.evaluate(physical)).toMatchObject(settled);
   await expect.poll(()=>peer.evaluate(physical)).toMatchObject(settled);
  }else{
   await expect.poll(()=>peer.evaluate(physical)).toMatchObject({...after,hp:5});
   await expect.poll(()=>owner.evaluate(physical)).toMatchObject({...after,hp:5});
  }
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled([first.close(),second.close()])}
});
