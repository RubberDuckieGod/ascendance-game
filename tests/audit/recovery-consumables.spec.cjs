'use strict';
const {test,expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');

async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready());
}
function soloSeed({id,qty=1,party=['Aldric','Lyra','Rowan']}){
 init('Q003',party);lobbySetMultiplayerControls('local','RECOVERY-CONSUMABLES','Aldric');lobbyClose();
 g.activeHero='Aldric';g.round=2;g.actions=3;g.hp=5;g.conditions=[];
 g.inventory.Aldric=[{id,key:'loot:'+id,kind:'loot',qty}];g.lootDiscard=['LT004'];
 g.equipped.Aldric={Weapon:null,Offhand:null,Shield:null,Armor:null,Accessory:[]};
 if(party.includes('Lyra'))Object.assign(g.lyra,{x:0,y:0,hp:1,conditions:[]});
 if(party.includes('Rowan'))Object.assign(runtimeHeroState('Rowan'),{x:1,y:0,hp:1,conditions:['Weakened']});
 g.tiles['1,0']={...structuredClone(g.tiles['0,0']),id:'L001',enemies:[]};
 render();openInventory();
}
const useButton=(page,id)=>page.locator('#inventoryList .invCard').filter({hasText:id}).getByRole('button',{name:'Use',exact:true});
function snapshot(id){
 return {hp:g.hp,lyra:g.lyra?.hp,rowan:runtimeHeroState('Rowan')?.hp,actions:g.actions,qty:g.inventory.Aldric.find(row=>row.id===id)?.qty||0,
  discard:g.lootDiscard.slice(),armor:heroArmorValue('Aldric'),guarded:heroHasCondition('Aldric','Guarded'),
  weakened:heroHasCondition('Lyra','Weakened'),poisoned:heroHasCondition('Lyra','Poisoned'),
  hand:g.heroHand.map(card=>card.uid),deck:g.heroDeck.map(card=>card.uid),lyraHand:g.lyraHand.map(card=>card.uid)};
}
for(const [id,amount] of [['LT001',2],['LT002',4],['LT003',6]])test(`${id} native potion choice, cancellation, exact recovery and physical discard`,async({page})=>{
 let answer=null;
 const prompts=[];
 page.on('dialog',dialog=>{prompts.push(dialog.message());return answer===null?dialog.dismiss():dialog.accept(answer)});
 await open(page);await page.evaluate(soloSeed,{id,qty:2});
 const before=await page.evaluate(snapshot,id);
 await useButton(page,id).click();
 expect(await page.evaluate(snapshot,id)).toEqual(before);
 answer='2';await useButton(page,id).click();
 const healed={...before,lyra:1+amount,actions:2,qty:1,discard:['LT004',id]};
 await expect.poll(()=>page.evaluate(snapshot,id)).toEqual(healed);
 expect(prompts).toHaveLength(2);expect(prompts[0]).toContain('Lyra');expect(prompts[0]).not.toContain('Rowan');
 const max=await page.evaluate(()=>{const max=heroMaxHp('Lyra');g.lyra.hp=max-1;return max});
 await useButton(page,id).click();
 await expect.poll(()=>page.evaluate(snapshot,id)).toEqual({...healed,lyra:max,actions:1,qty:0,discard:['LT004',id,id]});
 await expect(useButton(page,id)).toHaveCount(0);
});

test('LT007 native Tonic cleanses and recovers the chosen nearby Hero without spending on cancellation',async({page})=>{
 let answer=null;
 const prompts=[];
 page.on('dialog',dialog=>{prompts.push(dialog.message());return answer===null?dialog.dismiss():dialog.accept(answer)});
 await open(page);await page.evaluate(soloSeed,{id:'LT007',qty:2});
 await page.evaluate(()=>g.lyra.conditions=['Weakened','Poisoned']);
 const before=await page.evaluate(snapshot,'LT007');
 await useButton(page,'LT007').click();expect(await page.evaluate(snapshot,'LT007')).toEqual(before);
 answer='2';await useButton(page,'LT007').click();
 const healed={...before,lyra:2,actions:2,qty:1,weakened:false,discard:['LT004','LT007']};
 await expect.poll(()=>page.evaluate(snapshot,'LT007')).toEqual(healed);
 expect(prompts[1]).not.toContain('Rowan');
 const max=await page.evaluate(()=>{const max=heroMaxHp('Lyra');g.lyra.hp=max;g.lyra.conditions.push('Weakened');return max});
 await useButton(page,'LT007').click();
 await expect.poll(()=>page.evaluate(snapshot,'LT007')).toEqual({...healed,lyra:max,actions:1,qty:0,discard:['LT004','LT007','LT007']});
});

test('LT010 native Draught gives one non-stacking Armor through Guarded and discards each use',async({page})=>{
 await open(page);await page.evaluate(soloSeed,{id:'LT010',qty:2,party:['Aldric']});
 const before=await page.evaluate(snapshot,'LT010');
 await useButton(page,'LT010').click();
 const guarded={...before,armor:before.armor+1,guarded:true,actions:2,qty:1,discard:['LT004','LT010']};
 await expect.poll(()=>page.evaluate(snapshot,'LT010')).toEqual(guarded);
 await useButton(page,'LT010').click();
 await expect.poll(()=>page.evaluate(snapshot,'LT010')).toEqual({...guarded,actions:1,qty:0,discard:['LT004','LT010','LT010']});
});

test('LT011 native Draught appends one physical discard and applies the explicit free-use waiver',async({page})=>{
 await open(page);await page.evaluate(soloSeed,{id:'LT011',party:['Aldric']});
 await page.evaluate(()=>{g.actions=4;g.freeConsumable32526=true});
 const before=await page.evaluate(snapshot,'LT011');
 await useButton(page,'LT011').click();
 await expect.poll(()=>page.evaluate(snapshot,'LT011')).toEqual({...before,actions:5,qty:0,discard:['LT004','LT011']});
 expect(await page.evaluate(()=>g.freeConsumable32526)).toBe(false);
});

for(const full of [false,true])test(`LT029 native Supplies draw the acting Hero's exact top card ${full?'at full Health':'and cap recovery'}`,async({page})=>{
 await open(page);await page.evaluate(soloSeed,{id:'LT029'});
 const max=await page.evaluate(full=>{
  const max=heroMaxHp('Aldric');g.hp=max-Number(!full);
  g.heroDeck=[{id:'H001-001',uid:'supplies-top'},{id:'H001-002',uid:'supplies-next'}];
  return max;
 },full);
 const before=await page.evaluate(snapshot,'LT029');
 await useButton(page,'LT029').click();
 await expect.poll(()=>page.evaluate(snapshot,'LT029')).toEqual({...before,hp:max,actions:2,qty:0,discard:['LT004','LT029'],
  hand:[...before.hand,'supplies-top'],deck:['supplies-next']});
 await expect(useButton(page,'LT029')).toHaveCount(0);
});

test('LT007 LT010 LT011 LT029 canonical room prices, discards, effects and action handoff agree',async({browser})=>{
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);g.hp=5;g.lyra.hp=3;g.lyra.conditions=['Weakened','Poisoned'];
  g.inventory.Aldric=['LT007','LT010','LT011','LT029'].map(id=>({kind:'loot',id,key:'loot:'+id,qty:1}));
  g.lootDiscard=['LT004'];g.heroDeck=[1,2,3,4].map(i=>({id:'H001-00'+i,uid:'canonical-card-'+i}));
  return {game:g};
 });
 try{
  const [owner,peer]=r.pages,run=(id,targetHero='Aldric')=>r.rpc(owner,'MECHANICS_COMMAND',id==='LT011'?'STAMINA_DRAUGHT':'RECOVERY_CONSUMABLE',{itemKey:'loot:'+id,targetHero});
  const before=await r.game();
  expect((await run('LT007','Rowan')).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect((await r.game()).lootDiscard).toEqual(before.lootDiscard);
  for(const [id,targetHero,cost] of [['LT011','Aldric',1],['LT007','Lyra',1],['LT010','Aldric',1],['LT029','Aldric',1]]){
   const result=await run(id,targetHero);expect(result.type,result.data.reason).toBe('MECHANICS_COMMAND_ACK');expect(result.data.result.cost).toBe(cost);
   if(id==='LT011'){
    await r.send(owner,'MECHANICS_COMMAND',{id:result.data.id,hero:'Aldric',round:1,op:'STAMINA_DRAUGHT',itemKey:'loot:LT011'});
    await owner.waitForFunction(commandId=>roomMessages.some(message=>message.type==='MECHANICS_COMMAND_ACK'&&message.data?.id===commandId&&message.data.duplicate),result.data.id);
   }
  }
  const after=await r.game();
  expect(after.lootDiscard).toEqual(['LT004','LT011','LT007','LT010','LT029']);
  expect(after.inventory.Aldric.filter(row=>['LT007','LT010','LT011','LT029'].includes(row.id))).toEqual([]);
  expect(after.hp).toBe(before.hp+2);expect(after.lyra.hp).toBe(before.lyra.hp+1);
  expect(after.lyra.conditions).toEqual(['Poisoned']);expect(after.conditions).toContain('Guarded');
  expect(after.heroHand.map(c=>c.uid)).toEqual([...before.heroHand.map(c=>c.uid),before.heroDeck[0].uid]);
  expect(after.heroDeck).toEqual(before.heroDeck.slice(1));expect(after.lyraHand).toEqual(before.lyraHand);
  expect(after.roomAuthority3300.actions.Aldric).toBe(0);expect(after.roomAuthority3300.turnHero).toBeNull();
  await peer.waitForFunction(()=>roomMessages.some(message=>message.type==='STATE'&&message.data?.game?.lootDiscard?.join(',')==='LT004,LT011,LT007,LT010,LT029'));
 }finally{await r.close()}
});
