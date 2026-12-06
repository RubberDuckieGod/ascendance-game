'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-garruk-rampage-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return (await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null&&server.child.signalCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function visit(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascLevel3360&&window.ascGarrukRampage1061);
 await page.evaluate(()=>{
  window.rampagePackets=[];
  const before=mpHandleMessage;
  mpHandleMessage=function(packet){rampagePackets.push(packet);return before.apply(this,arguments)};
 });
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
const rampageUid='native-rampage-one-copy';
function setup({local,uid,maul=false,momentum=false,roar=false}){
 init('Q003',['Garruk','Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL-RAMPAGE','Garruk');
 Object.assign(g.campaign,{instanceId32537:'native-rampage-with-etched-sword',downtime:false});
 g.activeHero='Garruk';g.round=2;g.adventureStarted32723=true;
 if(maul){g.xp.Garruk=13500;g.levels.Garruk=16;}
 if(momentum){g.xp.Garruk=200;g.levels.Garruk=2;}
 const origin=g.tiles['0,0'];
 Object.assign(origin,{edges:{E:true,N:true},revealed:true,revealResolved:true,visited:true,enemies:[]});
 const enemy=(name,hp)=>({...encounterEnemy320('E001'),name,hp,max:50,maxHp:50,armor:0});
 const forest=LOCS.find(location=>location.id==='L001'),clearing=LOCS.find(location=>location.id==='L003');
 Object.assign(g.tiles,{
  '1,0':{...structuredClone(forest),edges:{W:true},revealed:true,revealResolved:true,visited:true,enemies:[]},
  '0,-1':{...structuredClone(clearing),edges:{S:true},revealed:true,revealResolved:true,visited:true,enemies:[]},
 });
 g.pool=g.pool.filter(location=>!['L001','L003'].includes(location.id));
 const body=runtimeHeroState('Garruk'),card=HERO_RUNTIME_CARDS.Garruk.find(def=>def.id==='H012-007');
 if(!card||card.cost!==2)throw Error('The fixture needs the printed two-Action Rampage.');
 Object.assign(body,{x:0,y:0,actions:momentum?2:3,conditions:[],hand:[{...card,uid}],
  deck:body.deck.filter(held=>held.id!==card.id),discard:body.discard.filter(held=>held.id!==card.id)});
 if(roar){
  const copy=buildHeroRuntimeDeck('Garruk').find(row=>row.id==='H012-011');
  if(!copy)throw Error('The fixture needs a physical Battle Roar copy.');
  body.hand.push(copy);body.deck=body.deck.filter(row=>row.uid!==copy.uid);
 }
 const weapon=maul?'EQ023':'EQ004',stock=g.equipmentDecks[maul?'Rare':'Uncommon'],index=stock.indexOf(weapon);
 if(index<0)throw Error('The fixture needs the physical Weapon from stock.');
 stock.splice(index,1);
 if(maul){
  addInventoryItem('Garruk',weapon,'equipment',1);
  equipInventoryItem('Garruk','equipment:'+weapon);
  if(g.equipped.Garruk.Weapon!==weapon)throw Error('Garruk could not equip the stock Maul.');
  const emberIndex=g.lootDeck.indexOf('LT147');
  if(emberIndex<0)throw Error('The fixture needs the one stocked Dragonfire Ember.');
  g.lootDeck.splice(emberIndex,1);addInventoryItem('Garruk','LT147','loot',1);
 }else{
  const equipped=g.equipped.Garruk??={};
  if(equipped.Weapon)addInventoryItem('Garruk',equipped.Weapon,'equipment',1);
  Object.assign(equipped,{Weapon:weapon,Offhand:null,Shield:null,Accessory:[]});
 }
 const base=ascEnemyHeroAttack1074.preview(g,'Garruk',{key:'0,0'}).attackValue;
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 origin.facilities=['Enchanting Table'];g.gold=50;
 g.inventory.Garruk.push({key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1});
 const work=ascDowntimeRules33622.act(g,'Garruk','Craft');
 if(work.error)throw Error(work.error);
 const target=ascDowntimeRules33622.craftState(g,'Garruk','CR183').targets?.find(row=>row.slot==='Weapon');
 const mount=ascDowntimeRules33622.craft(g,'Garruk','CR183',{targetReference:target?.reference});
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Garruk',weapon)!==1)throw Error(mount.error||'The Weapon was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
 g.tiles['1,0'].enemies=[enemy('Primary Raider',base+3+(maul?5:0)+Number(roar)),enemy('Second Raider',50),enemy('Unchosen Raider',50)];
 g.tiles['0,-1'].enemies=[enemy('Other Location Raider',50)];
 if(momentum){
  delete origin.edges.N;
  g.tiles['1,0'].edges.E=true;
  g.tiles['2,0']={...g.tiles['0,-1'],name:'Momentum destination',edges:{W:true}};
  delete g.tiles['0,-1'];
  if(!local)g.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Garruk',seq:4,activationSeq:1,
   actions:{Garruk:2,Aldric:3},started:{Garruk:true,Aldric:false},passed:{Garruk:false,Aldric:false},
   startSeqByHero:{Garruk:1,Aldric:0}};
 }
 render();
 const snapshot=serializableGameState();snapshot.adventureStarted32723=true;
 return {snapshot,base,instance:g.equippedInstances1061.Garruk.Weapon.instanceId};
}
function state(){
 const garruk=runtimeHeroState('Garruk');
 const maul=ascMaulOfTheMountain1061.pending(g,'Garruk');
 return {receipt:g.garrukRampage1061,position:[garruk.x,garruk.y],actions:garruk.actions,
  hand:garruk.hand.filter(card=>card.id==='H012-007').map(card=>card.uid),
  discard:garruk.discard.filter(card=>card.id==='H012-007').map(card=>card.uid),
  hp:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp]))),
  locations:Object.fromEntries(Object.entries(g.tiles).flatMap(([tileKey,tile])=>tile.enemies.map(enemy=>[enemy.name,tileKey]))),
  maul,maulTargets:maul.map(offer=>{
   const entry=ascEnemyWorld1074.find(g,offer.target);return entry?.en.roomEnemyId3301||entry?.uid;
  }),titan:g.garrukTitan1061,momentum:window.ascGarrukRecklessMomentum1061?.receipt(g),
  ember:g.dragonfireEmber1061?.Garruk||null};
}
const rampageDestination=page=>page.getByRole('dialog',{name:'Rampage: Choose a destination',exact:true});
const rampagePrimary=page=>page.getByRole('dialog',{name:'Rampage: Choose an Enemy for the +2 Attack',exact:true});
const rampageBonus=page=>page.getByRole('dialog',{name:'Rampage: Choose another Enemy for the Basic Attack',exact:true});
for(const online of [false,true])test(`H012-011 ${online?'hosted':'solo'} Battle Roar counts on Rampage’s named primary and Basic follow-up`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await visit(garruk);
  const {snapshot,base}=await garruk.evaluate(setup,{local:!online,uid:rampageUid,roar:true}),room='ROARINGRAMPAGE'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));
   await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
   await garruk.evaluate(()=>ascRoomTurn33618.claim());
   await garruk.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const hand=garruk.locator('#runtimeHeroHand');
  await hand.getByRole('button',{name:/^Battle Roar\b/}).click();
  await expect.poll(()=>garruk.evaluate(()=>ascHealingSummonsRules33627.battleRoarBonus1061(g,'Garruk'))).toBe(1);
  await hand.getByRole('button',{name:/^Rampage\b/}).click();
  await rampageDestination(garruk).getByRole('button',{name:'Forest Path',exact:true}).click();
  await rampagePrimary(garruk).getByRole('button',{name:'Primary Raider',exact:true}).click();
  await rampageBonus(garruk).getByRole('button',{name:'Second Raider',exact:true}).click();
  for(const page of peer?[garruk,peer]:[garruk])await expect.poll(()=>page.evaluate(state)).toMatchObject({
   actions:0,position:[1,0],hp:{'Second Raider':50-base-2,'Unchosen Raider':50},
   receipt:{stage:'finished',attacks:[{damage:base+4,defeated:true,basic:false},{damage:base+2,defeated:false,basic:true}]},
  });
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
for(const online of [false,true])test(`Rampage moves and pays once for the etched +2 Attack and its lethal Basic continuation in ${online?'two clients':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[];
 try{
  garruk.on('websocket',socket=>socket.on('framesent',frame=>{
   try{const packet=JSON.parse(frame.payload);if(packet.type==='MECHANICS_COMMAND'&&packet.data.op.startsWith('GARRUK_RAMPAGE'))sent.push(packet.data)}catch(_){}
  }));
  await visit(garruk);
  const {snapshot,base,instance}=await garruk.evaluate(setup,{local:!online,uid:rampageUid}),room='GARRUKRAMPAGE'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));
   await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
   await garruk.evaluate(()=>ascRoomTurn33618.claim());
   await garruk.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const before=await garruk.evaluate(state);
  expect(before).toMatchObject({position:[0,0],actions:3,hand:[rampageUid],discard:[]});
  const card=garruk.locator('#runtimeHeroHand').getByRole('button',{name:/Rampage/});
  await card.click();
  await rampageDestination(garruk).getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await garruk.evaluate(state)).toEqual(before);
  expect(sent).toEqual([]);
  await card.click();
  await rampageDestination(garruk).getByRole('button',{name:'Forest Path',exact:true}).click();
  const primary=rampagePrimary(garruk);
  await expect(primary.getByRole('button',{name:'Primary Raider',exact:true})).toBeVisible();
  await expect(primary.getByRole('button',{name:'Other Location Raider',exact:true})).toHaveCount(0);
  await primary.getByRole('button',{name:'Cancel',exact:true}).click();
  const paid=await garruk.evaluate(state);
  expect(paid).toMatchObject({actions:1,position:[1,0],discard:[rampageUid],receipt:{stage:'primary',attacks:[]}});
  await garruk.getByRole('button',{name:'Choose Rampage target',exact:true}).click();
  await primary.getByRole('button',{name:'Primary Raider',exact:true}).click();
  const bonus=rampageBonus(garruk);
  for(const name of ['Second Raider','Unchosen Raider'])await expect(bonus.getByRole('button',{name,exact:true})).toBeVisible();
  for(const name of ['Primary Raider','Other Location Raider'])await expect(bonus.getByRole('button',{name,exact:true})).toHaveCount(0);
  await bonus.getByRole('button',{name:'Second Raider',exact:true}).click();
  await expect.poll(async()=>(await garruk.evaluate(state)).receipt?.stage).toBe('finished');
  const accepted=await garruk.evaluate(state),receipt=accepted.receipt;
  expect(accepted).toMatchObject({position:[1,0],actions:1,hand:[],discard:[rampageUid],
   hp:{'Second Raider':50-base-1,'Unchosen Raider':50,'Other Location Raider':50}});
  expect(accepted.hp['Primary Raider']??0).toBe(0);
  expect(receipt).toMatchObject({fromKey:'0,0',tileKey:'1,0',cardUid:rampageUid});
  expect(receipt.attacks).toHaveLength(2);
  expect(receipt.attacks[0]).toMatchObject({damage:base+3,defeated:true,basic:false,etching:1,weaponId:'EQ004',weaponInstanceId:instance});
  expect(receipt.attacks[1]).toMatchObject({damage:base+1,defeated:false,basic:true,etching:1,weaponId:'EQ004',weaponInstanceId:instance});
  expect(receipt.attacks[0].enemyId).not.toBe(receipt.attacks[1].enemyId);
  if(peer){
   expect(sent.map(packet=>packet.op)).toEqual(['GARRUK_RAMPAGE_MOVE_1061','GARRUK_RAMPAGE_STRIKE_1061','GARRUK_RAMPAGE_STRIKE_1061']);
   await expect.poll(()=>peer.evaluate(state)).toEqual(accepted);
   await visit(garruk);await join(garruk,room,'Garruk');
   await expect.poll(()=>garruk.evaluate(state)).toEqual(accepted);
   const replay=sent[2];
   await garruk.evaluate(command=>mpSend('MECHANICS_COMMAND',command),replay);
   await garruk.waitForFunction(id=>rampagePackets.some(packet=>packet.data?.id===id&&
    (packet.type==='MECHANICS_COMMAND_REJECTED'||packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.duplicate)),replay.id);
   await expect.poll(()=>peer.evaluate(state)).toEqual(accepted);
  }
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`An etched Maul keeps Rampage and Titan Unbound ordered in ${online?'two clients':'solo'}`,async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[],replies=[];
 const acknowledgement=async(op,match)=>{
  const command=()=>sent.find(packet=>packet.op===op&&match(packet));
  await expect.poll(()=>command()?.id,{message:`No ${op} request was sent`}).toBeTruthy();
  const reply=()=>replies.find(packet=>packet.data.id===command().id);
  await expect.poll(()=>reply()?.type,{message:`No response to ${op}`}).toBeTruthy();
  const confirmed=reply();
  expect(confirmed.type,confirmed.data.reason).toBe('MECHANICS_COMMAND_ACK');
  return confirmed.data;
 };
 try{
  garruk.on('websocket',socket=>{
   socket.on('framesent',frame=>{
    const packet=JSON.parse(frame.payload);
    if(packet.type==='MECHANICS_COMMAND'&&/^(GARRUK_RAMPAGE|TITAN_UNBOUND|MAUL_PUSH)/.test(packet.data.op))sent.push(packet.data);
   });
   socket.on('framereceived',frame=>{
    const packet=JSON.parse(frame.payload);
    if(/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(packet.type)&&packet.data?.id)replies.push(packet);
   });
  });
  await visit(garruk);
  const {snapshot,base,instance}=await garruk.evaluate(setup,{local:!online,uid:rampageUid,maul:true}),room='MAULRAMPAGETITAN'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));
   await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
   await garruk.evaluate(()=>ascRoomTurn33618.claim());
   await garruk.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Garruk');
  }
  const ability=garruk.locator('#heroAbilities3360 button[data-lv3360="16"]');
  await expect(ability).toBeEnabled();await ability.click();
  await expect.poll(async()=>(await garruk.evaluate(state)).titan?.active).toBe(true);
  expect((await garruk.evaluate(state)).actions).toBe(2);
  await garruk.locator('#runtimeHeroHand').getByRole('button',{name:/Rampage/}).click();
  await rampageDestination(garruk).getByRole('button',{name:'Forest Path',exact:true}).click();
  const moved=online?await acknowledgement('GARRUK_RAMPAGE_MOVE_1061',packet=>packet.cardUid===rampageUid&&packet.tileKey==='1,0'):null;
  const primary=rampagePrimary(garruk).getByRole('button',{name:'Primary Raider',exact:true});
  await expect(primary).toBeVisible();
  const exactPrimary=online?await garruk.evaluate(moveId=>{
   const stage=ascGarrukRampage1061.current(g,'Garruk');
   return stage?.id===moveId&&stage.stage==='primary'?{
    moveId:stage.id,cardUid:stage.cardUid,tileKey:stage.tileKey,
    enemyId:g.tiles[stage.tileKey]?.enemies.find(row=>row.name==='Primary Raider')?.roomEnemyId3301,
    activation:ascRoomTurn33618.state()?.activationSeq,
   }:null;
  },moved.result.rampage.id):null;
  if(online){
   expect(moved).toMatchObject({turn:{turnHero:'Garruk',actions:{Garruk:0},pendingByHero:{Garruk:true}},
    result:{rampage:{cardUid:rampageUid,stage:'primary',tileKey:'1,0',attacks:[]}}});
   expect(exactPrimary).toMatchObject({moveId:moved.result.rampage.id,cardUid:rampageUid,tileKey:'1,0',
    enemyId:expect.any(String),activation:moved.turn.activationSeq});
  }
  await primary.click();
  if(exactPrimary){
   const confirmed=await acknowledgement('GARRUK_RAMPAGE_STRIKE_1061',packet=>packet.moveId===exactPrimary.moveId&&packet.enemyId===exactPrimary.enemyId);
   expect(confirmed).toMatchObject({turn:{turnHero:'Garruk',activationSeq:exactPrimary.activation,actions:{Garruk:0},pendingByHero:{Garruk:true}},
    result:{rampage:{id:exactPrimary.moveId,cardUid:exactPrimary.cardUid,stage:'bonus',attacks:[{enemyId:exactPrimary.enemyId,defeated:true}]}}});
  }
  await rampageBonus(garruk).getByRole('button',{name:'Second Raider',exact:true}).click();
  const titan=garruk.getByRole('dialog',{name:'Titan Unbound',exact:true});
  const panel=garruk.getByRole('group',{name:'Earthbreaker choice'});
  await expect(panel).toContainText('Second Raider');
  const waiting=await garruk.evaluate(state);
  expect(waiting).toMatchObject({actions:0,discard:[rampageUid],position:[1,0],hp:{'Second Raider':50-base-7,'Unchosen Raider':50},
   titan:{offer:{weapon:{id:'EQ023',instanceId:instance}},attacks:[]},receipt:{stage:'finished',attacks:[
    {damage:base+8,defeated:true,basic:false,weaponId:'EQ023',weaponInstanceId:instance},
    {damage:base+7,defeated:false,basic:true,weaponId:'EQ023',weaponInstanceId:instance}]},
   ember:{eventId:waiting.receipt.id+':bonus'}});
  await expect(titan).toHaveCount(0);
  expect(waiting.maul).toHaveLength(1);
  expect(waiting.maul[0].weapon).toBe(instance);
  expect(waiting.maulTargets).toEqual([waiting.receipt.attacks[1].enemyId]);
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(waiting);
   await expect(peer.getByRole('group',{name:'Earthbreaker choice'})).toHaveCount(0);
   const id=await garruk.evaluate(offerId=>{
    const id=crypto.randomUUID();
    mpSend('MECHANICS_COMMAND',{id,op:'TITAN_UNBOUND_EXTRA_1061',hero:'Garruk',round:g.round,offerId,targetId:null});return id;
   },waiting.titan.offer.id);
   await garruk.waitForFunction(id=>rampagePackets.some(packet=>packet.type==='MECHANICS_COMMAND_REJECTED'&&packet.data.id===id&&/Earthbreaker/.test(packet.data.reason)),id);
   await visit(garruk);await join(garruk,room,'Garruk');
   await expect.poll(()=>garruk.evaluate(state)).toEqual(waiting);
  }
  const push=panel.getByRole('button',{name:/^Push to /});
  await expect(push).toHaveCount(1);await push.click();
  await garruk.getByRole('dialog',{name:'Reckless Momentum',exact:true}).getByRole('button',{name:'Decline free Move',exact:true}).click();
  await expect(titan.getByRole('button',{name:'Second Raider',exact:true})).toHaveCount(0);
  await titan.getByRole('button',{name:'Unchosen Raider',exact:true}).click();
  await expect(panel).toContainText('Unchosen Raider');
  const followUp=await garruk.evaluate(state);
  expect(followUp).toMatchObject({actions:0,locations:{'Second Raider':'0,0','Unchosen Raider':'1,0'},
   hp:{'Second Raider':50-base-7,'Unchosen Raider':50-base-6},titan:{offer:null,attacks:[
    {damage:base+6,etched:true,weapon:{id:'EQ023',instanceId:instance}}]},ember:waiting.ember});
  expect(followUp.maul).toHaveLength(1);
  expect(followUp.maul[0].id).not.toBe(waiting.maul[0].id);
  await panel.getByRole('button',{name:'Decline Push',exact:true}).click();
  await expect(panel).toHaveCount(0);
  const finished=await garruk.evaluate(state);
  expect(finished).toMatchObject({actions:0,maul:[],hp:followUp.hp,locations:followUp.locations});
  if(peer){
   await expect.poll(()=>peer.evaluate(state)).toEqual(finished);
   expect(sent.filter(packet=>packet.op==='GARRUK_RAMPAGE_MOVE_1061')).toHaveLength(1);
   expect(sent.filter(packet=>packet.op==='MAUL_PUSH_1061')).toHaveLength(2);
   expect(sent.filter(packet=>packet.op==='TITAN_UNBOUND_EXTRA_1061'&&packet.targetId)).toHaveLength(1);
  }
 }catch(error){
  const relevant=new Set(sent.map(command=>command.id));
  const views=await Promise.all([garruk,peer].filter(Boolean).map(async page=>({
   visible:await page.evaluate(state).catch(()=>null),turn:await page.evaluate(()=>ascRoomTurn33618.state()).catch(()=>null),
  })));
  await info.attach('rampage-owner-and-receipts',{contentType:'application/json',body:JSON.stringify({sent,replies:replies.filter(packet=>relevant.has(packet.data.id)),views})});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});


for(const online of [false,true])test(`Rampage takes its paid-location bonus before an accepted Momentum Move in ${online?'a room':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage())),dialogs=[];
 garruk.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 try{
  await visit(garruk);
  const {snapshot,base}=await garruk.evaluate(setup,{local:!online,uid:rampageUid,momentum:true});
  const room='RAMPAGEMOMENTUM'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));
   await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
  }
  await expect.poll(async()=>(await garruk.evaluate(state)).actions).toBe(2);
  await garruk.locator('#runtimeHeroHand').getByRole('button',{name:/Rampage/}).click();
  await rampageDestination(garruk).getByRole('button',{name:'Forest Path',exact:true}).click();
  await rampagePrimary(garruk).getByRole('button',{name:'Primary Raider',exact:true}).click();
  const bonus=rampageBonus(garruk),momentum=garruk.getByRole('dialog',{name:'Reckless Momentum',exact:true});
  await expect(bonus.getByRole('button',{name:'Second Raider',exact:true})).toBeVisible();
  await expect(bonus.getByRole('button',{name:'Other Location Raider',exact:true})).toHaveCount(0);
  await expect(momentum).toHaveCount(0);
  const paid=await garruk.evaluate(state);
  expect(paid).toMatchObject({actions:0,position:[1,0],discard:[rampageUid],receipt:{stage:'bonus'},
   momentum:{enemyId:paid.receipt.attacks[0].enemyId,fromKey:'1,0',used:false}});
  await bonus.getByRole('button',{name:'Second Raider',exact:true}).click();
  await expect(momentum.getByRole('button',{name:'Momentum destination',exact:true})).toBeVisible();
  const waiting=await garruk.evaluate(state);
  expect(waiting).toMatchObject({actions:0,position:[1,0],receipt:{stage:'finished',tileKey:'1,0'},
   hp:{'Second Raider':50-base-1,'Other Location Raider':50}});
  expect(waiting.receipt.attacks).toHaveLength(2);
  if(peer){
   expect(await peer.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Garruk');
   await expect(peer.getByRole('dialog',{name:'Reckless Momentum',exact:true})).toHaveCount(0);
  }
  await momentum.getByRole('button',{name:'Momentum destination',exact:true}).click();
  const settled={...waiting,position:[2,0]};
  await expect.poll(()=>garruk.evaluate(state)).toMatchObject({position:[2,0],actions:0,
   momentum:{fromKey:'1,0',toKey:'2,0',used:true},receipt:settled.receipt,hp:settled.hp,discard:[rampageUid]});
  if(peer){
   const canonical=await garruk.evaluate(state);
   await expect.poll(()=>peer.evaluate(state)).toEqual(canonical);
   await visit(garruk);await join(garruk,room,'Garruk');
   await expect.poll(()=>garruk.evaluate(state)).toEqual(canonical);
  }
  expect(dialogs).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
