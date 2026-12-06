const {test,expect} = require('@playwright/test');

async function connect(page,room,hero,fresh){
 await page.evaluate(({room,hero,fresh})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=fresh;mpConnect();
 },{room,hero,fresh});
 await page.waitForFunction(hero=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&
  ascendancePartyLobby32759().players.some(player=>player.hero===hero),hero);
}

async function read(page){
 return page.evaluate(()=>{
  const row=card=>({uid:card.uid,name:card.name,id:card.id});
  return {stealth:lyraStealth(),actions:g.lyra.actions,deck:g.lyraDeck.map(row),
   hand:g.lyraHand.map(row),discard:g.lyraDiscard.map(row),roomActions:ascRoomTurn33618.state()?.actions?.Lyra??null};
 });
}

for(const hosted of [false,true])test(
 `H002-018 ${hosted?'hosted':'solo Stealth'} Thieves’ Tools selects and orders named physical cards after Cancel leaves all zones intact`,
 async ({browser})=>{
  test.setTimeout(45000);
  const ownerContext=await browser.newContext({viewport:{width:1440,height:1100}});
  const peerContext=hosted?await browser.newContext({viewport:{width:1440,height:1100}}):null;
  const page=await ownerContext.newPage(),peer=await peerContext?.newPage(),players=peer?[page,peer]:[page],native=[];
  try{
   for(const window of players){
    window.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
    await window.goto('/');
    await window.waitForFunction(()=>window.ascGameChoice&&window.ascRoomTurn33618&&window.ascWorkbookParity33628?.ready);
    await window.evaluate(hosted=>{
     function seed(){
      const rows=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard];
      const tools=rows.find(card=>card.id==='H002-018');
      if(!tools)throw new Error('Missing the physical Thieves’ Tools copy.');
      g.lyraHand=[tools];g.lyraDiscard=[];
      const first=['H002-006','H002-015','H002-001','H002-002','H002-003','H002-004','H002-005','H002-007']
       .map(id=>rows.find(card=>card.id===id));
      g.lyraDeck=[...first,...rows.filter(card=>card!==tools&&!first.includes(card))];
      g.lyra.stealth=!hosted;
     }
     if(hosted){const fresh=init;init=function(){const result=fresh.apply(this,arguments);seed();return result}}
     init('Q003',hosted?['Lyra','Aldric']:['Lyra']);
     if(!hosted){lobbySetMultiplayerControls('local','','Lyra');seed();g.activeHero='Lyra'}
     lobbyClose();render();
    },hosted);
   }
   if(peer){
    const room='THIEVESTOOLS'+Date.now()+Math.floor(Math.random()*100000);
    await connect(page,room,'Lyra',true);
    await connect(peer,room,'Aldric',false);
    for(const window of players)await window.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
    await expect.poll(()=>page.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
    await page.evaluate(()=>partyStart32716());
    for(const window of players)await window.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&
     ascRoomTurn33618.state()?.phase==='Hero Phase');
    await page.evaluate(()=>ascRoomTurn33618.claim());
    await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
   }
   const card=page.locator('#lyraHand').getByRole('button',{name:/^Thieves' Tools · 1$/});
   await expect(card).toBeEnabled();
   const before=await read(page),count=hosted?3:4,inspected=before.deck.slice(0,count);
   const selected=inspected[1],top=inspected[2];
   const choose=page.getByRole('dialog',{name:"Thieves' Tools",exact:true});
   const order=page.getByRole('dialog',{name:"Thieves' Tools: Reorder your deck",exact:true});

   await card.click();
   await expect(choose.locator('.asc-game-choice-option')).toHaveCount(count);
   for(const [index,row] of inspected.entries())await expect(choose.locator('.asc-game-choice-option').nth(index)).toHaveAccessibleName(row.name);
   if(peer)await expect(peer.locator('dialog.asc-game-choice')).toHaveCount(0);
   await choose.getByRole('button',{name:selected.name,exact:true}).click();
   await expect(order.getByRole('button',{name:top.name,exact:true})).toBeVisible();
   await order.getByRole('button',{name:'Keep Card',exact:true}).click();
   await expect(order).toBeHidden();
   expect(await read(page)).toEqual(before);

   await card.click();
   await choose.getByRole('button',{name:selected.name,exact:true}).click();
   await order.getByRole('button',{name:top.name,exact:true}).click();
   if(count===4)await order.getByRole('button',{name:'Keep remaining order',exact:true}).click();
   await expect(order).toBeHidden();
   const tools=before.hand.find(row=>row.id==='H002-018');
   const expected={...before,actions:before.actions-1,
    deck:[top,...inspected.filter(row=>row!==top&&row!==selected),...before.deck.slice(count)],
    hand:[...before.hand.filter(row=>row!==tools),selected],discard:[...before.discard,tools],
    roomActions:peer?before.roomActions-1:null};
   for(const window of players)await expect.poll(()=>read(window)).toMatchObject(expected);
   expect(native).toEqual([]);
  }finally{
   await ownerContext.close();
   await peerContext?.close();
  }
 });
