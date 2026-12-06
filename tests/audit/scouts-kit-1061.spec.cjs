'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const cards=['L002','L003','L004'];
const questPool=[...cards,'L049'];
const remainingAfterScout=['L004','L049'];
const offered=cards.slice(0,2);
const chosen=offered[1];
const direction='N';
const unplaceable='L009';
let server;

test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-scout-kit-'));
 const listener=net.createServer();
 listener.listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:'ignore'});
 server={dir,child,url:'http://127.0.0.1:'+port+'/'};
 await expect.poll(async()=>{
  try{return (await fetch(server.url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});

test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){
  const ended=once(server.child,'exit');
  server.child.kill('SIGTERM');
  await ended;
 }
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function ready(page){
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascEnemyRuntime1074?.ready());
 await page.evaluate(()=>{
  window.scoutPackets=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){
   if(['EXPLORATION_COMMAND_ACK','EXPLORATION_COMMAND_REJECTED','EXPLORATION_STATE','ROOM_STATE','ADVENTURE_RESUME','STATE','PARTY_ROSTER'].includes(message.type)){
    scoutPackets.push(structuredClone(message));
   }
   return receive.apply(this,arguments);
  };
 });
}

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await ready(page);
}

async function fixture(page,{ids=cards,actions=3,attackOnly=0,remote=false,compass=false}={}){
 return page.evaluate(({ids,actions,attackOnly,remote,compass})=>{
  init('Q003',remote||attackOnly?['Aldric','Lyra']:['Aldric']);
  lobbySetMultiplayerControls('local','SCOUTFIXTURE','Aldric');
  lobbyClose();
  const origin=g.tiles['0,0'];
  Object.assign(origin,{enemies:[],visited:true,revealResolved:true,enc:false,edges:{N:1,E:1,S:1,W:1},can:['Forest','Ruins','Road']});
  g.pool=ids.map(id=>({...structuredClone(LOCS.find(tile=>tile.id===id)),enemies:[]}));
  g.encDeck=[{...g.encDeck.find(card=>card.id==='EN030'),fixedSeverity:1}];
  g.encDiscard=[];
  g.round=3;
  g.phase='Hero Phase';
  g.activeHero='Aldric';
  g.actions=actions;
  g.attackOnlyActions=attackOnly;
  g.lootDiscard=[];
  g.explorationDiscard3304=[];
  g.inventory.Aldric=[];
  addInventoryItem('Aldric','LT027','loot',1);
  if(compass){
   g.lootDeck=g.lootDeck.filter(id=>id!=='LT136');
   addInventoryItem('Aldric','LT136','loot',1);
  }
  render();
  const save=serializableGameState();
  save.adventureStarted32723=true;
  save.game.adventureStarted32723=true;
  if(remote){
   save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',
    started:{Aldric:true,Lyra:false},actions:{Aldric:actions,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
    passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
   save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
  }
  return save;
 },{ids,actions,attackOnly,remote,compass});
}

function progress(){
 return {round:g.round,actions:g.actions,kit:countInventoryItem('Aldric','LT027'),lootDiscard:[...g.lootDiscard],
  locationDiscard:(g.explorationDiscard3304||[]).map(tile=>tile.id),pool:g.pool.map(tile=>tile.id),
  tiles:Object.values(g.tiles).map(tile=>tile.id).sort()};
}

async function progressAfterPlacement(page){
 const state=await page.evaluate(progress);
 state.pool.sort();
 return state;
}

function compassScoutChoice(game=g){
 return {actions:game.actions,discard:game.explorationDiscard3304.map(tile=>tile.id),
  held:game.inventory.Aldric.filter(row=>row.id==='LT136').reduce((count,row)=>count+row.qty,0),
  used:game.relicQuest3304?.compassUsed?.Aldric??null};
}

async function useKit(page){
 await page.locator('#inventoryBtn').click();
 const row=page.locator('#materialsList .invCard').filter({hasText:/Scout.s Kit/});
 await row.getByRole('button',{name:'Use',exact:true}).click();
 const close=page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true});
 if(await close.isVisible())await close.click();
}

function offerOptions(page){
 return page.locator('#locDraw [data-scout-kit-option]');
}

function pagePlacements(page){
 return page.locator('#placements').getByRole('button',{name:/^Place /});
}

async function selectEdge(page){
 const directionOptions=page.locator('#locDraw [data-scout-kit-direction]');
 await expect(directionOptions).toHaveCount(4);
 await expect(offerOptions(page)).toHaveCount(0);
 await page.locator('#locDraw [data-scout-kit-direction="'+direction+'"]').click();
}

async function expectOffer(page){
 await expect(offerOptions(page)).toHaveCount(2);
 const ids=await offerOptions(page).evaluateAll(options=>options.map(option=>option.dataset.scoutKitOption));
 expect(ids).toEqual(offered);
 for(const option of await offerOptions(page).all())await expect(option).toBeVisible();
}

async function pick(page){
 await page.locator('#locDraw [data-scout-kit-option="'+chosen+'"]').click();
 await page.waitForFunction(id=>pLoc?.id===id,chosen);
 const placements=pagePlacements(page);
 await expect(placements.first()).toBeVisible();
 const names=await placements.allTextContents();
 expect(names.every(name=>name.startsWith('Place '+direction+' ·'))).toBe(true);
}

async function place(page){
 await pagePlacements(page).first().click();
 await page.waitForFunction(id=>!pLoc&&Object.values(g.tiles).some(tile=>tile.id===id),chosen);
}

async function reloadSolo(page,name){
 const save=await page.evaluate(name=>buildSaveFile(name),name);
 await page.reload({waitUntil:'domcontentloaded'});
 await ready(page);
 await page.evaluate(save=>{
  lobbySetMultiplayerControls('local','SCOUTFIXTURE','Aldric');
  lobbyClose();
  applyLoadedSave(save);
 },save);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

async function rejoinOwner(page,code){
 await page.reload({waitUntil:'domcontentloaded'});
 await ready(page);
 await join(page,code,'Aldric');
}

async function closeOwnerBrowser(owner,peer){
 const before=await peer.evaluate(()=>scoutPackets.length);
 await owner.context().close();
 await peer.waitForFunction(before=>scoutPackets.slice(before).some(packet=>packet.type==='PARTY_ROSTER'&&
  packet.data?.heroes.includes('Lyra')&&!packet.data.heroes.includes('Aldric')),before);
}

async function packetAfter(page,send,type){
 const before=await page.evaluate(send=>{
  const index=scoutPackets.length;
  mpSend(send.type,send.data);
  return index;
 },send);
 await page.waitForFunction(({before,type})=>scoutPackets.slice(before).some(message=>message.type===type),{before,type});
 return page.evaluate(({before,type})=>scoutPackets.slice(before).find(message=>message.type===type),{before,type});
}

async function lastAck(page,op){
 await page.waitForFunction(op=>scoutPackets.some(packet=>packet.type==='EXPLORATION_COMMAND_ACK'&&packet.data?.op===op),op);
 return page.evaluate(op=>scoutPackets.filter(packet=>packet.type==='EXPLORATION_COMMAND_ACK'&&packet.data?.op===op).at(-1).data,op);
}

async function explorationRequest(page,op,args,id){
 const request=await page.evaluate(({op,args,id})=>{
  const index=scoutPackets.length;
  const cmdId=id||'scout-regression-'+crypto.randomUUID();
  mpSend('EXPLORATION_COMMAND',{id:cmdId,op,hero:mpRole,round:g.round,...args});
  return {index,id:cmdId};
 },{op,args,id});
 await page.waitForFunction(({index,id})=>scoutPackets.slice(index).some(packet=>
  /^EXPLORATION_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data?.id===id),request);
 return page.evaluate(({index,id})=>scoutPackets.slice(index).find(packet=>
  /^EXPLORATION_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data?.id===id),request);
}

function pickRequest(page,token,args={},id){
 return explorationRequest(page,'EXPLORE_SCOUT_PICK_1061',{scoutToken1061:token,tileId:chosen,...args},id);
}

test('LT027 solo uses one Explore Action, restores the two-card choice and places the chosen Location once',async({page})=>{
 await open(page);
 await fixture(page,{ids:[unplaceable,...cards]});
 const before=await page.evaluate(progress);
 expect(before).toMatchObject({round:3,actions:3,kit:1,pool:[unplaceable,...questPool],lootDiscard:[],locationDiscard:[]});
 expect(await page.evaluate(direction=>g.pool.slice(0,3).map(tile=>legal(tile,activePos()).some(row=>row.dir===direction)),direction)).toEqual([false,true,true]);

 await useKit(page);
 await selectEdge(page);
 await expectOffer(page);
 expect(await page.evaluate(progress)).toEqual(before);
 await reloadSolo(page,'Scout Kit choice');
 await expectOffer(page);
 expect(await page.evaluate(progress)).toEqual(before);

 await pick(page);
 const paid={...before,actions:2,kit:0,pool:remainingAfterScout,locationDiscard:['L002'],lootDiscard:['LT027']};
 expect(await page.evaluate(progress)).toEqual(paid);
 await reloadSolo(page,'Scout Kit placement');
 await expect(pagePlacements(page).first()).toBeVisible();
 expect(await page.evaluate(()=>pLoc?.id)).toBe(chosen);
 expect(await page.evaluate(progress)).toEqual(paid);

 await place(page);
 const tileKey=await page.evaluate(id=>Object.entries(g.tiles).find(([,tile])=>tile.id===id)?.[0],chosen);
 const placed=await page.evaluate(progress);
 expect({...placed,pool:placed.pool.sort()}).toEqual({...paid,pool:[...remainingAfterScout,unplaceable].sort(),tiles:[...paid.tiles,chosen].sort()});
 expect(await page.evaluate(tileKey=>g.tiles[tileKey].visited,tileKey)).toBeFalsy();
 await page.locator('#board .tile[data-key="'+tileKey+'"] .tname').click();
 await page.waitForFunction(tileKey=>{
  const position=heroPos('Aldric');
  return key(position.x,position.y)===tileKey&&g.tiles[tileKey].visited;
 },tileKey);
 await page.waitForFunction(()=>pEnc?.source==='First Visit'&&pEnc.card?.id==='EN030');
 await page.locator('#resolveEnc').click();
 await page.waitForFunction(()=>!pEnc&&g.encDiscard.some(card=>card.id==='EN030'));
 expect(await page.evaluate(progress)).toMatchObject({actions:1,lootDiscard:['LT027'],locationDiscard:['L002']});
});

for(const remote of [false,true])for(const accept of [false,true])test(
 `LT136 ${remote?'room':'solo'} uses named Compass ${accept?'replacement':'keep'} after Scout’s Kit`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:remote?2:1},()=>browser.newContext()));
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await open(owner);
  const code='SCOUTCOMPASS'+Date.now()+Math.floor(Math.random()*1000);
  const save=await fixture(owner,{remote,compass:true});
  if(peer){
   const file=path.join(server.dir,code+'.json');
   await fs.writeFile(file,JSON.stringify({room:code,state:save}));
   await open(peer);await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  }
  await useKit(owner);await selectEdge(owner);await expectOffer(owner);
  await owner.locator('#locDraw [data-scout-kit-option="'+chosen+'"]').click();
  const offer=owner.getByRole('dialog',{name:'Explorer’s Compass',exact:true});
  await expect(offer).toBeVisible();
  const before={actions:2,discard:['L002'],held:1,used:null};
  expect(await owner.evaluate(compassScoutChoice)).toEqual(before);
  const next=await owner.evaluate(direction=>g.pool.find(tile=>compassPlacements1061(tile,activePos()).some(row=>row.dir===direction))?.id,direction);
  expect(next).toBeTruthy();
  if(peer)await expect(peer.getByRole('dialog',{name:'Explorer’s Compass',exact:true})).toHaveCount(0);
  await offer.getByRole('button',{name:accept?'Draw next Location':'Keep current Location',exact:true}).click();
  const selected=accept?next:chosen;
  await owner.waitForFunction(id=>pLoc?.id===id,selected);
  const after=accept?{...before,discard:['L002',chosen],used:3}:before;
  await expect.poll(()=>owner.evaluate(compassScoutChoice)).toEqual(after);
  if(peer){
   await expect.poll(()=>peer.evaluate(compassScoutChoice)).toEqual(after);
   await rejoinOwner(owner,code);
  }else await reloadSolo(owner,'Scout Kit Compass choice');
  await expect(owner.locator('#locName')).toContainText(selected);
  expect(await owner.evaluate(compassScoutChoice)).toEqual(after);
  const placements=await pagePlacements(owner).allTextContents();
  expect(placements.length).toBeGreaterThan(0);
  expect(placements.every(name=>name.startsWith('Place '+direction+' ·'))).toBe(true);
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

test('LT027 solo preserves Actions, inventory and Location piles when the offer cannot resolve or is canceled',async({page})=>{
 await open(page);
 await fixture(page,{ids:['L002']});
 const oneCard=await page.evaluate(progress);
 await useKit(page);
 await selectEdge(page);
 await expect(offerOptions(page)).toHaveCount(0);
 expect(await page.evaluate(progress)).toEqual(oneCard);
 expect(await page.evaluate(()=>pLoc)).toBeFalsy();

 await fixture(page,{ids:['L002','L017','L003']});
 const objectiveCard=await page.evaluate(progress);
 expect(await page.evaluate(()=>legal(g.pool[1],activePos()).some(row=>row.dir==='N'))).toBe(true);
 await useKit(page);
 await selectEdge(page);
 await expect(offerOptions(page)).toHaveCount(0);
 expect(await page.evaluate(progress)).toEqual(objectiveCard);
 expect(await page.evaluate(()=>pLoc)).toBeFalsy();

 await fixture(page,{actions:1,attackOnly:1});
 const attackOnly=await page.evaluate(progress);
 await useKit(page);
 await expect(offerOptions(page)).toHaveCount(0);
 expect(await page.evaluate(progress)).toEqual(attackOnly);
 expect(await page.evaluate(()=>pLoc)).toBeFalsy();

 await fixture(page);
 const before=await page.evaluate(progress);
 await useKit(page);
 await selectEdge(page);
 await expectOffer(page);
 await page.locator('#locDraw [data-scout-kit-cancel]').click();
 await expect(page.locator('#locDraw')).toBeHidden();
 expect(await page.evaluate(progress)).toEqual(before);
 expect(await page.evaluate(()=>pLoc)).toBeFalsy();
 await useKit(page);
 await selectEdge(page);
 await expectOffer(page);
 expect(await page.evaluate(progress)).toEqual(before);
});

test('LT027 solo resumes a saved Scout’s Kit preparation without consuming another copy',async({page})=>{
 await open(page);
 await fixture(page);
 await page.evaluate(()=>{g.scoutKitPrepared={hero:'Aldric',round:g.round}});
 await reloadSolo(page,'Legacy prepared Scout Kit');
 const before=await page.evaluate(progress);
 expect(before).toMatchObject({actions:3,kit:1,pool:questPool,lootDiscard:[],locationDiscard:[]});
 await page.locator('#explore').click();
 await selectEdge(page);
 await expectOffer(page);
 expect(await page.evaluate(progress)).toEqual(before);
 await pick(page);
 expect(await page.evaluate(()=>g.scoutKitPrepared)).toBeFalsy();
 const paid={...before,actions:2,pool:remainingAfterScout,locationDiscard:['L002'],lootDiscard:['LT027']};
 expect(await page.evaluate(progress)).toEqual(paid);
 await place(page);
 expect(await progressAfterPlacement(page)).toEqual({...paid,tiles:[...paid.tiles,chosen].sort()});
});

test('LT027 room shares the chosen Explore, rejects foreign and forged choices, and restores owner progress after reconnect',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner),open(peer)]);
  const code='SCOUT'+Date.now()+Math.floor(Math.random()*1000);
  const save=await fixture(owner,{remote:true,actions:1});
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(owner,code,'Aldric');
  await join(peer,code,'Lyra');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const before=await owner.evaluate(progress);
  expect(before).toMatchObject({round:3,actions:1,kit:1,pool:questPool,lootDiscard:[],locationDiscard:[]});

  await useKit(owner);
  await selectEdge(owner);
  await expectOffer(owner);
  const draw=await lastAck(owner,'EXPLORE_DRAW');
  const pending=draw.exploration.pendingByHero.Aldric;
  expect(pending).toMatchObject({kind:'scoutKit1061',direction});
  const choice=pending.scoutKitChoice1061;
  expect(choice).toMatchObject({token:expect.any(String),options:offered.map(id=>({id}))});
  expect(await owner.evaluate(progress)).toEqual(before);
  const peerExploration=await packetAfter(peer,{type:'REQUEST_EXPLORATION_STATE',data:{}},'EXPLORATION_STATE');
  const peerState=await packetAfter(peer,{type:'REQUEST_STATE',data:{}},'ROOM_STATE');
  expect(JSON.stringify([peerExploration,peerState])).not.toContain(choice.token);
  await expect(offerOptions(peer)).toHaveCount(0);
  for(const result of [await pickRequest(peer,choice.token),await pickRequest(peer,choice.token,{hero:'Aldric'})]){
   expect(result.type).toBe('EXPLORATION_COMMAND_REJECTED');
   expect(JSON.stringify(result)).not.toContain(choice.token);
  }
  expect((await pickRequest(owner,choice.token+'-stale')).type).toBe('EXPLORATION_COMMAND_REJECTED');
  expect((await pickRequest(owner,choice.token,{tileId:'L004'})).type).toBe('EXPLORATION_COMMAND_REJECTED');
  expect(await owner.evaluate(progress)).toEqual(before);

  await rejoinOwner(owner,code);
  await expectOffer(owner);
  expect(await owner.evaluate(progress)).toEqual(before);
  await pick(owner);
  const paid={...before,actions:0,kit:0,pool:remainingAfterScout,locationDiscard:['L002'],lootDiscard:['LT027']};
  const payment=await lastAck(owner,'EXPLORE_SCOUT_PICK_1061');
  expect(payment.result.pending).toMatchObject({kind:'explore',direction,tile:{id:chosen}});
  expect(await owner.evaluate(progress)).toEqual(paid);
  await expect.poll(()=>peer.evaluate(progress)).toEqual(paid);
  for(const page of [owner,peer])await expect.poll(()=>page.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Aldric');
  const duplicate=await pickRequest(owner,choice.token,{},payment.id);
  expect(duplicate).toMatchObject({type:'EXPLORATION_COMMAND_ACK',data:{duplicate:true}});
  const wrongEdge=await owner.evaluate(()=>legal(pLoc,activePos()).find(row=>row.dir==='E'));
  expect(wrongEdge).toBeTruthy();
  expect((await explorationRequest(owner,'EXPLORE_PLACE',{tileId:chosen,...wrongEdge})).type).toBe('EXPLORATION_COMMAND_REJECTED');
  expect(await owner.evaluate(progress)).toEqual(paid);

  await rejoinOwner(owner,code);
  await expect(pagePlacements(owner).first()).toBeVisible();
  expect(await owner.evaluate(()=>pLoc?.id)).toBe(chosen);
  expect(await owner.evaluate(progress)).toEqual(paid);
  expect(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Aldric');

  await place(owner);
  const placed={...paid,tiles:[...paid.tiles,chosen].sort()};
  await expect.poll(()=>progressAfterPlacement(peer)).toEqual(placed);
  expect((await pickRequest(owner,choice.token)).type).toBe('EXPLORATION_COMMAND_REJECTED');
  await rejoinOwner(owner,code);
  await expect.poll(()=>progressAfterPlacement(owner)).toEqual(placed);
  await expect(offerOptions(owner)).toHaveCount(0);
  expect(await owner.evaluate(()=>pLoc)).toBeFalsy();
 }finally{
  await Promise.all(contexts.map(context=>context.close()));
 }
});

test('LT027 room recovers an unpaid offer and a paid placement after browser storage is cleared',async({browser})=>{
 test.setTimeout(90000);
 const contexts=[];
 const nextPage=async()=>{
  const context=await browser.newContext();
  contexts.push(context);
  const page=await context.newPage();
  await open(page);
  return page;
 };
 try{
  let [owner,peer]=await Promise.all([nextPage(),nextPage()]);
  const code='SCOUTRECOVER'+Date.now()+Math.floor(Math.random()*1000);
  const save=await fixture(owner,{remote:true,actions:1});
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  await join(owner,code,'Aldric');
  await join(peer,code,'Lyra');
  const before=await owner.evaluate(progress);

  await useKit(owner);
  await selectEdge(owner);
  await expectOffer(owner);
  const draw=await lastAck(owner,'EXPLORE_DRAW');
  const abandonedToken=draw.exploration.pendingByHero.Aldric.scoutKitChoice1061.token;
  await closeOwnerBrowser(owner,peer);

  owner=await nextPage();
  await join(owner,code,'Aldric');
  const recoveredOffer=await packetAfter(owner,{type:'REQUEST_EXPLORATION_STATE',data:{}},'EXPLORATION_STATE');
  expect(recoveredOffer.data.pendingByHero.Aldric).toBeUndefined();
  expect(await owner.evaluate(token=>JSON.stringify(scoutPackets).includes(token),abandonedToken)).toBe(false);
  await expect(offerOptions(owner)).toHaveCount(0);
  expect(await owner.evaluate(progress)).toEqual(before);
  expect((await pickRequest(owner,abandonedToken)).type).toBe('EXPLORATION_COMMAND_REJECTED');
  if(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)!=='Aldric')await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');

  await useKit(owner);
  await selectEdge(owner);
  await expectOffer(owner);
  await pick(owner);
  const paid={...before,actions:0,kit:0,pool:remainingAfterScout,locationDiscard:['L002'],lootDiscard:['LT027']};
  expect(await owner.evaluate(progress)).toEqual(paid);
  await expect.poll(()=>peer.evaluate(progress)).toEqual(paid);
  await closeOwnerBrowser(owner,peer);

  owner=await nextPage();
  await join(owner,code,'Aldric');
  await expect(pagePlacements(owner).first()).toBeVisible();
  expect(await owner.evaluate(()=>pLoc?.id)).toBe(chosen);
  expect(await owner.evaluate(progress)).toEqual(paid);
  expect(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Aldric');
  await place(owner);
  const placed={...paid,tiles:[...paid.tiles,chosen].sort()};
  expect(await progressAfterPlacement(owner)).toEqual(placed);
  await expect.poll(()=>progressAfterPlacement(peer)).toEqual(placed);
 }finally{
  await Promise.all(contexts.map(context=>context.close()));
 }
});
