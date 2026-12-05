'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');

function prepare({hosted,shield}){
 init('Q003',hosted?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 const tile=id=>({...structuredClone(LOCS.find(row=>row.id===id)),revealed:true,visited:true,revealResolved:true,enemies:[]});
 const hero='Aldric',sword='EQ009',forge='L089';
 g.tiles={'0,0':tile(forge)};
 g.hero={x:0,y:0};
 g.gold=150;
 g.lootDiscard=[];
 const outcome={event:'WE009',quest:'Q025',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{instanceId32537:'native-defender-sword',currentQuest:'Q027',day:2,downtime:true,history:[outcome],
  lastQuestOutcome:outcome,afterQuestExplore32920:{active:false},serviceAccess:{[forge]:true},professionMastery3280:{Blacksmithing:7}});
 if(!g.equipmentDecks.Rare.includes(sword)){
  const holder=g.partyHeroes.find(role=>heroInventory(role).some(row=>row.id===sword));
  if(!holder||!removeInventoryEntry(holder,'equipment:'+sword))throw Error('Expected the one carried or stocked sword.');
  g.equipmentDecks.Rare.push(sword);
 }
 for(const [id,n] of [['LT039',3],['LT050',1],['LT070',1]]){
  for(let i=0;i<n;i++){
   const stock=g.lootDeck.indexOf(id);
   if(stock<0)throw Error('The remaining weapon materials are not stocked: '+id);
   g.lootDeck.splice(stock,1);
  }
  addInventoryItem(hero,id,'loot',n);
 }
 const activity=ascDowntimeRules33622.act(g,hero,'Craft');
 const job=ascDowntimeRules33622.craft(g,hero,'CR020');
 if(activity.error||job.error||job.goldSpent!==70||g.equipmentDecks.Rare.includes(sword))
  throw Error(activity.error||job.error||'CR020 should transfer one stocked Rare sword.');
 equipInventoryItem(hero,'equipment:'+sword);
 if(g.equipped[hero].Weapon!==sword)throw Error('The physical crafted sword did not equip.');
 if(!shield)unequipItem(hero,'Shield');
 g.equipped[hero].Accessory=[];
 const paid={gold:g.gold,discard:[...g.lootDiscard]};
 g.campaign.downtime=false;
 g.campaign.currentQuest='Q003';
 g.scenario='Q003';
 g.tiles={'0,0':tile('L001')};
 g.tiles['0,0'].enemies=[{...encounterEnemy320('E001'),enemyUid1074:'versatile-raider',hp:40,max:40,maxHp:40,armor:4}];
 g.actions=3;
 g.heroHand=[];
 if(hosted){
  g.tiles['2,0']=tile('L002');
  Object.assign(g.lyra,{x:2,y:0,actions:3});
  g.lyraHand=[];
 }
 g.adventureStarted32723=true;
 if(hosted)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
  started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:0},
  passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 else lobbySetMultiplayerControls('local','LOCAL-VERSATILE',hero);
 render();
 return {state:serializableGameState(),paid};
}

async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
}
async function join(page,code,role){
 await page.evaluate(({code,role})=>{
  lobbySetMultiplayerControls('remote',code,role);mpFreshNewGame32529=false;mpConnect();
 },{code,role});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
}
function view(){
 const en=g.tiles['0,0'].enemies[0],hero='Aldric';
 return {hp:en.hp,enemyArmor:effArmor(en),base:aldricBaseAttackValue(),
  shield:g.equipped[hero].Shield,weapon:g.equipped[hero].Weapon,actions:g.actions,
  armor:aldricArmor(),round:g.round,phase:g.phase,combatLog:[...g.adventureLog],
  shieldArmor:equipmentArmor(hero)-equippedDefinitions(hero).reduce((total,item)=>total+Number(item.armor||0),0)};
}

for(const hosted of [false,true])for(const shield of [false,true])test(`CR020 native Versatile Grip with ${shield?'a shield':'two free hands'} in ${hosted?'a two-client room':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const wire=[];
 try{
  owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(packet.type))wire.push(packet);
  }));
  await open(owner);
  const {state,paid}=await owner.evaluate(prepare,{hosted,shield});
  expect(paid).toEqual({gold:80,discard:['LT039','LT039','LT039','LT050','LT070']});
  const code='VERSATILE'+Date.now();
  if(peer){
   await open(peer);
   const dir=path.join(process.env.TMPDIR||'/tmp',`catalogue-${process.env.CATALOGUE_NATIVE_RUN||'second'}-rooms`);
   await fs.mkdir(dir,{recursive:true});
   await fs.writeFile(path.join(dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  const begin=await owner.evaluate(view);
  expect(begin).toMatchObject({weapon:'EQ009',shield:shield?'EQ078':null,shieldArmor:Number(shield),hp:40,actions:3});
  const damage=Math.max(1,begin.base-begin.enemyArmor)+Number(!shield);
  const attack=owner.locator('#attack');
  await expect(attack).toBeEnabled();
  await attack.click();
  if(peer){
   await expect.poll(()=>wire[0]?.type).toBe('COMBAT_COMMAND_ACK');
   expect(wire[0].data.applied).toEqual([expect.objectContaining({hpBefore:40,hpAfter:40-damage})]);
   await expect.poll(()=>peer.evaluate(view)).toMatchObject({hp:40-damage,shieldArmor:Number(shield)});
  }
  await expect.poll(()=>owner.evaluate(view)).toMatchObject({hp:40-damage,actions:2,shieldArmor:Number(shield)});
  if(shield){
   const pass=async page=>{
    const button=page.locator('#pass32521');
    await expect(button).toBeEnabled();
    await button.evaluate(element=>element.click());
   };
   await pass(owner);
   if(peer){
    await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
    await peer.evaluate(()=>ascRoomTurn33618.claim());
    await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
    await pass(peer);
   }
   const shieldArmorLog=new RegExp('Goblin Raider.*Aldric.*Effective Armor '+begin.armor+'(?: |·)');
   await expect.poll(async()=>(await owner.evaluate(view)).combatLog.some(line=>shieldArmorLog.test(line))).toBe(true);
   const decline=owner.locator('#declineReaction');
   await expect(decline).toBeVisible();
   await decline.click();
   try{
    await expect.poll(()=>owner.evaluate(view)).toMatchObject({round:2});
   }catch(error){
    console.log(JSON.stringify(await owner.evaluate(view)).slice(0,4000));
    throw error;
   }
  }
  if(peer){
   await open(owner);await join(owner,code,'Aldric');
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Defender Sword kept the selected grip'));
   await open(owner);
   await owner.evaluate(file=>{applyLoadedSave(file);lobbyClose();},save);
  }
  await expect.poll(()=>owner.evaluate(view)).toMatchObject({hp:40-damage,shieldArmor:Number(shield),weapon:'EQ009'});
 }finally{
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
