const {test,expect}=require('@playwright/test');
const cases=[
 {id:'SD002',site:'L001',gold:15,draws:0},
 {id:'SD007',site:'L005',gold:30,draws:1},
 {id:'SD011',site:'L038',gold:10,draws:1},
 {id:'SD013',site:'L011',gold:35,draws:0},
 {id:'SD013',site:'L024',gold:25,draws:0},
 {id:'SD023',site:'L005',gold:15,draws:1},
 {id:'SD023',site:'L020',gold:15,draws:0},
 {id:'SD028',site:'L017',gold:25,draws:2},
 {id:'SD097',site:'L047',quest:'Q002',gold:25,draws:0},
 {id:'SD097',site:'L047',gold:15,draws:0},
 {id:'SD097',site:'L047',quest:'Q002',manifest:true,gold:0,draws:0},
];
function setup(checkpoint){
 const {id,site,quest='Q003',manifest=false}=checkpoint;
 init(quest,['Rowan']);
 lobbySetMultiplayerControls('local','','Rowan');lobbyClose();
 const printed=WORKBOOK_DATABASE.Locations.find(row=>row['Card ID']===site);
 if(!printed)throw new Error('Missing printed Location '+site);
 const parsed=value=>String(value||'').split(';').map(word=>word.trim()).filter(Boolean);
 const board={id:site,name:printed.Location,terrain:printed.Terrain,type:parsed(printed.Traits).at(-1),
  traits:parsed(printed.Traits),keywords:parsed(printed.Keywords),edges:{N:true,E:true,S:true,W:true}};
 if(site==='L011')delete board.keywords;
 Object.assign(board,{visited:true,revealed:true,revealResolved:true,searchCount:0,searchLimit:1,enemies:[],special:'None',ongoing:'None'});
 g.tiles['0,0']=board;
 g.campaign.q002={...g.campaign.q002,caravanRevealed:site==='L047',manifestClaimed:quest==='Q002'&&!manifest};
 g.gold=25;delete g.goldLedger1067;g.lootDeck=['LT133','LT033','LT002','LT002'];
 g.partyQuestItems=[];g.inventory.Rowan=[];
 g.searchDeck=[{...structuredClone(SEARCH.find(row=>row.id===id)),uid:'paid-gold-search'}];
 g.partySearchDiscard1058=[];
 Object.assign(runtimeHeroState('Rowan'),{actions:1,x:0,y:0});
 g.passedHeroes32521={};render();
}
function state(){
 return {gold:g.gold,stock:g.lootDeck,inventory:g.inventory.Rowan,manifest:g.partyQuestItems,
  pending:pSearch?.card?.id,searchCount:g.tiles['0,0'].searchCount,ledger:g.goldLedger1067?.entries?.at(-1),
  searchDeck:g.searchDeck.map(card=>card.uid),searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.uid)};
}
test('all seven Gold Search cards resolve their printed solo clauses on the last Action',async({page})=>{
 test.setTimeout(100000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await page.waitForFunction(()=>window.ascSearchGoldRewards1061&&window.ascMechanics33621);
 for(const row of cases)await test.step(`${row.id} at ${row.site} ${row.quest||'Q003'}${row.manifest?' first Search':''}`,async()=>{
  await page.evaluate(setup,row);
  await expect(page.locator('#search')).toBeEnabled();
  await page.locator('#search').click();
  await expect.poll(()=>page.evaluate(()=>pSearch?.card?.id)).toBe(row.id);
  await page.locator('#resolveSearch').click();
  const result=await page.evaluate(state);
  expect(result).toMatchObject({gold:25+row.gold,pending:undefined,searchCount:1,manifest:row.manifest?['LT123']:[]});
  expect(result.stock).toEqual(['LT133','LT033',...Array(2-row.draws).fill('LT002')]);
  expect(result.searchDeck).toEqual(row.manifest?['paid-gold-search']:[]);
  expect(result.searchDiscard).toEqual(row.manifest?[]:['paid-gold-search']);
  expect(result.inventory.reduce((count,item)=>count+(item.id==='LT002'?item.qty:0),0)).toBe(row.draws);
  if(row.gold)expect(result.ledger).toMatchObject({delta:row.gold,source:'Search reward',cardId:row.id,hero:'Rowan'});
  await page.keyboard.press('Escape');
 });
 expect(errors).toEqual([]);
});

async function connect(page,room,hero,fresh){
 await page.evaluate(({room,hero,fresh})=>{
  lobbySetMultiplayerControls('remote',room,hero);
  mpFreshNewGame32529=fresh;
  mpConnect();
 },{room,hero,fresh});
 await page.waitForFunction(hero=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&
  ascendancePartyLobby32759().players.some(player=>player.hero===hero),hero);
}

for(const multi of [false,true])for(const {choice,finale=false} of [{choice:'gold'},{choice:'encounter'},{choice:'gold',finale:true}])test(
 `SD082 ${multi?'hosted':'solo'} Goblin Deserter ${finale?'disables the WE004 Travel choice and lets the deserter flee':choice==='gold'?'cancels cleanly and lets the deserter flee for 25 Gold':'cancels cleanly and draws a reduced Encounter before awarding one Loot'}`,
 async({browser},info)=>{
 const first=await browser.newContext(),second=multi?await browser.newContext():null;
 const owner=await first.newPage(),peer=await second?.newPage(),players=peer?[owner,peer]:[owner],native=[];
 const room='GOBLINDESERTER'+Date.now()+Math.floor(Math.random()*100000);
 const read=page=>page.evaluate(()=>{
  const tally=rows=>rows.reduce((qty,row)=>qty+(row==='LT002'?1:row.id==='LT002'?Number(row.qty||0):0),0);
  return {gold:g.gold,actions:heroActionCount('Rowan'),quest:g.campaign.currentQuest,search:pSearch?.card?.id??null,searchCount:g.tiles['0,0'].searchCount,
   encounter:pEnc?.card?.id??null,severity:pEnc?.severity??null,loot:tally(g.lootDeck),held:tally(g.inventory.Rowan),
   encounterDeck:g.encDeck.map(card=>card.id),encounterDiscard:g.encDiscard.map(card=>card.id),
   searchDeck:g.searchDeck.map(card=>card.id),searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.id)};
 });
 try{
  for(const page of players){
   page.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss()});
   await page.goto('/');await page.waitForFunction(()=>window.ascGameChoice&&window.ascRoomTurn33618);
  }
  await owner.evaluate(({multi,finale})=>{
   function seed(){
    Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest'],
     edges:{N:true},searchCount:0,searchLimit:1,visited:true,revealed:true,revealResolved:true,enemies:[],special:'None',ongoing:'None'});
    g.campaign.activeEvent=finale?'WE004':'WE002';g.gold=25;g.lootDeck=['LT002','LT002'];g.inventory.Rowan=[];
    const visits=window.ascFirstVisit1061.store(g);
    visits.entries.L001={id:'L001',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD082'))];
    g.encDeck=[{id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:2,a:'Recover 1 Health each',b:'One Hero may Rest'}];
    g.encDiscard=[];
    if(finale)g.pool=g.pool.filter(tile=>tile.id!=='L001');
   }
   if(multi){const before=init;init=function(){const result=before.apply(this,arguments);seed();return result;};}
   init(finale?'Q010':'Q003',multi?['Rowan','Aldric']:['Rowan']);
   if(!multi){lobbySetMultiplayerControls('local','','Rowan');seed();Object.assign(runtimeHeroState('Rowan'),{actions:1,x:0,y:0});}
   lobbyClose();render();
  },{multi,finale});
  if(multi){
   await connect(owner,room,'Rowan',true);await connect(peer,room,'Aldric',false);
   for(const player of players)await player.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
   await owner.evaluate(()=>partyStart32716());
   for(const player of players)await player.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const actions=(await read(owner)).actions;
  await owner.locator('#search').click();
  await expect.poll(async()=> (await read(owner)).search).toBe('SD082');
  const before=await read(owner),dialog=owner.getByRole('dialog',{name:'Goblin Deserter',exact:true});
  expect(before).toMatchObject({gold:25,searchCount:0,encounter:null,loot:2,held:0,encounterDeck:['EN030'],encounterDiscard:[]});
  await owner.locator('#resolveSearch').click();
  if(finale){
   expect(before).toMatchObject({actions:actions-1,quest:'Q010'});
   const draw=dialog.getByRole('button',{name:'Draw a Travel Encounter',exact:true});
   await expect(draw).toBeDisabled();
   await expect(draw).toHaveAccessibleDescription('The Goblin King prevents Travel Encounters.');
  }
  if(peer)await expect(peer.getByRole('dialog',{name:'Goblin Deserter',exact:true})).toBeHidden();
  await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(dialog).toBeHidden();
  expect(await read(owner)).toEqual(before);
  await owner.locator('#resolveSearch').click();
  await dialog.getByRole('button',{name:choice==='gold'?'Let the deserter flee':'Draw a Travel Encounter',exact:true}).click();
  if(choice==='encounter'){
   await expect.poll(()=>read(owner)).toMatchObject({gold:25,search:null,searchCount:1,encounter:'EN030',severity:1,loot:2,held:0});
   await owner.locator('#resolveEnc').click();
  }
  const expected=choice==='gold'?{gold:50,search:null,searchCount:1,encounter:null,loot:2,held:0,encounterDeck:['EN030'],encounterDiscard:[]}:
   {gold:25,search:null,searchCount:1,encounter:null,loot:1,held:1,encounterDeck:[],encounterDiscard:['EN030']};
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  if(peer)await expect.poll(()=>read(peer)).toMatchObject(expected);
  if(finale)expect(await read(owner)).toMatchObject({actions:actions-1,searchDeck:[],searchDiscard:['SD082']});
  expect(native).toEqual([]);
  await info.attach('goblin-deserter-search-evidence',{contentType:'application/json',body:JSON.stringify({before,after:await read(owner)})});
 }finally{await Promise.allSettled([first.close(),second?.close()]);}
});

for(const multi of [false,true])for(const award of ['gold','common','rare'])test(
 `SD017 ${multi?'hosted':'solo'} Old Battlefield Spoils keeps the paid Search on Cancel and settles ${award}`,
 async({browser},info)=>{
 const first=await browser.newContext(),second=multi?await browser.newContext():null;
 const owner=await first.newPage(),peer=await second?.newPage(),players=peer?[owner,peer]:[owner];
 const room='BATTLEFIELDSPOILS'+Date.now()+Math.floor(Math.random()*100000),packets=[],native=[];
 const read=page=>page.evaluate(()=>{
  const physical=card=>card?{id:card.id,uid:card.uid??null}:null;
  return {actions:heroActionCount('Rowan'),gold:g.gold,searchCount:g.tiles['0,0'].searchCount,
   pending:physical(pSearch?.card),deck:g.searchDeck.map(physical),discard:(g.partySearchDiscard1058||[]).map(physical),
   common:g.equipmentDecks.Common,rare:g.equipmentDecks.Rare,
   held:g.inventory.Rowan.filter(row=>row.kind==='equipment').map(({id,qty})=>({id,qty})),encounter:pEnc?.card?.id??null};
 });
 try{
  for(const page of players){
   page.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss()});
   await page.goto('/');await page.waitForFunction(()=>window.ascGameChoice&&window.ascRoomTurn33618);
  }
  owner.on('websocket',socket=>{
   for(const event of ['framesent','framereceived'])socket.on(event,({payload})=>{
    const message=JSON.parse(String(payload));
   if(message.type==='EXPLORATION_COMMAND'||message.type==='EXPLORATION_COMMAND_ACK')
     packets.push({event,type:message.type,op:message.data?.op,id:message.data?.id,reward:message.data?.result?.oldBattlefieldSpoils1061});
   });
  });
  await owner.evaluate(({multi,award})=>{
   function seed(){
    Object.assign(g.tiles['0,0'],{id:'L005',name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',traits:['Outdoor','Ruins'],
     edges:{N:true},searchCount:0,searchLimit:1,visited:true,revealed:true,revealResolved:true,enemies:[],
     special:'None',ongoing:'None'});
    const visits=window.ascFirstVisit1061.store(g);
    visits.entries.L005={id:'L005',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    const printed=SEARCH.find(card=>card.id==='SD017');
    if(!printed)throw Error('Missing the printed Old Battlefield Spoils Search.');
    g.searchDeck=[{...structuredClone(printed),uid:'spoils-search-copy'}];g.partySearchDiscard1058=[];
    g.gold=25;delete g.goldLedger1067;g.inventory.Rowan=[];
    g.equipmentDecks={Common:award==='rare'?[]:['EQ002'],Uncommon:[],Rare:award==='common'?[]:['EQ005'],Epic:[],Legendary:[],
     'Legendary Artifact':[],'Mythic Artifact':[]};
   }
   if(multi){const before=init;init=function(){const result=before.apply(this,arguments);seed();return result;};}
   init('Q003',multi?['Rowan','Aldric']:['Rowan']);
   if(!multi){lobbySetMultiplayerControls('local','','Rowan');seed();Object.assign(runtimeHeroState('Rowan'),{actions:1,x:0,y:0});}
   lobbyClose();render();
  },{multi,award});
  if(multi){
   await connect(owner,room,'Rowan',true);await connect(peer,room,'Aldric',false);
   for(const player of players)await player.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
   await owner.evaluate(()=>partyStart32716());
   for(const player of players)await player.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const physical={id:'SD017',uid:'spoils-search-copy'},initial=await read(owner);
  expect(initial).toMatchObject({gold:25,pending:null,deck:[physical],discard:[],searchCount:0,encounter:null,
   common:award==='rare'?[]:['EQ002'],rare:award==='common'?[]:['EQ005'],held:[]});
  expect(initial.actions).toBeGreaterThan(0);
  await owner.locator('#search').click();
  const reserved={...initial,actions:initial.actions-1,pending:physical,deck:[]};
  await expect.poll(()=>read(owner)).toEqual(reserved);
  await owner.locator('#resolveSearch').click();
  const picker=owner.getByRole('dialog',{name:'Old Battlefield Spoils',exact:true});
  await expect(picker.getByRole('button',{name:'Gain 30 Gold',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Draw 1 Equipment card',exact:true})).toBeVisible();
  if(peer)await expect(peer.getByRole('dialog',{name:'Old Battlefield Spoils',exact:true})).toHaveCount(0);
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(picker).toBeHidden();
  expect(await read(owner)).toEqual(reserved);
  const terminal=()=>packets.filter(packet=>packet.event==='framesent'&&['SEARCH_RESOLVE','SEARCH_CANCEL'].includes(packet.op));
  expect(terminal()).toEqual([]);
  await owner.locator('#resolveSearch').click();
  await picker.getByRole('button',{name:award==='gold'?'Gain 30 Gold':'Draw 1 Equipment card',exact:true}).click();
  const expected={...reserved,pending:null,deck:[],discard:[physical],searchCount:1,
   gold:award==='gold'?55:25,common:award==='common'?[]:initial.common,held:award==='common'?[{id:'EQ002',qty:1}]:[]};
  await expect.poll(()=>read(owner)).toEqual(expected);
  if(award==='rare')await expect.poll(()=>owner.evaluate(()=>g.adventureLog?.some(line=>line.includes("drew Knight's Longsword")))).toBe(true);
  if(peer){
   await expect.poll(()=>read(peer)).toMatchObject({gold:expected.gold,deck:expected.deck,discard:expected.discard,searchCount:1,
    common:expected.common,rare:expected.rare,held:expected.held,pending:null,encounter:null});
   const [committed]=terminal();
   expect(terminal()).toHaveLength(1);expect(committed).toMatchObject({op:'SEARCH_RESOLVE'});
   const reward=award==='gold'?{gold:30}:{drawn:award==='common'?'EQ002':'EQ005',kept:award==='common'};
   expect(packets).toContainEqual({event:'framereceived',type:'EXPLORATION_COMMAND_ACK',op:'SEARCH_RESOLVE',id:committed.id,reward});
   if(award==='rare'){
    const saved=await first.newPage();
    await owner.close();await saved.goto('/');await saved.waitForFunction(()=>window.ascRoomTurn33618);
    await connect(saved,room,'Rowan',false);
    await saved.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
    await expect.poll(()=>read(saved)).toMatchObject({gold:25,pending:null,searchCount:1,rare:['EQ005'],held:[],discard:[physical]});
   }
  }
  expect(native).toEqual([]);
  await info.attach('old-battlefield-spoils-current-choice',{contentType:'application/json',
   body:JSON.stringify({reserved,after:owner.isClosed()?expected:await read(owner),peer:peer?await read(peer):null,packets})});
 }catch(error){
  const views=await Promise.all(players.map(page=>read(page).catch(()=>null)));
  await info.attach('old-battlefield-spoils-current-choice',{contentType:'application/json',body:JSON.stringify({views,packets,native})});
  throw error;
 }finally{await Promise.allSettled([first.close(),second?.close()]);}
});

for(const [multi,purchase] of [[false,true],[false,false],[true,true]])test(
 `SD077 ${multi?'hosted':'solo'} Traveling Tinker ${purchase?'resumes the paid keep-one choice':'declines without paying'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:multi?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const players=peer?[owner,peer]:[owner],native=[];
 const room='TRAVELINGTINKER'+Date.now()+Math.floor(Math.random()*100000);
 const read=page=>page.evaluate(()=>({actions:heroActionCount('Rowan'),gold:g.gold,pending:pSearch?.card?.id??null,
  stock:[...g.lootDeck],held:g.inventory.Rowan.map(row=>row.id).sort(),count:g.tiles['0,0'].searchCount,
  searchDeck:g.searchDeck.map(card=>card.uid),discard:(g.partySearchDiscard1058||[]).map(card=>card.uid)}));
 try{
  for(const page of players){
   page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()});
   await page.goto('/');await page.waitForFunction(()=>window.ascGameChoice&&window.ascRoomTurn33618);
  }
  await owner.evaluate(multi=>{
   function seed(){
    Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',type:'Outdoor',traits:['Forest'],
     searchCount:0,searchLimit:1,visited:true,revealed:true,revealResolved:true,enemies:[],enc:false});
    const visits=ascFirstVisit1061.store(g);
    visits.entries.L001={id:'L001',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    g.searchDeck=[{...structuredClone(SEARCH.find(row=>row.id==='SD077')),uid:'traveling-tinker-copy'}];
    g.gold=25;delete g.goldLedger1067;g.inventory.Rowan=[];g.lootDeck=['LT071','LT001','LT002'];
   }
   if(multi){const initialize=init;init=function(){const result=initialize.apply(this,arguments);seed();return result;};}
   init('Q003',multi?['Rowan','Aldric']:['Rowan']);
   if(!multi){lobbySetMultiplayerControls('local','','Rowan');seed();Object.assign(runtimeHeroState('Rowan'),{actions:2,x:0,y:0});}
   lobbyClose();render();
  },multi);
  if(peer){
   await connect(owner,room,'Rowan',true);await connect(peer,room,'Aldric',false);
   for(const page of players)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
   await owner.evaluate(()=>partyStart32716());
   for(const page of players)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const before=await read(owner);
  expect(before).toMatchObject({gold:25,pending:null,stock:['LT071','LT001','LT002'],held:[],count:0,searchDeck:['traveling-tinker-copy'],discard:[]});
  const reserved={...before,actions:before.actions-1,pending:'SD077',searchDeck:[]};
  await owner.locator('#search').click();await expect.poll(()=>read(owner)).toEqual(reserved);
  await owner.locator('#resolveSearch').click();
  const picker=owner.getByRole('dialog',{name:'Traveling Tinker',exact:true});
  await expect(picker.getByRole('button',{name:'Pay 15 Gold',exact:true})).toBeVisible();
  if(peer)await expect(peer.getByRole('dialog',{name:'Traveling Tinker',exact:true})).toHaveCount(0);
  expect(await read(owner)).toEqual(reserved);
  await picker.getByRole('button',{name:purchase?'Pay 15 Gold':'Decline trade',exact:true}).click();
  const after={...reserved,pending:null,count:1,gold:purchase?10:25,discard:['traveling-tinker-copy']};
  if(purchase){
   const heldTrade={...reserved,gold:10,stock:['LT071']};
   await expect(picker.getByRole('button',{name:'Minor Healing Potion',exact:true})).toBeVisible();
   await expect(picker.getByRole('button',{name:'Healing Potion',exact:true})).toBeVisible();
   await expect(picker.getByRole('button',{name:'Decline trade',exact:true})).toHaveCount(0);
   await expect.poll(()=>read(owner)).toEqual(heldTrade);
   if(peer){
    await expect(peer.getByRole('dialog',{name:'Traveling Tinker',exact:true})).toHaveCount(0);
    await expect.poll(()=>read(peer)).toMatchObject({gold:10,stock:['LT071'],held:[],count:0});
    await owner.reload({waitUntil:'domcontentloaded'});
    await owner.waitForFunction(()=>window.ascTravelingTinker1061&&window.ascRoomTurn33618);
    await connect(owner,room,'Rowan',false);
   }else{
    const saved=await owner.evaluate(()=>buildSaveFile('Traveling Tinker paid choice'));
    expect(saved.state.pending.pSearch.travelingTinkerOffer1061.cards.map(card=>card.id).sort()).toEqual(['LT001','LT002']);
    await owner.reload({waitUntil:'domcontentloaded'});
    await owner.waitForFunction(()=>window.ascTravelingTinker1061&&window.ascRoomTurn33618);
    await owner.evaluate(save=>{lobbyClose();applyLoadedSave(save)},saved);
   }
   await expect.poll(()=>read(owner)).toEqual(heldTrade);
   await owner.locator('#resolveSearch').click();
   await expect(picker.getByRole('button',{name:'Pay 15 Gold',exact:true})).toHaveCount(0);
   await picker.getByRole('button',{name:'Healing Potion',exact:true}).click();
   Object.assign(after,{stock:['LT071','LT001'],held:['LT002']});
  }
  await expect.poll(()=>read(owner)).toEqual(after);
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({gold:after.gold,stock:after.stock,held:after.held,count:1,searchDeck:[],discard:after.discard});
  expect(native).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

for(const multi of [false,true])test(`SD012 ${multi?'hosted':'solo'} Hidden Compartment restores its named choice and discards the physical Loot and Search cards`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:multi?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const players=peer?[owner,peer]:[owner],native=[],room='HIDDENCOMPARTMENT'+Date.now();
 const other={id:'LT002',qty:1,provenance:'sealed-compartment-fixture'};
 const read=page=>page.evaluate(()=>({actions:heroActionCount('Rowan'),gold:g.gold,pending:pSearch?.card?.id??null,
  stock:[...g.lootDeck],held:g.inventory.Rowan.map(row=>row.id),count:g.tiles['0,0'].searchCount,
  searchDeck:g.searchDeck.map(card=>card.uid),searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.uid),lootDiscard:g.lootDiscard}));
 try{
  for(const page of players){
   page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()});
   await page.goto('/');await page.waitForFunction(()=>window.ascHiddenCompartment1061&&window.ascRoomTurn33618);
  }
  await owner.evaluate(({multi,other})=>{
   function seed(){
    Object.assign(g.tiles['0,0'],{id:'L005',name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',traits:['Ruins'],
     searchCount:0,searchLimit:1,visited:true,revealed:true,revealResolved:true,enemies:[],enc:false});
    const visits=ascFirstVisit1061.store(g);
    visits.entries.L005={id:'L005',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    g.searchDeck=[{...structuredClone(SEARCH.find(row=>row.id==='SD012')),uid:'compartment-search-copy'}];
    g.gold=0;delete g.goldLedger1067;g.inventory.Rowan=[];g.lootDeck=['LT071','LT001',{...other}];g.lootDiscard=[];
   }
   if(multi){const initialize=init;init=function(){const result=initialize.apply(this,arguments);seed();return result};}
   init('Q003',multi?['Rowan','Aldric']:['Rowan']);
   if(!multi){lobbySetMultiplayerControls('local','','Rowan');seed();Object.assign(runtimeHeroState('Rowan'),{actions:2,x:0,y:0});}
   lobbyClose();render();
  },{multi,other});
  if(peer){
   await connect(owner,room,'Rowan',true);await connect(peer,room,'Aldric',false);
   for(const player of players)await player.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
   await owner.evaluate(()=>partyStart32716());
   for(const player of players)await player.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await owner.evaluate(()=>ascRoomTurn33618.claim());await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const before=await read(owner);
  expect(before).toMatchObject({gold:0,pending:null,stock:['LT071','LT001',other],held:[],count:0,searchDeck:['compartment-search-copy'],searchDiscard:[],lootDiscard:[]});
  const pending={...before,actions:before.actions-1,pending:'SD012',searchDeck:[]};
  await owner.locator('#search').click();await expect.poll(()=>read(owner)).toEqual(pending);
  await owner.locator('#resolveSearch').click();
  const picker=owner.getByRole('dialog',{name:'Hidden Compartment',exact:true});
  await expect(picker.getByRole('button',{name:'Minor Healing Potion',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Healing Potion',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:/Pay|Decline/})).toHaveCount(0);
  const reserved={...pending,stock:['LT071']};
  await expect.poll(()=>read(owner)).toEqual(reserved);
  if(peer){
   await expect(peer.getByRole('dialog',{name:'Hidden Compartment',exact:true})).toHaveCount(0);
   await expect.poll(()=>read(peer)).toMatchObject({gold:0,stock:['LT071'],held:[],count:0});
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascHiddenCompartment1061&&window.ascRoomTurn33618);
   await connect(owner,room,'Rowan',false);
  }else{
   const saved=await owner.evaluate(()=>buildSaveFile('Hidden Compartment open choice'));
   expect(saved.state.pending.pSearch.hiddenCompartmentOffer1061.cards.map(card=>card.id).sort()).toEqual(['LT001','LT002']);
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascHiddenCompartment1061&&window.ascRoomTurn33618);
   await owner.evaluate(save=>{lobbyClose();applyLoadedSave(save)},saved);
  }
  await expect.poll(()=>read(owner)).toEqual(reserved);
  await owner.locator('#resolveSearch').click();
  await picker.getByRole('button',{name:'Minor Healing Potion',exact:true}).click();
  const settled={...reserved,pending:null,count:1,held:['LT001'],searchDiscard:['compartment-search-copy'],lootDiscard:[other]};
  await expect.poll(()=>read(owner)).toEqual(settled);
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({gold:0,stock:settled.stock,held:settled.held,count:1,searchDeck:[],
   searchDiscard:settled.searchDiscard,lootDiscard:settled.lootDiscard});
  expect(native).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

test('two clients finish Sealed Coffer after moving twice, and rejoin with its Gold and both Loot cards',async({browser})=>{
 test.setTimeout(120000);
 const first=await browser.newContext(),second=await browser.newContext();
 const page=await first.newPage(),peer=await second.newPage(),errors=[],room='GOLDCOFFER'+Date.now();
 try{
  for(const player of [page,peer]){
   player.on('pageerror',error=>errors.push(error.message));
   await player.goto('/');
   await player.waitForFunction(()=>window.ascSearchGoldRewards1061&&window.ascRoomTurn33618);
  }
  await page.evaluate(()=>{
   const before=init;
   init=function(){
    const result=before.apply(this,arguments);
    const at=g.tiles['0,0'];
    Object.assign(at,{edges:{E:true},id:'L005',name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',
     traits:['Outdoor','Ruins'],searchCount:0,searchLimit:1,visited:true,revealed:true,revealResolved:true,enemies:[]});
    g.tiles['1,0']={id:'L001',name:'Forest Path',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest'],
     edges:{W:true},visited:true,revealed:true,revealResolved:true,searchCount:0,searchLimit:1,enemies:[]};
    // Both sites were previously visited, so the two Moves leave only the final Search pending.
    const travel=window.ascFirstVisit1061.store(g);
    travel.entries.L005={id:'L005',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    travel.entries.L001={id:'L001',key:'1,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    g.gold=25;g.lootDeck=['LT133','LT033','LT002','LT002'];g.inventory.Rowan=[];
    g.searchDeck=[{...structuredClone(SEARCH.find(card=>card.id==='SD028')),uid:'coffer-search-copy'}];
    g.partySearchDiscard1058=[];
    g.encDeck=[];g.encDiscard=[];
    return result;
   };
   init('Q003',['Rowan']);lobbyClose();
   window.searchPackets=[];
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){searchPackets.push(message);return receive.apply(this,arguments)};
  });
  await connect(page,room,'Rowan',true);
  await connect(peer,room,'Aldric',false);
  for(const player of [page,peer])await player.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>page.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await page.evaluate(()=>partyStart32716());
  for(const player of [page,peer])await player.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
  for(const [index,x] of [1,0].entries()){
   await page.evaluate(x=>runtimeHeroMove(x,0),x);
   const movement=()=>page.evaluate(()=>({x:runtimeHeroState('Rowan').x,remaining:ascRoomTurn33618.state()?.actions.Rowan,
    active:ascRoomTurn33618.state()?.turnHero,blocked:!!busy()}));
   try{await expect.poll(movement).toMatchObject({x,remaining:2-index,active:'Rowan',blocked:false})}
   catch(error){
    const pending=await page.evaluate(()=>({location:pLoc?.id,search:pSearch?.card?.id,encounter:pEnc?.card?.id,
     turn:ascRoomTurn33618.state(),packets:searchPackets.filter(message=>/REJECTED|SITE_EFFECT/.test(message.type)).slice(-6).map(message=>message.data)}));
    throw new Error(`Move to ${x} did not settle: ${JSON.stringify(pending)}`,{cause:error});
   }
  }
  await page.locator('#search').click();
  await page.waitForFunction(()=>pSearch?.card?.id==='SD028');
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(()=>!pSearch&&g.gold===50);
  const receipt=await page.evaluate(()=>searchPackets.find(message=>message.type==='EXPLORATION_COMMAND_ACK'&&message.data.op==='SEARCH_RESOLVE')?.data);
  expect(receipt?.result.searchGoldReward).toMatchObject({gold:25,loot:['LT002','LT002']});
  expect(receipt.turn.actions.Rowan).toBe(0);
  expect(receipt.resource.resources.gold).toBe(50);
  const physical=()=>({gold:g.gold,stock:g.lootDeck,itemQty:g.inventory.Rowan.find(item=>item.id==='LT002')?.qty,
   searchCount:g.tiles['0,0'].searchCount,searchDeck:g.searchDeck.map(card=>card.uid),
   searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.uid)});
  const expected={gold:50,stock:['LT133','LT033'],itemQty:2,searchCount:1,searchDeck:[],searchDiscard:['coffer-search-copy']};
  await expect.poll(()=>peer.evaluate(physical)).toEqual(expected);
  await page.close();
  const rejoined=await first.newPage();
  await rejoined.goto('/');
  await rejoined.waitForFunction(()=>window.ascRoomTurn33618);
  await connect(rejoined,room,'Rowan',false);
  await rejoined.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
  await expect.poll(()=>rejoined.evaluate(physical)).toEqual(expected);
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled([first.close(),second.close()])}
});
