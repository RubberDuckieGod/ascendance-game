'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

const clericTest=test.extend({server:async({},use)=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-cleric-resurrection-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',bytes=>{output=(output+bytes).slice(-6000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  }).toBe(true);
  await use({url,directory});
 }finally{
  if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  await fs.rm(directory,{recursive:true,force:true});
 }
}});

async function load(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascQuestTransition33626?.ready()&&window.ascDowntime33622&&
  window.ascPartyStash1061&&window.ascEnemyRuntime1074?.ready());
}

async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

function inspect(target){
 const rules=ascStatusRules33627,body=rules.body(g,target),position=rules.position(g,target);
 const ledger=g.campaign.partyStash1061;
 return {gold:g.gold,quest:g.campaign.currentQuest,downtime:g.campaign.downtime===true,
  ended:g.campaign.campaignEnded===true,instance:g.campaign.instanceId32537,phase:g.phase,round:g.round,
  target:{id:target,name:heroDisplayName(target),xp:g.xp[target],level:g.levels[target],status:g.campaign.heroFates?.[target]?.status,
   heroInstance:ledger?.heroInstances?.[target]??1,hp:body.hp,maximum:rules.maxHp(g,target),actions:body.actions,
   position:[position.x,position.y],location:g.tiles[`${position.x},${position.y}`]?.id,
   inventory:g.inventory[target]||[],equipped:Object.values(g.equipped[target]||{}).flat().filter(Boolean)},
  stash:ledger?.items||[],deaths:Object.values(ledger?.receipts||{}).filter(row=>row.hero===target),
  actor:{actions:g.actions,position:[g.hero.x,g.hero.y]}};
}
const state=(page,target)=>page.evaluate(({inspect,target})=>(0,eval)('('+inspect+')')(target),{inspect:inspect.toString(),target});

function createContinuingDowntime(){
 init('Q003',['Aldric']);lobbySetMultiplayerControls('local','LOCALCLERIC','Aldric');lobbyClose();
 g.campaign.instanceId32537='native-cleric-continuing-downtime';
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The test needs the current Party Stash campaign.');
 g.gold=250;g.xp.Aldric=1000;refreshHeroLevels(false);
 g.hp=0;g.actions=0;handleHeroZero('Aldric',{hasLivingAlly:false});
 if(!g.campaign.downtime)resolveQuestAttempt('Failed');
 if(!g.campaign.downtime||g.campaign.campaignEnded||g.campaign.lastQuestOutcome?.outcome!=='Failed')
  throw Error('The failed attempt must close into continuing Downtime.');
 if(g.campaign.heroFates.Aldric?.status!=='Lost'||!g.campaign.heroFates.Aldric.deathReceiptId)
  throw Error('The attempt must settle the real Solo death receipt and Stash.');
 render();
}

function createTempleCity(){
 init('Q022',['Aldric','Lyra','Rowan']);lobbyClose();
 const temple=g.pool.find(tile=>tile.id==='L067'),departure=g.pool.find(tile=>tile.id==='L073');
 if(!temple||!departure)throw Error('Expected the authored Temple Square and Watch Barracks in Q022.');
 const place=(tile,edges)=>({...structuredClone(tile),edges,revealed:true,revealResolved:true,visited:true,enc:false,enemies:[]});
 Object.assign(g.tiles['0,0'],{edges:{E:true},revealed:true,revealResolved:true,visited:true,enc:false,enemies:[]});
 g.tiles['1,0']=place(temple,{W:true,E:true});g.tiles['2,0']=place(departure,{W:true});
 g.pool=g.pool.filter(tile=>!['L067','L073'].includes(tile.id));
 g.campaign.instanceId32537='native-cleric-temple-city';
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('The test needs the current Party Stash campaign.');
 const city=g.campaign.genericQuest;
 if(city?.id!=='Q022'||!city.flags?.saved)throw Error('The test needs actual Q022 city progress.');
 city.flags.saved.L067=true;city.counters.saved=1;
 g.campaign.factionReputation3342={crownWatch:1};
 Object.assign(g,{gold:250,round:2,phase:'Hero Phase',activeHero:'Aldric',actions:3,adventureStarted32723:true});
 g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0,actions:3});
 const target=runtimeHeroState('Rowan');
 Object.assign(target,{x:2,y:0,actions:0});g.xp.Rowan=1000;refreshHeroLevels(false);
 if(g.equipped.Rowan.Weapon!=='EQ045')throw Error('Rowan must carry his actual starting Hunting Bow.');
 target.hp=0;handleHeroZero('Rowan',{hasLivingAlly:false});
 if(g.campaign.heroFates.Rowan?.status!=='Lost'||g.campaign.heroFates.Rowan.deathReceiptId)
  throw Error('Expected a confirmed current city loss before the cleric settles its Party Stash.');
 render();
 const save=serializableGameState();save.adventureStarted32723=true;
 save.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Aldric',
  actions:{Aldric:3,Lyra:3,Rowan:0},started:{Aldric:true,Lyra:false,Rowan:false},
  passed:{Aldric:false,Lyra:false,Rowan:true},startSeqByHero:{Aldric:1,Lyra:0,Rowan:0},activationSeq:1,seq:4};
 return save;
}

const entry=(page,downtime)=>downtime?page.locator('#downtimeClericResurrection1061'):
 page.locator('#locPanel #cityClericResurrection1061');
const picker=page=>page.getByRole('dialog',{name:'Cleric Resurrection',exact:true});
async function openDowntime(page){
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
}
async function restoreAtCleric(page,before,downtime){
 const button=entry(page,downtime);
 await expect(button).toHaveAccessibleName('Cleric Resurrection');
 await button.click();
 const dialog=picker(page),price=50*before.target.level;
 await dialog.getByRole('button',{name:`${before.target.name} — ${price} Gold`,exact:true}).click();
 await expect(dialog.getByRole('status')).toHaveText(`${before.target.name} returned with ${before.target.maximum} Health.`);
 return dialog;
}
function observeNativeDialogs(page){
 const dialogs=[];
 page.on('dialog',async dialog=>{dialogs.push({type:dialog.type(),message:dialog.message()});await dialog.dismiss()});
 return dialogs;
}

clericTest('Cleric Resurrection solo Downtime keeps the only fallen Hero and charges the exact Level price once',async({page,server},info)=>{
 const native=observeNativeDialogs(page);
 await load(page,server);
 await page.evaluate(createContinuingDowntime);
 const before=await state(page,'Aldric');
 expect(before).toMatchObject({ended:false,downtime:true,quest:'Q003',gold:250,
  target:{status:'Lost',level:4,xp:1000,hp:0,actions:0,equipped:[]}});
 expect(before.deaths).toHaveLength(1);
 expect(before.stash.some(row=>row.item.kind==='equipment')).toBe(true);
 await openDowntime(page);
 const dialog=await restoreAtCleric(page,before,true);
 const result={quest:before.quest,downtime:true,ended:false,instance:before.instance,gold:50,
  target:{...before.target,status:'Active',hp:before.target.maximum}};
 await expect.poll(()=>state(page,'Aldric')).toMatchObject(result);
 const restored=await state(page,'Aldric');
 expect(restored.stash).toEqual(before.stash);expect(restored.deaths).toEqual(before.deaths);
 await dialog.getByRole('button',{name:'Close',exact:true}).click();
 const saved=await page.evaluate(()=>buildSaveFile('Cleric resurrection after the failed attempt'));
 await load(page,server);
 await page.evaluate(payload=>{
  lobbySetMultiplayerControls('local','LOCALCLERIC','Aldric');applyLoadedSave(payload);lobbyClose();
 },saved);
 await expect.poll(()=>state(page,'Aldric')).toMatchObject({gold:restored.gold,quest:restored.quest,downtime:true,
  instance:restored.instance,stash:restored.stash,deaths:restored.deaths,target:{
   status:restored.target.status,heroInstance:restored.target.heroInstance,hp:restored.target.hp,level:restored.target.level,
   xp:restored.target.xp,inventory:restored.target.inventory,equipped:restored.target.equipped}});
 await openDowntime(page);
 await expect(entry(page,true)).toBeHidden();
 await page.locator('#downtimePartyStash1061').click();
 const stash=page.getByRole('dialog',{name:'Party Stash'});
 const equipment=restored.stash.find(row=>row.item.kind==='equipment');
 const itemName=await page.evaluate(id=>ascMerchantTerrainRules33627.definition(id,'equipment').name,equipment.item.id);
 await stash.locator('article.invCard').filter({hasText:itemName}).getByRole('button',{name:'Allocate to my Hero'}).click();
 await expect(stash.getByRole('status')).toHaveText(`${itemName} allocated.`);
 await expect.poll(()=>state(page,'Aldric')).toMatchObject({gold:50,target:{inventory:[equipment.item],equipped:[]}});
 expect(native).toEqual([]);
 await info.attach('cleric-downtime-settlement',{contentType:'application/json',body:JSON.stringify({before,restored})});
});

clericTest('Cleric Resurrection hosted Temple Square moves the dead Hero to the cleric and keeps one payment through rejoin',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='CLERICTEMPLE'+Date.now();
 const native=observeNativeDialogs(owner),wire=[];
 owner.on('websocket',socket=>{
  for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
   try{wire.push({direction,packet:JSON.parse(payload)})}catch(_){}
  });
 });
 try{
  await Promise.all([load(owner,server),load(peer,server)]);
  const save=await owner.evaluate(createTempleCity),file=path.join(server.directory,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:save}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const before=await state(peer,'Rowan');
  expect(before).toMatchObject({gold:250,downtime:false,ended:false,quest:'Q022',actor:{actions:3,position:[0,0]},
   target:{status:'Lost',hp:0,actions:0,level:4,xp:1000,position:[2,0],location:'L073'}});
  expect(before.target.equipped).toContain('EQ045');expect(before.deaths).toHaveLength(0);
  await expect(entry(owner,false)).toBeHidden();
  await owner.locator('#board .tile[data-key="1,0"] .tname').click();
  await expect.poll(()=>state(peer,'Rowan')).toMatchObject({actor:{actions:2,position:[1,0]}});
  const firstVisit=owner.locator('#firstVisitDialog1061[data-first-visit-feature1061="L067"]');
  await firstVisit.getByRole('button',{name:/Decline this feature|No eligible option — continue/}).click();
  await expect(firstVisit).toHaveCount(0);
  const entered=await state(peer,'Rowan');
  const dialog=await restoreAtCleric(owner,entered,false);
  await expect(picker(peer)).toHaveCount(0);
  await expect.poll(()=>state(peer,'Rowan')).toMatchObject({gold:50,downtime:false,actor:entered.actor,
   target:{...entered.target,status:'Active',hp:entered.target.maximum,position:[1,0],location:'L067',inventory:[],equipped:[]}});
  const restored=await state(peer,'Rowan');
  expect(restored.deaths).toHaveLength(1);
  expect(restored.deaths[0].recovered.map(row=>row.item.id)).toContain('EQ045');
  expect(restored.stash.filter(row=>row.item.id==='EQ045')).toHaveLength(1);
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await expect.poll(()=>state(owner,'Rowan')).toEqual(restored);
  const request=wire.find(({direction,packet})=>direction==='framesent'&&packet.type==='DOWNTIME_COMMAND'&&
   packet.data?.op==='CLERIC_RESURRECTION_1061');
  expect(request?.packet.data).toMatchObject({type:'ClericResurrection',hero:'Aldric',serviceId:'L067',offerId:expect.any(String)});
  const id=request.packet.data.id;
  const expectedReceipt={id,result:{hero:'Rowan',serviceId:'L067',goldSpent:200,level:4,xp:1000,
   health:entered.target.maximum,locationKey:'1,0',deathReceiptKey:restored.deaths[0].key}};
  const acknowledgments=()=>wire.filter(({direction,packet})=>direction==='framereceived'&&
   packet.type==='DOWNTIME_COMMAND_ACK'&&packet.data?.id===id).map(({packet})=>packet.data);
  await expect.poll(()=>acknowledgments()[0]).toMatchObject(expectedReceipt);
  await owner.evaluate(({type,data})=>mpSend(type,data),request.packet);
  await expect.poll(()=>acknowledgments()[1]).toMatchObject({...expectedReceipt,duplicate:true});
  await expect.poll(()=>state(peer,'Rowan')).toEqual(restored);
  await load(owner,server);await join(owner,room,'Aldric');
  await expect.poll(()=>state(owner,'Rowan')).toEqual(restored);
  if(await entry(owner,false).isVisible()&&await entry(owner,false).isEnabled()){
   await entry(owner,false).click();
   await expect(picker(owner).getByRole('button',{name:/Rowan.*Gold/})).toHaveCount(0);
   await picker(owner).getByRole('button',{name:'Close',exact:true}).click();
  }
  const disk=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(disk.gold).toBe(restored.gold);
  expect(disk.heroRuntimeStates.Rowan).toMatchObject({hp:entered.target.maximum,actions:0,x:1,y:0});
  expect(disk.campaign.partyStash1061.items).toEqual(restored.stash);
  expect(native).toEqual([]);
  await info.attach('cleric-city-settlement',{contentType:'application/json',body:JSON.stringify({before,entered,restored,
   wires:wire.filter(({packet})=>packet.data?.id===id)})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
