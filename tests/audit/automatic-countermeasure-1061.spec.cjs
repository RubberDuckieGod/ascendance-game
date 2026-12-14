'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-automatic-countermeasure-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const {port}=listener.address();await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',value=>{output=(output+value).slice(-12000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`,output:()=>output};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(server.url+'health')).ok}catch{return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const ended=once(server.child,'exit');server.child.kill();await ended;}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function open(page,wire=[],role='solo'){
 page.on('dialog',dialog=>dialog.dismiss());
 page.on('websocket',socket=>{
  for(const direction of ['framereceived','framesent'])socket.on(direction,frame=>{
   let packet;try{packet=JSON.parse(frame.payload)}catch{return;}
   if(packet.data?.automaticCountermeasure1061||packet.data?.phaseTidalPull1061||packet.data?.steelSpearBrace1061||
      ['H010-018.AutomaticCountermeasure','EQ034.TidalPull'].includes(packet.data?.ability)||['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type)||
      ['AUTOMATIC_COUNTERMEASURE_ENTRY_1061','TIDAL_PULL_1061'].includes(packet.data?.op)||packet.data?.result?.countermeasure||
      packet.data?.result?.moved&&packet.data?.result?.direction==='Push'||
      packet.data?.result?.declined&&packet.data.result.sourceHero==='Aldric')
    wire.push({...packet,direction,role});
  });
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascAutomaticCountermeasure1061);
}
function seed({room=false,enemyHp=2,earthbreaker=false,drivingAssault=false,trident=false,spear=false,
 weapon='EQ007',miraHp=4,enemyArmor,barrier=false}={}){
 const aldricActing=room||earthbreaker||drivingAssault||trident;
 init('Q003',aldricActing?['Aldric','Mira']:['Mira']);lobbyClose();
 const hero='Mira',stock=g.equipmentDecks[['EQ007','EQ019','EQ034'].includes(weapon)?'Epic':'Uncommon'],index=stock.indexOf(weapon);
 if(index<0)throw Error('Missing the stocked '+weapon+'.');
 stock.splice(index,1);addInventoryItem(hero,weapon,'equipment',1);equipInventoryItem(hero,'equipment:'+weapon);
 const actor=ascStatusRules33627.body(g,hero),cards=[...actor.hand,...actor.deck,...actor.discard];
 const card=cards.find(row=>row.id==='H010-018');
 if(!card?.uid||card.cost!==0||g.equipped.Mira?.Weapon!==weapon)throw Error('The actual Countermeasure card and stocked weapon are required.');
 const ids=drivingAssault?['L001','L003','L004']:['L068','L052','L053'],edges=[{E:true},{W:true,E:true},{W:true}];
 const tiles=ids.map(id=>LOCS.find(tile=>tile.id===id));
 if(tiles.some(tile=>!tile))throw Error('Missing a printed Location.');
 const original={...encounterEnemy320(earthbreaker?'E025':'E001'),enemyUid1074:'native-countermeasure-entrant',hp:enemyHp};
 if(enemyArmor!==undefined)original.armor=enemyArmor;
 if(barrier)(original.conditions??=[]).push({name:'Barrier',remaining:2});
 g.tiles=Object.fromEntries(tiles.map((tile,index)=>[`${index},0`,{...tile,edges:edges[index],enc:false,revealed:true,visited:true,
  revealResolved:true,enemies:index===(drivingAssault?1:0)?[original]:[]} ]));
 g.campaign.instanceId32537='native-automatic-countermeasure';
 const active=aldricActing?'Aldric':hero;
 Object.assign(g,{activeHero:active,turnHero:active,phase:'Hero Phase',round:1,hero:{x:earthbreaker||drivingAssault||trident?0:2,y:0},hp:9,conditions:[],actions:2,
  heroHand:[],heroDeck:[],heroDiscard:[],adventureLog:[]});
 Object.assign(actor,{x:drivingAssault?2:1,y:0,hp:miraHp,actions:2,conditions:[],hand:[card],deck:cards.filter(row=>row.id!=='H010-018'&&row.speed!=='Reaction'),discard:[]});
 if(earthbreaker){
  const rare=g.equipmentDecks.Rare,maul=rare.indexOf('EQ023');
  if(maul<0)throw Error('Expected one physical Maul of the Mountain.');
  rare.splice(maul,1);
  g.equipped.Aldric={Weapon:'EQ023',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 }
 if(drivingAssault){
  const printed=ALDRIC_CARDS.find(row=>row.id==='H001-005');
  if(!printed)throw Error('Expected the printed Driving Assault card.');
  g.heroHand=[{...printed,uid:'native-countermeasure-driving-assault'}];
  original.armor=aldricBaseAttackValue()-1;
 }
 if(trident){
  const tridentIndex=stock.indexOf('EQ034');
  if(tridentIndex<0)throw Error('Expected the stocked Trident of the Tides.');
  stock.splice(tridentIndex,1);
  g.equipped.Aldric={Weapon:'EQ034',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  original.armor=aldricBaseAttackValue()-1;
 }
 if(spear){
  const supply=g.equipmentDecks.Uncommon,copy=supply.indexOf('EQ030');
  if(copy<0)throw Error('Expected a physical Steel Spear.');
  g.equipped.Aldric={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
  supply.splice(copy,1);addInventoryItem('Aldric','EQ030','equipment',1);equipInventoryItem('Aldric','equipment:EQ030');
  if(g.equipped.Aldric.Weapon!=='EQ030')throw Error('Aldric must wear the Steel Spear at the Pull destination.');
 }
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Mira:false},actions:{Aldric:2,Mira:2},startSeqByHero:{Aldric:1,Mira:0},
   passed:{Aldric:false,Mira:false},activationSeq:1,seq:4};
 }else{
  lobbySetMultiplayerControls('local','AUTOMATIC-COUNTERMEASURE-SOLO',active);
  Math.random=()=>0.01;
 }
 render();const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return {uid:card.uid,origin:g.tiles['0,0'].name,destination:g.tiles[drivingAssault||spear?'2,0':'1,0'].name,state};
}
function view(uid){
 const actor=ascStatusRules33627.body(g,'Mira');
 return {round:g.round,hp:actor.hp,held:actor.hand.some(row=>row.uid===uid),discard:actor.discard.filter(row=>row.uid===uid).length,
  actions:actor.actions,kills:g.heroKills3259?.Mira||0,drain:g.enemyRules1074?.receipts?.lifeDrain1061?.Mira??null,
  blood:(g.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId==='Mira'),
  enemies:Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>({key,id:enemy.roomEnemyId3301,uid:enemy.enemyUid1074,hp:enemy.hp}))),
  log:g.adventureLog.slice(0,40)};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function pass(page){const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.click();}
for(const {title,accept,enemyHp} of [
 {title:'defeats the entering Enemy before its Attack',accept:true,enemyHp:2},
 {title:'damages a survivor before that Enemy continues its Attack',accept:true,enemyHp:4},
 {title:'declines and preserves the card',accept:false,enemyHp:2},
])test(`Automatic Countermeasure solo ${title}`,async({page})=>{
 await open(page);
 const {uid}=await page.evaluate(seed,{enemyHp});
 expect(await page.evaluate(view,uid)).toMatchObject({hp:4,held:true,actions:2,kills:0});
 await pass(page);
 const choice=page.getByRole('dialog',{name:'Automatic Countermeasure',exact:true});
 const button=choice.getByRole('button',{name:accept?'Play Automatic Countermeasure (0 Actions)':'Decline Reaction',exact:true});
 await expect(button).toBeVisible();
 expect(await page.evaluate(view,uid)).toMatchObject({hp:4,held:true,actions:2,kills:0});
 await button.click();
 await expect.poll(async()=>(await page.evaluate(view,uid)).round).toBe(2);
 const result=await page.evaluate(view,uid);
 const defeated=accept&&enemyHp===2;
 expect(result).toMatchObject({kills:defeated?1:0,discard:accept?1:0,held:!accept});
 expect(result.enemies).toHaveLength(defeated?0:1);expect(result.blood).toHaveLength(defeated?1:0);
 expect(Boolean(result.drain)).toBe(accept);
 const attackIndex=result.log.findIndex(line=>line.startsWith('ENEMY ATTACK — Goblin Raider → Mira'));
 const counterIndex=result.log.findIndex(line=>line.includes('Automatic Countermeasure: Goblin Raider suffers 2 damage'));
 if(defeated){expect(result.hp).toBe(5);expect(counterIndex).toBeGreaterThan(-1);expect(attackIndex).toBe(-1);}
 else{
  expect(result.enemies[0]).toMatchObject({key:'1,0',hp:enemyHp-(accept?2:0)});
  expect(attackIndex).toBeGreaterThan(-1);
  // Adventure log entries are newest first.
  if(accept)expect(counterIndex).toBeGreaterThan(attackIndex);
  else expect(counterIndex).toBe(-1);
 }
});
test('Automatic Countermeasure room binds zero-Action entry retaliation to Mira and survives rejoin',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true});uid=seeded.uid;
  const room='AUTOMATICCOUNTERMEASURE'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  const before=await aldric.evaluate(view,uid),original=before.enemies[0].id;
  await pass(aldric);await mira.evaluate(()=>ascRoomTurn33618.claim());
  await mira.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mira');await pass(mira);
  const choice=mira.locator('#reactionOverlay');
  await expect(choice).toContainText('enters Mira’s Location');
  await expect(aldric.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'}).click();
  await expect.poll(()=>aldric.evaluate(view,uid),{timeout:18000}).toMatchObject({round:2,hp:5,kills:1,discard:1,held:false,enemies:[]});
  const final=await aldric.evaluate(view,uid);
  expect(final.blood).toHaveLength(1);expect(final.drain).toBeTruthy();
  const proof=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.automaticCountermeasure1061)?.data.automaticCountermeasure1061;
  expect(proof).toMatchObject({cardUid:uid,enemyId:original,from:'0,0',to:'1,0',hpBefore:2,hpAfter:0,damage:2,credited:true,
   heroHpBefore:4,heroHpAfter:5,vampiric:{weapon:'EQ007'}});
  await mira.reload({waitUntil:'domcontentloaded'});await join(mira,room,'Mira');
  await expect.poll(()=>mira.evaluate(view,uid)).toMatchObject({round:2,hp:5,kills:1,blood:final.blood,discard:1});
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Automatic Countermeasure room',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

async function pushToMira(page,destination){
 await page.locator('#attack').click();
 const push=page.getByRole('group',{name:'Earthbreaker choice'}).getByRole('button',{name:`Push to ${destination}`,exact:true});
 await push.click();
}
for(const accept of [false,true])test(`Automatic Countermeasure solo ${accept?'reacts to':'can decline'} the actual Hero-phase Earthbreaker Push`,async({page})=>{
 await open(page);
 const {uid,destination}=await page.evaluate(seed,{earthbreaker:true,enemyHp:6});
 await pushToMira(page,destination);
 const choice=page.getByRole('dialog',{name:'Automatic Countermeasure',exact:true});
 await expect(choice).toContainText('enters Mira’s Location');
 const opening=await page.evaluate(view,uid);
 expect(opening).toMatchObject({round:1,hp:4,kills:0,discard:0,held:true,enemies:[{key:'1,0',hp:2}]});
 await choice.getByRole('button',{name:accept?'Play Automatic Countermeasure (0 Actions)':'Decline Reaction',exact:true}).click();
 await expect.poll(()=>page.evaluate(view,uid)).toMatchObject(accept?
  {round:1,hp:5,kills:1,discard:1,held:false,enemies:[],actions:opening.actions}:
  {round:1,hp:4,kills:0,discard:0,held:true,enemies:opening.enemies,actions:opening.actions});
 if(accept)await expect(page.locator('#attack')).toBeDisabled();
});
test('Automatic Countermeasure room awaits Mira’s forced-entry choice across reconnect before Aldric can continue',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true,earthbreaker:true,enemyHp:6});uid=seeded.uid;
  const room='AUTOMATICFORCEDCOUNTER'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  await pushToMira(aldric,seeded.destination);
  const choice=mira.getByRole('group',{name:'Automatic Countermeasure'});
  const button=choice.getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'});
  await expect(button).toBeVisible();
  await expect(aldric.getByRole('group',{name:'Automatic Countermeasure'})).toContainText('Waiting for Mira');
  expect((await aldric.evaluate(view,uid)).enemies[0]).toMatchObject({key:'1,0',hp:2});
  await mira.reload({waitUntil:'domcontentloaded'});await join(mira,room,'Mira');
  await button.click();
  await expect.poll(()=>wire.find(packet=>packet.type==='MECHANICS_COMMAND'&&packet.direction==='framesent'&&packet.role==='Mira')?.data)
   .toMatchObject({op:'AUTOMATIC_COUNTERMEASURE_ENTRY_1061',hero:'Mira',accept:true});
  const sent=wire.find(packet=>packet.type==='MECHANICS_COMMAND'&&packet.direction==='framesent'&&packet.role==='Mira');
  await expect.poll(()=>wire.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.direction==='framereceived'&&packet.data?.id===sent.data.id)?.data.result?.countermeasure)
   .toMatchObject({damage:2,hpBefore:2,hpAfter:0,cardUid:uid});
  await expect.poll(()=>aldric.evaluate(view,uid)).toMatchObject({round:1,hp:5,kills:1,discard:1,held:false,enemies:[]});
  await expect(choice).toBeHidden();
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.heroRuntimeStates.Mira.discard.some(card=>card.uid===uid)).toBe(true);
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Automatic Countermeasure Hero entry',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

async function driveEnemyToMira(page,destination){
 await page.locator('#hand').getByRole('button',{name:/^Driving Assault/}).click();
 const entry=page.getByRole('dialog',{name:'Driving Assault: Choose a destination',exact:true});
 await entry.getByRole('button',{name:'Woodland Clearing',exact:true}).click();
 const panel=page.getByRole('group',{name:'Driving Assault',exact:true});
 await panel.getByRole('button',{name:'Attack Goblin Raider · 3 Health',exact:true}).click();
 await panel.getByRole('button',{name:`Move Enemy to ${destination}`,exact:true}).click();
}
test('Automatic Countermeasure solo defeats the Enemy moved by the actual Driving Assault card',async({page})=>{
 await open(page);
 const {uid,destination}=await page.evaluate(seed,{drivingAssault:true,enemyHp:3});
 await driveEnemyToMira(page,destination);
 const choice=page.getByRole('dialog',{name:'Automatic Countermeasure',exact:true});
 await choice.getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)',exact:true}).click();
 await expect.poll(()=>page.evaluate(view,uid)).toMatchObject({round:1,hp:5,kills:1,discard:1,held:false,enemies:[]});
 await expect(page.getByRole('group',{name:'Driving Assault',exact:true})).toBeHidden();
});
test('Automatic Countermeasure room can decline the Enemy entry from the actual Driving Assault card',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true,drivingAssault:true,enemyHp:3});uid=seeded.uid;
  const room='AUTOMATICDRIVINGCOUNTER'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  await driveEnemyToMira(aldric,seeded.destination);
  const choice=mira.getByRole('group',{name:'Automatic Countermeasure'});
  await expect(aldric.getByRole('group',{name:'Automatic Countermeasure'})).toContainText('Waiting for Mira');
  expect((await aldric.evaluate(view,uid)).enemies[0]).toMatchObject({key:'2,0',hp:2});
  await choice.getByRole('button',{name:'Decline Reaction',exact:true}).click();
  const declined=packet=>packet.type==='MECHANICS_COMMAND'&&packet.direction==='framesent'&&packet.role==='Mira';
  await expect.poll(()=>wire.find(declined)?.data).toMatchObject({op:'AUTOMATIC_COUNTERMEASURE_ENTRY_1061',hero:'Mira',accept:false});
  const sent=wire.find(declined);
  await expect.poll(()=>wire.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.direction==='framereceived'&&packet.data?.id===sent.data.id)?.data.result)
   .toMatchObject({declined:true,sourceHero:'Aldric'});
  await expect(choice).toBeHidden();
  expect(await aldric.evaluate(view,uid)).toMatchObject({round:1,hp:4,kills:0,discard:0,held:true,enemies:[{key:'2,0',hp:2}]});
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.heroRuntimeStates.Mira.hand.some(card=>card.uid===uid)).toBe(true);
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Automatic Countermeasure Driving Assault',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

function steelView({uid,field}){
 const W=ascEnemyWorld1074,actor=W.S.body(g,'Mira');
 const enemy=g.tiles['1,0'].enemies[0];
 return {round:g.round,weapon:g.equipped.Mira?.Weapon,held:actor.hand.some(card=>card.uid===uid),
  discarded:actor.discard.filter(card=>card.uid===uid).length,uses:Object.values(g[field]?.uses||{}),
  enemy:enemy&&{id:enemy.roomEnemyId3301,hp:enemy.hp,armor:enemy.armor,effectiveArmor:effArmor(enemy),
   staggered:W.S.has(enemy,'Staggered'),barrier:W.S.has(enemy,'Barrier')},log:g.adventureLog.slice(0,25)};
}
for(const [weapon,field,rider,barrier] of [
 ['EQ015','steelBattleAxe1061','sunderingBlow',false],
 ['EQ022','steelWarhammer1061','concussiveStrike',false],
 ['EQ022','steelWarhammer1061','concussiveStrike',true],
])test(barrier?'Enemy phase Countermeasure pays through Barrier without using EQ022':
 `Enemy phase Countermeasure credits ${weapon} before the entrant attacks`,async({browser},info)=>{
 test.setTimeout(60000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true,enemyHp:6,enemyArmor:3,miraHp:9,weapon,barrier});
  uid=seeded.uid;
  const room='STEELCOUNTER'+Date.now()+weapon;
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');
  await join(mira,room,'Mira');
  const original=(await aldric.evaluate(view,uid)).enemies[0].id;
  const entrantBefore=await aldric.evaluate(()=>{
   const enemy=g.tiles['0,0'].enemies[0],W=ascEnemyWorld1074;
   return {hp:enemy.hp,barrier:W.S.has(enemy,'Barrier'),used:Object.values(g.steelWarhammer1061?.uses||{})};
  });
  expect(entrantBefore).toEqual({hp:6,barrier,used:[]});
  for(const page of [aldric,mira])await page.evaluate(()=>{Math.random=()=>0.01});
  await pass(aldric);
  await mira.evaluate(()=>ascRoomTurn33618.claim());
  await mira.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mira');
  await pass(mira);
  await mira.locator('#reactionOverlay').getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'}).click();
  const receipt={hero:'Mira',enemyId:original,eventId:null,applied:true};
  const damage=barrier?0:2,uses=barrier?[]:[receipt];
  const opened={round:2,weapon,held:false,discarded:1,uses,
   enemy:{id:original,hp:6-damage,armor:3,effectiveArmor:weapon==='EQ015'?2:3,staggered:false,barrier:false}};
  await expect.poll(()=>aldric.evaluate(steelView,{uid,field}),{timeout:20000}).toMatchObject(opened);
  await expect.poll(()=>mira.evaluate(steelView,{uid,field})).toMatchObject(opened);
  const final=await aldric.evaluate(steelView,{uid,field});
  const attack=final.log.find(line=>line.includes('ENEMY ATTACK — Goblin Raider → Mira'));
  expect(attack).toContain(weapon==='EQ022'&&!barrier?'Enemy Attack 2':'Enemy Attack 3');
  const steel=final.log.findIndex(line=>line.includes(weapon==='EQ022'?'Concussive Strike':'Sundering Blow'));
  const proof=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.automaticCountermeasure1061)?.data.automaticCountermeasure1061;
  expect(proof).toMatchObject({cardUid:uid,enemyId:original,hpBefore:6,hpAfter:6-damage,damage});
  if(barrier){
   expect(steel).toBe(-1);
   expect(proof).not.toHaveProperty(rider);
  }else{
   expect(steel).toBeGreaterThan(final.log.indexOf(attack));
   expect(proof[rider]).toMatchObject(receipt);
  }
  await mira.reload({waitUntil:'domcontentloaded'});
  await join(mira,room,'Mira');
  await expect.poll(()=>mira.evaluate(steelView,{uid,field})).toMatchObject(opened);
  const restored=await mira.evaluate(steelView,{uid,field});
  await info.attach('steel-countermeasure-room',{contentType:'application/json',
   body:JSON.stringify({weapon,entrantBefore,proof,final,attack,restored})});
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(steelView,{uid,field}).catch(()=>null)));
  await info.attach('steel-countermeasure-failure',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('EQ034 solo can decline Tidal Pull and use it after another actual paid Attack in the same turn',async({page})=>{
 await open(page);
 const {uid,destination}=await page.evaluate(seed,{trident:true,enemyHp:4});
 const choice=page.getByRole('group',{name:'Tidal Pull',exact:true});
 await page.locator('#attack').click();
 await expect(choice).toBeVisible();
 await choice.getByRole('button',{name:'Decline Tidal Pull'}).click();
 await expect(choice).toBeHidden();
 expect(await page.evaluate(view,uid)).toMatchObject({round:1,hp:4,held:true,enemies:[{key:'0,0',hp:3}]});
 await page.locator('#attack').click();
 await choice.getByRole('button',{name:`Push to ${destination}`}).click();
 const reaction=page.getByRole('dialog',{name:'Automatic Countermeasure',exact:true});
 await reaction.getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)',exact:true}).click();
 await expect.poll(()=>page.evaluate(view,uid)).toMatchObject({round:1,hp:5,kills:1,discard:1,held:false,enemies:[]});
});

test('EQ034 room confirms Tidal Pull and Mira’s entry Reaction from two real controls',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true,trident:true,enemyHp:3});uid=seeded.uid;
  const room='TIDALPULL'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  await aldric.locator('#attack').click();
  const tidal=aldric.getByRole('group',{name:'Tidal Pull',exact:true});
  await tidal.getByRole('button',{name:`Push to ${seeded.destination}`}).click();
  const push=packet=>packet.direction==='framesent'&&packet.role==='Aldric'&&packet.data?.op==='TIDAL_PULL_1061';
  await expect.poll(()=>wire.find(push)?.data.destination).toBe('1,0');
  const sent=wire.find(push);
  await expect.poll(()=>wire.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.id===sent.data.id)?.data.result)
   .toMatchObject({moved:true,direction:'Push',from:'0,0',tileKey:'1,0',countermeasurePending:true});
  expect(await mira.evaluate(view,uid)).toMatchObject({hp:4,held:true,enemies:[{key:'1,0',hp:2}]});
  await mira.getByRole('group',{name:'Automatic Countermeasure'}).getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'}).click();
  await expect.poll(()=>aldric.evaluate(view,uid)).toMatchObject({round:1,hp:5,kills:1,discard:1,held:false,enemies:[]});
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.heroRuntimeStates.Mira.discard.some(card=>card.uid===uid)).toBe(true);
  expect(saved.tidalPull1061.used.Aldric).toBeTruthy();
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Tidal Pull',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

function seedFlowingArmor({room=false,occupied=false}={}){
 init('Q003',room?['Aldric','Mira']:['Aldric']);lobbyClose();
 const stock=g.equipmentDecks.Epic,index=stock.indexOf('EQ034');
 if(index<0)throw Error('Missing the stocked Trident of the Tides.');
 stock.splice(index,1);g.equipped.Aldric={Weapon:'EQ034',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 const ids=['L068','L052','L053','L003'],edges=[{E:true},{W:true,E:true},{W:true,E:true},{W:true}];
 const tiles=ids.map(id=>LOCS.find(tile=>tile.id===id));
 const berserker=encounterEnemy320('E009');
 g.tiles=Object.fromEntries(tiles.map((tile,x)=>[`${x},0`,{...tile,edges:edges[x],enc:false,visited:true,revealed:true,
  revealResolved:true,enemies:x===(occupied?0:1)?[berserker]:[]} ]));
 g.campaign.instanceId32537='native-flowing-armor';
 Object.assign(g,{activeHero:'Aldric',turnHero:'Aldric',phase:'Hero Phase',round:1,hero:{x:0,y:0},hp:9,conditions:[],
  actions:2,heroHand:[],heroDeck:[],heroDiscard:[],adventureLog:[]});
 if(room){
  g.adventureStarted32723=true;
  const mira=ascStatusRules33627.body(g,'Mira');
  Object.assign(mira,{x:3,y:0,hp:8,actions:2,conditions:[],hand:[],deck:[],discard:[]});
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:null,
   started:{Aldric:false,Mira:false},actions:{Aldric:0,Mira:0},startSeqByHero:{Aldric:0,Mira:0},
   passed:{Aldric:false,Mira:false},activationSeq:0,seq:4};
 }else{
  lobbySetMultiplayerControls('local','FLOWING-ARMOR-SOLO','Aldric');
  Math.random=()=>0.01;
 }
 render();const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return state;
}
function flowingArmorView(){
 const message=g.adventureLog.find(line=>line.startsWith(`ENEMY ATTACK — Goblin Berserker → ${heroDisplayName('Aldric')}`));
 const roll=message?.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/);
 return {round:g.round,hp:heroCurrentHp('Aldric'),armor:heroArmorValue('Aldric'),bonus:ascEnemyWorld1074.buffs(g,'Aldric','armor'),
  attack:roll&&{die:Number(roll[1]),attack:Number(roll[2]),armor:Number(roll[3]),damage:Number(roll[4])}};
}
async function letBerserkerAttack(page,armor){
 const reaction=page.locator('#reactionOverlay');
 await expect(reaction).toBeVisible();
 await expect(reaction).toContainText(`Armor ${armor}`);
 await reaction.locator('#declineReaction').click();
}
test('EQ034 Flowing Armor solo reduces actual Enemy Attack damage only after passing in an empty Location',async({page})=>{
 await open(page);
 for(const occupied of [false,true]){
  await page.evaluate(seedFlowingArmor,{occupied});
  const before=await page.evaluate(flowingArmorView);
  expect(before).toMatchObject({round:1,hp:9,bonus:0});
  expect(before.armor).toBeLessThan(5);
  await pass(page);
  const effectiveArmor=before.armor+Number(!occupied);
  await letBerserkerAttack(page,effectiveArmor);
  await expect.poll(()=>page.evaluate(flowingArmorView)).toMatchObject({round:2,bonus:0});
  const after=await page.evaluate(flowingArmorView);
  expect(after.attack).toMatchObject({die:1,attack:5,armor:effectiveArmor});
  expect(after.hp).toBe(before.hp-Math.max(1,6-effectiveArmor));
 }
});
test('EQ034 Flowing Armor room survives an actual Enemy Attack and rejoins until Aldric starts his next turn',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(aldric),open(mira)]);
  const state=await aldric.evaluate(seedFlowingArmor,{room:true}),room='FLOWINGARMOR'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  await aldric.evaluate(()=>ascRoomTurn33618.claim());
  await aldric.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const before=await aldric.evaluate(flowingArmorView);
  expect(before).toMatchObject({round:1,hp:9,bonus:0});
  await pass(aldric);
  await expect.poll(()=>mira.evaluate(flowingArmorView)).toMatchObject({round:1,armor:before.armor+1,bonus:1});
  await mira.evaluate(()=>ascRoomTurn33618.claim());
  await mira.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mira');await pass(mira);
  await letBerserkerAttack(aldric,before.armor+1);
  await expect.poll(()=>aldric.evaluate(flowingArmorView)).toMatchObject({round:2,bonus:1});
  const after=await aldric.evaluate(flowingArmorView);
  expect(after.attack).toMatchObject({attack:5,armor:before.armor+1});
  expect(after.hp).toBe(before.hp-Math.max(1,after.attack.die+5-before.armor-1));
  await aldric.reload({waitUntil:'domcontentloaded'});await join(aldric,room,'Aldric');
  await expect.poll(()=>aldric.evaluate(flowingArmorView)).toMatchObject({round:2,armor:before.armor+1,bonus:1});
  await aldric.evaluate(()=>ascRoomTurn33618.claim());
  await expect.poll(()=>mira.evaluate(flowingArmorView)).toMatchObject({round:2,armor:before.armor,bonus:0});
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.enemyRules1074.effects.some(row=>row.sourceId==='EQ034')).toBe(false);
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(flowingArmorView).catch(()=>null)));
  await info.attach('Flowing Armor',{contentType:'application/json',body:JSON.stringify({views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

for(const forced of [false,true])test(`EQ019 room Countermeasure applies lasting Bleeding after ${forced?'the real Earthbreaker Push':'the actual Enemy activation entry'}`,async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true,earthbreaker:forced,enemyHp:forced?8:6,miraHp:9,weapon:'EQ019'});
  uid=seeded.uid;
  const room='BLOODCOUNTER'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  const initial=await aldric.evaluate(view,uid),enemyId=initial.enemies[0].id;
  if(forced){
   await pushToMira(aldric,seeded.destination);
   await expect(aldric.getByRole('group',{name:'Automatic Countermeasure'})).toContainText('Waiting for Mira');
   await mira.getByRole('group',{name:'Automatic Countermeasure'}).getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'}).click();
  }else{
   await pass(aldric);await mira.evaluate(()=>ascRoomTurn33618.claim());
   await mira.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mira');await pass(mira);
   await expect(aldric.locator('#reactionOverlay')).toBeHidden();
   await mira.locator('#reactionOverlay').getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'}).click();
  }
  const findProof=()=>forced?wire.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.result?.countermeasure)?.data.result.countermeasure:
   wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.automaticCountermeasure1061)?.data.automaticCountermeasure1061;
  await expect.poll(findProof).toMatchObject({cardUid:uid,enemyId,hpBefore:forced?4:6,hpAfter:forced?2:4,
   damage:2,credited:false,deepWounds:{enemyId,applied:true,wardSpent:false,rolls:{}}});
  const expected={round:forced?1:2,held:false,discard:1,kills:0,enemies:[{key:'1,0',id:enemyId,hp:forced?2:4}]};
  await expect.poll(()=>aldric.evaluate(view,uid)).toMatchObject(expected);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.tiles['1,0'].enemies[0].statusDurations33628.Bleeding.duration).toBe('Until removed.');
  expect(saved.heroRuntimeStates.Mira.discard.filter(card=>card.uid===uid)).toHaveLength(1);
  await mira.reload({waitUntil:'domcontentloaded'});await join(mira,room,'Mira');
  await expect.poll(()=>mira.evaluate(view,uid)).toMatchObject(expected);
  expect(await mira.evaluate(()=>g.tiles['1,0'].enemies[0].conditions)).toEqual(['Bleeding']);
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Bloodletter Countermeasure',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('Enemy-turn Tidal Pull solo follows actual Countermeasure damage and pushes the survivor outside its Attack range',async({page})=>{
 await open(page);
 const {uid,origin}=await page.evaluate(seed,{weapon:'EQ034',enemyHp:4});
 await pass(page);
 const counter=page.getByRole('dialog',{name:'Automatic Countermeasure',exact:true});
 await counter.getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)',exact:true}).click();
 const choice=page.locator('#reactionOverlay');
 await expect(choice).toContainText('Tidal Pull');
 expect(await page.evaluate(view,uid)).toMatchObject({round:1,hp:4,discard:1,held:false,enemies:[{key:'1,0',hp:2}]});
 await choice.getByRole('button',{name:`Push to ${origin}`}).click();
 await expect.poll(()=>page.evaluate(view,uid)).toMatchObject({round:2,hp:4,discard:1,held:false,enemies:[{key:'0,0',hp:2}]});
 expect((await page.evaluate(view,uid)).log.some(line=>line.startsWith('ENEMY ATTACK — Goblin Raider → Mira'))).toBe(false);
});
for(const spear of [false,true])test(spear?'EQ030 hosted native Steel Spear answers Mira’s Enemy-turn Tidal Pull':
 'Enemy-turn Tidal Pull room belongs to Mira after her actual Countermeasure and commits the surviving Enemy’s move',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,mira]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(mira,wire,'Mira')]);
  const seeded=await aldric.evaluate(seed,{room:true,weapon:'EQ034',enemyHp:4,spear});uid=seeded.uid;
  const room='ENEMYTIDALPULL'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(mira,room,'Mira');
  const enemyId=(await aldric.evaluate(view,uid)).enemies[0].id;
  await pass(aldric);await mira.evaluate(()=>ascRoomTurn33618.claim());
  await mira.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mira');await pass(mira);
  const choice=mira.locator('#reactionOverlay');
  await choice.getByRole('button',{name:'Play Automatic Countermeasure (0 Actions)'}).click();
  await expect(choice).toContainText('Tidal Pull');
  await expect(aldric.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:`Push to ${spear?seeded.destination:seeded.origin}`}).click();
  const enemies=spear?[]:[{id:enemyId,key:'0,0',hp:2}];
  if(spear){
   const picker=aldric.getByRole('dialog',{name:'Steel Spear — Brace',exact:true});
   await expect(mira.getByRole('dialog',{name:'Steel Spear — Brace',exact:true})).toHaveCount(0);
   await picker.getByRole('button',{name:'Brace against Goblin Raider',exact:true}).click();
  }
  await expect.poll(()=>aldric.evaluate(view,uid)).toMatchObject({round:2,hp:4,discard:1,held:false,enemies});
  const approval=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.phaseTidalPull1061)?.data;
  expect(approval).toMatchObject({answeredBy:'Mira',phaseTidalPull1061:{enemyId,destination:spear?'2,0':'0,0'}});
  if(spear)expect(wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.steelSpearBrace1061)?.data)
   .toMatchObject({answeredBy:'Aldric',steelSpearBrace1061:{enemyId,hero:'Aldric',hpBefore:2,hpAfter:0,defeated:true}});
  await expect.poll(()=>wire.find(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.direction==='framereceived')?.type).toBe('ROUND_RESOLVE_ACK');
  await expect.poll(()=>mira.evaluate(view,uid)).toMatchObject({round:2,hp:4,discard:1,held:false,enemies});
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  if(spear){
   expect(saved.tiles['2,0'].enemies).toEqual([]);
   expect(saved.heroKills3259.Aldric).toBe(1);
  }else expect(saved.tiles['0,0'].enemies[0]).toMatchObject({roomEnemyId3301:enemyId,hp:2});
  expect(saved.heroRuntimeStates.Mira.discard.some(card=>card.uid===uid)).toBe(true);
 }catch(error){
  const views=await Promise.all([aldric,mira].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Enemy-turn Tidal Pull',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});
