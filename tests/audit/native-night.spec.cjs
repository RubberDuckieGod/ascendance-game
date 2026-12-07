const {test,expect}=require('@playwright/test');
const {cardTargetDialog,targetButtons,chooseTwinBladesPattern,finishTwinBlades}=require('./legacy-hand-choices.cjs');

async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascActionGuard33621);
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===mpRole));
}
async function roomState(page,hero='Aldric'){
 return page.evaluate(hero=>{
  const turn=ascRoomTurn33618.state();
  return {localActions:heroActionCount(hero),actions:turn?.actions[hero],start:turn?.startSeqByHero[hero],owner:turn?.turnHero,
   pending:turn?.pendingByHero[hero]===true,hand:(hero==='Lyra'?g.lyraHand:g.heroHand).length,enemyHp:g.tiles['0,0'].enemies.map(en=>en.hp),
   activeExtra:g.extraTurns33621?.active?.[hero]||null,
   used:Object.keys(g.extraTurns33621?.used||{}).filter(key=>key.startsWith(hero+':')||key.startsWith('LT150:')).sort()};
 },hero);
}
async function expectBoth(pages,state,hero='Aldric',timeout=5000){
 for(const page of pages)await expect.poll(()=>roomState(page,hero),{timeout}).toMatchObject(state);
}
async function setup(browser,{weapon='EQ044',targets,armor=0,beganHidden=false,orb=false,priorEncounter=false,supplies=0,startHp=null,archerApproach=false,twinBlades=false,lyraCard=null,separateAldric=false}){
 const contexts=[await browser.newContext(),await browser.newContext()],pages=await Promise.all(contexts.map(c=>c.newPage()));
 const hero=twinBlades||lyraCard?'Lyra':'Aldric';
 const [owner,peer]=pages,code=`NATIVE-NIGHT${Date.now()}-${Math.random().toString(36).slice(2,7)}`,errors=[],frames=[];
 const close=()=>Promise.race([Promise.allSettled(contexts.map(c=>c.close())),new Promise(resolve=>setTimeout(resolve,1000))]);
 try{
  for(const [client,page] of pages.entries()){
   page.on('websocket',ws=>{
    for(const [event,dir] of [['framesent','sent'],['framereceived','received']])ws.on(event,frame=>{
     const message=JSON.parse(String(frame.payload));
     if(/^(MECHANICS|COMBAT|TURN|HERO)_/.test(message.type))frames.push({client,dir,...message});
     if(message.type==='ROOM_STATE'&&message.data?.game)frames.push({client,dir,type:message.type,hasExtraLedger:Object.hasOwn(message.data.game,'extraTurns33621'),statusActivation:message.data.game.statusActivation33627});
    });
   });
   page.on('dialog',dialog=>dialog.message().startsWith('Choose target:')?dialog.accept('1'):dialog.dismiss());
   page.on('pageerror',error=>errors.push(error.message));
   await open(page);
  }
  await owner.evaluate(({code,weapon,targets,armor,beganHidden,orb,priorEncounter,supplies,startHp,archerApproach,twinBlades,lyraCard,hero,separateAldric})=>{
   const initGame=init;
   init=function(){
    const out=initGame.apply(this,arguments);
    if(weapon==='EQ010'){
     const stock=g.equipmentDecks.Rare.indexOf(weapon);
     if(stock<0)throw Error("Expected the finite Duelist's Rapier in Rare stock.");
     g.equipmentDecks.Rare.splice(stock,1);
     addInventoryItem(hero,weapon,'equipment');
     equipInventoryItem(hero,'equipment:'+weapon);
     unequipItem(hero,'Shield');
     if(g.equipped[hero].Weapon!==weapon)throw Error("The carried Duelist's Rapier did not equip.");
     if(!g.heroHand.some(card=>card.id==='H001-002')){
      const index=g.heroDeck.findIndex(card=>card.id==='H001-002');
      if(index<0)throw Error('Expected the printed Longsword Strike.');
      g.heroHand.push(g.heroDeck.splice(index,1)[0]);
     }
    }else g.equipped[hero]={Weapon:weapon,Armor:null,Shield:null,Offhand:null,Accessory:[]};
    if(twinBlades||lyraCard){
     const id=lyraCard||'H002-004',card=LYRA_CARDS.find(item=>item.id===id);
     g.lyraHand=[{...structuredClone(card),uid:twinBlades?'equipment-proof-twin-blades':'equipment-proof-lyra-card'},...g.lyraHand.filter(item=>item.id!==id).slice(0,4)];
    }
    if(startHp!==null)g.hp=startHp==='half'?Math.floor(heroMaxHp('Aldric')/2):startHp;
    if(archerApproach){
     const tile=(id,name,edges)=>({...structuredClone(g.tiles['0,0']),id,name,edges,terrain:'Forest',type:'Outdoor',traits:[],
      visited:true,revealed:true,enc:false,firstVisitUsed:true,firstVisitTriggered:true,reveal:'None.',ongoing:'None.',
      special:'None.',searchCount:0,searchLimit:2,enemies:[]});
     g.tiles={'0,0':tile('L001','Deadly Aim Clearing',{E:true}),'1,0':tile('L003','Deadly Aim Approach',{W:true})};
     const actor=hero==='Lyra'?g.lyra:g.hero;actor.x=1;actor.y=0;
    }
    if(beganHidden)(g.conditions??=[]).push('Hidden');
    if(orb)addInventoryItem('Aldric','LT150');
    if(supplies)addInventoryItem('Aldric','LT029','loot',supplies);
    if(priorEncounter){
     const mechanics=ascMechanicsRules33621,state=mechanics.state(g);
     state.encounterSerial=1;
     g.extraTurns33621={used:{['Aldric:EQ044:'+mechanics.encounter(g)]:true},active:{}};
     state.encounterSerial=2;
    }
    g.tiles['0,0'].enemies=targets.map(hp=>Object.assign(encounterEnemy320('E001'),{hp,max:hp,armor}));
    if(separateAldric){
     g.tiles['1,0']={...structuredClone(g.tiles['0,0']),id:'L004',name:'Separate location',edges:{W:true},enemies:[]};
     g.tiles['0,0'].edges={E:true};
     g.hero.x=1;
    }
    return out;
   };
   init('Q003',[hero]);lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=true;mpConnect();
  },{code,weapon,targets,armor,beganHidden,orb,priorEncounter,supplies,startHp,archerApproach,twinBlades,lyraCard,hero,separateAldric});
  await owner.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===mpRole));
  await join(peer,code,hero==='Lyra'?'Aldric':'Lyra');
  for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
  let lastClaim=0;
  await expect.poll(async()=>{
   const claim=Date.now()-lastClaim>=1500;
   if(claim)lastClaim=Date.now();
   return owner.evaluate(({hero,claim})=>{
    const turn=ascRoomTurn33618.state();
    if(claim&&turn?.phase==='Hero Phase'&&!turn.turnHero&&!turn.passed[hero])ascRoomTurn33618.claim();
    return turn?.turnHero;
   },{hero,claim});
  },{timeout:60000}).toBe(hero);
  await expectBoth(pages,{owner:hero,start:1,actions:3,localActions:3,enemyHp:targets},hero);
  for(const page of pages)await expect(page.locator('#reactionOverlay')).toBeHidden();
  return {owner,peer,pages,code,frames,errors,close,hero};
 }catch(error){
  const state=await Promise.all(pages.map(page=>roomState(page,hero).catch(failure=>String(failure))));
  const turns=frames.filter(frame=>['TURN_COMMAND_ACK','TURN_COMMAND_REJECTED'].includes(frame.type)).slice(-5).map(frame=>frame.data);
  console.log('Room setup evidence',JSON.stringify({errors,state,turns}));
  await close();throw error;
 }
}
async function attach(room,info){
 await info.attach('room-combat-trace',{body:JSON.stringify({errors:room.errors,frames:room.frames,states:await Promise.all(room.pages.map(page=>roomState(page,room.hero).catch(error=>String(error))))},null,2),contentType:'application/json'});
 await room.close();
}
async function basicAttack(owner){
 const attack=owner.locator('#attack');
 await expect(attack).toBeEnabled();
 await attack.click();
}
async function expectNightPayment(room,since,before,start){
 await expect.poll(()=>room.frames.slice(since).some(frame=>frame.client===0&&frame.type==='COMBAT_COMMAND_ACK'&&frame.data.applied?.length)).toBe(true);
 const frames=room.frames.slice(since).filter(frame=>frame.client===0);
 const payments=frames.filter(frame=>frame.type==='TURN_COMMAND'&&frame.dir==='sent'&&frame.data.op==='ADJUST_ACTIONS');
 expect(payments).toHaveLength(1);
 const [payment]=payments;
 expect(payment.data).toMatchObject({reason:'nights-whisper-basic-attack',delta:-1,combatPending33621:true});
 const attack=frames.find(frame=>frame.type==='COMBAT_COMMAND'&&frame.dir==='sent'&&frame.data.weaponAttack33621?.enemyId);
 expect(attack).toBeDefined();
 expect(frames.indexOf(payment)).toBeLessThan(frames.indexOf(attack));
 const paymentAck=frames.find(frame=>frame.type==='TURN_COMMAND_ACK'&&frame.data.id===payment.data.id);
 expect(paymentAck?.data.turn).toMatchObject({turnHero:'Aldric',startSeqByHero:{Aldric:start},actions:{Aldric:before-1},pendingByHero:{Aldric:true},passed:{Aldric:false}});
 expect(frames.some(frame=>frame.type==='COMBAT_COMMAND_ACK'&&frame.data.id===attack.data.id)).toBe(true);
}

test('actual game clients: Night’s Whisper pays once and starts one full extra turn after a lethal Basic Attack',async({browser},info)=>{
 test.setTimeout(60000);
 const room=await setup(browser,{targets:[1,1],supplies:2});
 try{
  const {owner,peer,pages,frames}=room,hand=(await roomState(owner)).hand;
  const scope=await owner.evaluate(()=>ascMechanicsRules33621.encounter(g));
  const used=['Aldric:EQ044:'+scope];
  const first=frames.length;
  await basicAttack(owner);
  await expectBoth(pages,{owner:'Aldric',start:2,actions:3,localActions:3,pending:false,hand:hand+2,enemyHp:[1],activeExtra:'EQ044',used});
  await expectNightPayment(room,first,3,1);
  const second=frames.length;
  await basicAttack(owner);
  const afterSecond={owner:'Aldric',start:2,actions:2,localActions:2,pending:false,hand:hand+2,enemyHp:[],activeExtra:'EQ044',used};
  await expectBoth(pages,afterSecond);
  await expectNightPayment(room,second,3,2);
  const secondFrames=()=>frames.slice(second);
  const paid=secondFrames().find(frame=>frame.client===0&&frame.dir==='received'&&frame.type==='TURN_COMMAND_ACK'&&frame.data.turn?.pendingByHero?.Aldric===true&&frame.data.turn?.actions?.Aldric===2);
  expect(paid).toBeDefined();
  for(const client of [0,1])await expect.poll(()=>secondFrames().some(frame=>frame.client===client&&frame.dir==='received'&&frame.type==='TURN_STATE'&&frame.data.reason==='paid-combat-settled'&&frame.data.seq>paid.data.turn.seq&&frame.data.pendingByHero?.Aldric===false&&frame.data.turnHero==='Aldric'&&frame.data.startSeqByHero?.Aldric===2&&frame.data.actions?.Aldric===2)).toBe(true);
  await open(peer);
  await join(peer,room.code,'Lyra');
  await expectBoth(pages,afterSecond);
  for(const actions of [1,0]){
   const receipt=await owner.evaluate(()=>useConsumable('Aldric','loot:LT029'));
   expect(receipt).toMatchObject({cost:1,itemId:'LT029',cardsDrawn:1});
   await expectBoth(pages,{...afterSecond,actions,localActions:actions,hand:hand+4-actions,
    owner:actions?'Aldric':null,activeExtra:actions?'EQ044':null});
  }
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('actual game clients: a lethal Night’s Whisper Basic Attack with the last Action settles before the next activation',async({browser},info)=>{
 test.setTimeout(60000);
 const room=await setup(browser,{targets:[15],priorEncounter:true});
 try{
  const {owner,pages,frames}=room,{hand,used}=await roomState(owner);
  const currentUse='Aldric:EQ044:'+await owner.evaluate(()=>ascMechanicsRules33621.encounter(g));
  expect(used).toHaveLength(1);
  expect(used).not.toContain(currentUse);
  for(const [actions,enemyHp] of [[2,[7]],[1,[1]]]){
   await basicAttack(owner);
   await expectBoth(pages,{owner:'Aldric',start:1,actions,localActions:actions,pending:false,hand,enemyHp,activeExtra:null,used});
  }
  const last=frames.length;
  await basicAttack(owner);
  await expectBoth(pages,{owner:'Aldric',start:2,actions:3,localActions:3,pending:false,hand:hand+2,enemyHp:[],activeExtra:'EQ044',used:[...used,currentUse].sort()});
  await expectNightPayment(room,last,1,1);
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('actual game clients: ordinary lethal Basic Attack and Orb of Ages keep their own Action payments',async({browser},info)=>{
 test.setTimeout(60000);
 const room=await setup(browser,{weapon:'EQ003',targets:[1],orb:true});
 try{
  const {owner,pages,frames}=room,hand=(await roomState(owner)).hand;
  await basicAttack(owner);
  await expectBoth(pages,{owner:'Aldric',start:1,actions:2,localActions:2,hand,enemyHp:[],activeExtra:null,used:[]});
  const beforeRestore=frames.length;
  await owner.evaluate(()=>mpSend('REQUEST_STATE',{}));
  await expect.poll(()=>frames.slice(beforeRestore).find(frame=>frame.client===0&&frame.type==='ROOM_STATE')?.hasExtraLedger).toBe(false);
  const orb=owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true});
  await expect(orb).toBeEnabled();
  await orb.click();
  await expectBoth(pages,{owner:'Aldric',start:2,actions:3,localActions:3,hand:hand+2,enemyHp:[],activeExtra:'LT150',used:[expect.stringMatching(/^LT150:/)]});
  await expect(orb).toHaveCount(0);
  const {used}=await roomState(owner);
  expect(await owner.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  await expectBoth(pages,{owner:null,start:2,actions:3,localActions:3,hand:hand+2,activeExtra:null,used});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

for(const beganHidden of [false,true])test(`EQ118 room Opening Cut checks an armored Enemy on a turn begun ${beganHidden?'Hidden':'visible'}`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ118',targets:[20],armor:3,beganHidden});
 try{
  const {owner,pages,frames}=room;
  await expect.poll(()=>owner.evaluate(()=>!!g.statusActivation33627?.openingCutReady1061)).toBe(beganHidden);
  const firstAttack=frames.length;
  await basicAttack(owner);
  const afterFirst=beganHidden?15:18;
  await expectBoth(pages,{actions:2,enemyHp:[afterFirst]});
  const receipt=await owner.evaluate(()=>new Promise(resolve=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(message.type==='ROOM_STATE'){
     mpHandleMessage=receive;
     resolve(message.data.game.statusActivation33627);
    }
    return receive.apply(this,arguments);
   };
   mpSend('REQUEST_STATE',{});
  }));
  expect(receipt.start).toBeTruthy();
  expect(receipt.openingCutReady1061).toBeUndefined();

  // Apply Hidden again through the normal Hero status synchronization during the same activation.
  await owner.evaluate(()=>{addHeroCondition('Aldric','Hidden');ascHeroLedger33621.flush('equipment-audit-hidden');});
  for(const page of pages)await expect.poll(()=>page.evaluate(()=>heroHasCondition('Aldric','Hidden'))).toBe(true);
  await basicAttack(owner);
  await expectBoth(pages,{actions:1,enemyHp:[afterFirst-2]});
  const attacks=frames.slice(firstAttack).filter(frame=>frame.type==='COMBAT_COMMAND'&&frame.dir==='sent'&&frame.data.enemyEvents1074?.some(event=>event.attack?.isAttack));
  expect(attacks).toHaveLength(2);
  for(const attack of attacks)await expect.poll(()=>frames.find(frame=>frame.data?.id===attack.data.id&&/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(frame.type))?.type).toBe('COMBAT_COMMAND_ACK');
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('CR052 credits three real Goblin defeats once in the room campaign',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ001',targets:[1,1,1]});
 try{
  for(const remaining of [[1,1],[1],[]]){
   await basicAttack(room.owner);
   await expectBoth(room.pages,{enemyHp:remaining});
  }
  for(const page of room.pages){
   const progress=await page.evaluate(()=>new Promise(resolve=>{
    const receive=mpHandleMessage;
    mpHandleMessage=function(message){
     if(message.type==='ROOM_STATE'){
      mpHandleMessage=receive;
      const {goblinDefeatCount,defeatedEnemyNames}=message.data.game.campaign;
      resolve({goblinDefeatCount,defeatedEnemyNames});
     }
     return receive.apply(this,arguments);
    };
    mpSend('REQUEST_STATE',{});
   }));
   expect(progress).toEqual({goblinDefeatCount:3,defeatedEnemyNames:['Goblin Raider']});
  }
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ118 Fade grants only the wearer Hidden after an isolated room Enemy defeat',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ118',targets:[1,1]});
 try{
  const {owner,pages,frames}=room;
  const firstAttack=frames.length;
  await basicAttack(owner);
  await expectBoth(pages,{actions:2,enemyHp:[1]});
  for(const page of pages)expect(await page.evaluate(()=>heroHasCondition('Aldric','Hidden'))).toBe(false);
  await basicAttack(owner);
  await expectBoth(pages,{actions:1,enemyHp:[]});
  for(const page of pages)await expect.poll(()=>page.evaluate(()=>({
   wearer:heroHasCondition('Aldric','Hidden'),ally:heroHasCondition('Lyra','Hidden'),
  }))).toEqual({wearer:true,ally:false});
  const attacks=frames.slice(firstAttack).filter(frame=>frame.type==='COMBAT_COMMAND'&&frame.dir==='sent'&&frame.data.enemyEvents1074?.some(event=>event.attack?.isAttack));
  expect(attacks).toHaveLength(2);
  for(const attack of attacks)await expect.poll(()=>frames.find(frame=>frame.data?.id===attack.data.id&&/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(frame.type))?.type).toBe('COMBAT_COMMAND_ACK');
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ046 room Deadly Aim resets on the same-Round extra turn after a paid Move',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ046',targets:[30],armor:2,orb:true,archerApproach:true});
 try{
  const {owner,pages,frames}=room,round=await owner.evaluate(()=>g.round);
  await expect.poll(()=>owner.evaluate(()=>heroPos('Aldric').x)).toBe(1);
  await owner.locator('#board .tile[data-key="0,0"] .tname').click();
  await expectBoth(pages,{start:1,actions:2,enemyHp:[30]});
  for(const page of pages)await expect.poll(()=>page.evaluate(()=>heroPos('Aldric').x)).toBe(0);
  const afterMove=frames.length;
  await owner.evaluate(()=>mpSend('REQUEST_STATE',{}));
  await expect.poll(()=>frames.slice(afterMove).find(frame=>frame.client===0&&frame.type==='ROOM_STATE')?.statusActivation?.voluntaryMove1061).toBe(true);
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[28]});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[28]});
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[25]});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ130 room Desperate Swing grants +1 only on the first Attack at half Health each activation',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ130',targets:[30],armor:2,orb:true,startHp:'half'});
 try{
  const {owner,pages,frames}=room,round=await owner.evaluate(()=>g.round);
  const health=await owner.evaluate(()=>({hp:g.hp,maximum:heroMaxHp('Aldric'),sharedMax:ascStatusRules33627.maxHp(g,'Aldric')}));
  expect(health).toMatchObject({hp:Math.floor(health.maximum/2),sharedMax:health.maximum});
  const beforeAttack=frames.length;
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:2,enemyHp:[27]});
  const paidAttack=()=>frames.slice(beforeAttack).find(frame=>frame.client===0&&frame.type==='COMBAT_COMMAND_ACK'&&frame.data.applied?.some(row=>row.hpBefore===30&&row.hpAfter===27));
  await expect.poll(()=>paidAttack()?.type).toBe('COMBAT_COMMAND_ACK');
  const receipt=await owner.evaluate(()=>new Promise(resolve=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(message.type==='ROOM_STATE'){
     mpHandleMessage=receive;
     resolve(message.data.game.statusActivation33627);
    }
    return receive.apply(this,arguments);
   };
   mpSend('REQUEST_STATE',{});
  }));
  expect(receipt.start).toBeTruthy();
  expect(receipt.firstAttack1061).toBeUndefined();
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[25]});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[25]});
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[22]});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ127 room Steady Aim applies to only the first Attack of the next stationary same-Round turn',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ127',targets:[30],armor:2,orb:true,archerApproach:true});
 try{
  const {owner,pages}=room,round=await owner.evaluate(()=>g.round);
  await expect.poll(()=>owner.evaluate(()=>heroPos('Aldric').x)).toBe(1);
  await owner.locator('#board .tile[data-key="0,0"] .tname').click();
  await expectBoth(pages,{start:1,actions:2,enemyHp:[30]});
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[29]});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[29]});
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[27]});
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:1,enemyHp:[26]});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ001 room Worn Edge applies once across same-encounter Attacks and an extra turn',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ001',targets:[30],armor:1,orb:true});
 try{
  const {owner,pages}=room;
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:2,enemyHp:[28]});
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[27]});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[27]});
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[26]});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ001 solo Worn Edge reactivates for the next actual Travel Encounter',async({page})=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q003',['Aldric']);lobbyClose();g.activeHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=3;
  g.equipped.Aldric={Weapon:'EQ001',Shield:null,Armor:null,Offhand:null,Accessory:[]};
  g.tiles['0,0'].enemies=[Object.assign(encounterEnemy320('E001'),{hp:3,max:3,armor:1})];
  g.encDeck=[structuredClone(ENCS.find(card=>card.id==='EN001'))];g.encDiscard=[];render();
 });
 const health=()=>page.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.hp));
 await basicAttack(page);
 await expect.poll(health).toEqual([1]);
 await basicAttack(page);
 await expect.poll(health).toEqual([]);
 await page.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Aldric',fixedSeverity:1}));
 await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
 await page.locator('#resolveEnc').click();
 await expect.poll(health).toEqual([6]);
 const encounter=await page.evaluate(()=>g.activeEncounter320?.token);
 expect(encounter).toBeTruthy();
 await basicAttack(page);
 await expect.poll(health).toEqual([4]);
 expect(await page.evaluate(()=>g.activeEncounter320?.token)).toBe(encounter);
});

test('EQ014 room Cleaving Edge buffs the next Attack in the same turn and then expires',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ014',targets:[1,30],armor:2});
 try{
  const {owner,pages}=room;
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:2,enemyHp:[30]});
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[28]});
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:0,enemyHp:[27]});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ014 room Cleaving Edge cannot carry a defeat receipt into an extra turn',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ014',targets:[1,2,30],armor:2,orb:true});
 try{
  const {owner,pages}=room,round=await owner.evaluate(()=>g.round);
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:2,enemyHp:[2,30]});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[2,30]});
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[1,30]});
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:1,enemyHp:[30]});
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:0,enemyHp:[28]});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ014 room Twin Blades spends Cleaving Edge on the second distinct Attack in one card',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ014',targets:[1,30],armor:2,twinBlades:true});
 try{
  const {owner,pages,frames}=room,hero='Lyra';
  const since=frames.length;
  await owner.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}).first().click();
  await finishTwinBlades(owner,'distinct',2);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[25]},hero);
  const attacks=()=>frames.slice(since).filter(row=>row.client===0&&row.type==='COMBAT_COMMAND'&&row.dir==='sent')
   .find(row=>row.data.enemyEvents1074?.filter(event=>event.attack.isAttack).length===2);
  await expect.poll(()=>attacks()?.type).toBe('COMBAT_COMMAND');
  expect(new Set(attacks().data.enemyEvents1074.map(event=>event.attack.equipmentAttackId)).size).toBe(2);
  await expect.poll(()=>frames.find(row=>row.type==='COMBAT_COMMAND_ACK'&&row.data.id===attacks().data.id)?.data.applied?.length).toBe(2);
  const receipt=await owner.evaluate(()=>new Promise(resolve=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(message.type==='ROOM_STATE'){
     mpHandleMessage=receive;resolve(message.data.game.lyra.statusActivation33627);
    }
    return receive.apply(this,arguments);
   };
   mpSend('REQUEST_STATE',{});
  }));
  expect(receipt.start).toBeTruthy();
  expect(receipt.cleavingEdge1061).toBeUndefined();
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:0,enemyHp:[21]},hero);
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

for(const [weapon,mode,targets,bonusIndex,separateAldric] of [
 ['EQ133','same',[30],0],['EQ133','distinct',[1,30],1],['EQ133','distinct',[25,30],null],
 ['EQ134','same',[30],0,true],['EQ134','distinct',[25,30],0,true],['EQ134','distinct',[25,30],null],
])test(`${weapon} native room Twin Blades (${mode}, ${targets}, separated=${!!separateAldric})`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon,targets,armor:2,twinBlades:mode,separateAldric});
 try{
  const {owner,pages,frames}=room;
  const before=await owner.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>({
   id:enemy.roomEnemyId3301,hp:enemy.hp,base:lyraAttackValue()+legacyEquipmentAttackBonus('Lyra')-effArmor(enemy),
  })));
  const since=frames.length;
  await owner.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}).first().click();
  await finishTwinBlades(owner,mode,targets.length);
  const outgoing=()=>frames.slice(since).find(frame=>frame.client===0&&frame.dir==='sent'&&
   frame.type==='COMBAT_COMMAND'&&frame.data.weaponAttack33621?.twinBlades1061);
  await expect.poll(()=>outgoing()?.type).toBe('COMBAT_COMMAND');
  const cast=outgoing(),hits=cast.data.enemyEvents1074,claim=cast.data.weaponAttack33621.twinBlades1061;
  expect(claim).toEqual({cardUid:'equipment-proof-twin-blades',mode,targets:before.map(enemy=>enemy.id)});
  expect(hits).toHaveLength(2);
  expect(new Set(hits.map(event=>event.attack.equipmentAttackId)).size).toBe(2);
  const local=before.map(enemy=>({...enemy}));
  for(const [index,hit] of hits.entries()){
   const enemy=local[mode==='same'?0:index],ordinary=enemy.base-Number(index===1&&mode==='same');
   expect(hit.enemyId).toBe(enemy.id);
   expect(hit.incoming).toBe(Math.max(1,ordinary));
   const damage=Math.min(enemy.hp,Math.max(1,ordinary+Number(index===bonusIndex)));
   expect(hit.afterDamage).toBe(damage);
   enemy.hp-=damage;
  }
  const payments=frames.slice(since).filter(frame=>frame.client===0&&frame.dir==='sent'&&
   frame.type==='TURN_COMMAND'&&frame.data.op==='ADJUST_ACTIONS'&&frame.data.reason.startsWith('twin-blades-attack-payment:'));
  expect(payments).toHaveLength(1);
  expect(payments[0].data).toMatchObject({delta:-2,combatPending33621:true});
  expect(frames.indexOf(payments[0])).toBeLessThan(frames.indexOf(cast));
  const reply=()=>frames.find(frame=>frame.client===0&&frame.data?.id===cast.data.id&&
   ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(frame.type));
  await expect.poll(()=>reply()?.type,{message:'The paid Twin Blades command must settle'}).toBe('COMBAT_COMMAND_ACK');
  await expectBoth(pages,{start:1,actions:1,enemyHp:local.filter(enemy=>enemy.hp>0).map(enemy=>enemy.hp)},'Lyra');
  const canonical=await owner.evaluate(()=>new Promise(resolve=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){
    if(message.type==='ROOM_STATE'){
     mpHandleMessage=receive;resolve(message.data.game);
    }
    return receive.apply(this,arguments);
   };
   mpSend('REQUEST_STATE',{});
  }));
  expect(canonical.lyraHand.some(card=>card.uid===claim.cardUid)).toBe(false);
  expect(canonical.lyraDiscard.filter(card=>card.uid===claim.cardUid)).toHaveLength(1);
  expect(canonical.enemyRules1074?.receipts?.starterAttackBonuses1061?.Lyra?.[weapon]).toEqual(
   bonusIndex===null?undefined:{round:canonical.round,eventId:hits[bonusIndex].attack.eventId});
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

for(const [choice,indices] of [['2',[1]],['3,1',[2,0]]]){
 test(`H002-004 native room Twin Blades selects ${choice} and rejects canceled or repeated choices`,async({browser},info)=>{
  test.setTimeout(90000);
  const room=await setup(browser,{weapon:'EQ014',targets:[24,26,29],armor:2,twinBlades:'distinct'});
  try{
   const {owner,pages,frames}=room;
   const baseline=await roomState(owner,'Lyra'),before=await owner.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>({
    id:enemy.roomEnemyId3301,hp:enemy.hp,base:Math.max(1,lyraAttackValue()-effArmor(enemy)),
   })));
   const since=frames.length,twin=owner.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}).first();
   for(const chooseFirst of [false,true]){
    await twin.click();
    await chooseTwinBladesPattern(owner,'distinct');
    const first=cardTargetDialog(owner,'Twin Blades');
    let activeChoice=first;
    if(chooseFirst){
     await first.getByRole('button',{name:/26 HP/}).click();
     activeChoice=cardTargetDialog(owner,'Twin Blades',true);
     await expect(activeChoice.getByRole('button',{name:/26 HP/})).toHaveCount(0);
    }
    await activeChoice.getByRole('button',{name:'Keep Card',exact:true}).click();
    await expect(twin).toBeEnabled();
    await expectBoth(pages,baseline,'Lyra');
   }
   expect(frames.slice(since).filter(frame=>frame.client===0&&frame.dir==='sent'&&
    (frame.type==='COMBAT_COMMAND'||frame.type==='TURN_COMMAND'&&frame.data.op==='ADJUST_ACTIONS'))).toEqual([]);
   await twin.click();
   await finishTwinBlades(owner,'distinct',3,indices);
   const cast=()=>frames.slice(since).find(frame=>frame.client===0&&frame.dir==='sent'&&
    frame.type==='COMBAT_COMMAND'&&frame.data.weaponAttack33621?.twinBlades1061);
   await expect.poll(()=>cast()?.type).toBe('COMBAT_COMMAND');
   const {data}=cast(),targets=indices.map(index=>before[index].id),claim=data.weaponAttack33621.twinBlades1061;
   expect(claim).toEqual({cardUid:'equipment-proof-twin-blades',mode:'distinct',targets});
   expect(data.enemyEvents1074.map(hit=>hit.enemyId)).toEqual(targets);
   await expect.poll(()=>frames.find(frame=>frame.client===0&&frame.data?.id===data.id&&
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(frame.type))?.type).toBe('COMBAT_COMMAND_ACK');
   await expectBoth(pages,{start:1,actions:1,enemyHp:before.map((enemy,index)=>
    enemy.hp-(indices.includes(index)?enemy.base:0))},'Lyra');
   for(const page of pages)await expect.poll(()=>page.evaluate(uid=>({
    held:g.lyraHand.some(card=>card.uid===uid),discarded:g.lyraDiscard.filter(card=>card.uid===uid).length,
   }),claim.cardUid)).toEqual({held:false,discarded:1});
   expect(room.errors).toEqual([]);
  }finally{await attach(room,info)}
 });
}

test('H002-004 native room Twin Blades settles its legal strike at the EQ114 Attack limit',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ114',targets:[30],armor:2,twinBlades:'same'});
 try{
  const {owner,pages,frames}=room;
  await basicAttack(owner);
  await expect.poll(()=>owner.evaluate(()=>ascEnemyWorld1074.wargHunterAttacksRemaining(g,'Lyra'))).toBe(1);
  const before=await roomState(owner,'Lyra');
  expect(before.actions).toBe(2);
  expect(before.enemyHp[0]).toBeLessThan(30);
  const since=frames.length;
  await owner.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}).first().click();
  await finishTwinBlades(owner,'same',1);
  const cast=()=>frames.slice(since).find(frame=>frame.client===0&&frame.dir==='sent'&&
   frame.type==='COMBAT_COMMAND'&&frame.data.weaponAttack33621?.twinBlades1061);
  await expect.poll(()=>cast()?.type).toBe('COMBAT_COMMAND');
  const {data}=cast();
  expect(data.enemyEvents1074).toHaveLength(1);
  const [hit]=data.enemyEvents1074;
  expect(hit.afterDamage).toBeGreaterThan(0);
  await expect.poll(()=>frames.find(frame=>frame.client===0&&frame.data?.id===data.id&&
   ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(frame.type))?.type).toBe('COMBAT_COMMAND_ACK');
  await expectBoth(pages,{actions:0,enemyHp:[before.enemyHp[0]-hit.afterDamage]},'Lyra');
  const uid=data.weaponAttack33621.twinBlades1061.cardUid;
  for(const page of pages)await expect.poll(()=>page.evaluate(uid=>g.lyraDiscard.filter(card=>card.uid===uid).length,uid)).toBe(1);
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

const equipmentAttacks=(room,since,weapon)=>room.frames.slice(since).filter(frame=>frame.client===0&&frame.dir==='sent'&&frame.type==='COMBAT_COMMAND')
 .flatMap(frame=>(frame.data.enemyEvents1074||[]).filter(event=>event.attack.equipmentBasic1061===weapon));

async function expectPaidEquipmentAttacks(room,since,weapon,count){
 await expect.poll(()=>equipmentAttacks(room,since,weapon).length).toBe(count);
 const pay=room.frames.slice(since).filter(frame=>frame.client===0&&frame.dir==='sent'&&frame.type==='TURN_COMMAND'&&frame.data.reason==='equipment-basic-attack-payment');
 expect(pay.map(frame=>frame.data.delta)).toEqual(Array(count).fill(-1));
 for(const payment of pay)await expect.poll(()=>room.frames.find(frame=>frame.type==='TURN_COMMAND_ACK'&&frame.data.id===payment.data.id)?.type).toBe('TURN_COMMAND_ACK');
}

test('EQ056 room Deadeye applies +2 only in a stationary Hero activation',async({browser},info)=>{
 test.setTimeout(120000);
 const room=await setup(browser,{weapon:'EQ056',targets:[30],armor:0,orb:true,archerApproach:true});
 try{
  const {owner,pages}=room,round=await owner.evaluate(()=>g.round);
  await owner.locator('#board .tile[data-key="0,0"] .tname').click();
  await expectBoth(pages,{start:1,actions:2,enemyHp:[30]},'Aldric',15000);
  await expect.poll(()=>owner.evaluate(()=>({x:heroPos('Aldric').x,moved:g.statusActivation33627?.voluntaryMove1061})),{timeout:15000}).toEqual({x:0,moved:true});
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[24]},'Aldric',15000);
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[24]},'Aldric',15000);
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[16]},'Aldric',15000);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:1,enemyHp:[8]},'Aldric',15000);
 }finally{await attach(room,info)}
});

test('EQ124 room Oak Quarterstaff pays for Reach as melee and Rooted Stance uses the first Attack',async({browser},info)=>{
 test.setTimeout(120000);
 const room=await setup(browser,{weapon:'EQ124',targets:[30],armor:2,orb:true,archerApproach:true});
 try{
  const {owner,pages,frames}=room,round=await owner.evaluate(()=>g.round);
  await expect.poll(()=>owner.evaluate(()=>heroPos('Aldric').x)).toBe(1);
  const since=frames.length;
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:2,enemyHp:[28]},'Aldric',15000);
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[27]},'Aldric',15000);
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[27]},'Aldric',15000);
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:2,enemyHp:[25]},'Aldric',15000);
  await expectPaidEquipmentAttacks(room,since,'EQ124',3);
  for(const event of equipmentAttacks(room,since,'EQ124'))expect(event.attack).toMatchObject({melee:true,ranged:false});
  for(const page of pages)expect(await page.evaluate(()=>heroPos('Aldric').x)).toBe(1);
 }finally{await attach(room,info)}
});

test('EQ029 solo Iron Spear reaches one open connection as a paid melee Attack',async({page})=>{
 await open(page);
 const expected=await page.evaluate(()=>{
  init('Q003',['Aldric']);lobbySetMultiplayerControls('local','IRON-SPEAR','Aldric');lobbyClose();
  g.activeHero=g.turnHero='Aldric';g.actions=3;
  g.equipped.Aldric={Weapon:'EQ029',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  const start=g.tiles['0,0'];start.edges={E:true};start.visited=true;start.enc=false;start.enemies=[];
  const enemy={...encounterEnemy320('E001'),hp:30,maxHp:30,armor:2};
  g.tiles['1,0']={...structuredClone(start),id:'L003',name:'Woodland Clearing',edges:{W:true},revealed:true,enemies:[enemy]};
  g.tiles['2,0']={...structuredClone(start),id:'L002',name:'Dense Woods',edges:{W:true},revealed:true,enemies:[{...enemy}]};
  render();
  return {damage:Math.max(1,activeAttackValue()-effArmor(enemy)),targets:enemiesInWeaponRange('Aldric').map(q=>q.d),
   rangedBonus:locationRangedAttackModifier(start,g.tiles['1,0'],'Aldric').mod};
 });
 expect(expected.targets).toEqual([1]);expect(expected.rangedBonus).toBe(1);
 await page.evaluate(()=>{g.tiles['1,0'].edges.W={open:false};render()});
 await expect(page.locator('#attack')).toBeDisabled();
 expect(await page.evaluate(()=>heroActionCount('Aldric'))).toBe(3);
 await page.evaluate(()=>{g.tiles['1,0'].edges.W=true;render()});
 await basicAttack(page);
 expect(await page.evaluate(()=>({hp:g.tiles['1,0'].enemies[0].hp,far:g.tiles['2,0'].enemies[0].hp,
  action:heroActionCount('Aldric'),position:heroPos('Aldric').x}))).toEqual({hp:30-expected.damage,far:30,action:2,position:0});
});

test('EQ029 room Iron Spear commits the open Reach Attack as melee and retains its damage on rejoin',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ029',targets:[30],armor:2,archerApproach:true});
 try{
  const {owner,pages,peer,frames}=room,since=frames.length;
  const damage=await owner.evaluate(()=>Math.max(1,activeAttackValue()-effArmor(g.tiles['0,0'].enemies[0])));
  await basicAttack(owner);
  const expected={actions:2,enemyHp:[30-damage]};
  await expectBoth(pages,expected,'Aldric',15000);
  await expectPaidEquipmentAttacks(room,since,'EQ029',1);
  expect(equipmentAttacks(room,since,'EQ029')[0].attack).toMatchObject({melee:true,ranged:false});
  await open(peer);await join(peer,room.code,'Lyra');
  await expectBoth(pages,expected,'Aldric',15000);
  for(const page of pages)expect(await page.evaluate(()=>heroPos('Aldric').x)).toBe(1);
 }finally{await attach(room,info)}
});

test('EQ124 room a ranged Throwing Knife does not spend the first melee Attack',async({browser},info)=>{
 test.setTimeout(120000);
 const room=await setup(browser,{weapon:'EQ124',targets:[30],armor:2,archerApproach:true,lyraCard:'H002-006'});
 try{
  const {owner,pages,frames}=room,hero='Lyra';
  const since=frames.length;
  expect(await owner.evaluate(()=>g.tiles[`${g.lyra.x},${g.lyra.y}`].id)).toBe('L003');
  await owner.locator('#lyraHand').getByRole('button',{name:/^Throwing Knife/}).first().click();
  await targetButtons(cardTargetDialog(owner,'Throwing Knife')).first().click();
  // The ranged Knife gains Woodland Clearing's +1. Deadly Aim is still available for melee.
  await expectBoth(pages,{actions:2,enemyHp:[25]},hero,15000);
  await expect.poll(()=>frames.slice(since).filter(frame=>frame.client===0&&frame.type==='COMBAT_COMMAND'&&frame.dir==='sent')
   .some(frame=>frame.data.enemyEvents1074?.some(event=>event.attack.equipmentCard1061==='H002-006'&&
    event.attack.equipmentMelee1061===false&&event.incoming===5))).toBe(true);
  await basicAttack(owner);
  await expectBoth(pages,{actions:1,enemyHp:[20]},hero,15000);
  await basicAttack(owner);
  await expectBoth(pages,{actions:0,enemyHp:[16]},hero,15000);
 }finally{await attach(room,info)}
});

test('Night’s Whisper grants its first Attack bonus and one extra turn in each actual local Encounter',async({page})=>{
 await open(page);
 page.on('dialog',dialog=>dialog.message().startsWith('Choose target:')?dialog.accept('1'):dialog.dismiss());
 await page.evaluate(()=>{
  init('Q003',['Aldric']);
  lobbySetMultiplayerControls('local','NIGHTWHISPER-SOLO','Aldric');
  lobbyClose();
  g.campaign.instanceId32537='night-whisper-solo';
  addInventoryItem('Aldric','EQ044','equipment',1);
  const dagger=g.inventory.Aldric.find(item=>item.id==='EQ044');
  equipInventoryItem('Aldric',dagger.key,dagger.instanceId);
  g.equipped.Aldric.Accessory=[];
  const origin=g.tiles['0,0'];
  const token='night-whisper-first';
  Object.assign(origin,{edges:{E:true},enc:false,visited:true,revealResolved:true});
  origin.enemies=[14,1].map(hp=>({...encounterEnemy320('E001'),hp,max:hp,maxHp:hp,armor:0,encounterToken:token}));
  g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
  const clearing=structuredClone(LOCS.find(tile=>tile.id==='L003'));
  g.tiles['1,0']={...clearing,edges:{W:true},enc:true,revealed:true,revealResolved:true,visited:false,enemies:[]};
  g.encDeck=[{...structuredClone(ENCS.find(card=>card.id==='EN001')),fixedSeverity:1}];
  g.encDiscard=[];
  g.forceNextEncounterSeverity320=1;
  render();
 });
 const read=()=>page.evaluate(()=>({
  actions:g.actions,hand:g.heroHand.length,active:ascMechanicsRules33621.encounter(g),
  hp:livingEnemies(g.tiles[key(g.hero.x,g.hero.y)]).map(enemy=>enemy.hp),
  uses:Object.keys(g.extraTurns33621?.used||{}),extra:g.extraTurns33621?.active?.Aldric||null,
 }));
 const before=await read();
 const first='Aldric:EQ044:'+before.active;
 await basicAttack(page);
 await expect.poll(read).toMatchObject({actions:2,hp:[6,1],uses:[]});
 await basicAttack(page);
 await expect.poll(read).toMatchObject({actions:3,hp:[1],extra:'EQ044',uses:[first],hand:before.hand+2});
 await basicAttack(page);
 await expect.poll(read).toMatchObject({actions:2,hp:[],extra:'EQ044',uses:[first]});
 await page.locator('#board .tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN001');
 await page.locator('#resolveEnc').click();
 await expect.poll(async()=>(await read()).actions).toBe(1);
 const next=await read();
 expect(next.active).not.toBe(before.active);
 expect(next.hp).toHaveLength(1);
 const nextUse='Aldric:EQ044:'+next.active;
 await basicAttack(page);
 await expect.poll(read).toMatchObject({actions:3,hp:[],extra:'EQ044',uses:[first,nextUse],hand:before.hand+4});
});


test('EQ010 room Precise Strike excludes two Enemies and resets on an Orb of Ages turn in the same Round',async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{weapon:'EQ010',targets:[1,40],armor:1,orb:true});
 try{
  const {owner,pages,frames}=room;
  const {round,base}=await owner.evaluate(()=>({round:g.round,base:activeAttackValue()-effArmor(g.tiles['0,0'].enemies[1])}));
  expect(base).toBeGreaterThan(0);
  const first=frames.length;
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:2,enemyHp:[40]});
  await basicAttack(owner);
  await expectBoth(pages,{start:1,actions:1,enemyHp:[39-base]});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expectBoth(pages,{start:2,actions:3,enemyHp:[39-base]});
  expect(await owner.evaluate(()=>g.round)).toBe(round);
  await owner.locator('#hand').getByRole('button',{name:/Longsword Strike/}).first().click();
  await expectBoth(pages,{start:2,actions:2,enemyHp:[38-2*base]});
  await basicAttack(owner);
  await expectBoth(pages,{start:2,actions:1,enemyHp:[38-3*base]});
  const attacks=frames.slice(first).filter(frame=>frame.client===0&&frame.dir==='sent'&&frame.type==='COMBAT_COMMAND'&&frame.data.enemyEvents1074?.some(event=>event.attack?.isAttack));
  expect(attacks).toHaveLength(4);
  for(const packet of attacks)await expect.poll(()=>frames.find(frame=>frame.data?.id===packet.data.id&&/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(frame.type))?.type).toBe('COMBAT_COMMAND_ACK');
  const [multiple,firstTurn,extraTurn,repeat]=attacks.map(packet=>packet.data.enemyEvents1074[0].attack);
  expect(multiple.preciseStrike1061).toBeUndefined();
  expect(repeat.preciseStrike1061).toBeUndefined();
  expect(firstTurn.preciseStrike1061).toMatchObject({turn:expect.stringMatching(/:Aldric:1$/),withoutBonus:base,minimum:1});
  expect(extraTurn).toMatchObject({equipmentCard1061:'H001-002',equipmentCardUid1061:expect.any(String),
   preciseStrike1061:{turn:expect.stringMatching(/:Aldric:2$/),withoutBonus:base,minimum:1}});
  for(const page of pages)await expect.poll(()=>page.evaluate(()=>g.duelistRapier1061?.Aldric)).toBe(extraTurn.preciseStrike1061.turn);
  expect(room.errors).toEqual([]);
 }finally{await attach(room,info)}
});

test('EQ010 solo Precise Strike is consumed before the Armor floor and persists in a loaded save',async({page})=>{
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await open(page);
 await page.evaluate(()=>{
  init('Q003',['Aldric']);
  lobbySetMultiplayerControls('local','PRECISE-SOLO','Aldric');lobbyClose();
  const weapon='EQ010',deck=g.equipmentDecks.Rare,stock=deck.indexOf(weapon);
  if(stock<0)throw Error("Expected the finite Duelist's Rapier in Rare stock.");
  deck.splice(stock,1);
  addInventoryItem('Aldric',weapon,'equipment');
  equipInventoryItem('Aldric','equipment:'+weapon);
  g.campaign.instanceId32537='precise-strike-solo';
  g.tiles['0,0'].enemies=[{...encounterEnemy320('E001'),armor:30,hp:20,max:20,maxHp:20}];
  g.adventureStarted32723=true;
  render();
 });
 const view=()=>page.evaluate(()=>({
  hp:g.tiles['0,0'].enemies[0].hp,actions:g.actions,round:g.round,turn:g.duelistRapier1061?.Aldric,
  notices:g.adventureLog.filter(text=>text.includes('Precise Strike: +1 Attack')).length
 }));
 const initial=await view();
 expect(initial).toMatchObject({hp:20,actions:3,notices:0});
 expect(initial.turn).toBeUndefined();
 await basicAttack(page);
 await expect.poll(view).toMatchObject({hp:19,actions:2,notices:1,round:initial.round,turn:expect.stringContaining(':Aldric:')});
 const afterFirst=await view();
 await page.evaluate(()=>{
  const save=JSON.parse(JSON.stringify(buildSaveFile('Duelist Rapier turn')));
  applyLoadedSave(save);
 });
 expect(await view()).toEqual(afterFirst);
 await basicAttack(page);
 await expect.poll(view).toEqual({...afterFirst,hp:18,actions:1});
 expect(errors).toEqual([]);
});
