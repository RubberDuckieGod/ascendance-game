const {test,expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');

test('LT026 uses a legal Simple Trap Interact for free and preserves the set when the action is unavailable',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready());
 const result=await page.evaluate(async()=>{
  const cases=[];
  for(const mode of ['available','absent','finished','stunned','passed','engaged']){
   init('Q003',['Aldric']);
   lobbySetMultiplayerControls('local','LOCKPICK-TRAP','Aldric');
   lobbyClose();g.activeHero='Aldric';
   const origin=g.tiles['0,0'];
   Object.assign(origin,{enemies:[],simpleTrap:true,restrictions:[{type:'Simple Trap',action:'interact'}]});
   if(mode!=='absent')origin.interaction={gold:25};
   if(mode==='finished')origin.interactionResolved33621=true;
   addInventoryItem('Aldric','LT026','loot',1);
   if(mode==='stunned')g.conditions=['Stunned'];
   if(mode==='passed')(g.passedHeroes32521??={}).Aldric=true;
   if(mode==='engaged')origin.enemies=[encounterEnemy320('E001')];
   const read=()=>({quantity:countInventoryItem('Aldric','LT026'),gold:g.gold,actions:g.actions,
    trap:origin.simpleTrap,bypassed:Boolean(origin.lockpickBypassed33621),interacted:Boolean(origin.interactionResolved33621),
    searches:origin.searchCount,deck:g.searchDeck.map(card=>card.id),discard:[...g.lootDiscard]});
   const before=read();
   const use=await useConsumable('Aldric','loot:LT026');
   const after=read();
   await useConsumable('Aldric','loot:LT026');
   cases.push({mode,before,use,after,retried:read()});
  }
  return cases;
 });
 for(const {mode,before,use,after,retried} of result){
  if(mode==='available'){
   expect(use).toEqual({interacted:true,gold:25});
   expect(after).toEqual({...before,quantity:0,gold:before.gold+25,trap:false,bypassed:true,interacted:true,discard:[...before.discard,'LT026']});
  }else{
   const reasons={absent:/No associated Interact/,finished:/No associated Interact/,
    stunned:/Stunned/,passed:/active Hero/,engaged:/Engaged/};
   expect(use.error,mode).toMatch(reasons[mode]);
   expect(after).toEqual(before);
  }
  expect(retried).toEqual(after);
 }
});

test('LT026 authentic room Simple Trap Interact rejects off-turn use and commits once without an Action',async({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);
  Object.assign(g.tiles['0,0'],{enemies:[],simpleTrap:true,restrictions:[{type:'Simple Trap',action:'interact'}],interaction:{gold:25}});
  addInventoryItem('Aldric','LT026','loot',1);
  return {game:g};
 });
 try{
  const [owner,peer]=r.pages;
  const use=page=>r.rpc(page,'MECHANICS_COMMAND','LOCKPICK');
  const before=await r.game();
  const denied=await use(peer);
  expect(denied.type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(denied.data.reason).toMatch(/current Hero/);
  const refused=await r.game();
  expect(refused.inventory).toEqual(before.inventory);
  expect(refused.lootDiscard).toEqual(before.lootDiscard);
  expect(refused.gold).toBe(before.gold);
  expect(refused.tiles['0,0'].simpleTrap).toBe(true);
  const used=await use(owner);
  expect(used.type).toBe('MECHANICS_COMMAND_ACK');
  expect(used.data.result).toEqual({interacted:true,gold:25});
  const after=await r.game();
  expect(after.actions).toBe(before.actions);
  expect(after.gold).toBe(before.gold+25);
  expect(after.inventory.Aldric.some(row=>row.id==='LT026')).toBe(false);
  expect(after.lootDiscard).toEqual([...before.lootDiscard,'LT026']);
  expect(after.tiles['0,0']).toMatchObject({simpleTrap:false,interactionResolved33621:true,lockpickBypassed33621:true});
  expect((await use(owner)).type).toBe('MECHANICS_COMMAND_REJECTED');
  const replayed=await r.game();
  expect(replayed.actions).toBe(after.actions);expect(replayed.gold).toBe(after.gold);
  expect(replayed.inventory).toEqual(after.inventory);
  expect(replayed.lootDiscard).toEqual(after.lootDiscard);
 }finally{await r.close();}
});
