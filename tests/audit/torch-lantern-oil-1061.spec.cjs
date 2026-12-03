const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lighting-loot-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();
  listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const port=listener.address().port;listener.close(()=>resolve(port))});
 });
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>output=(output+chunk).slice(-10000));
 const url=`http://127.0.0.1:${port}/`;
 server={directory,url,async close(){
  if(child.exitCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited}
  fs.rmSync(directory,{recursive:true,force:true});
 }};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>server?.close());

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascLightingLoot1061&&window.ascMechanics33621&&ascStatus33627?.ready()&&ascEnemyRuntime1074?.ready(),null,{timeout:20000});
}
function prepare(room){
 init('Q003',room?['Aldric','Lyra']:['Aldric']);lobbyClose();
 g.activeHero='Aldric';g.round=3;g.phase='Hero Phase';g.hp=12;g.actions=room?0:3;g.conditions=[];
 Object.assign(g.hero,{x:0,y:0});Object.assign(g.lyra,{x:0,y:0,hp:8,conditions:[],actions:0});
 const original=structuredClone(g.tiles['0,0']);
 const tile=(id,name,edges,fields={})=>({...structuredClone(original),id,name,edges,terrain:'Forest',
  visited:true,revealed:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,enemies:[],traits:[],special:'None.',reveal:'None.',ongoing:'None.',...fields});
 const enemy=name=>({...encounterEnemy320('E001'),enemyId:'E001',name,hp:40,max:40,conditions:['Rooted']});
 g.tiles={'0,0':tile('L012','Cave Entrance',{N:true,E:true,S:true},{terrain:'Cave'}),
  '1,0':tile('L001','Open Forest connection',{W:true,E:true}),
  '2,0':tile('L004','Far Forest',{W:true},{enemies:[enemy('Torch target')]}),
  '0,1':tile('L005','Meadow connection',{N:true,S:true}),
  '0,2':tile('L043','Foggy Meadow',{N:true},{terrain:'Meadow',enemies:[enemy('Fog target')]})};
 g.pool=[];g.lootDiscard=[];
 const loot=(id,qty)=>({id,key:`loot:${id}`,kind:'loot',qty});
 for(const hero of g.partyHeroes){
  g.equipped[hero]={Weapon:'EQ046',Offhand:null,Shield:null,Armor:null,Accessory:[]};
  g.inventory[hero]=[{id:'EQ046',key:'equipment:EQ046',kind:'equipment',qty:1}];
 }
 g.inventory.Aldric.push(loot('LT023',2),loot('LT024',2));
 if(room)g.adventureStarted32723=true;
 render();
 if(!room)return;
 const saved=serializableGameState();saved.adventureStarted32723=true;
 saved.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:null,
  started:{Aldric:false,Lyra:false},actions:{Aldric:0,Lyra:0},startSeqByHero:{Aldric:0,Lyra:0},activationSeq:0,seq:4};
 return saved;
}
const inventory=page=>page.locator('#inventoryBtn').click({timeout:12000});
const closeInventory=page=>page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click({timeout:12000});
const use=(page,id)=>page.locator('#inventoryScreen .invCard').filter({hasText:id}).getByRole('button',{name:'Use',exact:true}).click({timeout:12000});
const attack=page=>page.locator('#attack').click({timeout:12000});
const pass=page=>page.locator('#pass32521').click({timeout:12000});
const claim=page=>page.locator('#startTurn33618').click({timeout:12000});
function decide(page,answers,record){
 page.on('dialog',dialog=>{
  const message=dialog.message();
  record.push(message);
  const answer=answers.shift();
  if(dialog.type()!=='prompt'||!answer)return dialog.dismiss();
  const option=message.split('\n').find(line=>/^\s*\d+\./.test(line)&&answer.test(line));
  return option?dialog.accept(option.match(/^\s*(\d+)/)[1]):dialog.dismiss();
 });
}
function snapshot(game=g){
 const qty=id=>game.inventory.Aldric.find(row=>row.id===id)?.qty||0;
 const marker=game.torchLight1061?.Aldric??null;
 return {round:game.round,actions:game.actions,torch:qty('LT023'),oil:qty('LT024'),discard:game.lootDiscard,marker,
  caveHP:game.tiles['2,0'].enemies[0]?.hp,fogHP:game.tiles['0,2'].enemies[0]?.hp,
  caveBurning:game.tiles['0,0'].burning??false,fogBurning:game.tiles['0,2'].burning??false};
}
function visible(hero){return enemiesInWeaponRange(hero).map(row=>row.en.name).sort()}
async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:16000});
}
function observeCommands(){
 window.lightingRequests=[];window.lightingReplies=[];
 const send=mpSend,receive=mpHandleMessage;
 mpSend=function(type,data){
  if(type==='MECHANICS_COMMAND'&&data?.op==='USE_LIGHTING_LOOT_1061')lightingRequests.push(structuredClone(data));
  return send.apply(this,arguments);
 };
 mpHandleMessage=function(packet){
  if(packet.type==='MECHANICS_COMMAND_ACK'||packet.type==='MECHANICS_COMMAND_REJECTED')lightingReplies.push(packet);
  return receive.apply(this,arguments);
 };
}
const combatVisible=(page,hero='Aldric')=>page.evaluate(visible,hero);

test('LT023 Torch lifts only the selected visibility restriction until the round ends',async({page})=>{
 test.setTimeout(60000);
 const answers=[null,/Cave Entrance|Dark Interior/i],prompts=[];
 await open(page);await page.evaluate(prepare,false);decide(page,answers,prompts);
 const initial=await page.evaluate(snapshot);
 expect(initial).toMatchObject({round:3,actions:3,torch:2,oil:2,discard:[],marker:null,caveHP:40,fogHP:40});
 expect(await combatVisible(page)).toEqual([]);
 await expect(page.locator('#attack')).toBeDisabled();
 await inventory(page);
 await use(page,'LT023');
 expect(await page.evaluate(snapshot)).toEqual(initial);
 await use(page,'LT023');
 await expect.poll(()=>page.evaluate(snapshot)).toMatchObject({round:3,actions:2,torch:1,discard:['LT023'],marker:expect.any(Object)});
 await closeInventory(page);
 expect(await combatVisible(page)).toEqual(['Torch target']);
 await expect(page.locator('#attack')).toBeEnabled();
 await attack(page);
 const attacked=await page.evaluate(snapshot);
 expect(attacked.actions).toBe(1);
 expect(attacked.caveHP).toBeLessThan(40);
 expect(attacked.fogHP).toBe(40);
 await pass(page);
 await page.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase',null,{timeout:15000});
 await expect.poll(()=>combatVisible(page)).toEqual([]);
 await expect(page.locator('#attack')).toBeDisabled();
 expect(await page.evaluate(snapshot)).toMatchObject({torch:1,oil:2,discard:['LT023'],caveHP:attacked.caveHP,fogHP:40});
 expect(prompts.filter(message=>message.startsWith('Torch'))).toHaveLength(2);
});

test('LT024 Lantern Oil keeps the Torch through the owner’s next activation in a shared room',async({browser},info)=>{
 test.setTimeout(110000);
 const actorContext=await browser.newContext(),peerContext=await browser.newContext();
 const actor=await actorContext.newPage(),peer=await peerContext.newPage();
 const code=`TORCHOIL${Date.now()}`,file=path.join(server.directory,code+'.json');
 const prompts=[];
 try{
  await open(actor);await open(peer);
  const saved=await actor.evaluate(prepare,true);
  fs.writeFileSync(file,JSON.stringify({room:code,state:saved}));
  await actor.evaluate(observeCommands);
  decide(actor,[/Cave Entrance|Dark Interior/i,/extend/i],prompts);decide(peer,[],[]);
  await connect(actor,code,'Aldric');await connect(peer,code,'Lyra');
  await claim(actor);
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric',null,{timeout:10000});
  const both=expected=>Promise.all([actor,peer].map(page=>expect.poll(()=>page.evaluate(snapshot),{timeout:15000}).toMatchObject(expected)));
  const disk=()=>actor.evaluate(snapshot,JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  expect(await combatVisible(actor)).toEqual([]);
  await inventory(actor);await use(actor,'LT023');
  await both({round:3,actions:2,torch:1,oil:2,discard:['LT023']});
  expect(await combatVisible(actor)).toEqual(['Torch target']);
  expect(await combatVisible(peer,'Lyra')).toEqual([]);
  await closeInventory(actor);
  await attack(actor);
  await both({round:3,actions:1,torch:1,oil:2,discard:['LT023']});
  await Promise.all([actor,peer].map(page=>expect.poll(async()=>(await page.evaluate(snapshot)).caveHP,{timeout:12000}).toBeLessThan(40)));
  const firstHit=await actor.evaluate(snapshot);
  await inventory(actor);
  await use(actor,'LT024');
  await both({round:3,actions:0,torch:1,oil:1,discard:['LT023','LT024']});
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Aldric===true,null,{timeout:12000});
  expect(await disk()).toMatchObject({round:3,actions:0,torch:1,oil:1,discard:['LT023','LT024']});
  const {requests,replies}=await actor.evaluate(()=>({requests:lightingRequests,replies:lightingReplies}));
  expect(requests.map(({itemKey,choiceId})=>({itemKey,choiceId}))).toEqual([
   {itemKey:'loot:LT023',choiceId:'cave-dark'},{itemKey:'loot:LT024',choiceId:'extend'}]);
  for(const request of requests)expect(replies.filter(reply=>reply.type==='MECHANICS_COMMAND_ACK'&&reply.data.id===request.id)).toHaveLength(1);
  await closeInventory(actor);
  await peer.reload({waitUntil:'domcontentloaded'});await peer.waitForFunction(()=>window.ascLightingLoot1061&&ascStatus33627?.ready(),null,{timeout:16000});
  await connect(peer,code,'Lyra');decide(peer,[],[]);
  expect(await combatVisible(peer)).toEqual(['Torch target']);
  await claim(peer);
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra',null,{timeout:10000});
  await pass(peer);
  await actor.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase',null,{timeout:18000});
  await claim(actor);
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric',null,{timeout:10000});
  await expect.poll(()=>combatVisible(actor)).toEqual(['Torch target']).catch(async error=>{
   const debug=await actor.evaluate(()=>({round:g.round,phase:g.phase,marker:g.torchLight1061,
    status:g.statusActivation33627,room:ascRoomTurn33618.state(),position:heroPos('Aldric'),
    enemies:Object.fromEntries(Object.entries(g.tiles).map(([key,tile])=>[key,tile.enemies.map(en=>({name:en.name,hp:en.hp,conditions:en.conditions}))]))}));
   await info.attach('owner’s next activation lighting state',{body:JSON.stringify(debug),contentType:'application/json'});
   throw error;
  });
  await attack(actor);
  await expect.poll(async()=>(await peer.evaluate(snapshot)).caveHP,{timeout:12000}).toBeLessThan(firstHit.caveHP);
  await pass(actor);
  await peer.waitForFunction(()=>g.round===4&&ascRoomTurn33618.state()?.passed?.Aldric===true,null,{timeout:12000});
  await expect.poll(()=>combatVisible(peer)).toEqual([]);
  expect(await disk()).toMatchObject({round:4,torch:1,oil:1,discard:['LT023','LT024'],marker:null,fogHP:40});
  expect(prompts).toHaveLength(2);
 }finally{await Promise.allSettled([actorContext.close(),peerContext.close()])}
});

test('LT024 Lantern Oil extinguishes an eligible Location without extending the Torch',async({page})=>{
 test.setTimeout(60000);
 const prompts=[],answers=[/Cave Entrance|Dark Interior/i,null,/extinguish.*Cave Entrance|extinguish.*Location/i];
 await open(page);await page.evaluate(prepare,false);decide(page,answers,prompts);
 await inventory(page);
 const withoutFire=await page.evaluate(snapshot);
 await use(page,'LT024');
 expect(await page.evaluate(snapshot)).toEqual(withoutFire);
 expect(prompts).toEqual([]);
 await page.evaluate(()=>{
  Object.assign(g.tiles['0,0'],{burning:true,extinguishableBurning:true});
  Object.assign(g.tiles['0,2'],{burning:true,extinguishableBurning:false});
  renderInventory();
 });
 await use(page,'LT023');
 await expect.poll(()=>page.evaluate(snapshot)).toMatchObject({actions:2,torch:1,oil:2,discard:['LT023'],caveBurning:true,fogBurning:true});
 const before=await page.evaluate(snapshot);
 await use(page,'LT024');
 expect(await page.evaluate(snapshot)).toEqual(before);
 await use(page,'LT024');
 await expect.poll(()=>page.evaluate(snapshot)).toEqual({...before,actions:1,oil:1,discard:['LT023','LT024'],caveBurning:false});
 expect(prompts).toHaveLength(3);
 expect(prompts[1]).toMatch(/extend/i);
 expect(prompts[1]).toMatch(/extinguish/i);
 expect(prompts[1]).not.toMatch(/Foggy Meadow/i);
});
