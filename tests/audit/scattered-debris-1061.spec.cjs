const {test,expect}=require('@playwright/test');
const desktop={search:'#search',cards:'#scatteredDebrisOptions1061',resolve:'#resolveSearch',cancel:'#cancelSearch',
 payment:'#packSearchPayment1061',confirm:'#packSearchConfirm1061'};
const mobile={search:'[data-phone-command="search"]',cards:'#ascMobileScatteredDebris1061',resolve:'#ascMobileSearchResolve3369',
 payment:'#ascMobilePackPayment1061',confirm:'#ascMobilePackConfirm1061'};
const skipped=['SD008','SD045'];
function checkpoint({actions=1}={}){
 const tile=structuredClone(LOCS.find(row=>row.id==='L039'));
 Object.assign(tile,{visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:3});
 delete tile.keywords;
 g.tiles['0,0']=tile;
 g.campaign.instanceId32537||='old-battlefield-search-proof';
 ascFirstVisit1061.store(g).entries.L039={id:'L039',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
 const rowan=runtimeHeroState('Rowan');
 Object.assign(rowan,{actions,hp:4,x:0,y:0});
 const base=rowan.hand[0];
 rowan.hand=[{...base,uid:'field-hand-copy-one'},{...base,uid:'field-hand-copy-two'},...rowan.hand.slice(2)];
 rowan.discard=[];
 g.searchDeck=['SD008','SD003','SD002','SD045'].map(id=>structuredClone(SEARCH.find(row=>row.id===id)));
 g.partySearchDiscard1058=[];
 g.inventory.Rowan=[];g.gold=17;g.lootDeck=['LT002','LT034'];
 delete g.goldLedger1067;
}
function read(){
 const tile=g.tiles['0,0'],rowan=runtimeHeroState('Rowan');
 return {count:tile.searchCount,gold:g.gold,loot:[...g.lootDeck],inventory:g.inventory.Rowan.map(row=>row.id),
  deck:g.searchDeck.map(card=>card.id).sort(),discard:(g.partySearchDiscard1058||[]).map(card=>card.id),
  pending:pSearch?.scatteredDebris1061?.cards?.map(card=>card.id)||null,
  selected:pSearch?.card?.id||null,packToken:pSearch?.packChoice1061?.token||null,
  hand:rowan.hand.map(card=>card.uid),played:rowan.discard.map(card=>card.uid)};
}
async function prepare(page,errors){
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await page.waitForFunction(()=>window.ascScatteredDebris1061&&window.ascRoomTurn33618);
}
async function prepareSolo(page){
 await page.evaluate(source=>{
  init('Q003',['Rowan']);lobbySetMultiplayerControls('local','','Rowan');lobbyClose();
  (0,eval)('('+source+')')();render();
 },checkpoint.toString());
}
async function draw(page,ui){
 await page.locator(ui.search).click();
 const choices=page.locator(ui.cards);
 await expect(choices.getByRole('button')).toHaveCount(2);
 await expect(choices.getByText('Abandoned Pack',{exact:true})).toBeVisible();
 await expect(choices.getByText('Forgotten Coin Purse',{exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({count:0,gold:17,inventory:[],pending:['SD003','SD002']});
}
async function choose(page,ui,name,id){
 await page.locator(ui.cards).getByRole('button',{name:new RegExp(name)}).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({count:0,gold:17,pending:null,selected:id});
 await page.locator(ui.resolve).click();
}

test('L039 solo saves both Scattered Debris choices, then resolves only Abandoned Pack with its exact discard',async({page})=>{
 const errors=[];
 await prepare(page,errors);
 await prepareSolo(page);
 await draw(page,desktop);
 expect(await page.evaluate(()=>ascendanceCampaignSaves32542.save(true))).toBe(true);
 await page.evaluate(()=>ascendanceCampaignSaves32542.open());
 await page.locator('#saveBody32542 [data-act="continue"]').first().click();
 await choose(page,desktop,'Abandoned Pack','SD003');
 const before=await page.evaluate(read);
 expect(before).toMatchObject({count:0,gold:17,loot:['LT034'],inventory:['LT002'],discard:[]});
 expect(before.packToken).toBeTruthy();
 await page.locator(desktop.payment).selectOption('card:field-hand-copy-two');
 await page.locator(desktop.confirm).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({count:1,gold:17,loot:['LT034'],inventory:['LT002'],
  deck:skipped,discard:['SD002','SD003'],hand:expect.arrayContaining(['field-hand-copy-one']),played:['field-hand-copy-two'],
  pending:null,selected:null,packToken:null});
 expect((await page.evaluate(read)).hand).not.toContain('field-hand-copy-two');
 expect(errors).toEqual([]);
});

test('L039 solo skips an ineligible card and pays only the chosen Forgotten Coin Purse',async({page})=>{
 const errors=[];
 await prepare(page,errors);
 await prepareSolo(page);
 await draw(page,desktop);
 await choose(page,desktop,'Forgotten Coin Purse','SD002');
 await expect.poll(()=>page.evaluate(read)).toMatchObject({count:1,gold:32,loot:['LT002','LT034'],inventory:[],
  deck:skipped,discard:['SD003','SD002'],pending:null,selected:null,packToken:null});
 expect(errors).toEqual([]);
});

async function join(page,room,hero,fresh){
 await page.evaluate(({room,hero,fresh})=>{
  lobbySetMultiplayerControls('remote',room,hero);
  mpFreshNewGame32529=fresh;mpConnect();
 },{room,hero,fresh});
 await page.waitForFunction(hero=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&
  ascendancePartyLobby32759().players.some(player=>player.hero===hero),hero);
}
test('L039 mobile rejoin restores the one paid Scattered Debris choice and replicates its chosen reward',async({browser})=>{
 const contexts=[await browser.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true}),await browser.newContext()];
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const errors=[],room='SCATTERED'+Date.now();
 try{
  for(const page of [owner,peer])await prepare(page,errors);
  await owner.evaluate(source=>{
   const setup=(0,eval)('('+source+')'),previous=init;
   init=function(){const result=previous.apply(this,arguments);setup({actions:3});return result;};
   init('Q003',['Rowan']);lobbyClose();
  },checkpoint.toString());
  await join(owner,room,'Rowan',true);
  await join(peer,room,'Aldric',false);
  for(const page of [owner,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(row=>row.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of [owner,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'Prepared final Old Battlefield Search Action'}));
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.actions.Rowan===1);
  await draw(owner,mobile);
  expect(await owner.evaluate(()=>ascRoomTurn33618.state()?.actions.Rowan)).toBe(0);
  const offered=await owner.evaluate(read);
  await owner.close();
  const rejoined=await contexts[0].newPage();
  await prepare(rejoined,errors);
  await join(rejoined,room,'Rowan',false);
  await expect(rejoined.locator(mobile.cards).getByRole('button')).toHaveCount(2);
  await expect.poll(()=>rejoined.evaluate(read)).toEqual(offered);
  await choose(rejoined,mobile,'Forgotten Coin Purse','SD002');
  const settled={count:1,gold:32,loot:['LT002','LT034'],deck:skipped,discard:['SD003','SD002'],inventory:[],
   pending:null,selected:null,packToken:null};
  for(const page of [rejoined,peer])await expect.poll(()=>page.evaluate(read)).toMatchObject(settled);
  expect(await rejoined.evaluate(()=>ascRoomTurn33618.state()?.actions.Rowan)).toBe(0);
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});
