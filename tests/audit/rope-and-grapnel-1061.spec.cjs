const {test,expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');

function setRopeMap(){
 const origin=g.tiles['0,0'];
 Object.assign(origin,{enemies:[],edges:{N:1,E:1,S:1},visited:true,enc:false,traits:['Difficult Terrain'],rubble1058:1});
 g.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:[],enemies:[],edges:{W:1},visited:true,enc:false};
 g.tiles['0,1']={id:'L002',name:'Fractured path',terrain:'Forest',traits:[],enemies:[],edges:{N:{open:true,fractured:true}},visited:true,enc:false};
 g.tiles['0,-1']={id:'L005',name:'Face-down path',terrain:'Ruins',traits:[],enemies:[],edges:{S:1},faceDown:true,enc:false};
 g.tiles['3,0']={id:'L006',name:'Disconnected path',terrain:'Forest',traits:[],enemies:[],edges:{W:1},visited:true,enc:false};
 g.lootDiscard=['LT015'];
 addInventoryItem('Aldric','LT025','loot',2);
}

test('LT025 solo ignores Difficult Terrain and rubble once, preserving item on cancel or Rooted',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascEnemyRuntime1074?.ready());
 const result=await page.evaluate(async(source)=>{
  init('Q003',['Aldric']);lobbySetMultiplayerControls('local','ROPE','Aldric');lobbyClose();
  (0,eval)('('+source+')')();g.actions=1;
  const read=()=>({actions:g.actions,pos:{...g.hero},qty:countInventoryItem('Aldric','LT025'),discard:[...g.lootDiscard]});
  let asked,answer=null;
  const original=window.prompt;window.prompt=(message)=>{asked=message;return answer};
  try{
   const before=read();await useConsumable('Aldric','loot:LT025');const cancelled=read();
   answer='1';g.conditions=['Rooted'];const refused=await useConsumable('Aldric','loot:LT025');const refusedState=read();
   g.conditions=[];const used=await useConsumable('Aldric','loot:LT025');return {asked,before,cancelled,refused,refusedState,used,after:read()};
  }finally{window.prompt=original}
 },setRopeMap.toString());
 expect(result.asked).toContain('Woodland Clearing');expect(result.asked).not.toMatch(/Fractured|Face-down|Disconnected/);
 expect(result.refused.error).toMatch(/Rooted/);
 expect(result.cancelled).toEqual(result.before);expect(result.refusedState).toEqual(result.before);
 expect(result.used).toMatchObject({itemId:'LT025',cost:1});
 expect(result.after).toEqual({pos:{x:1,y:0},actions:0,qty:1,discard:['LT015','LT025']});
});

test('LT025 solo entry into Treasure Vault still queues its once-per-Quest Hidden Traps roll',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascPartyResourceExtras1058&&window.ascPartyResourceEntry1058);
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 const result=await page.evaluate(async()=>{
  init('Q006',['Aldric']);
  lobbySetMultiplayerControls('local','ROPE-VAULT','Aldric');lobbyClose();
  const origin=g.tiles['0,0'];
  Object.assign(origin,{terrain:'Fortress',edges:{N:true},enemies:[],visited:true,enc:false});
  g.tiles['0,-1']={...structuredClone(origin),id:'L025',name:'Treasure Vault',edges:{S:true},visited:false};
  g.activeHero='Aldric';g.actions=2;g.lootDiscard=[];
  addInventoryItem('Aldric','LT025','loot',1);
  const before=ascPartyResourceExtras1058.pending(g);
  const used=await useConsumable('Aldric','loot:LT025');
  const first=ascPartyResourceExtras1058.pending(g);
  ascPartyResourceEntry1058('Aldric',{x:0,y:0},{x:0,y:-1});
  return {before,used,first,repeated:ascPartyResourceExtras1058.pending(g),position:g.hero,actions:g.actions,
   quantity:countInventoryItem('Aldric','LT025'),discard:g.lootDiscard};
 });
 expect(result.before).toBeFalsy();
 expect(result.used).toMatchObject({itemId:'LT025',cost:1});
 expect(result.first).toMatchObject({kind:'hazard',source:'L025_TRAP',actor:'Aldric',tileKey:'0,-1',result:expect.any(Number)});
 expect(result.repeated).toEqual(result.first);
 expect(result).toMatchObject({position:{x:0,y:-1},actions:1,quantity:0,discard:['LT025']});
});

test('LT025 room authorizes one connected revealed Move and physical discard, rejects illegal destinations and replay',async({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);
  const origin=g.tiles['0,0'];Object.assign(origin,{enemies:[],edges:{N:1,E:1,S:1},visited:true,enc:false,traits:['Difficult Terrain'],rubble1058:1});
  g.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:[],enemies:[],edges:{W:1},visited:true,enc:false};
  g.tiles['0,1']={id:'L002',name:'Fractured path',terrain:'Forest',traits:[],enemies:[],edges:{N:{open:true,fractured:true}},visited:true,enc:false};
  g.tiles['0,-1']={id:'L005',name:'Face-down path',terrain:'Ruins',traits:[],enemies:[],edges:{S:1},faceDown:true,enc:false};
  addInventoryItem('Aldric','LT025','loot',2);return {game:g};
 });
 try{
  const [owner,peer]=r.pages,op='ROPE_GRAPNEL_1061',itemKey='loot:LT025';
  const use=(page,tileKey)=>r.rpc(page,'MECHANICS_COMMAND',op,{tileKey,itemKey});
  const before=await r.game();
  expect((await use(peer,'1,0')).type).toBe('MECHANICS_COMMAND_REJECTED');
  for(const invalid of ['0,1','0,-1','2,0'])expect((await use(owner,invalid)).type).toBe('MECHANICS_COMMAND_REJECTED');
  const rejected=await r.game();
  expect(rejected).toMatchObject({hero:before.hero,actions:before.actions,inventory:before.inventory,lootDiscard:before.lootDiscard});
  const used=await use(owner,'1,0');
  expect(used.type,used.data.reason).toBe('MECHANICS_COMMAND_ACK');expect(used.data.result).toMatchObject({itemId:'LT025',cost:1});
  const after=await r.game();
  expect(after).toMatchObject({hero:{x:1,y:0},actions:before.actions-1,lootDiscard:[...before.lootDiscard,'LT025']});
  expect(after.inventory.Aldric.find(row=>row.id==='LT025').qty).toBe(1);
  await r.send(owner,'MECHANICS_COMMAND',{op,itemKey,tileKey:'1,0',id:used.data.id,hero:'Aldric',round:1});
  const replay=await r.game();expect(replay).toMatchObject({hero:after.hero,actions:after.actions,inventory:after.inventory,lootDiscard:after.lootDiscard});
 }finally{await r.close()}
});
