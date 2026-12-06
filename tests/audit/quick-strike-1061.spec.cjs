'use strict';
const {test,expect}=require('@playwright/test');
async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascQuickStrike1061&&window.ascMechanics33621);
 page.on('dialog',dialog=>dialog.message().startsWith('Choose target:')?dialog.accept('1'):dialog.message().includes('Foggy Meadow')?dialog.accept():dialog.dismiss());
}
async function setBoard(page,{room=null,surcharge=false,group=false,entry=false,armor=null,charm=false,shield=null,shadowfang=false}={}){
 await page.evaluate(({room,surcharge,group,entry,armor,charm,shield,shadowfang})=>{
  const configure=()=>{
   g.equipped.Aldric={Weapon:shadowfang?'EQ042':'EQ002',Shield:shield,Armor:armor,Offhand:null,Accessory:charm?['EQ098']:[]};
   const source=g.tiles['0,0'];
   const tile=(id,name,edges,traits=[])=>({...structuredClone(source),id,name,edges,terrain:'Forest',type:'Outdoor',traits,
    visited:true,revealed:true,enc:false,firstVisitUsed:true,firstVisitTriggered:true,reveal:'None.',ongoing:'None.',special:'None.',enemies:[]});
   const enemy=(id,name,hp=1)=>({...encounterEnemy320(id),name,enemyId:id,hp,max:hp,armor:0,conditions:[]});
   g.tiles={'0,0':tile('L000','Iron Shortsword Start',{E:true},surcharge?['Difficult Terrain']:[]),
    '1,0':tile('L001','Iron Shortsword Crossing',{W:true,E:true}),
    '2,0':tile('L003','Iron Shortsword End',{W:true})};
   g.tiles['0,0'].enemies=[enemy('E001','First Raider')];
   if(shadowfang){
    g.tiles['1,0'].name='Shadowfang Crossing';
    g.tiles['1,0'].visited=false;
    g.tiles['2,0'].name='Shadowfang Exit';
   }else if(group)g.tiles['0,0'].enemies.push(enemy('E001','Second Raider'));
   if(entry)g.tiles['1,0'].enemies=[enemy('E011','Goblin Saboteur',7),enemy('E003','Goblin Spearman',7)];
   else if(!group&&!shadowfang)g.tiles['1,0'].enemies=[enemy('E001','Second Raider')];
   g.pool=[];
  };
  if(!room){init('Q003',['Aldric']);lobbyClose();g.activeHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=3;configure();render();return;}
  const initial=init;init=function(){const result=initial.apply(this,arguments);configure();return result};
  init('Q003',['Aldric']);lobbySetMultiplayerControls('remote',room,'Aldric');mpFreshNewGame32529=true;mpConnect();
 },{room,surcharge,group,entry,armor,charm,shield,shadowfang});
}
async function readyRoom(page){await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===mpRole));}
async function join(page,room,hero){await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpConnect()},{room,hero});await readyRoom(page);}
async function attack(page){const control=page.locator('#attack');await expect(control).toBeEnabled({timeout:10000});await control.click();}
const choice=(page,tileKey)=>page.locator(`[data-quick-strike="${tileKey}"]`);
const local=page=>page.evaluate(()=>({x:g.hero.x,actions:g.actions,round:g.round,origin:g.tiles['0,0'].enemies.map(e=>e.hp),crossing:g.tiles['1,0'].enemies.map(e=>e.hp)}));

test('EQ002 native solo Quick Strike only follows an unengaged defeat and pays Difficult Terrain once per turn',async({page})=>{
 await open(page);await setBoard(page,{group:true,surcharge:true});
 await page.evaluate(()=>{g.actions=4;render()});
 await attack(page);
 await expect.poll(()=>local(page)).toMatchObject({x:0,actions:3,origin:[1]});
 await expect(choice(page,'1,0')).toHaveCount(0);
 await attack(page);
 await expect(choice(page,'1,0')).toHaveText(/1 Action$/);
 await choice(page,'1,0').click();
 await expect.poll(()=>local(page)).toMatchObject({x:1,actions:1,origin:[]});
});

test('EQ002 native solo Quick Strike permits a zero-Action Move, suppresses Smoke Bomb and preserves Brace for Charge',async({page})=>{
 await open(page);await setBoard(page,{entry:true});
 await page.evaluate(()=>{g.actions=1;render()});
 await attack(page);
 await expect(choice(page,'1,0')).toHaveText(/0 Actions$/);
 await expect.poll(()=>local(page)).toMatchObject({x:0,actions:0,round:3,origin:[]});
 await page.evaluate(()=>{
  const decide=ascQuickStrike1061.decide;
  ascQuickStrike1061.decide=function(game,...args){
   const result=decide(game,...args),tile=game.tiles['1,0'],spear=tile.enemies.find(enemy=>enemy.enemyId==='E003');
   window.quickStrikeArrival={x:game.hero.x,es:tile.enemies.map(enemy=>enemy.enemyId),armor:spear&&ascEnemyWorld1074.buffs(game,ascEnemyWorld1074.uid(game,spear),'armor')};
   return result;
  };
 });
 await choice(page,'1,0').click();
 await expect.poll(()=>page.evaluate(()=>window.quickStrikeArrival)).toEqual({x:1,es:['E011','E003'],armor:1});
});

test('EQ002 native solo may decline and a second same-turn defeat after a successful Quick Strike never offers another Move',async({page})=>{
 await open(page);await setBoard(page);
 await attack(page);await choice(page,'1,0').click();
 await expect.poll(()=>local(page)).toMatchObject({x:1,actions:2,round:3});
 await attack(page);
 await expect.poll(()=>local(page)).toMatchObject({x:1,actions:1,round:3,crossing:[]});
 await expect(choice(page,'2,0')).toHaveCount(0);
 await setBoard(page);
 await attack(page);await choice(page,'decline').click();
 await expect.poll(()=>local(page)).toMatchObject({x:0,actions:2,round:3,origin:[]});
 await expect(choice(page,'1,0')).toHaveCount(0);
});

test('EQ002 two native room clients observe the paid last-Action defeat and persistent free Move, with no duplicate on replay',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),pages=[owner,peer],frames=[];
 const room=`QS1061-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
 const state=page=>page.evaluate(()=>({x:g.hero.x,owner:ascRoomTurn33618.state()?.turnHero,ap:ascRoomTurn33618.state()?.actions.Aldric,
  offer:g.statusActivation33627?.quickStrike1061?.enemyId??null,used:g.statusActivation33627?.quickStrike1061?.used??false,round:g.round}));
 try{
  for(const [index,page] of pages.entries())page.on('websocket',socket=>{
   for(const name of ['framesent','framereceived'])socket.on(name,frame=>{
    const message=JSON.parse(String(frame.payload));
    if(/^(MECHANICS|COMBAT|TURN)_/.test(message.type))frames.push({index,name,type:message.type,data:message.data});
   });
  });
  await Promise.all(pages.map(open));
  await setBoard(owner,{room,group:true});await readyRoom(owner);await join(peer,room,'Lyra');
  for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  let lastClaim=0;
  await expect.poll(async()=>{
   const claim=Date.now()-lastClaim>=1500;if(claim)lastClaim=Date.now();
   return owner.evaluate(claim=>{const turn=ascRoomTurn33618.state();if(claim&&!turn?.turnHero&&!turn?.passed.Aldric)ascRoomTurn33618.claim();return turn?.turnHero;},claim);
  },{timeout:45000}).toBe('Aldric');
  for(const page of pages)await expect.poll(()=>state(page),{timeout:12000}).toMatchObject({x:0,owner:'Aldric',ap:3,offer:null});
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-1,{reason:'audit-spent-previous-action'}));
  for(const page of pages)await expect.poll(()=>state(page),{timeout:12000}).toMatchObject({owner:'Aldric',ap:2});
  await attack(owner);
  await expect.poll(()=>owner.evaluate(()=>[g.tiles['0,0'].enemies.length,ascRoomTurn33618.state()?.actions.Aldric]),{timeout:15000}).toEqual([1,1]);
  await expect(choice(owner,'1,0')).toHaveCount(0);
  await attack(owner);
  await expect(choice(owner,'1,0')).toHaveText(/0 Actions$/,{timeout:15000});
  const roomBefore=await state(owner);
  expect(roomBefore).toMatchObject({owner:'Aldric',ap:0,used:false});expect(roomBefore.offer).toBeTruthy();
  await expect.poll(()=>state(peer),{timeout:12000}).toEqual(roomBefore);
  await expect(choice(peer,'1,0')).toHaveCount(0);
  await open(owner);await join(owner,room,'Aldric');
  await owner.waitForFunction(()=>!!ascRoomTurn33618.state());
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await expect(choice(owner,'1,0')).toHaveText(/0 Actions$/,{timeout:15000});
  await expect.poll(()=>state(owner),{timeout:12000}).toEqual(roomBefore);
  await choice(owner,'1,0').click();
  for(const page of pages)await expect.poll(()=>state(page),{timeout:12000}).toMatchObject({x:1,ap:0,used:true});
  const sent=frames.find(frame=>frame.index===0&&frame.name==='framesent'&&frame.type==='MECHANICS_COMMAND'&&frame.data.op==='QUICK_STRIKE_1061');
  expect(sent).toBeDefined();
  await owner.evaluate(payload=>mpSend('MECHANICS_COMMAND',payload),sent.data);
  await expect.poll(()=>frames.filter(frame=>frame.index===0&&frame.name==='framereceived'&&frame.data.id===sent.data.id).length).toBe(2);
  await expect.poll(()=>state(peer)).toMatchObject({x:1,ap:0,used:true});
 }finally{
  await info.attach('room-quick-strike-trace',{body:JSON.stringify({frames,states:await Promise.all(pages.map(page=>state(page).catch(error=>String(error))))}),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});

test('EQ002 native Quick Strike into Foggy Meadow keeps the printed Hidden or Armor choice',async({page})=>{
 await open(page);await setBoard(page,{group:true});
 await page.evaluate(()=>{g.tiles['1,0'].id='L043';g.tiles['1,0'].name='Foggy Meadow';render()});
 await attack(page);await attack(page);
 await expect(choice(page,'1,0')).toHaveText(/Foggy Meadow/);
 await choice(page,'1,0').click();
 await expect.poll(()=>page.evaluate(()=>({x:g.hero.x,actions:g.actions,hidden:ascStatusRules33627.has(g,'Hidden'),armor:Number(g.locationArmorBuff||0)})))
  .toEqual({x:1,actions:1,hidden:true,armor:0});
});

test('EQ002 native stacked Heavy Armor allows one remaining ordinary Move and blocks a third after a separate defeat',async({page})=>{
 await open(page);
 for(const armor of ['EQ091','EQ092']){
  await setBoard(page,{armor});
  await page.evaluate(()=>{
   const gate=g.tiles['0,0'];gate.enemies=[];
   g.actions=4;render();
  });
  await page.locator('.tile[data-key="1,0"] .tname').click();
  await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,ascStatusRules33627.moveActionsUsed(g,'Aldric')])).toEqual([1,3,1]);
  await attack(page);
  await expect(choice(page,'2,0')).toHaveText(/0 Actions$/);
  await choice(page,'2,0').click();
  await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,ascStatusRules33627.moveActionsUsed(g,'Aldric')])).toEqual([2,2,2]);
  await page.locator('.tile[data-key="1,0"] .tname').click();
  await expect(page.locator('#log')).toContainText(/Heavy Armor allows at most two/);
  await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,ascStatusRules33627.moveActionsUsed(g,'Aldric')])).toEqual([2,2,2]);
 }

 await setBoard(page,{armor:'EQ091'});
 await page.evaluate(()=>{
  const origin=g.tiles['0,0'],next=g.tiles['1,0'];g.tiles['2,0'].enemies=[...origin.enemies];origin.enemies=[];next.enemies=[];
  g.actions=4;render();
 });
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.locator('.tile[data-key="2,0"] .tname').click();
 await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,ascStatusRules33627.moveActionsUsed(g,'Aldric')])).toEqual([2,2,2]);
 await attack(page);
 await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,g.tiles['2,0'].enemies.length])).toEqual([2,1,0]);
 await expect(choice(page,'1,0')).toHaveCount(0);
});

test('EQ002 Quick Strike spends the Tower Shield first-Move surcharge in the native room',async({browser})=>{
 test.setTimeout(105000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room=`QS1061-BULKY-${Date.now()}`;
 const packets=[];
 let quickId;
 const read=page=>page.evaluate(()=>({
   x:g.hero.x,round:g.round,armor:g.equipped.Aldric.Armor,shield:g.equipped.Aldric.Shield,
   actions:ascRoomTurn33618.state()?.actions.Aldric,turn:ascRoomTurn33618.state()?.turnHero
 }));
 try{
  owner.on('websocket',socket=>{
   socket.on('framesent',frame=>{
    const message=JSON.parse(String(frame.payload));
    if(message.type==='MECHANICS_COMMAND'&&message.data?.op==='QUICK_STRIKE_1061')quickId=message.data.id;
   });
   socket.on('framereceived',frame=>{
    const message=JSON.parse(String(frame.payload));
    if(quickId&&message.type==='MECHANICS_COMMAND_ACK'&&message.data?.id===quickId)packets.push(message.data);
   });
  });
  await Promise.all([open(owner),open(peer)]);
  await setBoard(owner,{room,group:true,armor:'EQ091',shield:'EQ079'});
  await readyRoom(owner);await join(peer,room,'Lyra');
  for(const page of [owner,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of [owner,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  let nextClaim=0;
  await expect.poll(async()=>{
   const claim=Date.now()>=nextClaim;
   if(claim)nextClaim=Date.now()+1500;
   return owner.evaluate(claim=>{const turn=ascRoomTurn33618.state();if(claim&&!turn?.turnHero&&!turn?.passed.Aldric)ascRoomTurn33618.claim();return turn?.turnHero;},claim);
  },{timeout:45000}).toBe('Aldric');
  for(const page of [owner,peer])await expect.poll(()=>read(page),{timeout:15000}).toMatchObject({x:0,actions:3,turn:'Aldric',armor:'EQ091',shield:'EQ079'});
  await attack(owner);
  await expect.poll(()=>read(owner),{timeout:15000}).toMatchObject({x:0,actions:2});
  await attack(owner);
  await expect(choice(owner,'1,0')).toHaveText(/1 Action$/);
  await expect.poll(()=>read(owner),{timeout:15000}).toMatchObject({x:0,actions:1});
  await choice(owner,'1,0').click();
  await expect.poll(()=>packets.length,{timeout:15000}).toBe(1);
  expect(packets[0].result.cost).toBe(1);
  for(const page of [owner,peer])await expect.poll(()=>read(page),{timeout:15000}).toMatchObject({x:1,armor:'EQ091',shield:'EQ079'});
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});


const fadeChoice=(page,tileKey)=>page.locator(`[data-fade-away="${tileKey}"]`);
const fadeArrival=page=>page.evaluate(()=>{
 const arrival=ascFirstVisit1061.rows(g).L001;
 return {stage:arrival?.stage,declined:arrival?.declined??false,location:arrival?.key};
});
async function declineTrailsideBearings(page){
 const arrival=page.locator('#firstVisitDialog1061[data-first-visit-feature1061="L001"]');
 await expect(arrival.getByRole('heading',{name:'Trailside Bearings',exact:true})).toBeVisible();
 const cardZones=()=>page.evaluate(()=>[g.heroDeck,g.heroHand,g.heroDiscard].map(zone=>zone.map(card=>card.uid)));
 const before=await cardZones();
 await expect.poll(()=>fadeArrival(page)).toEqual({stage:'ready',declined:false,location:'1,0'});
 await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
 await expect(arrival).toBeHidden();
 await expect.poll(()=>fadeArrival(page)).toEqual({stage:'used',declined:true,location:'1,0'});
 await expect.poll(cardZones).toEqual(before);
}

const fadeState=page=>page.evaluate(()=>({
 x:g.hero.x,actions:g.actions,visited:g.tiles['1,0'].visited,round:g.round,
 offer:g.enemyRules1074?.shadowfangFadeAway1061?.Aldric?.steps??null,
 enemy:g.tiles['0,0'].enemies.length,owner:window.ascRoomTurn33618?.state()?.turnHero??null
}));
test('EQ042 native solo Shadowfang offers named destinations and Finish after a genuine Basic hit',async({page})=>{
 const dialogs=[];
 page.on('dialog',dialog=>dialogs.push(dialog.message()));
 await open(page);await setBoard(page,{shadowfang:true});
 await attack(page);
 await expect(fadeChoice(page,'1,0')).toHaveText('Fade Away → Shadowfang Crossing · 0 Actions');
 await expect(fadeChoice(page,'2,0')).toHaveCount(0);
 await expect.poll(()=>fadeState(page)).toMatchObject({x:0,actions:2,enemy:0,offer:0,visited:false});
 await fadeChoice(page,'1,0').click();
 await declineTrailsideBearings(page);
 await expect(fadeChoice(page,'2,0')).toHaveText('Fade Away → Shadowfang Exit · 0 Actions');
 await expect.poll(()=>fadeState(page)).toMatchObject({x:1,actions:2,offer:1,visited:true});
 await expect(page.getByRole('button',{name:'Finish Fade Away',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Finish Fade Away',exact:true}).click();
 await expect.poll(()=>fadeState(page)).toMatchObject({x:1,actions:2,offer:null});
 await expect(fadeChoice(page,'2,0')).toHaveCount(0);
 expect(dialogs).toEqual([]);
});

test('EQ042 native room Shadowfang preserves a last-Action hit and settles two named Moves once',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const pages=[owner,peer],dialogs=[],frames=[];
 const room=`FADE1061-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
 try{
  for(const [index,page] of pages.entries()){
   page.on('dialog',dialog=>dialogs.push({index,message:dialog.message()}));
   page.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,frame=>{
     const packet=JSON.parse(String(frame.payload));
     if(packet.data?.op==='SHADOWFANG_FADE_AWAY_1061'||/^MECHANICS_COMMAND_/.test(packet.type))
      frames.push({index,direction,type:packet.type,data:packet.data});
    });
   });
  }
  await Promise.all(pages.map(open));
  await setBoard(owner,{room,shadowfang:true});await readyRoom(owner);await join(peer,room,'Lyra');
  for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  let lastClaim=0;
  await expect.poll(async()=>{
   const claim=Date.now()-lastClaim>=1500;if(claim)lastClaim=Date.now();
   return owner.evaluate(claim=>{const turn=ascRoomTurn33618.state();if(claim&&!turn?.turnHero&&!turn?.passed.Aldric)ascRoomTurn33618.claim();return turn?.turnHero;},claim);
  },{timeout:45000}).toBe('Aldric');
  await expect.poll(()=>fadeState(owner)).toMatchObject({owner:'Aldric',actions:3,offer:null});
  await owner.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'audit-spent-previous-actions'}));
  for(const page of pages)await expect.poll(()=>fadeState(page)).toMatchObject({owner:'Aldric',actions:1});
  await attack(owner);
  await expect(fadeChoice(owner,'1,0')).toHaveText('Fade Away → Shadowfang Crossing · 0 Actions');
  for(const page of pages)await expect.poll(()=>fadeState(page)).toMatchObject({owner:'Aldric',x:0,actions:0,enemy:0,offer:0});
  await expect(fadeChoice(peer,'1,0')).toHaveCount(0);
  await fadeChoice(owner,'1,0').click();
  await declineTrailsideBearings(owner);
  await expect.poll(()=>fadeArrival(peer)).toEqual({stage:'used',declined:true,location:'1,0'});
  await expect(fadeChoice(owner,'2,0')).toHaveText('Fade Away → Shadowfang Exit · 0 Actions');
  for(const page of pages)await expect.poll(()=>fadeState(page)).toMatchObject({x:1,actions:0,offer:1,visited:true});
  await fadeChoice(owner,'2,0').click();
  for(const page of pages)await expect.poll(()=>fadeState(page)).toMatchObject({x:2,actions:0,offer:null});
  const moves=frames.filter(frame=>frame.index===0&&frame.direction==='framesent'&&frame.data.op==='SHADOWFANG_FADE_AWAY_1061');
  expect(moves.map(frame=>[frame.data.step,frame.data.tileKey])).toEqual([[0,'1,0'],[1,'2,0']]);
  for(const move of moves){
   await expect.poll(()=>frames.some(frame=>frame.type==='MECHANICS_COMMAND_ACK'&&frame.data.id===move.data.id)).toBe(true);
  }
  await owner.evaluate(packet=>mpSend('MECHANICS_COMMAND',packet),moves[1].data);
  await expect.poll(()=>frames.filter(frame=>/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(frame.type)&&frame.data.id===moves[1].data.id).length).toBe(2);
  expect((await fadeState(peer)).x).toBe(2);
  expect(dialogs).toEqual([]);
 }finally{
  await info.attach('room-shadowfang-fade-away',{body:JSON.stringify({dialogs,frames,states:await Promise.all(pages.map(page=>fadeState(page).catch(error=>String(error))))}),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});

for(const activated of [false,true])test(`EQ042 native Strike from Darkness ${activated?'respects a current Round activation':'adds the lethal +2 and offers Fade Away'}`,async({page})=>{
 const dialogs=[];
 page.on('dialog',dialog=>dialogs.push(dialog.message()));
 await open(page);await setBoard(page,{shadowfang:true});
 await page.evaluate(activated=>{
  const enemy=g.tiles['0,0'].enemies[0];
  enemy.hp=enemy.max=Number(activeAttackValue())+1;
  if(activated){
   ascEnemyWorld1074.activationStart(g,enemy);
   ascEnemyWorld1074.activationEnd(g,enemy);
  }
  render();
 },activated);
 await attack(page);
 const snapshot=()=>page.evaluate(()=>({
  hp:g.tiles['0,0'].enemies[0]?.hp??0,
  paid:g.actions,
  bonus:(g.adventureLog||[]).filter(line=>String(line).includes('Shadowfang — Strike from Darkness')).length
 }));
 await expect.poll(snapshot).toEqual({hp:activated?1:0,paid:2,bonus:Number(!activated)});
 if(activated){
  await expect(fadeChoice(page,'1,0')).toHaveCount(0);
 }else{
  await expect(fadeChoice(page,'1,0')).toHaveText('Fade Away → Shadowfang Crossing · 0 Actions');
  await page.getByRole('button',{name:'Finish Fade Away',exact:true}).click();
  await expect.poll(()=>fadeState(page)).toMatchObject({x:0,actions:2,offer:null});
 }
 expect(dialogs).toEqual([]);
});
