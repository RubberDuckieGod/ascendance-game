'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-blessed-morningstar-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-10000)});
 server={url,dir,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){
  const done=once(child,'exit');child.kill('SIGTERM');await done;
 }
 await fs.rm(dir,{recursive:true,force:true});
});


async function open(page){
 const targets=[];
 page.on('dialog',async dialog=>{
  const text=dialog.message();
  const line=targets[0]&&text.split(/\r?\n|\\n/).find(row=>row.includes(targets[0]));
  const index=line?.match(/^\s*(\d+)\./)?.[1];
  if(dialog.type()==='prompt'&&index){targets.shift();return dialog.accept(index);}
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhaseSync33625?.ready());
 await page.evaluate(()=>{
  window.morningstarPackets=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){
   if(['COMBAT_COMMAND_ACK','ENEMY_CHOICE_REJECTED1074','ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_OFFER1074','ROUND_RESOLVE_REJECTED'].includes(message.type))
    morningstarPackets.push(message);
   return receive.apply(this,arguments);
  };
 });
 return targets;
}
async function seed(page,{room=false,counter=null}={}){
 return page.evaluate(({room,counter})=>{
  const wearer=counter||'Aldric',peer=counter||'Lyra';
  init('Q013',room?['Aldric',peer]:['Aldric']);lobbyClose();
  lobbySetMultiplayerControls('local','LOCAL-MORNINGSTAR','Aldric');
  g.campaign.instanceId32537='native-morningstar-combat';
  Object.assign(g,{activeHero:'Aldric',turnHero:'Aldric',phase:'Hero Phase',round:1,actions:3,hp:5,
   hero:{x:0,y:0},heroHand:[],heroDeck:[],heroDiscard:[],conditions:[],adventureLog:[]});
  const printed=g.pool.find(tile=>tile.id==='L052');
  if(!printed)throw Error('Missing the printed Campaign II road.');
  const origin={...printed,edges:{},enc:false,revealed:true,visited:true,revealResolved:true,enemies:[]};
  g.tiles={'0,0':origin,'2,0':{...structuredClone(origin),id:'L053',name:'Isolated road'}};
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ024');
  if(index<0)throw Error('Missing the finite Rare Blessed Morningstar.');
  stock.splice(index,1);
  addInventoryItem(wearer,'EQ024','equipment',1);
  equipInventoryItem(wearer,'equipment:EQ024');
  if(g.equipped[wearer].Weapon!=='EQ024')throw Error('Blessed Morningstar did not equip.');

  const token='native-morningstar-crypt';
  g.activeEncounter320={id:'EN039',name:'Gravebound Patrol',token,origin:{x:0,y:0}};
  const make=(id,label,hp)=>({...encounterEnemy320(id),name:label,enemyUid1074:label,hp,max:hp,
   encounterToken:token});
  let held=null;
  if(counter){
   g.hero.x=2;
   const armor=g.equipmentDecks.Epic,plate=armor.indexOf('EQ093');
   if(plate<0)throw Error('Missing the prepared armor.');
   armor.splice(plate,1);
   addInventoryItem(wearer,'EQ093','equipment',1);
   equipInventoryItem(wearer,'equipment:EQ093');
   const body=ascStatusRules33627.body(g,wearer);
   Object.assign(body,{x:0,y:0,hp:4,actions:0,conditions:['Protected',{name:'Barrier',remaining:2}]});
   if(wearer==='Lyra'){
    held=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard].find(card=>card.id==='H002-010');
    g.lyraHand=[held];g.lyraDeck=[];g.lyraDiscard=[];
   }else{
    held=[...body.hand,...body.deck,...body.discard].find(card=>card.id==='H009-018');
    body.hand=[held];body.deck=[];body.discard=[];
   }
   if(!held?.uid)throw Error('Missing the actual held Hero Reaction.');
   origin.enemies=[{...make('E040','Undead attacker',1),attack:0}];
  }else{
   if(room){Object.assign(g.lyra,{x:2,y:0,actions:0});g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];}
   origin.enemies=[make('E033','Ordinary enemy',18),make('E041','Undead living target',18),make('E041','Undead defeated target',1)];
  }
  if(room){
   g.adventureStarted32723=true;
   g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
    started:{Aldric:true,[peer]:false},actions:{Aldric:3,[peer]:0},startSeqByHero:{Aldric:1,[peer]:0},
    passed:{Aldric:false,[peer]:false},activationSeq:1,seq:4};
  }
  render();
  const state=serializableGameState();
  if(room)state.adventureStarted32723=true;
  return {state,uid:held?.uid};
 },{room,counter});
}
function view(wearer='Aldric'){
 const body=ascStatusRules33627.body(g,wearer),enemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 const hand=wearer==='Lyra'?g.lyraHand:body.hand,discard=wearer==='Lyra'?g.lyraDiscard:body.discard;
 return {round:g.round,phase:g.phase,hp:body.hp,actions:body.actions,weapon:g.equipped[wearer]?.Weapon,
  enemies:Object.fromEntries(enemies.map(enemy=>[enemy.enemyUid1074,enemy.hp])),uses:g.divineResolve1061||[],
  hand:hand?.map(card=>card.uid)||[],discard:discard?.map(card=>card.uid)||[],kills:g.heroKills3259?.[wearer]||0,
  log:g.adventureLog.slice(0,25),packets:window.morningstarPackets?.map(msg=>({type:msg.type,data:msg.data?.reason||msg.data?.divineResolve}))};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function pass(page){
 const button=page.locator('#pass32521');
 await expect(button).toBeEnabled();await button.click();
}
async function basic(page,queue,name){
 queue.push(name);
 const button=page.locator('#attack');
 await expect(button).toBeEnabled();await button.click();
}
for(const room of [false,true])test(`Blessed Morningstar’s real Basic Attack gains exactly two against Undead and an Undead defeat heals in ${room?'two-client play':'solo play'}`,async({browser},info)=>{
 const ownerContext=await browser.newContext(),owner=await ownerContext.newPage();
 const observerContext=room?await browser.newContext():null,observer=observerContext?await observerContext.newPage():owner;
 try{
  const targets=await open(owner);
  if(room)await open(observer);
  const {state}=await seed(owner,{room});
  if(room){
   const code='MORNINGSTAR'+Date.now();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');await join(observer,code,'Lyra');
  }
  await basic(owner,targets,'Ordinary enemy');
  await expect.poll(()=>observer.evaluate(view)).toMatchObject({weapon:'EQ024',hp:5,actions:2,uses:[]});
  await expect.poll(async()=>(await observer.evaluate(view)).enemies['Ordinary enemy']).toBeLessThan(18);
  const ordinary=await observer.evaluate(view);
  const ordinaryDamage=18-ordinary.enemies['Ordinary enemy'];
  expect(ordinaryDamage).toBeGreaterThan(0);
  await basic(owner,targets,'Undead living target');
  await expect.poll(()=>observer.evaluate(view)).toMatchObject({hp:5,actions:1,uses:[],
   enemies:{'Undead living target':18-ordinaryDamage-2}});
  const enemyId=await owner.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='Undead defeated target').roomEnemyId3301);
  await basic(owner,targets,'Undead defeated target');
  await expect.poll(()=>observer.evaluate(view)).toMatchObject({hp:7,actions:0});
  const completed=await observer.evaluate(view);
  expect(completed.enemies).not.toHaveProperty('Undead defeated target');
  expect(completed.uses).toHaveLength(1);
  if(room){
   expect(enemyId).toBeTruthy();
   await expect.poll(()=>owner.evaluate(()=>morningstarPackets.find(msg=>msg.type==='COMBAT_COMMAND_ACK'&&msg.data.divineResolve)?.data.divineResolve)).toEqual([
    {hero:'Aldric',enemyId,amount:2}
   ]);
  }
 }catch(error){
  for(const [label,client] of [['owner',owner],...(room?[['observer',observer]]:[])]){
   const diagnostics=await client.evaluate(view).catch(()=>null);
   await info.attach(label+' normal Morningstar combat',{contentType:'application/json',body:JSON.stringify(diagnostics)});
  }
  throw error;
 }finally{await Promise.allSettled([ownerContext.close(),observerContext?.close()])}
});

for(const counter of ['Kael','Lyra'])test(`Blessed Morningstar recovers from ${counter==='Kael'?'the free Counter Strike':'Uncanny Reflexes'} after a witnessed Undead defeat`,async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(worker),open(owner)]);
  const {state,uid}=await seed(worker,{room:true,counter}),code='COUNTERMORNINGSTAR'+counter.toUpperCase()+Date.now();
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await join(worker,code,'Aldric');await join(owner,code,counter);
  const enemyId=await worker.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='Undead attacker').roomEnemyId3301);
  expect(enemyId).toBeTruthy();
  await pass(worker);
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(counter=>ascRoomTurn33618.state()?.turnHero===counter,counter);
  await pass(owner);
  if(counter==='Kael'){
   const button=owner.locator('#reactionOverlay').getByRole('button',{name:'Use Counter Strike (0 Actions)',exact:true});
   await expect(button).toBeVisible({timeout:10000});await button.click();
  }else{
   const dialog=owner.getByRole('dialog',{name:'Uncanny Reflexes',exact:true});
   await expect(dialog).toBeVisible();
   await expect(worker.getByRole('dialog',{name:'Uncanny Reflexes',exact:true})).toBeHidden();
   await dialog.getByRole('button',{name:'After this Attack, make a basic Attack against the attacker if legal',exact:true}).click();
  }
  await expect.poll(()=>owner.evaluate(view,counter),{timeout:20000}).toMatchObject({round:2,weapon:'EQ024',hp:6,discard:[uid]});
  const result=await owner.evaluate(view,counter);
  expect(result.enemies).not.toHaveProperty('Undead attacker');
  expect(result.uses).toHaveLength(1);
  const verified=await worker.evaluate(()=>morningstarPackets.find(msg=>msg.type==='ENEMY_CHOICE_RESULT1074'&&msg.data.divineResolve)?.data.divineResolve);
  expect(verified).toEqual({hero:counter,enemyId,used:true,heal:2,encounter:result.uses[0]});
 }catch(error){
  for(const [label,page] of [['worker',worker],['owner',owner]]){
   const diagnostics=await page.evaluate(view,counter).catch(()=>null);
   await info.attach(label+' Morningstar counter',{contentType:'application/json',body:JSON.stringify(diagnostics)});
  }
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
