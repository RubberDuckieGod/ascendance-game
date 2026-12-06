const {test,expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');

test('LT018 stuns only the selected living Enemy here and discards the physical card',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready());
 const settled=page.evaluate(async()=>{
  init('Q003',['Aldric']);
  lobbySetMultiplayerControls('local','THUNDERSTONE-LOCATION','Aldric');lobbyClose();g.activeHero='Aldric';
  const origin=g.tiles['0,0'],other=structuredClone(origin),first=encounterEnemy320('E001'),chosen=encounterEnemy320('E001');
  const distant=encounterEnemy320('E001');
  chosen.name='Thunderstone target';
  Object.assign(origin,{enemies:[first,chosen],edges:{E:true}});
  Object.assign(other,{id:'L001',name:'Nearby Location',enemies:[distant],edges:{W:true}});
  g.tiles['1,0']=other;
  addInventoryItem('Aldric','LT018','loot',1);
  const read=()=>({actions:g.actions,inventory:countInventoryItem('Aldric','LT018'),discard:g.lootDiscard.filter(id=>id==='LT018').length,
   figures:[first,chosen,distant].map(enemy=>({hp:enemy.hp,stunned:ascStatusRules33627.has(enemy,'Stunned')}))});
  const before=read();
  await useConsumable('Aldric','loot:LT018');
  const after=read();
  await useConsumable('Aldric','loot:LT018');
  const retried=read(),hpBefore=g.hp;
  await ascEnemyRuntime1074.activate(chosen);
  return {before,after,retried,afterActivation:read(),hpBefore,heroHpAfter:g.hp};
 });
 const choice=page.getByRole('dialog',{name:'Thunderstone',exact:true});
 await choice.getByRole('button',{name:'Thunderstone target',exact:true}).click();
 const result=await settled;
 expect(result.before.inventory).toBe(1);
 const figures=result.before.figures.map((figure,index)=>({...figure,stunned:index===1}));
 expect(result.after).toEqual({...result.before,actions:result.before.actions-1,inventory:0,discard:result.before.discard+1,figures});
 expect(result.retried).toEqual(result.after);
 expect(result.afterActivation).toEqual({...result.after,figures:result.before.figures});
 expect(result.heroHpAfter).toBe(result.hpBefore);
});

test('room LT018 rejects remote or off-turn targets, honors Ward, and commits the final Action and discard together',async({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);
  const origin=g.tiles['0,0'],other=structuredClone(origin);
  const warded=encounterEnemy320('E001'),normal=encounterEnemy320('E001'),distant=encounterEnemy320('E001');
  warded.conditions=['Ward'];
  Object.assign(origin,{enemies:[warded,normal],edges:{E:true}});
  Object.assign(other,{id:'L001',name:'Nearby Location',enemies:[distant],edges:{W:true}});
  g.tiles['1,0']=other;
  g.inventory.Aldric.push({key:'loot:LT018',kind:'loot',id:'LT018',qty:'2'});
  return {game:g};
 });
 try{
  const [owner,peer]=r.pages;
  const use=(page,enemyId)=>r.rpc(page,'MECHANICS_COMMAND','DAMAGE_CONSUMABLE_1089',{itemKey:'loot:LT018',enemyId});
  const read=async()=>{
   const g=await r.game(),enemies=[...g.tiles['0,0'].enemies,...g.tiles['1,0'].enemies];
   return {turn:g.roomAuthority3300.turnHero,actions:g.actions,quantity:Number(g.inventory.Aldric.find(row=>row.id==='LT018')?.qty||0),
    discard:g.lootDiscard.filter(id=>id==='LT018').length,
    enemies:enemies.map(enemy=>({id:enemy.roomEnemyId3301,hp:enemy.hp,conditions:enemy.conditions}))};
  };
  const before=await read(),[warded,normal,distant]=before.enemies;
  expect(before.quantity).toBe(2);
  expect((await use(owner,distant.id)).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect((await use(peer,warded.id)).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(await read()).toEqual(before);
  const blocked=await use(owner,warded.id);
  expect(blocked.data.result).toMatchObject({cost:1,stunned:false,damage:0});
  const afterWard={...before,actions:2,quantity:1,discard:before.discard+1,
   enemies:[{...warded,conditions:[]},normal,distant]};
  expect(await read()).toEqual(afterWard);
  await r.send(owner,'MECHANICS_COMMAND',{id:blocked.data.id,op:'DAMAGE_CONSUMABLE_1089',hero:'Aldric',round:1,itemKey:'loot:LT018',enemyId:warded.id});
  await owner.waitForFunction(id=>roomMessages.some(message=>message.type==='MECHANICS_COMMAND_ACK'&&message.data?.id===id&&message.data.duplicate===true),blocked.data.id);
  expect(await read()).toEqual(afterWard);
  expect((await r.rpc(owner,'TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type).toBe('TURN_COMMAND_ACK');
  const last=await use(owner,normal.id);
  expect(last.data.result).toMatchObject({cost:1,stunned:true,damage:0});
  const after={...before,turn:null,actions:0,quantity:0,discard:before.discard+2,
   enemies:[{...warded,conditions:[]},{...normal,conditions:['Stunned']},distant]};
  await peer.waitForFunction(({enemyId,discard})=>roomMessages.some(message=>{
   const state=message.type==='STATE'&&message.data?.game;
   return state&&state.roomAuthority3300?.turnHero===null&&state.actions===0&&!state.inventory.Aldric.some(row=>row.id==='LT018')&&
    state.lootDiscard.filter(id=>id==='LT018').length===discard&&
    state.tiles['0,0'].enemies.some(enemy=>enemy.roomEnemyId3301===enemyId&&enemy.conditions.includes('Stunned'));
  }),{enemyId:normal.id,discard:after.discard},{timeout:20000});
  expect(await read()).toEqual(after);
  expect((await use(owner,normal.id)).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(await read()).toEqual(after);
 }finally{await r.close();}
});
