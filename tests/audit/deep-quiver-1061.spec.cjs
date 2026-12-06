'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-deep-quiver-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

async function open(page,{overwatch,decisions=[]}={}){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()==='prompt')return dialog.accept('1');
  if(dialog.type()==='confirm'&&dialog.message().includes('Play Overwatch')){
   decisions.push(dialog.message());
   return overwatch?dialog.accept():dialog.dismiss();
  }
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEnemyHeroAttack1074?.deepQuiverPlan&&window.ascQuestTransition33626?.ready());
}
function arena({online=false,quiver=true,melee=false,sameTile=false,hero='Aldric',bundle=false,volley=false,oil=false,quarryHp}={}){
 init('Q003',online?[hero,'Lyra']:[hero]);lobbyClose();
 g.campaign.instanceId32537='deep-quiver-native';g.activeHero=g.turnHero=hero;g.round=1;g.phase='Hero Phase';
 const origin=g.tiles['0,0'],weapon=melee?(oil?'EQ003':'EQ001'):'EQ045';
 origin.edges.E=true;origin.visited=true;origin.enc=false;
 g.tiles['1,0']={...structuredClone(origin),id:'L001',name:'Target Location',edges:{W:true},visited:true,revealed:true,enemies:[]};
 const targets=g.tiles[sameTile?'0,0':'1,0'].enemies=[{...encounterEnemy320('E001'),name:'Bow target',hp:35,maxHp:35,armor:0}];
 if(volley)targets.push({...encounterEnemy320('E001'),name:'Second target',hp:35,maxHp:35,armor:0});
 g.equipped[hero]={Weapon:weapon,Armor:null,Shield:null,Offhand:null,Accessory:quiver?['EQ104']:[]};
 for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!==weapon&&(!quiver||id!=='EQ104'));
 const body=ascStatusRules33627.body(g,hero);body.actions=3;
 if(bundle)g.inventory[hero].push({kind:'loot',id:'LT192',key:'loot:LT192',qty:1});
 if(oil)g.inventory[hero].push({kind:'loot',id:'LT193',key:'loot:LT193',qty:1});
 const chosenCard={Vaelis:'H004-001',Rowan:volley?'H005-004':'H005-001'}[hero];
 if(chosenCard){
  const card=body.deck.find(row=>row.id===chosenCard)||body.hand.find(row=>row.id===chosenCard);
  if(!card)throw Error('Expected authored Attack card '+chosenCard);
  body.deck=body.deck.filter(row=>row.uid!==card.uid);body.hand=[card];
 }
 if(quarryHp!==undefined){
  g.xp.Rowan=7700;refreshHeroLevels();
  Object.assign(targets[0],{hp:quarryHp,maxHp:quarryHp,armor:6});
  const mark=body.deck.find(row=>row.id==='H005-007');
  if(!mark?.uid||heroLevel('Rowan')!==12)throw Error('Expected a Level 12 Rowan with a physical Predator’s Mark');
  body.deck=body.deck.filter(row=>row.uid!==mark.uid);body.hand.push(mark);
 }
 if(!online){render();return}
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Lyra:false},
  actions:{[hero]:3,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function view({hero='Aldric',sameTile=false}={}){
 return {hp:g.tiles[sameTile?'0,0':'1,0'].enemies[0]?.hp??0,actions:ascStatusRules33627.body(g,hero).actions,
  round:g.round,used:ascEnemyHeroAttack1074.deepQuiverUsed(g,hero),receipt:g.deepQuiver1061?.[hero]??null,
  bundle:(g.inventory[hero]||[]).find(row=>row.id==='LT192')?.qty??0,discard:g.lootDiscard.includes('LT192')};
}
const read=(page,opts)=>page.evaluate(view,opts);
async function attack(page){
 const button=page.locator('#attack');await expect(button).toBeEnabled({timeout:12000});await button.evaluate(element=>element.click());
}

test('EQ062 room Basic Attack and Fire Bolt save the Staff damage type and Kindling on the correct target',async({browser})=>{
 const ownerContext=await browser.newContext(),peerContext=await browser.newContext();
 try{
  const owner=await ownerContext.newPage(),peer=await peerContext.newPage(),commands=[];
  owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const message=JSON.parse(String(payload));
   if(message.type==='COMBAT_COMMAND')commands.push(message.data);
  }));
  await Promise.all([open(owner),open(peer)]);
  const opts={hero:'Malachar',sameTile:true,quiver:false,online:true};
  const state=await owner.evaluate(arena,opts),game=state.game,body=game.heroRuntimeStates.Malachar;
  const cards=[...body.deck,...body.hand],bolt=cards.find(card=>card.id==='H011-001');
  expect(bolt?.uid).toBeTruthy();
  body.deck=cards.filter(card=>card.uid!==bolt.uid);body.hand=[bolt];
  game.equipped.Malachar.Weapon='EQ062';
  game.equipmentDecks.Uncommon=game.equipmentDecks.Uncommon.filter(id=>id!=='EQ062');
  const code='STAFFOFEMBERS'+Date.now(),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Malachar');await join(peer,code,'Lyra');
  await attack(owner);
  await expect.poll(()=>commands.flatMap(cmd=>cmd.enemyEvents1074).find(event=>event.attack?.equipmentRider1061)).toMatchObject({
   incoming:1,attack:{damageType:'Fire',attackerId:'Malachar'}});
  const inspect=page=>page.evaluate(()=>{
   const enemy=g.tiles['0,0'].enemies[0];
   return {hp:enemy.hp,fire:enemy.enemyState1074?.fireSinceActivation===true,
    burning:ascStatusRules33627.has(enemy,'Burning'),actions:heroActionCount('Malachar')};
  });
  await expect.poll(()=>inspect(peer)).toMatchObject({actions:2,fire:true,burning:false});
  await quarryCard(owner,/Fire Bolt/);
  await expect.poll(()=>inspect(peer)).toMatchObject({actions:1,fire:true,burning:true});
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game.tiles['0,0'].enemies[0];
  expect(saved.conditions).toContain('Burning');
 }finally{await Promise.all([ownerContext.close(),peerContext.close()])}
});
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function claim(page){
 await page.evaluate(()=>{if(ascRoomTurn33618.turnHero()!=='Aldric')ascRoomTurn33618.claim()});
 await page.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric');
}

async function prepareGoblinbane(page){
 await page.evaluate(()=>openInventory());
 const use=page.locator('#inventoryList .invCard').filter({hasText:'Goblinbane Oil'}).getByRole('button',{name:'Use',exact:true});
 await use.click();
 await page.waitForFunction(()=>!!g.goblinbaneOil1061?.Aldric);
 await page.evaluate(()=>closeInventory());
}

const goblinbaneState=page=>page.evaluate(()=>({
 hp:g.tiles['0,0'].enemies[0].hp,actions:ascStatusRules33627.body(g,'Aldric').actions,
 oil:g.inventory.Aldric.find(item=>item.id==='LT193')?.qty??0,discard:g.lootDiscard.filter(id=>id==='LT193')
}));

test('Goblinbane Oil adds two damage to one real solo Weapon Attack',async({page})=>{
 await open(page);await page.evaluate(arena,{quiver:false,melee:true,sameTile:true,oil:true,volley:true});
 const initial=await goblinbaneState(page);
 await prepareGoblinbane(page);
 expect(await goblinbaneState(page)).toEqual(initial);
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.dismiss());
 await attack(page);
 await expect.poll(()=>goblinbaneState(page)).toEqual(initial);
 expect(await page.evaluate(()=>!!g.goblinbaneOil1061?.Aldric)).toBe(true);
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await attack(page);
 await expect.poll(()=>goblinbaneState(page)).toMatchObject({actions:2,oil:0,discard:['LT193']});
 const first=await goblinbaneState(page);
 await attack(page);
 await expect.poll(()=>goblinbaneState(page)).toMatchObject({actions:1,oil:0,discard:['LT193']});
 const second=await goblinbaneState(page);
 expect(initial.hp-first.hp).toBe(first.hp-second.hp+2);
});

test('Goblinbane Oil commits one paid room Attack and survives rejoin and replay',async({browser})=>{
 const ownerContext=await browser.newContext(),peerContext=await browser.newContext();
 try{
  const owner=await ownerContext.newPage(),peer=await peerContext.newPage(),commands=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const msg=JSON.parse(String(payload));if(msg.type==='COMBAT_COMMAND')commands.push(msg.data)});
   socket.on('framereceived',({payload})=>{const msg=JSON.parse(String(payload));if(/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(msg.type))replies.push(msg)});
  });
  await Promise.all([open(owner),open(peer)]);
  const code='GOBLINBANE'+Date.now(),file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(arena,{online:true,quiver:false,sameTile:true,oil:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const before=await goblinbaneState(peer);
  await prepareGoblinbane(owner);
  expect(await goblinbaneState(peer)).toEqual(before);
  await open(owner);await join(owner,code,'Aldric');await claim(owner);
  await owner.waitForFunction(()=>!!ascGoblinbaneOil1061.selection(g,'Aldric'));
  await attack(owner);
  const findOilAttack=()=>commands.find(packet=>packet.weaponAttack33621?.goblinbaneOil1061);
  await expect.poll(findOilAttack).toBeTruthy();
  const command=findOilAttack();
  await expect.poll(()=>replies.find(reply=>reply.data.id===command.id)?.type).toBe('COMBAT_COMMAND_ACK');
  await expect.poll(()=>goblinbaneState(peer)).toMatchObject({actions:2,oil:0,discard:['LT193']});
  const first=await goblinbaneState(peer);
  await open(owner);await join(owner,code,'Aldric');await claim(owner);
  await expect.poll(()=>goblinbaneState(owner)).toEqual(first);
  await owner.evaluate(packet=>mpSend('COMBAT_COMMAND',packet),command);
  await expect.poll(()=>replies.some(reply=>reply.data.id===command.id&&reply.data.duplicate)).toBe(true);
  await attack(owner);
  await expect.poll(()=>goblinbaneState(peer)).toMatchObject({actions:1,oil:0,discard:['LT193']});
  const second=await goblinbaneState(peer);
  expect(before.hp-first.hp).toBe(first.hp-second.hp+2);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.lootDiscard.filter(id=>id==='LT193')).toEqual(['LT193']);
 }finally{await Promise.all([ownerContext.close(),peerContext.close()])}
});

test('Deep Quiver boosts a same-Location bow shot only on the first actual Attack of the Round',async({page})=>{
 await open(page);const opts={sameTile:true};await page.evaluate(arena,opts);
 const before=await read(page,opts);
 await attack(page);await expect.poll(()=>read(page,opts)).toMatchObject({actions:2,used:true,receipt:{weaponId:'EQ045'}});
 const first=await read(page,opts);
 await attack(page);await expect.poll(()=>read(page,opts)).toMatchObject({actions:1,receipt:first.receipt});
 const second=await read(page,opts);
 expect(before.hp-first.hp).toBe(first.hp-second.hp+1);
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Deep Quiver used')));
 await expect.poll(()=>read(page,opts)).toEqual(second);
 // The test arena’s disabled enemy lets the ordinary phase finish without a defense prompt.
 await page.evaluate(()=>{g.heroHand=[];g.tiles['0,0'].enemies[0].conditions=['Stunned'];render()});
 await page.locator('#pass32521').evaluate(button=>button.click());
 await expect.poll(()=>page.evaluate(()=>({phase:g.phase,round:g.round,log:g.adventureLog?.slice(0,7)})),{timeout:9000}).toMatchObject({phase:'Hero Phase',round:2});
 await attack(page);await expect.poll(()=>read(page,opts)).toMatchObject({round:2,actions:2,receipt:{weaponId:'EQ045'}});
 const next=await read(page,opts);expect(second.hp-next.hp).toBe(before.hp-first.hp);
});

test('Deep Quiver is authoritative with Owlbear Fletching and stays spent through room rejoin',async({browser})=>{
 test.setTimeout(75000);
 const ctx=await browser.newContext(),peerContext=await browser.newContext();
 try{
  const owner=await ctx.newPage(),peer=await peerContext.newPage(),received=[],commands=[];
  owner.on('websocket',socket=>{
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND_ACK'||packet.type==='COMBAT_COMMAND_REJECTED')received.push(packet)});
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
  });
  await Promise.all([open(owner),open(peer)]);
  const code='DEEPQUIVER'+Date.now(),file=path.join(server.dir,code+'.json'),state=await owner.evaluate(arena,{online:true,bundle:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>openInventory());
  const use=owner.locator('#inventoryList .invCard').filter({hasText:'Owlbear Fletching Bundle'}).getByRole('button',{name:'Use',exact:true});
  await use.click();
  await peer.waitForFunction(()=>!!g.owlbearFletching1061?.Aldric);
  await owner.evaluate(()=>closeInventory());
  const before=await read(peer);
  await attack(owner);
  await expect.poll(()=>read(peer),{timeout:10000}).toMatchObject({actions:2,used:true,receipt:{weaponId:'EQ045'},bundle:0,discard:true});
  const first=await read(peer);
  await expect.poll(()=>commands.find(command=>command.enemyEvents1074.some(event=>event.attack?.deepQuiver1061))).toBeTruthy();
  const command=commands.find(command=>command.enemyEvents1074.some(event=>event.attack?.deepQuiver1061));
  await expect.poll(()=>received.find(reply=>reply.data.id===command.id)?.type).toBe('COMBAT_COMMAND_ACK');
  await open(owner);await join(owner,code,'Aldric');await claim(owner);await expect.poll(()=>read(owner)).toEqual(first);
  await owner.evaluate(packet=>mpSend('COMBAT_COMMAND',packet),command);
  await expect.poll(()=>received.some(reply=>reply.data.id===command.id&&reply.data.duplicate===true)).toBe(true);
  await expect.poll(()=>read(peer)).toEqual(first);
  await attack(owner);await expect.poll(()=>read(peer)).toMatchObject({actions:1,receipt:first.receipt,bundle:0,discard:true});
  const second=await read(peer);
  expect(before.hp-first.hp).toBe(first.hp-second.hp+2);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.deepQuiver1061.Aldric).toEqual(first.receipt);
  expect(saved.lootDiscard.filter(id=>id==='LT192')).toEqual(['LT192']);
 }finally{await Promise.all([ctx.close(),peerContext.close()])}
});

test('Deep Quiver works on Hunter’s Shot and leaves a spell’s damage unchanged',async({page})=>{
 await open(page);
 const cardButton=name=>page.locator('#runtimeHeroHand').getByRole('button',{name});
 const play=async name=>{const button=cardButton(name);await expect(button).toBeEnabled();await button.evaluate(element=>element.click())};
 const shoot=async (hero,quiver,name)=>{
  const opts={hero,quiver};await page.evaluate(arena,opts);
  const start=await read(page,opts);await play(name);
  await expect.poll(()=>read(page,opts)).toMatchObject({used:true});
  const after=await read(page,opts);return {damage:start.hp-after.hp,after};
 };
 const natural=await shoot('Rowan',false,/Hunter.s Shot/),boosted=await shoot('Rowan',true,/Hunter.s Shot/);
 expect(boosted.damage).toBe(natural.damage+1);
 expect(boosted.after.receipt.weaponId).toBe('EQ045');
 const ordinary=await shoot('Vaelis',false,/Arcane Bolt/),withQuiver=await shoot('Vaelis',true,/Arcane Bolt/);
 expect(withQuiver.damage).toBe(ordinary.damage);
 expect(withQuiver.after.receipt.weaponId).toBeNull();
 await attack(page);
 await expect.poll(()=>read(page,{hero:'Vaelis'})).toMatchObject({receipt:withQuiver.after.receipt});
});

test('A melee Weapon or an unequipped Quiver does not gain Deep Quiver',async({page})=>{
 await open(page);
 for(const melee of [true,false]){
  const hit=async quiver=>{
   const opts={sameTile:true,melee,quiver};await page.evaluate(arena,opts);
   const before=await read(page,opts);await attack(page);
   await expect.poll(()=>read(page,opts)).toMatchObject({actions:2,used:true});
   const after=await read(page,opts);return {damage:before.hp-after.hp,weaponId:after.receipt.weaponId};
  };
  const without=await hit(false),withQuiver=await hit(true);
  expect(withQuiver.damage).toBe(without.damage+(melee?0:1));
  expect(without.weaponId).toBeNull();
  expect(withQuiver.weaponId).toBe(melee?null:'EQ045');
 }
});

test('Longbow Volley adds Deep Quiver to only the first of its same-Location Attacks',async({page})=>{
 await open(page);
 const losses=async quiver=>{
  await page.evaluate(arena,{hero:'Rowan',sameTile:true,volley:true,quiver});
  const volley=page.locator('#runtimeHeroHand').getByRole('button',{name:/Longbow Volley/});
  await expect(volley).toBeEnabled();await volley.evaluate(button=>button.click());
  await expect.poll(()=>read(page,{hero:'Rowan',sameTile:true})).toMatchObject({used:true,actions:1});
  return page.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>35-enemy.hp));
 };
 const normal=await losses(false),boosted=await losses(true);
 expect(boosted).toEqual([normal[0]+1,normal[1]]);
});

function quarryView(){
 const body=runtimeHeroState('Rowan'),enemy=g.tiles['1,0'].enemies[0];
 return {hp:enemy?.hp??0,actions:body.actions,marked:!!enemy&&ascStatusRules33627.has(enemy,'Marked'),
  quarry:ascHealingSummonsRules33627.rowanQuarry(g),hand:body.hand.map(card=>card.uid),
  discarded:body.discard.map(card=>card.id),choices:ascHealingSummonsRules33627.passiveChoices(g,'Rowan').map(choice=>choice.key)};
}
async function quarryCard(page,name){
 const card=page.locator('#runtimeHeroHand').getByRole('button',{name}).first();
 await expect(card).toBeEnabled();await card.evaluate(button=>button.click());
}

test('Rowan pays Predator’s Mark then spends Last Arrow on a single paid shot in solo',async({page})=>{
 await open(page);await page.evaluate(arena,{hero:'Rowan',quarryHp:35});
 await quarryCard(page,/Predator.s Mark/);
 await expect.poll(()=>page.evaluate(quarryView)).toMatchObject({actions:2,marked:true,discarded:['H005-007'],quarry:{legendary:true}});
 await attack(page);
 await expect.poll(()=>page.evaluate(quarryView)).toMatchObject({actions:1,quarry:{lastArrow:{round:1,defeated:false}}});
 const first=await page.evaluate(quarryView);
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Last Arrow after the paid shot')));
 await expect.poll(()=>page.evaluate(quarryView)).toEqual(first);
 await attack(page);
 const second=await page.evaluate(quarryView);
 expect(second.actions).toBe(0);
 expect(second.quarry.lastArrow).toEqual(first.quarry.lastArrow);
 // The first shot adds Apex, Last Arrow, four more Armor ignored, and Deep Quiver.
 expect(35-first.hp-(first.hp-second.hp)).toBe(12);
});

test('Rowan’s paid Last Arrow defeat saves its exact draw and discard through room rejoin',async({browser})=>{
 const ownerContext=await browser.newContext(),peerContext=await browser.newContext();
 try{
  const owner=await ownerContext.newPage(),peer=await peerContext.newPage(),commands=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND_ACK'||packet.type==='COMBAT_COMMAND_REJECTED')replies.push(packet)});
  });
  await Promise.all([open(owner),open(peer)]);
  const code='ROWANQUARRY'+Date.now(),file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(arena,{online:true,hero:'Rowan',quarryHp:7});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Rowan');await join(peer,code,'Lyra');
  await quarryCard(owner,/Predator.s Mark/);
  await expect.poll(()=>peer.evaluate(quarryView)).toMatchObject({actions:2,marked:true,quarry:{legendary:true}});
  const before=await peer.evaluate(quarryView);
  await quarryCard(owner,/Hunter.s Shot/);
  await expect.poll(()=>commands.find(cmd=>cmd.enemyEvents1074.some(event=>event.attack?.rowanQuarry1061))).toBeTruthy();
  const command=commands.find(cmd=>cmd.enemyEvents1074.some(event=>event.attack?.rowanQuarry1061));
  await expect.poll(()=>replies.find(reply=>reply.data.id===command.id)).toMatchObject({type:'COMBAT_COMMAND_ACK'});
  await expect.poll(()=>peer.evaluate(quarryView)).toMatchObject({hp:0,actions:1,quarry:{lastArrow:{defeated:true}}});
  await open(owner);await join(owner,code,'Rowan');
  const canonical=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(canonical.rowanQuarry1061.lastArrow).toMatchObject({defeated:true,round:1});
  await owner.evaluate(()=>{if(ascRoomTurn33618.turnHero()!=='Rowan')ascRoomTurn33618.claim()});
  await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Rowan');
  await expect.poll(()=>owner.evaluate(quarryView)).toMatchObject({actions:1,quarry:{lastArrow:{defeated:true}},choices:['Rowan::Last Arrow discard']});
  await expect.poll(async()=> (await owner.evaluate(quarryView)).hand.length).toBe(before.hand.length-1+3);
  const discard=owner.getByRole('button',{name:'Resolve The Last Arrow'});
  await expect(discard).toBeEnabled();await discard.evaluate(button=>button.click());
  await expect.poll(async()=>{
   const after=await owner.evaluate(quarryView);
   return {hand:after.hand.length,choices:after.choices};
  }).toEqual({hand:before.hand.length-1+3-1,choices:[]});
  const after=await owner.evaluate(quarryView);
  await owner.evaluate(packet=>mpSend('COMBAT_COMMAND',packet),command);
  await expect.poll(()=>replies.some(reply=>reply.data.id===command.id&&reply.data.duplicate===true)).toBe(true);
  await expect.poll(()=>owner.evaluate(quarryView)).toEqual(after);
 }finally{await Promise.all([ownerContext.close(),peerContext.close()])}
});

test('Room Hunter’s Shot proves its held card and adds Deep Quiver before canonical defenses',async({browser})=>{
 test.setTimeout(55000);
 const ctx=await browser.newContext(),other=await browser.newContext();
 try{
  const owner=await ctx.newPage(),peer=await other.newPage(),commands=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND_ACK'||packet.type==='COMBAT_COMMAND_REJECTED')replies.push(packet)});
  });
  await Promise.all([open(owner),open(peer)]);
  const code='QUIVERCARD'+Date.now(),file=path.join(server.dir,code+'.json'),opts={hero:'Rowan'};
  const state=await owner.evaluate(arena,{...opts,online:true});fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Rowan');await join(peer,code,'Lyra');
  const before=await read(peer,opts);
  const held=await owner.evaluate(()=>runtimeHeroState('Rowan').hand.filter(card=>card.id==='H005-001').map(card=>card.uid));
  const shot=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Hunter.s Shot/}).first();
  await expect(shot).toBeEnabled();await shot.evaluate(button=>button.click());
  await expect.poll(()=>commands.find(cmd=>cmd.enemyEvents1074.some(event=>event.attack?.deepQuiver1061?.cardId==='H005-001'))).toBeTruthy();
  const command=commands.find(cmd=>cmd.enemyEvents1074.some(event=>event.attack?.deepQuiver1061?.cardId==='H005-001'));
  await expect.poll(()=>replies.find(reply=>reply.data.id===command.id)?.type).toBe('COMBAT_COMMAND_ACK');
  const strike=command.enemyEvents1074.find(event=>event.attack?.deepQuiver1061);
  expect(held).toContain(strike.attack.deepQuiver1061.cardUid);
  await expect.poll(()=>read(peer,opts)).toMatchObject({hp:before.hp-strike.incoming-1,actions:2,receipt:{weaponId:'EQ045'}});
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.deepQuiver1061.Rowan.eventId).toEqual(strike.attack.eventId);
 }finally{await Promise.all([ctx.close(),other.close()])}
});

function overwatchArena({online=false,entry=3,quiver=true,previous=false,robes=false}={}){
 init('Q003',online?['Rowan','Lyra']:['Rowan']);lobbyClose();
 g.campaign.instanceId32537='overwatch-range-native';g.activeHero=g.turnHero='Rowan';g.round=1;g.phase='Hero Phase';
 const placed={terrain:'Forest',traits:['Outdoor'],edges:{E:true,W:true},visited:true,revealed:true,revealResolved:true,enc:false,enemies:[]};
 const ids=['L001','L002','L003','L004','L005','L006'];
 g.tiles=Object.fromEntries(ids.map((id,x)=>[`${x},0`,{...structuredClone(placed),id,name:`Overwatch course ${x}`} ]));
 g.tiles[`${entry+1},0`].enemies.push({...encounterEnemy320('E001'),hp:35,maxHp:35});
 if(previous)g.tiles['0,0'].enemies.push({...encounterEnemy320('E002'),hp:1,maxHp:1});
 g.equipped.Rowan={Weapon:'EQ126',Armor:null,Shield:null,Offhand:null,Accessory:quiver?['EQ104']:[]};
 for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!=='EQ126'&&(!quiver||id!=='EQ104'));
 if(robes){
  if(g.equipped.Malachar.Armor!=='EQ136')throw Error('Expected Malachar’s authored Channeler’s Robes.');
  g.equipped.Malachar.Armor=null;
  addInventoryItem('Rowan','EQ136','equipment',1);
  equipInventoryItem('Rowan','equipment:EQ136');
  if(g.equipped.Rowan.Armor!=='EQ136')throw Error('Rowan could not equip the Robes.');
 }
 const body=runtimeHeroState('Rowan');Object.assign(body,{x:0,y:0,actions:3});
 const held=[...body.deck,...body.hand].find(card=>card.id==='H005-017');
 if(!held?.uid)throw Error('Expected the actual printed Overwatch card and physical UID');
 body.deck=[...body.deck,...body.hand].filter(card=>card.uid!==held.uid);body.hand=[held];
 if(!online){render();return}
 g.lyra.actions=0;g.lyraHand=[];g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Rowan',started:{Rowan:true,Lyra:false},
  actions:{Rowan:3,Lyra:0},startSeqByHero:{Rowan:1,Lyra:0},passed:{Rowan:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function overwatchResult({entry=3}={}){
 const state=runtimeHeroState('Rowan');
 return {round:g.round,hp:g.tiles[`${entry},0`].enemies.find(enemy=>enemy.enemyId==='E001'||enemy.id==='E001')?.hp??null,
  spent:state.discard.some(card=>card.id==='H005-017'),held:state.hand.some(card=>card.id==='H005-017'),
  ...(g.enemyRules1074?.receipts?.starterAttackBonuses1061?.Rowan?.EQ136?{openChannel:g.enemyRules1074.receipts.starterAttackBonuses1061.Rowan.EQ136}:{}),
  lines:g.adventureLog.filter(line=>line.includes('Overwatch')||line.includes('Deep Quiver'))};
}
async function passOverwatch(page){
 const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.evaluate(element=>element.click());
}

test('Overwatch uses its full three-connection range for the first Deep Quiver Attack in solo',async({page})=>{
 const decisions=[];await open(page,{overwatch:true,decisions});
 const run=async opts=>{
  decisions.length=0;await page.evaluate(overwatchArena,opts);
  if(opts.previous){await attack(page);await expect.poll(()=>page.evaluate(()=>g.tiles['0,0'].enemies.length)).toBe(0)}
  await passOverwatch(page);
  await expect.poll(()=>page.evaluate(overwatchResult,opts)).toMatchObject({round:2});
  return {...await page.evaluate(overwatchResult,opts),offers:[...decisions]};
 };
 for(const entry of [2,3]){
  const ordinary=await run({quiver:false,entry}),boosted=await run({quiver:true,entry});
  expect(ordinary.offers).toHaveLength(1);expect(boosted.offers).toHaveLength(1);
  expect(ordinary.spent&&boosted.spent).toBe(true);
  expect(ordinary.hp).toBeLessThan(35);
  expect(boosted.hp).toBe(ordinary.hp-1);
 }
 const ordinary=await run({quiver:false}),spent=await run({quiver:true,previous:true});
 expect(spent.hp).toBe(ordinary.hp);
 const tooFar=await run({quiver:true,entry:4});
 expect(tooFar).toMatchObject({hp:35,held:true,spent:false,offers:[]});
});

test('Overwatch at three connections gains Deep Quiver in the actual room phase and persists through rejoin',async({browser})=>{
 test.setTimeout(75000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),decisions=[],replies=[];
  await Promise.all([open(owner,{overwatch:true,decisions}),open(peer)]);
  owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));if(packet.type==='ROUND_RESOLVE_ACK'||packet.type==='ROUND_RESOLVE_REJECTED')replies.push(packet);
  }));
  const run=async quiver=>{
   decisions.length=0;replies.length=0;
   const code=`OVERWATCH${quiver?'ON':'OFF'}${Date.now()}`,file=path.join(server.dir,code+'.json');
   const state=await owner.evaluate(overwatchArena,{online:true,quiver});fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(owner,code,'Rowan');await join(peer,code,'Lyra');
   await passOverwatch(owner);
   await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
   await peer.evaluate(()=>ascRoomTurn33618.claim());await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
   await passOverwatch(peer);
   await expect.poll(()=>replies.find(packet=>packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:18000}).toBe(2);
   await expect.poll(()=>peer.evaluate(overwatchResult)).toMatchObject({round:2,spent:true,held:false});
   expect(decisions).toHaveLength(1);
   const result=await peer.evaluate(overwatchResult),saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.tiles['3,0'].enemies[0].hp).toBe(result.hp);
   return {code,result};
  };
  const ordinary=await run(false);
  await Promise.all([open(owner,{overwatch:true,decisions}),open(peer)]);
  const boosted=await run(true);
  expect(boosted.result.hp).toBe(ordinary.result.hp-1);
  await open(peer);await join(peer,boosted.code,'Lyra');
  await expect.poll(()=>peer.evaluate(overwatchResult)).toEqual(boosted.result);
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

test('EQ136 Open Channel adds 1 to the real paid Overwatch in solo and room',async({browser})=>{
 test.setTimeout(95000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),decisions=[],replies=[];
  await open(owner,{overwatch:true,decisions});
  const solo=async robes=>{
   decisions.length=0;
   await owner.evaluate(overwatchArena,{quiver:false,robes});
   await passOverwatch(owner);
   await expect.poll(()=>owner.evaluate(overwatchResult)).toMatchObject({round:2,spent:true,held:false});
   expect(decisions).toHaveLength(1);
   return owner.evaluate(overwatchResult);
  };
  const baseline=await solo(false),boosted=await solo(true);
  expect(boosted.hp).toBe(baseline.hp-1);
  expect(boosted.openChannel).toEqual({round:1,eventId:expect.any(String)});
  await Promise.all([open(owner),open(peer)]);
  owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED','ENEMY_CHOICE_RESULT1074'].includes(packet.type))replies.push(packet);
  }));
  const code=`ROBEOVERWATCH${Date.now()}`,file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(overwatchArena,{online:true,quiver:false,robes:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Rowan');await join(peer,code,'Lyra');
  await passOverwatch(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  await passOverwatch(peer);
  await owner.locator('#reactionOverlay').getByRole('button',{name:'Play Overwatch (1 Action)',exact:true}).click();
  await expect.poll(()=>replies.find(packet=>packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:18000}).toBe(2);
  const result=await peer.evaluate(overwatchResult),saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(result).toMatchObject({round:2,spent:true,held:false,hp:boosted.hp,openChannel:{round:1,eventId:expect.any(String)}});
  expect(saved.enemyRules1074.receipts.starterAttackBonuses1061.Rowan.EQ136).toEqual(result.openChannel);
  expect(saved.tiles['3,0'].enemies[0].hp).toBe(result.hp);
  await open(peer);await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(overwatchResult)).toEqual(result);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
