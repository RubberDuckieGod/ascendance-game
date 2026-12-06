const {test,expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');

test('LT017 Frost Flask slows only the chosen Enemy through its next actual activation and discards',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascEnemyRuntime1074?.ready());
 const settled=page.evaluate(async()=>{
  init('Q003',['Aldric']);
  lobbySetMultiplayerControls('local','FROST-FLASK','Aldric');lobbyClose();g.activeHero='Aldric';
  g.campaign.activeEvent='WE004';
  const origin=g.tiles['0,0'],card=structuredClone(origin);
  const here=encounterEnemy320('E001'),chosen=encounterEnemy320('E001'),distant=encounterEnemy320('E001');
  Object.assign(chosen,{name:'Frost Flask target',move:1,range:0});
  const tile=(name,edges,enemies)=>({...structuredClone(card),id:'L001',name,type:'Outdoor',terrain:'Plains',
   visited:true,firstVisitTriggered:true,traits:[],edges,enemies});
  Object.assign(origin,tile('Home',{E:true},[here]));
  g.tiles['1,0']=tile('Connected',{W:true,E:true},[chosen]);
  g.tiles['2,0']=tile('Distant',{W:true},[distant]);
  addInventoryItem('Aldric','LT017','loot',1);
  const read=()=>({actions:g.actions,quantity:countInventoryItem('Aldric','LT017'),discard:[...g.lootDiscard],
   figures:[here,chosen,distant].map(enemy=>({hp:enemy.hp,slowed:ascStatusRules33627.has(enemy,'Slowed')}))});
  const before=read();
  await useConsumable('Aldric','loot:LT017');
  const cancelled=read();
  await useConsumable('Aldric','loot:LT017');
  const used=read();
  await useConsumable('Aldric','loot:LT017');
  const repeated=read();
  const decline=setInterval(()=>{if(!document.querySelector('#reactionOverlay').classList.contains('hidden'))document.querySelector('#declineReaction').click()},20);
  try{
   ascStatusRules33627.expireRound(g,g.round);
   await ascEnemyRuntime1074.activate(here);
   const afterOther=read(),heroHp=g.hp;
   await ascEnemyRuntime1074.activate(chosen);
   const after=read(),afterSlowed={x:findE(chosen)?.x,hp:g.hp};
   await ascEnemyRuntime1074.activate(chosen);
   return {before,cancelled,used,repeated,afterOther,after,heroHp,afterSlowed,afterNextX:findE(chosen)?.x};
  }finally{clearInterval(decline)}
 });
 const choice=page.getByRole('dialog',{name:'Frost Flask',exact:true});
 await choice.getByRole('button',{name:'Keep item',exact:true}).click();
 await choice.getByRole('button',{name:'Frost Flask target',exact:true}).click();
 const result=await settled;
 const selected=result.before.figures.map((figure,index)=>({...figure,slowed:index===1}));
 const used={...result.before,actions:result.before.actions-1,quantity:0,discard:['LT017'],figures:selected};
 expect(result.before.quantity).toBe(1);
 expect(result.cancelled).toEqual(result.before);
 expect(result.used).toEqual(used);
 expect(result.repeated).toEqual(used);
 expect(result.afterOther).toEqual(used);
 expect(result.afterSlowed).toEqual({x:1,hp:result.heroHp});
 expect(result.after).toEqual({...used,figures:result.before.figures});
 expect(result.afterNextX).toBe(0);
});

test('room LT017 honors Ward, refuses out-of-range or off-turn use, and commits the final Action once',async({browser})=>{
 test.setTimeout(90000);
 const r=await room(browser,()=>{
  init('Q003',['Aldric','Lyra']);
  const origin=g.tiles['0,0'],card=structuredClone(origin);
  const here=encounterEnemy320('E001'),connected=encounterEnemy320('E001'),distant=encounterEnemy320('E001');
  here.conditions=['Ward'];g.lootDiscard=['LT015'];
  const tile=(name,edges,enemies)=>({...structuredClone(card),id:'L001',name,edges,enemies});
  Object.assign(origin,tile('Home',{E:true},[here]));
  g.tiles['1,0']=tile('Connected',{W:true,E:true},[connected]);
  g.tiles['2,0']=tile('Distant',{W:true},[distant]);
  addInventoryItem('Aldric','LT017','loot',2);
  return {game:g};
 });
 try{
  const [owner,peer]=r.pages;
  const use=(page,enemyId)=>r.rpc(page,'MECHANICS_COMMAND','DAMAGE_CONSUMABLE_1089',{itemKey:'loot:LT017',enemyId});
  const read=async()=>{
   const game=await r.game(),enemies=['0,0','1,0','2,0'].flatMap(key=>game.tiles[key].enemies);
   return {turn:game.roomAuthority3300.turnHero,actions:game.actions,
    quantity:game.inventory.Aldric.find(row=>row.id==='LT017')?.qty||0,discard:game.lootDiscard,
    enemies:enemies.map(enemy=>({id:enemy.roomEnemyId3301,hp:enemy.hp,conditions:enemy.conditions,
     duration:enemy.statusDurations33628?.Slowed?.duration}))};
  };
  const before=await read(),[warded,chosen,distant]=before.enemies;
  expect(before.quantity).toBe(2);
  expect((await use(owner,distant.id)).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect((await use(peer,chosen.id)).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(await read()).toEqual(before);
  const ward=await use(owner,warded.id);
  expect(ward.data.result).toMatchObject({cost:1,damage:0,slowed:false});
  const afterWard={...before,actions:2,quantity:1,discard:[...before.discard,'LT017'],
   enemies:[{...warded,conditions:[]},chosen,distant]};
  expect(await read()).toEqual(afterWard);
  await r.send(owner,'MECHANICS_COMMAND',{id:ward.data.id,op:'DAMAGE_CONSUMABLE_1089',hero:'Aldric',round:1,itemKey:'loot:LT017',enemyId:warded.id});
  expect(await read()).toEqual(afterWard);
  expect((await r.rpc(owner,'TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type).toBe('TURN_COMMAND_ACK');
  const last=await use(owner,chosen.id);
  expect(last.data.result).toMatchObject({cost:1,damage:0,slowed:true});
  const after={...before,turn:null,actions:0,quantity:0,discard:[...before.discard,'LT017','LT017'],
   enemies:[{...warded,conditions:[]},{...chosen,conditions:['Slowed'],duration:'Until the end of its next activation.'},distant]};
  expect(await read()).toEqual(after);
  expect((await use(owner,chosen.id)).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect(await read()).toEqual(after);
 }finally{await r.close()}
});
