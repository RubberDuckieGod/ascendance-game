'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');

function prepare(room){
 init('Q036',room?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 const location=id=>({...structuredClone(LOCS.find(row=>row.id===id)),revealed:true,visited:true,revealResolved:true,enemies:[]});
 g.tiles={'0,0':location('L124')};
 g.hero={x:0,y:0};
 g.gold=500;
 g.lootDiscard=[];
 const campaign=g.campaign,role='Aldric';
 Object.assign(campaign,{currentQuest:'Q036',activeEvent:'WE012',instanceId32537:'dragonsteel-native',day:4,
  questStatus:{Q036:'Available'},history:[],professionMastery3280:{Blacksmithing:10},
  c3SavedFacilities:{L089:true},c34Quest:{id:'Q036',flags:{transformed:true,heartforgedDefeated:true},
   objectives:Object.fromEntries([0,1,2].map(index=>['L124#'+index,{loc:'L124',hp:0,max:2}]))}});
 for(const [id,quantity] of [['LT037',2],['LT191',2]]){
  for(let i=0;i<quantity;i++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('Missing a physical ingredient '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem(role,id,'loot',quantity);
 }
 // Prepare a legal reward order in which the one sword remains available to craft.
 const legendary=g.equipmentDecks.Legendary;
 const stockIndex=legendary.indexOf('EQ008');
 if(stockIndex<0||legendary.length<=g.partyHeroes.length)throw Error('Missing Legendary stock for Q036.');
 legendary.push(...legendary.splice(stockIndex,1));
 const mountain=ascQuestRewardRules33622.finishMountainHeart(g,'Harmonize',{id:'dragonsteel-forge-unlock',actor:role});
 if(mountain.error||mountain.receipt.source!=='mountain-heart-choice')throw Error(mountain.error||'Expected the authentic Q036 Forge unlock.');
 if(mountain.game!==g)Object.assign(g,mountain.game);
 g.tiles['0,1']=location('L089');
 g.hero={x:0,y:1};
 const forge=ascDowntimeRules33622.act(g,role,'Craft');
 const recipe=ascDowntimeRules33622.craft(g,role,'CR106',{craftSite:'L089'});
 if(forge.error||recipe.error||recipe.goldSpent!==295||g.equipmentDecks.Legendary.includes('EQ008'))
  throw Error(forge.error||recipe.error||'The Forge did not settle the one stocked EQ008.');
 const sword=g.inventory.Aldric.find(card=>card.id==='EQ008');
 equipInventoryItem(role,sword.key,sword.instanceId);
 g.equipped.Aldric.Accessory=[];
 const paid={gold:g.gold,discard:[...g.lootDiscard]};
 g.scenario='Q003';
 g.tiles={'0,0':location('L001')};
 g.hero={x:0,y:0};
 if(room)Object.assign(g.lyra,{x:0,y:0,actions:3});
 g.campaign.instanceId32537='dragonsteel-native';
 g.campaign.campaignEnded=false;
 g.campaign.downtime=false;
 g.campaign.currentQuest='Q003';
 g.equipped.Aldric.Weapon='EQ008';
 const token='dragonsteel-first-encounter';
 const tile=g.tiles['0,0'];
 tile.enemies=[{...encounterEnemy320('E001'),enemyUid1074:'dragonsteel-raider',
  hp:40,max:40,maxHp:40,armor:7,encounterToken:token,conditions:['Stunned']}];
 g.activeEncounter320={id:'EN001',name:'Goblin Roadblock',token,severity:1,origin:{x:0,y:0}};
 g.actions=3;
 g.adventureStarted32723=true;
 if(room)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 else lobbySetMultiplayerControls('local','LOCAL-DRAGONSTEEL','Aldric');
 render();
 return {state:serializableGameState(),paid};
}

async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.equipmentDragonsteelAttack1061);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

function view(){
 const enemy=g.tiles['0,0'].enemies[0];
 return {hp:enemy.hp,armor:effArmor(enemy),base:aldricBaseAttackValue(),actions:g.actions,
  round:g.round,weapon:g.equipped.Aldric.Weapon,uses:g.dragonsteelLongsword1061?.uses||[]};
}

for(const hosted of [false,true])test(`Dragonsteel Longsword offers one Dragon Strike per encounter in ${hosted?'two clients':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const nativePrompts=[],wire=[],sent=[],peerWire=[];
 try{
  owner.on('dialog',dialog=>{
   if(dialog.type()==='confirm'&&dialog.message().includes('Dragon Strike')){
    nativePrompts.push(dialog.message());
   }
   return dialog.dismiss();
  });
  owner.on('websocket',socket=>{
   socket.on('framereceived',({payload})=>{
    const packet=JSON.parse(String(payload));
    if(/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type))wire.push(packet);
   });
   socket.on('framesent',({payload})=>{
    const packet=JSON.parse(String(payload));
    if(packet.type==='COMBAT_COMMAND')sent.push(packet.data);
   });
  });
  await open(owner);
  const {state,paid}=await owner.evaluate(prepare,hosted);
  expect(paid).toEqual({gold:205,discard:['LT037','LT037','LT191','LT191','LT155']});
  const code='DRAGONSTEEL'+Date.now();
  if(peer){
   peer.on('websocket',socket=>{
    socket.on('framereceived',({payload})=>{
     const packet=JSON.parse(String(payload));
     if(['COMBAT_STATE','ROOM_STATE','TURN_STATE','STATE','ADVENTURE_RESUME'].includes(packet.type))
      peerWire.push({type:packet.type,seq:packet.data?.seq,
       hp:(packet.data?.tiles||packet.data?.game?.tiles)?.['0,0']?.enemies?.[0]?.hp});
    });
    socket.on('close',()=>peerWire.push({type:'close'}));
   });
   await open(peer);
   const dir=path.join(process.env.TMPDIR||'/tmp',`catalogue-${process.env.CATALOGUE_NATIVE_RUN||'second'}-rooms`);
   await fs.mkdir(dir,{recursive:true});
   await fs.writeFile(path.join(dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  const printed=await owner.evaluate(view);
  expect(printed).toMatchObject({weapon:'EQ008',hp:40,actions:3,uses:[]});
  const basic=Math.max(1,printed.base-Math.max(0,printed.armor-2)),strike=printed.base+3;
  const attack=owner.locator('#attack');
  const declaration=owner.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike'});
  await attack.click();
  await expect(declaration).toBeVisible();
  expect(await owner.evaluate(view)).toEqual(printed);
  await declaration.getByRole('button',{name:'Cancel Attack'}).click();
  await expect(declaration).toBeHidden();
  expect(await owner.evaluate(view)).toEqual(printed);
  expect(sent).toHaveLength(0);
  if(!hosted){
   await attack.click();
   await expect(declaration).toBeVisible();
   await owner.evaluate(()=>{g.actions--;render()});
   await expect(declaration).toBeHidden();
   expect(await owner.evaluate(view)).toEqual({...printed,actions:2});
   await owner.evaluate(()=>{g.actions++;render()});
  }
  async function hit(number,expected){
   const before=await owner.evaluate(view);
   expect(before.actions).toBe(4-number);
   const count=sent.length;
   await expect(attack).toBeEnabled();await attack.click();
   if(number<3){
    await expect(declaration).toBeVisible();
    expect(await owner.evaluate(view)).toEqual(before);
    expect(sent).toHaveLength(count);
    await declaration.getByRole('button',{name:number===1?'Keep normal Attack':'Use Dragon Strike'}).click();
   }
   if(peer){
    await expect.poll(()=>sent[count]?.id).toBeTruthy();
    const id=sent[count].id;
    await expect.poll(()=>wire.find(packet=>packet.data?.id===id)?.type).toBe('COMBAT_COMMAND_ACK');
    try{
     await expect.poll(()=>peer.evaluate(view)).toMatchObject({hp:expected});
    }catch(error){
     console.log(JSON.stringify({before,after:await owner.evaluate(view),command:sent[count],
      ack:wire.find(packet=>packet.data?.id===id)?.data?.applied,peerWire:peerWire.slice(-24),
      peer:await peer.evaluate(()=>({mode:mpMode,room:mpRoom,ready:mpJoinReady,connected:mpConnected()}))}).slice(0,4000));
     throw error;
    }
   }
   await expect.poll(()=>owner.evaluate(view)).toMatchObject({hp:expected,
    ...(peer||number<3?{actions:3-number}:{round:2,actions:3})});
   await expect(declaration).toBeHidden();
  }
  await hit(1,40-basic);
  expect((await owner.evaluate(view)).uses).toEqual([]);
  await hit(2,40-basic-strike);
  const uses=(await owner.evaluate(view)).uses;
  expect(uses).toHaveLength(1);
  if(peer){
   const won=sent.filter(command=>command.enemyEvents1074.some(event=>event.attack.dragonStrike1061));
   expect(won).toHaveLength(1);
   expect(won[0].enemyEvents1074[0].attack.dragonStrike1061).toBe(uses[0]);
   await open(owner);await join(owner,code,'Aldric');
   await owner.evaluate(()=>{if(ascRoomTurn33618.state()?.turnHero!=='Aldric')ascRoomTurn33618.claim()});
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   expect((await owner.evaluate(view)).uses).toEqual(uses);
  }
  await hit(3,40-2*basic-strike);
  expect(nativePrompts).toEqual([]);
  expect((await owner.evaluate(view)).uses).toEqual(uses);
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
