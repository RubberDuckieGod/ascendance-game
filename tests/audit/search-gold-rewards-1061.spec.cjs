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
 g.searchDeck=[structuredClone(SEARCH.find(row=>row.id===id))];
 Object.assign(runtimeHeroState('Rowan'),{actions:1,x:0,y:0});
 g.passedHeroes32521={};render();
}
function state(){
 return {gold:g.gold,stock:g.lootDeck,inventory:g.inventory.Rowan,manifest:g.partyQuestItems,
  pending:pSearch?.card?.id,searchCount:g.tiles['0,0'].searchCount,ledger:g.goldLedger1067?.entries?.at(-1)};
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
     traits:['Outdoor','Ruins'],searchCount:0,searchLimit:1,visited:true,revealed:true,enemies:[]});
    g.tiles['1,0']={id:'L001',name:'Forest Path',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest'],
     edges:{W:true},visited:true,revealed:true,searchCount:0,searchLimit:1,enemies:[]};
    // The room starts on a previously visited tile with its First Visit already used.
    const travel=window.ascFirstVisit1061.store(g);
    travel.entries.L005={id:'L005',key:'0,0',hero:'Rowan',stage:'used',round:1,arrived:true};
    g.gold=25;g.lootDeck=['LT133','LT033','LT002','LT002'];g.inventory.Rowan=[];
    g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD028'))];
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
   await page.waitForFunction(({x,remaining})=>runtimeHeroState('Rowan').x===x&&ascRoomTurn33618.state()?.actions.Rowan===remaining,{x,remaining:2-index});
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
   searchCount:g.tiles['0,0'].searchCount});
  const expected={gold:50,stock:['LT133','LT033'],itemQty:2,searchCount:1};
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
