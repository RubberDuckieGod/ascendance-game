const {test, expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');

test('EQ062 Firebolt is Fire damage and Kindling Flame affects a paid Fire Bolt only with the Staff',async({page})=>{
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascEnemyRuntime1074?.ready());
 const prepare=({fireproof=false,staff=true,hero='Aldric'}={})=>{
  init('Q003',[hero]);lobbySetMultiplayerControls('local','STAFF-OF-EMBERS',hero);lobbyClose();
  const body=ascStatusRules33627.body(g,hero);
  body.actions=3;g.activeHero=g.turnHero=hero;
  const target={...encounterEnemy320('E001'),name:'Staff target',hp:40,maxHp:40,armor:0,conditions:fireproof?['Fireproof']:[]};
  const origin=g.tiles['0,0'];
  Object.assign(origin,{revealed:true,visited:true,enemies:hero==='Vaelis'?[]:[target]});
  if(hero==='Vaelis'){
   origin.edges.E=true;
   g.tiles['1,0']={...structuredClone(origin),edges:{W:true},enemies:[target]};
  }
  g.equipped[hero]={Weapon:staff?'EQ062':'EQ002',Armor:null,Offhand:null,Shield:null,Accessory:[]};
  const spell={Malachar:'H011-001',Vaelis:'H004-006'}[hero];
  if(spell){
   const cards=[...body.deck,...body.hand],card=cards.find(row=>row.id===spell);
   if(!card?.uid)throw Error('Missing the actual spell '+spell);
   body.deck=cards.filter(row=>row.uid!==card.uid);body.hand=[card];
  }
  render();
 };
 const view=()=>{
  const enemy=g.tiles[controlledHero()==='Vaelis'?'1,0':'0,0'].enemies[0];
  return {damage:40-enemy.hp,burning:ascStatusRules33627.has(enemy,'Burning'),
   fire:enemy.enemyState1074?.fireSinceActivation===true,actions:heroActionCount(controlledHero())};
 };
 const basicDamage=[];
 for(const fireproof of [false,true]){
  await page.evaluate(prepare,{fireproof});
  await page.locator('#attack').click();
  await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:2,burning:false,fire:!fireproof});
  basicDamage.push((await page.evaluate(view)).damage);
 }
 expect(basicDamage[0]-basicDamage[1]).toBe(1);
 for(const scenario of [{staff:true,fireproof:false},{staff:false,fireproof:false},{staff:true,fireproof:true}]){
  await page.evaluate(prepare,{...scenario,hero:'Malachar'});
  await page.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).first().click();
  await expect.poll(()=>page.evaluate(view)).toMatchObject({actions:2,burning:scenario.staff&&!scenario.fireproof,fire:true});
 }
 const meteorDamage=[];
 for(const staff of [false,true]){
  await page.evaluate(prepare,{staff,hero:'Vaelis'});
  await page.locator('#runtimeHeroHand').getByRole('button',{name:/Meteor Shard/}).first().click();
  await expect.poll(async()=> (await page.evaluate(view)).damage).toBeGreaterThan(0);
  meteorDamage.push((await page.evaluate(view)).damage);
 }
 expect(meteorDamage[1]-meteorDamage[0]).toBe(1);
});

test('EQ103 prevents Hidden Trail from closing before a kept roll and resets for the next Travel Encounter', async ({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);
  g.equipped.Aldric.Accessory=['EQ103'];
  const catalog=ascEncounterDeckRules33624.catalog(g);
  g.encDeck=['EN028','EN020','EN027','EN029'].map(id=>catalog.find(card=>card.id===id));
  g.encDiscard=[];
  return {game:g};
 });
 try{
  const [owner]=r.pages;
  const encounter=(op,args={})=>r.rpc(owner,'EXPLORATION_COMMAND',op,args);
  const draw=await encounter('ENCOUNTER_DRAW',{source:'Travel',worldModifier:0});
  expect(draw.type).toBe('EXPLORATION_COMMAND_ACK');
  const pending=draw.data.result.pending;
  expect(pending.card.id).toBe('EN028');
  expect(pending.severityMode).toBe('rolled');
  const rolled=await encounter('ENCOUNTER_REROLL');
  const offer=rolled.data.result.pending.truePaths33621;
  expect(offer.original).toBe(pending.baseRoll);
  expect(offer.reroll).toBeGreaterThanOrEqual(1);expect(offer.reroll).toBeLessThanOrEqual(6);
  const choiceFor=async severity=>{
   if(severity<=2||severity>=7)return null;
   const ids=(await r.game()).encDeck.slice(0,severity<=4?2:3).map(card=>card.id);
   return {expected:ids,bottom:0,order:ids.map((_,index)=>index)};
  };
  const premature=await encounter('ENCOUNTER_RESOLVE',{hiddenTrail1067:await choiceFor(pending.severity)});
  expect(premature.type).toBe('EXPLORATION_COMMAND_REJECTED');
  expect(premature.data.reason).toMatch(/choose which True Paths roll to keep/i);
  expect((await r.game()).encDiscard).toEqual([]);
  const kept=await encounter('ENCOUNTER_KEEP',{keep:'original'});
  expect(kept.data.result.pending.baseRoll).toBe(offer.original);
  expect((await encounter('ENCOUNTER_REROLL')).type).toBe('EXPLORATION_COMMAND_REJECTED');
  expect((await encounter('ENCOUNTER_RESOLVE',{hiddenTrail1067:await choiceFor(offer.original)})).type)
   .toBe('EXPLORATION_COMMAND_ACK');
  expect((await r.game()).encDiscard.map(card=>card.id)).toEqual(['EN028']);
  const next=await encounter('ENCOUNTER_DRAW',{source:'Travel',worldModifier:1});
  expect(next.data.result.pending.card.id).not.toBe('EN028');
  const nextRoll=await encounter('ENCOUNTER_REROLL');
  expect(nextRoll.type).toBe('EXPLORATION_COMMAND_ACK');
  const reroll=nextRoll.data.result.pending.truePaths33621.reroll;
  const keptReroll=await encounter('ENCOUNTER_KEEP',{keep:'reroll'});
  expect(keptReroll.data.result.pending).toMatchObject({baseRoll:reroll,severity:reroll+1});
 }finally{await r.close();}
});

test('EQ103 gates a saved solo Hidden Trail until the restored True Paths choice',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascFirstVisit1061);
 const result=await page.evaluate(async()=>{
  init('Q003',['Aldric']);lobbyClose();g.activeHero='Aldric';
  g.equipped.Aldric.Accessory=['EQ103'];g.tiles['0,0'].enemies=[];
  g.encDeck=[ascEncounterDeckRules33624.catalog(g).find(card=>card.id==='EN028')];g.encDiscard=[];
  const original=Math.random;Math.random=()=>0;
  try{startEncounter('Travel',{x:0,y:0,hero:'Aldric'});}finally{Math.random=original}
  const firstRoll=pEnc.baseRoll;
  pEnc.truePaths33621={original:firstRoll,reroll:4,chosen:null};
  const before=buildSaveFile('Saved Hidden Trail with an offered reroll');
  applyLoadedSave(before);
  const rejected=await resolveEnc(),pending=structuredClone(pEnc),discardOnRejection=g.encDiscard.map(card=>card.id);
  const keep=await ascMechanics33621.truePaths();
  const resolved=await resolveEnc();
  return {firstRoll,rejected,pending,discardOnRejection,keep,resolved,finalDiscard:g.encDiscard.map(card=>card.id),closed:pEnc===null};
 });
 expect(result).toMatchObject({firstRoll:1,rejected:false,pending:{card:{id:'EN028'},truePaths33621:{original:1,reroll:4,chosen:null}},
  discardOnRejection:[],keep:{keep:'original'},resolved:true,finalDiscard:['EN028'],closed:true});
});

test('LT150 ends the owner’s turn once per Scenario, including after Trade, then works in the next Quest', async ({page})=>{
 test.setTimeout(90000);
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready()
  &&window.ascQuestTransition33626?.ready());
 const actual=await page.evaluate(async()=>{
  init('Q001',['Aldric','Lyra']);
  lobbySetMultiplayerControls('local','ORB-SCENARIO-TRADE','Aldric');
  lobbyClose();g.activeHero='Aldric';
  g.tiles['0,0'].enemies=[];
  g.actions=2;g.lyra.actions=2;
  addInventoryItem('Aldric','LT150','loot',1);
  render();
  const owner=()=>({actions:g.actions,hand:g.heroHand.length,activation:structuredClone(g.statusActivation33627),
   qty:countInventoryItem('Aldric','LT150')});
  const before=owner();
  const first=await extraTurn33621('Aldric');
  const after=owner();
  const chained=await extraTurn33621('Aldric');
  tradeCarried('Aldric','loot:LT150','Lyra');
  passHero32521();
  g.activeHero='Lyra';render();
  const read=()=>({actions:g.lyra.actions,hand:g.lyraHand.length,qty:countInventoryItem('Lyra','LT150')});
  const transferred=read();
  const denied=await extraTurn33621('Lyra');
  const afterDenied=read();
  g.campaign.day+=1;
  g.campaign.questStatus.Q001='Completed';
  g.campaign.afterQuestExplore32920={active:true,quest:'Q001'};
  const victory=await extraTurn33621('Lyra');
  g.campaign.afterQuestExplore32920.active=false;
  g.campaign.questStatus.Q002='Available';g.campaign.downtime=true;
  startCampaignQuest('Q002');
  g.activeHero='Lyra';render();
  const nextScenario=read();
  const next=await extraTurn33621('Lyra');
  return {before,first,after,chained,transferred,denied,afterDenied,victory,quest:g.campaign.currentQuest,
   nextScenario,next,afterNext:read()};
 });
 expect(actual.first.extraTurn).toBe('LT150');
 expect(actual.before).toMatchObject({actions:2,qty:1});
 expect(actual.after).toMatchObject({actions:3,hand:actual.before.hand+2,qty:1});
 expect(actual.after.activation.end).toBe(actual.before.activation.start);
 expect(actual.after.activation.start).not.toBe(actual.before.activation.start);
 expect(actual.chained.error).toBeTruthy();
 expect(actual.transferred.qty).toBe(1);
 expect(actual.denied.error).toBeTruthy();expect(actual.afterDenied).toEqual(actual.transferred);
 expect(actual.victory.error).toBeTruthy();
 expect(actual.quest).toBe('Q002');
 expect(actual.next.extraTurn).toBe('LT150');
 expect(actual.afterNext).toEqual({actions:3,hand:actual.nextScenario.hand+2,qty:1});
});

test('LT150 the room carries the single exhausted Orb across a committed transfer and a different Hero’s turn',async({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);g.tiles['0,0'].enemies=[];
  addInventoryItem('Aldric','LT150','loot',1);
  return {game:g};
 });
 try{
  const [owner,recipient]=r.pages;
  expect((await r.rpc(owner,'MECHANICS_COMMAND','EXTRA_TURN')).type).toBe('MECHANICS_COMMAND_ACK');
  const prior=await owner.evaluate(()=>roomMessages.filter(message=>message.type==='RESOURCE_STATE').length);
  await r.send(owner,'REQUEST_RESOURCE_STATE',{});
  await owner.waitForFunction(n=>roomMessages.filter(message=>message.type==='RESOURCE_STATE').length>n,prior);
  const {seq,resources}=await owner.evaluate(()=>roomMessages.filter(message=>message.type==='RESOURCE_STATE').at(-1).data);
  const copy=resources.inventory.Aldric.find(row=>row.id==='LT150');
  expect(copy.qty).toBe(1);
  resources.inventory.Aldric=resources.inventory.Aldric.filter(row=>row!==copy);
  resources.inventory.Lyra.push(copy);
  expect((await r.rpc(owner,'RESOURCE_COMMAND','',{baseSeq:seq,resources})).type).toBe('RESOURCE_COMMAND_ACK');
  expect((await r.rpc(owner,'TURN_COMMAND','PASS')).type).toBe('TURN_COMMAND_ACK');
  expect((await r.rpc(recipient,'TURN_COMMAND','CLAIM_TURN')).type).toBe('TURN_COMMAND_ACK');
  const before=await r.game();
  expect(before.inventory.Lyra.filter(row=>row.id==='LT150')).toEqual([copy]);
  expect(before.inventory.Aldric.some(row=>row.id==='LT150')).toBe(false);
  const again=await r.rpc(recipient,'MECHANICS_COMMAND','EXTRA_TURN');
  expect(again.type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(again.data.reason).toMatch(/once per Scenario/);
  const after=await r.game();
  expect(after.extraTurns33621.used).toEqual(before.extraTurns33621.used);
  expect(after.lyra.actions).toBe(before.lyra.actions);
  expect(after.lyraHand).toEqual(before.lyraHand);
  expect(after.inventory.Lyra).toEqual(before.inventory.Lyra);
 }finally{await r.close();}
});

test('EQ086 Chain Shirt adds exactly two Armor to an actual Enemy hit and no bonus effect',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
 const measured=await page.evaluate(async()=>{
  const statuses=hero=>[...(ascStatusRules33627.body(g,hero).conditions||[])];
  const read=()=>({equipmentArmor:equipmentArmor('Rowan'),totalArmor:heroArmorValue('Rowan'),
   attack:heroAttackValueFor('Rowan'),range:equipmentRange('Rowan'),status:statuses('Rowan'),max:heroMaxHp('Rowan')});
  async function fight(armor){
   init('Q003',['Rowan']);lobbyClose();g.activeHero='Rowan';
   g.equipped.Rowan={Weapon:'EQ045',Armor:null,Shield:null,Offhand:null,Accessory:[]};
   const body=runtimeHeroState('Rowan');body.hp=9;body.hand=[];body.conditions=[];
   const before=read();
   if(armor){addInventoryItem('Rowan','EQ086','equipment');equipInventoryItem('Rowan','equipment:EQ086');}
   const equipped=read();
   const enemy=encounterEnemy320('E001');enemy.attack=6;
   g.tiles['0,0'].enemies=[enemy];g.phase='Enemy Phase';
   const original=Math.random;Math.random=()=>0;
   try{await ascEnemyRuntime1074.activate(enemy)}finally{Math.random=original}
   return {before,equipped,after:read(),lost:9-body.hp,shirt:g.equipped.Rowan.Armor};
  }
  return {bare:await fight(false),shirt:await fight(true)};
 });
 const {bare,shirt}=measured;
 expect(bare.lost).toBeGreaterThan(2);
 expect(shirt.before).toEqual(bare.before);
 expect(shirt.equipped).toEqual({...bare.equipped,equipmentArmor:2,totalArmor:bare.equipped.totalArmor+2});
 expect(shirt.shirt).toBe('EQ086');
 expect(shirt.lost).toBe(bare.lost-2);
 expect(shirt.after).toEqual({...bare.after,equipmentArmor:2,totalArmor:bare.after.totalArmor+2});
});

test('EQ097 adjusts Maximum Health by two while equipped and never heals damage on render',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEquipmentLootParity33612);
 const measured=await page.evaluate(()=>{
  init('Q003',['Rowan']);lobbyClose();g.activeHero='Rowan';
  g.equipped.Rowan.Accessory=[];
  const hero=runtimeHeroState('Rowan'),base=heroMaxHp('Rowan');hero.hp=base-1;
  const health=()=>({actual:hero.hp,max:heroMaxHp('Rowan'),sharedMax:ascStatusRules33627.maxHp(g,'Rowan'),
   slots:[...g.equipped.Rowan.Accessory],carried:heroInventory('Rowan').filter(row=>row.id==='EQ097').reduce((n,row)=>n+row.qty,0)});
  addInventoryItem('Rowan','EQ097','equipment');
  const before=health();
  equipInventoryItem('Rowan','equipment:EQ097');
  const equipped=health();
  healHeroBy('Rowan',10,'Restore to the current Maximum Health');
  const healed=health();
  damageHeroBy('Rowan',2,'Deal 2 damage to the wearer');
  render();
  const damaged=health();
  healHeroBy('Rowan',10,'Restore to the current Maximum Health');
  unequipItem('Rowan','Accessory');
  addInventoryItem('Rowan','EQ100','equipment');
  equipInventoryItem('Rowan','equipment:EQ100');
  return {base,before,equipped,healed,damaged,replacement:health()};
 });
 const {base,before,equipped,healed,damaged,replacement}=measured;
 expect(before).toEqual({actual:base-1,max:base,sharedMax:base,slots:[],carried:1});
 expect(equipped).toEqual({actual:base-1,max:base+2,sharedMax:base+2,slots:['EQ097'],carried:0});
 expect(healed).toEqual({...equipped,actual:base+2});
 expect(damaged).toEqual({...equipped,actual:base});
 expect(replacement).toEqual({actual:base,max:base,sharedMax:base,slots:['EQ100'],carried:1});
});

test('EQ097 room removal caps Health once at the original Maximum Health and retains the carried Amulet',async({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);
  g.equipped.Aldric.Accessory=['EQ097'];
  g.hp=ascStatusRules33627.maxHp(g,'Aldric');
  return {game:g};
 });
 try{
  const [owner,peer]=r.pages,before=await r.game();
  await r.send(owner,'REQUEST_RESOURCE_STATE',{});
  await owner.waitForFunction(()=>roomMessages.some(message=>message.type==='RESOURCE_STATE'));
  const {seq,resources}=await owner.evaluate(()=>roomMessages.filter(message=>message.type==='RESOURCE_STATE').at(-1).data);
  expect(resources.equipped.Aldric.Accessory).toEqual(['EQ097']);
  resources.equipped.Aldric.Accessory=[];
  resources.inventory.Aldric.push({id:'EQ097',key:'equipment:EQ097',kind:'equipment',qty:1});
  const removed=await r.rpc(owner,'RESOURCE_COMMAND','',{baseSeq:seq,resources});
  expect(removed.type).toBe('RESOURCE_COMMAND_ACK');
  await peer.waitForFunction(hp=>roomMessages.some(message=>message.type==='HERO_STATE'&&message.data.heroes.Aldric.hp===hp),before.hp-2);
  const after=await r.game();
  expect(after.hp).toBe(before.hp-2);
  expect(after.equipped.Aldric.Accessory).toEqual([]);
  expect(after.inventory.Aldric.filter(row=>row.id==='EQ097')).toMatchObject([{kind:'equipment',qty:1}]);
  expect(after.actions).toBe(before.actions);
  await r.send(owner,'RESOURCE_COMMAND',{id:removed.data.id,op:'',hero:'Aldric',round:1,baseSeq:seq,resources});
  expect((await r.game()).hp).toBe(after.hp);
 }finally{await r.close();}
});
