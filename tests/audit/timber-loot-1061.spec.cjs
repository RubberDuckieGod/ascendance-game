'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const cases=[
 {material:'LT042',name:'Pine Lumber',copies:2,quantity:2,source:'GS02',location:'L002',
  recipe:{id:'CR009',name:'Militia Spear',result:'EQ111',stockRarity:'Common',tool:'Forge',gold:8,ingredients:[['LT031','Iron Ore',1],['LT042','Pine Lumber',2]]}},
 {material:'LT043',name:'Hardwood Plank',copies:3,quantity:1,salvage:['EQ048','Recurve Bow','Rare'],
  recipe:{id:'CR011',name:'Steel Battle Axe',result:'EQ015',stockRarity:'Uncommon',tool:'Forge',gold:32,ingredients:[['LT039','Steel Ingot',2],['LT043','Hardwood Plank',1]]}},
 {material:'LT044',name:'Yew Branch',copies:2,quantity:1,salvage:['EQ047','Elven Longbow','Rare'],
  recipe:{id:'CR137',name:'Longbow',result:'EQ046',tool:'Bowyer Bench',gold:15,ingredients:[['LT044','Yew Branch',1],['LT054','Spider Silk',1]]}},
 {material:'LT045',name:'Ancient Bark',copies:2,quantity:1,salvage:['EQ066','Staff of the Ancient Grove','Epic']},
 {material:'LT047',name:'Flexible Reed',copies:2,quantity:1,salvage:['EQ069',"Apprentice's Wand",'Common'],
  recipe:{id:'CR139',name:'Hunting Trap',result:'LT022',tool:'Forge',gold:12,ingredients:[['LT039','Steel Ingot',1],['LT049','Leather Hide',1],['LT047','Flexible Reed',1]]}},
];

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-timber-loot-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={url,dir,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

function prepare({hero,scenario}){
 const party=hero==='Lyra'?['Aldric','Lyra']:['Aldric'];
 init('Q003',party);
 g.campaign.instanceId32537=`timber-${scenario.material}-${hero}`;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected Masterworks preparation for the fresh campaign.');
 const stonebrook=g.tiles['0,0'];
 if(stonebrook?.id!=='L000')throw Error('Expected the Q003 Stonebrook Forge.');
 const cleared={revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.tiles={'0,0':{...stonebrook,...cleared}};
 g.hero={x:0,y:0};
 const body=hero==='Aldric'?g.hero:g.lyra;
 Object.assign(body,{x:0,y:0});
 if(scenario.location){
  const woods=g.pool.find(tile=>tile.id===scenario.location)??LOCS.find(tile=>tile.id===scenario.location);
  const edge=legal(woods,g.hero)[0];
  if(!edge)throw Error('Expected the Dense Woods to have a legal reciprocal Forest edge.');
  g.tiles[`${edge.x},${edge.y}`]={...woods,...cleared,edges:edge.edges};
  Object.assign(body,{x:edge.x,y:edge.y});
  g.pool=g.pool.filter(tile=>tile.id!==scenario.location);
 }
 const outcome={quest:'Q003',event:'WE001',day:1,outcome:'Completed'};
 Object.assign(g.campaign,{day:2,downtime:true,lastQuestOutcome:outcome,history:[outcome],afterQuestExplore32920:{active:false},
   afterQuestExploreDismissed32920:{Q003:true},serviceAccess:{L000:true},factionReputation3342:{},professionMastery3280:{Blacksmithing:2}});
 g.campaign.questStatus.Q003='Completed';q003State().resolved=true;
 g.gold=100;g.lootDiscard=[];
 const available=g.lootDeck.filter(id=>id===scenario.material).length;
 if(available!==scenario.copies)throw Error(`Fresh ${scenario.material} requires ${scenario.copies} printed copies, found ${available}.`);
 for(const [id,,quantity] of scenario.recipe?.ingredients??[]){
  if(id===scenario.material)continue;
  for(let i=0;i<quantity;i++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error(`The supporting ingredient ${id} is missing from fresh supply.`);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem(hero,id,'loot',quantity);
 }
 if(scenario.salvage){
  const [id,,rarity]=scenario.salvage,deck=g.equipmentDecks[rarity],index=deck.indexOf(id);
  if(index<0)throw Error(`No exact ${id} was printed in the ${rarity} deck.`);
  deck.splice(index,1);
  addInventoryItem(hero,id,'equipment',1);
 }
 g.activeHero='Aldric';closeInventory();lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function inspect({hero,scenario},game=g){
 const count=(rows,id)=>(rows||[]).reduce((sum,row)=>sum+(typeof row==='string'?Number(row===id):row?.id===id?Number(row.qty??1):0),0);
 const ids=new Set([scenario.material,...(scenario.recipe?.ingredients.map(([id])=>id)??[]),scenario.recipe?.result,scenario.salvage?.[0]].filter(Boolean));
 const body=hero==='Aldric'?game.hero:game.lyra,source=game.tiles[`${body.x},${body.y}`]?.id;
 return {source,gold:game.gold,actions:hero==='Aldric'?game.actions:game.lyra.actions,
  stock:count(game.lootDeck,scenario.material),inventory:Object.fromEntries([...ids].map(id=>[id,count(game.inventory[hero],id)])),
  equipmentStock:scenario.recipe?.stockRarity?count(game.equipmentDecks[scenario.recipe.stockRarity],scenario.recipe.result):null,
  salvageStock:scenario.salvage?count(game.equipmentDecks[scenario.salvage[2]],scenario.salvage[0]):null,
  discard:game.lootDiscard,preparation:game.campaign.masterworksPreparation1061?.receipts??[]};
}

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.ascMasterworksDowntime1061,null,{timeout:20000});
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&g.campaign.downtime&&ascMasterworksDowntimeCapability1061.enabled(g),null,{timeout:20000});
}

function observeDowntime(page){
 const packets=[];
 page.on('websocket',socket=>{
  for(const event of ['framesent','framereceived'])socket.on(event,({payload})=>{
   const {type,data}=JSON.parse(String(payload));
   if(type?.startsWith('DOWNTIME_COMMAND'))packets.push({type,id:data?.id,op:data?.op,activity:data?.type,reason:data?.reason});
  });
 });
 return packets;
}

function room(state,prefix){
 const code=`T${prefix.replaceAll('-','')}${Date.now()}`,file=path.join(server.dir,code+'.json');
 fs.writeFileSync(file,JSON.stringify({room:code,state}));
 return {code,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state};
}

function returnToForge(state,hero){
 // Return this exact prepared save to Stonebrook without changing any earned resources.
 Object.assign(hero==='Aldric'?state.game.hero:state.game.lyra,{x:0,y:0});
 return state;
}

async function activities(page,hero){
 await activate(page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}));
 await activate(page.locator('#invTabDowntime'));
 return page.locator(`[data-downtime-hero33622="${hero}"]`);
}

async function withDowntimeDiagnostics(page,packets,assertion){
 try{await assertion()}catch(error){
  const latest=await page.evaluate(()=>g.adventureLog.slice(0,5));
  throw new Error(`${error.message}\nRecent Downtime packets: ${JSON.stringify(packets?.slice(-6)??[])}\nRecent adventure log: ${JSON.stringify(latest)}`);
 }
}

async function activate(button){
 // Live updates replace these controls. Activate the enabled DOM button in
 // one browser tick so a redraw cannot split pointer-down and pointer-up.
 await expect(button).toBeEnabled();
 await button.evaluate(element=>element.click());
}

async function acquire(page,params,packets){
 const {hero,scenario}=params,{material,name,copies,quantity,source,salvage,location}=scenario;
 const before=await page.evaluate(inspect,params);
 expect(before).toMatchObject({source:location??'L000',gold:100,stock:copies,inventory:{[material]:0},discard:[],preparation:[]});
 if(scenario.recipe?.stockRarity)expect(before.equipmentStock).toBe(1);
 const activity=await activities(page,hero);
 const expected={...before,stock:copies-quantity,inventory:{...before.inventory,[material]:quantity}};
 if(source){
  const picker=activity.getByLabel('Material and source');
  await expect(picker.locator(`optgroup[label="Dense Woods"] option[value="${source}:${material}"]`)).toHaveText(`${name} · Common · ${copies} available`);
  await picker.selectOption(`${source}:${material}`);
  await activity.getByLabel('Quantity',{exact:true}).selectOption(String(quantity));
  await activate(activity.getByRole('button',{name:`Gather ${quantity} × ${name}`,exact:true}));
  expected.preparation=[{hero,activity:'DT05',details:{sourceId:source,materialId:material,quantity}}];
 }else{
  const [id,itemName]=salvage;
  expect(before.inventory[id]).toBe(1);
  expect(before.salvageStock).toBe(0);
  await activity.getByRole('searchbox',{name:'Find salvage item'}).fill(itemName);
  await activity.getByLabel('Item to salvage').selectOption({label:`${itemName} · Inventory → 1 × ${name}`});
  await activate(activity.getByRole('button',{name:'Salvage item',exact:true}));
  expected.inventory[id]=0;expected.salvageStock=1;
  expected.preparation=[{hero,activity:'DT09',details:{source:'inventory',itemId:id,materialId:material,quantity}}];
 }
 await withDowntimeDiagnostics(page,packets,()=>expect.poll(()=>page.evaluate(inspect,params),{timeout:15000}).toEqual(expected));
 return {activity,expected};
}

async function craft(page,params,activity,before,packets){
 const {recipe}=params.scenario;
 await activate(activity.getByRole('button',{name:'Craft',exact:true}));
 await withDowntimeDiagnostics(page,packets,()=>expect.poll(()=>page.evaluate(hero=>ascDowntimeRules33622.state(g).activities?.[hero]?.type,params.hero),{timeout:15000}).toBe('Craft'));
 await activate(page.locator('#invTabCrafting'));await page.locator('#craftSearch').fill(recipe.id);
 const panel=page.locator('#craftingList .craftRecipe').filter({hasText:`${recipe.id} — ${recipe.name}`});
 await expect(panel).toContainText(`Tool: ${recipe.tool}`);
 for(const [,name,quantity] of recipe.ingredients)await expect(panel).toContainText(`${name} x${quantity}`);
 const button=panel.getByRole('button',{name:'Craft',exact:true});
 await activate(button);
 const spent=recipe.ingredients.flatMap(([id,,quantity])=>Array(quantity).fill(id));
 const crafted={...before,source:'L000',gold:before.gold-recipe.gold,discard:spent,inventory:{...before.inventory,[recipe.result]:1}};
 if(recipe.stockRarity)crafted.equipmentStock=0;
 for(const [id,,quantity] of recipe.ingredients)crafted.inventory[id]-=quantity;
 await withDowntimeDiagnostics(page,packets,()=>expect.poll(()=>page.evaluate(inspect,params),{timeout:15000}).toEqual(crafted));
 await expect(button).toBeDisabled();
 return crafted;
}

test('Solo timber and reed stock funds the printed crafts, and Ancient Bark salvage transfers its single copy',async({page})=>{
 test.setTimeout(105000);
 await open(page);
 for(const scenario of cases)await test.step(`${scenario.material} ${scenario.name}`,async()=>{
  const hero='Aldric',params={hero,scenario};
  await page.evaluate(prepare,params);
  let {activity,expected}=await acquire(page,params);
  if(scenario.location){
   const saved=await page.evaluate(()=>buildSaveFile('Gathered Pine Lumber'));
   expect(inspect(params,saved.state.game)).toEqual(expected);
   returnToForge(saved.state,hero);
   await page.evaluate(save=>{closeInventory();lobbyClose();applyLoadedSave(save)},saved);
   activity=await activities(page,hero);
  }
  if(scenario.recipe)expected=await craft(page,params,activity,expected);
  const saved=await page.evaluate(name=>buildSaveFile(name),scenario.name);
  expect(inspect(params,saved.state.game)).toEqual(expected);
 });
});

test('Two-client timber and reed transactions debit finite stock and preserve the receipt and spent copies',async({browser})=>{
 test.setTimeout(205000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[host,actor]=pages,hero='Lyra';
  const packets=observeDowntime(actor);
  const load=async code=>{await join(host,code,'Aldric');await join(actor,code,hero)};
  for(const scenario of cases)await test.step(`${scenario.material} ${scenario.name}`,async()=>{
   const params={hero,scenario};
   await Promise.all(pages.map(open));
   let saved=room(await host.evaluate(prepare,params),scenario.material);
   await load(saved.code);
   let {activity,expected}=await acquire(actor,params,packets);
   await expect.poll(()=>host.evaluate(inspect,params)).toEqual(expected);
   expect(inspect(params,saved.read().game)).toEqual(expected);
   if(scenario.location){
    saved=room(returnToForge(saved.read(),hero),`${scenario.material}-FORGE`);
    await Promise.all(pages.map(open));await load(saved.code);
    activity=await activities(actor,hero);
   }
   if(scenario.recipe)expected=await craft(actor,params,activity,expected,packets);
   await expect.poll(()=>host.evaluate(inspect,params)).toEqual(expected);
   expect(inspect(params,saved.read().game)).toEqual(expected);
  });
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
