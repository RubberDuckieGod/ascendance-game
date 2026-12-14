'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-relentless-fury-'));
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
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascLevel3360&&window.ascGarrukRelentlessFury1061);
 await page.evaluate(()=>{
  window.furyPackets=[];
  const before=mpHandleMessage;
  mpHandleMessage=function(packet){furyPackets.push(packet);return before.apply(this,arguments)};
 });
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup({local,useCard,maul=false,greatsword=false}){
 init('Q003',['Garruk','Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL-RELENTLESS-FURY','Garruk');
 Object.assign(g.campaign,{instanceId32537:'native-relentless-fury',downtime:false});
 g.xp.Garruk=4400;g.levels.Garruk=9;g.activeHero='Garruk';g.round=2;g.adventureStarted32723=true;
 const tile=g.tiles['0,0'];
 const enemy=name=>({...encounterEnemy320('E001'),name,hp:50,max:50,maxHp:50,armor:0});
 Object.assign(tile,{edges:{E:true},revealed:true,revealResolved:true,visited:true,
  enemies:[enemy('Primary Raider'),enemy('Extra Raider')]});
 const forest=LOCS.find(location=>location.id==='L001');
 g.tiles['1,0']={...structuredClone(forest),edges:{W:true},revealed:true,revealResolved:true,visited:true,enemies:[enemy('Adjacent Raider')]};
 g.pool=g.pool.filter(location=>location.id!=='L001');
 const hero=runtimeHeroState('Garruk');
 Object.assign(hero,{x:0,y:0,actions:1,hp:Math.floor(heroMaxHp('Garruk')/2),conditions:[]});
 if(useCard){
  const available=[...hero.hand,...hero.deck].find(card=>card.id==='H012-001');
  if(!available)throw Error('The fixture needs an actual Savage Chop card.');
  const otherCopies=hero.hand.filter(card=>card.id==='H012-001'&&card!==available);
  hero.hand=hero.hand.filter(card=>!otherCopies.includes(card));
  if(!hero.hand.includes(available)){
   hero.deck=hero.deck.filter(card=>card!==available);
   hero.hand.push(available);
  }
  hero.deck.push(...otherCopies);
 }
 const weapon=greatsword?'EQ011':maul?'EQ023':'EQ004';
 const deck=g.equipmentDecks[greatsword?'Epic':maul?'Rare':'Uncommon'],index=deck.indexOf(weapon);
 if(index<0)throw Error('The fixture needs the stock Weapon.');
 deck.splice(index,1);
 if(maul){
  addInventoryItem('Garruk',weapon,'equipment',1);equipInventoryItem('Garruk','equipment:'+weapon);
  if(g.equipped.Garruk.Weapon!==weapon)throw Error('Garruk could not equip the stock Maul.');
  const emberIndex=g.lootDeck.indexOf('LT147');
  if(emberIndex<0)throw Error('The fixture needs the one stocked Dragonfire Ember.');
  g.lootDeck.splice(emberIndex,1);addInventoryItem('Garruk','LT147','loot',1);
 }else{
  const equipped=g.equipped.Garruk??={};
  if(equipped.Weapon)addInventoryItem('Garruk',equipped.Weapon,'equipment',1);
  Object.assign(equipped,{Weapon:weapon,Offhand:null,Shield:null,Accessory:[]});
 }
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 const enemies=tile.enemies;tile.enemies=[];tile.facilities=['Enchanting Table'];
 g.gold=50;
 g.inventory.Garruk.push({key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1});
 if(ascDowntimeRules33622.act(g,'Garruk','Craft').error)throw Error('The etched weapon fixture needs the actual Craft activity.');
 const target=ascDowntimeRules33622.craftState(g,'Garruk','CR183').targets?.find(row=>row.slot==='Weapon');
 const mount=ascDowntimeRules33622.craft(g,'Garruk','CR183',{targetReference:target?.reference});
 if(mount.error||ascEquipmentInstances1061.weaponEtchingDamage(g,'Garruk',weapon)!==1)throw Error(mount.error||'The Weapon was not etched.');
 g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;tile.enemies=enemies;
 enemies[0].hp=1;
 g.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Garruk',seq:4,activationSeq:1,
  actions:{Garruk:1,Aldric:3},started:{Garruk:true,Aldric:false},passed:{Garruk:false,Aldric:false},
  startSeqByHero:{Garruk:1,Aldric:0}};
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return state;
}
function state(){
 const maul=ascMaulOfTheMountain1061.pending(g,'Garruk');
 return {fury:g.garrukRelentlessFury1061,kills:Number(g.heroKills3259?.Garruk||0),actions:runtimeHeroState('Garruk').actions,weapon:g.equipped.Garruk.Weapon,instance:g.equippedInstances1061.Garruk.Weapon.instanceId,
  hp:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp]))),
  locations:Object.fromEntries(Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>[enemy.name,key]))),
  maul,maulTargets:maul.map(offer=>{
   const entry=ascEnemyWorld1074.find(g,offer.target);return entry?.en.roomEnemyId3301||entry?.uid;
  }),ember:g.dragonfireEmber1061?.Garruk||null};
}
async function attack(page,followup,useCard){
 const prompts=[];
 const handler=dialog=>{prompts.push(dialog.message());return dialog.dismiss()};
 page.on('dialog',handler);
 try{
  const button=useCard?page.locator('#runtimeHeroHand').getByRole('button',{name:/Savage Chop/}):page.locator('#attack');
  await expect(button).toBeEnabled();
  await button.click();
  const primary=page.getByRole('dialog',{name:useCard?'Savage Chop: choose an Enemy':'Choose attack target',exact:true});
  await primary.getByRole('button',{name:'Primary Raider',exact:true}).click();
  const momentum=page.getByRole('dialog',{name:'Reckless Momentum',exact:true});
  await momentum.getByRole('button',{name:'Decline free Move',exact:true}).click();
  const extra=page.getByRole('dialog',{name:'Relentless Fury',exact:true});
  await expect(extra.getByRole('button',{name:'Extra Raider',exact:true})).toBeVisible();
  await expect(extra.getByRole('button',{name:/^(Primary|Adjacent) Raider$/})).toHaveCount(0);
  await extra.getByRole('button',{name:followup??'Decline extra Attack',exact:true}).click();
  expect(prompts).toEqual([]);
 }finally{page.off('dialog',handler)}
}
for(const [online,useCard] of [[false,false],[true,false],[true,true]])test(`Relentless Fury holds a real last-Action ${useCard?'Savage Chop':'Basic Attack'} defeat and makes one exact etched Basic in ${online?'two clients':'solo'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage())),sent=[],errors=[];
 garruk.on('pageerror',error=>errors.push(String(error)));
 try{
  garruk.on('websocket',socket=>socket.on('framesent',frame=>{
   const packet=JSON.parse(frame.payload);
   if(packet.type==='MECHANICS_COMMAND'&&packet.data.op==='GARRUK_RELENTLESS_FURY_1061')sent.push(packet.data);
  }));
  await visit(garruk);
  const seed=await garruk.evaluate(setup,{local:!online,useCard}),room='RELENTLESSFURY'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
   await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
  }
  const before=await garruk.evaluate(state);
  expect(before.actions).toBe(1);
  const firstAttack=await garruk.evaluate(()=>ascEnemyHeroAttack1074.preview(g,'Garruk',{key:'0,0'}));
  expect(firstAttack.breakdown.progression).toBe(1); // Pain into Power applies only to the original paid hit.
  const unetchedFollowUp=firstAttack.attackValue-1;
  const cardUid=useCard?await garruk.evaluate(()=>runtimeHeroState('Garruk').hand.find(card=>card.id==='H012-001')?.uid):null;
  await attack(garruk,'Extra Raider',useCard);
  await expect.poll(async()=>(await garruk.evaluate(state)).fury?.attack?.damage).toBeGreaterThan(0);
  const after=await garruk.evaluate(state);
  expect(after).toMatchObject({actions:0,weapon:'EQ004',instance:before.instance,
   hp:{'Extra Raider':50-unetchedFollowUp-1,'Adjacent Raider':50},
   fury:{offer:null,attack:{damage:unetchedFollowUp+1,etched:true,weapon:{id:'EQ004',instanceId:before.instance}}}});
  expect(after.hp['Primary Raider']).toBeUndefined();
  expect(after.kills).toBe(before.kills+1);
  if(useCard)await expect.poll(()=>garruk.evaluate(uid=>runtimeHeroState('Garruk').discard.filter(card=>card.uid===uid).length,cardUid)).toBe(1);
  expect(errors).toEqual([]);
  if(peer){
   expect(sent).toHaveLength(1);
   expect(sent[0]).toMatchObject({offerId:after.fury.attack.primaryId,targetId:after.fury.attack.enemyId});
   await expect.poll(()=>peer.evaluate(state)).toEqual(after);
   await visit(garruk);await join(garruk,room,'Garruk');
   await expect.poll(()=>garruk.evaluate(state)).toEqual(after);
   await garruk.evaluate(command=>mpSend('MECHANICS_COMMAND',command),sent[0]);
   await garruk.waitForFunction(id=>furyPackets.some(packet=>packet.data?.id===id&&
    (packet.type==='MECHANICS_COMMAND_REJECTED'||packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.duplicate)),sent[0].id);
   await expect.poll(()=>peer.evaluate(state)).toEqual(after);
  }
 }catch(error){
  const snapshot=await garruk.evaluate(()=>({log:g.adventureLog.slice(0,15),fury:g.garrukRelentlessFury1061,
   turn:g.roomAuthority3300})).catch(()=>null);
  await info.attach('Relentless Fury diagnostics',{contentType:'application/json',body:JSON.stringify({errors,snapshot})});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('An etched Maul and carried Ember follow the actual Relentless Fury defeat in a room',async({browser})=>{
 test.setTimeout(75000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [garruk,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([visit(garruk),visit(peer)]);
  const seed=await garruk.evaluate(setup,{local:false,useCard:false,maul:true}),room='MAULRELENTLESSFURY'+Date.now();
  await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:seed}));
  await join(garruk,room,'Garruk');await join(peer,room,'Aldric');
  const before=await garruk.evaluate(state);
  const firstAttack=await garruk.evaluate(()=>ascEnemyHeroAttack1074.preview(g,'Garruk',{key:'0,0'}));
  expect(firstAttack.breakdown.progression).toBe(1);
  const unetchedFollowUp=firstAttack.attackValue-1;
  const extraDamage=unetchedFollowUp+2;
  await attack(garruk,'Extra Raider',false);
  const panel=garruk.getByRole('group',{name:'Earthbreaker choice'});
  await expect(panel).toContainText('Extra Raider');
  const waiting=await garruk.evaluate(state);
  expect(waiting).toMatchObject({actions:0,kills:before.kills+1,weapon:'EQ023',instance:before.instance,
   hp:{'Extra Raider':50-extraDamage,'Adjacent Raider':50},fury:{offer:null,attack:{damage:extraDamage,etched:true,
    weapon:{id:'EQ023',instanceId:before.instance}}},ember:{eventId:expect.stringContaining('Relentless Fury:')}});
  expect(waiting.hp['Primary Raider']).toBeUndefined();
  expect(waiting.maul[0].weapon).toBe(before.instance);
  expect(waiting.maulTargets).toEqual([waiting.fury.attack.enemyId]);
  await expect.poll(()=>peer.evaluate(state)).toEqual(waiting);
  await expect(peer.getByRole('group',{name:'Earthbreaker choice'})).toHaveCount(0);
  await panel.getByRole('button',{name:/^Push to /}).click();
  await expect.poll(async()=>(await garruk.evaluate(state)).locations['Extra Raider']).toBe('1,0');
  const committed=await garruk.evaluate(state);
  expect(committed).toMatchObject({actions:0,maul:[],hp:waiting.hp,ember:waiting.ember});
  await expect.poll(()=>peer.evaluate(state)).toEqual(committed);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});


for(const online of [false,true])test(`Reckless Momentum offers a legal zero-Action Move on the last paid defeat in ${online?'a room':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const dialogs=[];
 owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const unit=runtimeHeroState('Garruk'),row=ascGarrukRecklessMomentum1061.receipt(g);
  return {round:g.round,actions:unit.actions,position:key(unit.x,unit.y),used:row?.used??false,declined:row?.declined??false};
 });
 try{
  await visit(owner);
  const seed=await owner.evaluate(({setupSource,local})=>{
   (0,eval)('('+setupSource+')')({local,useCard:false});
   g.xp.Garruk=200;g.levels.Garruk=2;
   g.tiles['1,0'].enemies=[];
   g.tiles['1,0'].name='Connected Move target';
   render();const state=serializableGameState();state.adventureStarted32723=true;return state;
  },{setupSource:setup.toString(),local:!online});
  if(peer){
   await visit(peer);
   const code='RECKLESSMOMENTUM'+Date.now();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
   await join(owner,code,'Garruk');await join(peer,code,'Aldric');
  }
  const before=await read(owner);
  await owner.locator('#attack').click();
  await owner.getByRole('dialog',{name:'Choose attack target',exact:true}).getByRole('button',{name:'Primary Raider',exact:true}).click();
  const move=owner.getByRole('dialog',{name:'Reckless Momentum',exact:true});
  await expect(move).toBeVisible();
  await expect.poll(()=>read(owner)).toMatchObject({actions:0,position:'0,0',used:false,declined:false});
  if(peer){
   await expect(peer.getByRole('dialog',{name:'Reckless Momentum',exact:true})).toHaveCount(0);
   expect(await peer.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Garruk');
  }
  await move.getByRole('button',{name:'Connected Move target',exact:true}).click();
  const settled={round:before.round,actions:0,position:'1,0',used:true,declined:false};
  await expect.poll(()=>read(owner)).toEqual(settled);
  if(peer)await expect.poll(()=>read(peer)).toEqual(settled);
  expect(dialogs).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`EQ011 Heavy Swing blocks post-Attack Reckless Momentum and preserves a paid Move in ${online?'a room':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const read=page=>page.evaluate(()=>{
  const unit=runtimeHeroState('Garruk'),row=ascGarrukRecklessMomentum1061.receipt(g);
  return {actions:unit.actions,position:key(unit.x,unit.y),heavySwing:row?.heavySwing??false,
   defeated:g.tiles['0,0'].enemies.length===0,weapon:g.equipped.Garruk.Weapon};
 });
 try{
  await visit(owner);
  const seed=await owner.evaluate(({setupSource,local})=>{
   (0,eval)('('+setupSource+')')({local,useCard:false,greatsword:true});
   g.xp.Garruk=200;g.levels.Garruk=2;
   g.tiles['0,0'].enemies=g.tiles['0,0'].enemies.filter(enemy=>enemy.name==='Primary Raider');
   g.tiles['1,0'].enemies=[];g.tiles['1,0'].name='Connected paid Move';
   runtimeHeroState('Garruk').actions=3;g.roomAuthority3300.actions.Garruk=3;
   render();const state=serializableGameState();state.adventureStarted32723=true;return state;
  },{setupSource:setup.toString(),local:!online});
  if(peer){
   await visit(peer);
   const code='VANGUARDHEAVYSWING'+Date.now();
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:seed}));
   await join(owner,code,'Garruk');await join(peer,code,'Aldric');
  }
  await expect.poll(()=>read(owner)).toEqual({actions:3,position:'0,0',heavySwing:false,defeated:false,weapon:'EQ011'});
  await owner.locator('#attack').click();
  const hit={actions:2,position:'0,0',heavySwing:true,defeated:true,weapon:'EQ011'};
  for(const page of [owner,peer].filter(Boolean)){
   await expect.poll(()=>read(page)).toEqual(hit);
   await expect(page.getByRole('dialog',{name:'Reckless Momentum',exact:true})).toHaveCount(0);
  }
  await owner.locator('#board .tile[data-key="1,0"] .tname').click();
  for(const page of [owner,peer].filter(Boolean))
   await expect.poll(()=>read(page)).toEqual({...hit,actions:1,position:'1,0'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
