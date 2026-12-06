'use strict';

const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-native-grave-burst-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-10000)});
 server={dir,child,url:'http://127.0.0.1:'+port+'/'};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return(await fetch(server.url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page,reload=false){
 if(reload)await page.reload({waitUntil:'domcontentloaded'});
 else await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&
  window.ascBattlefieldSupportRuntime1071?.ready()&&window.ascRoomTurn33618);
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  if(!mpConnected())mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function seed({online,archmage=false,spellEcho=false}){
 const hero='Mordren';
 if(online)init('Q003',[hero,'Aldric']);
 else{
  document.getElementById('lobbyScenario').value='Q003';
  document.getElementById('lobbyNewHero').value=hero;
  document.getElementById('lobbyNewMode').value='solo';
  lobbyBeginNew();
  window.ascQuestCinematics1059?.close();
  if(!addPartyHero('Aldric'))throw Error('Expected the local ally roster.');
 }
 const source=g.tiles['0,0'];
 const tile=(name,edges,details={})=>({...structuredClone(source),id:'L004',name,edges,traits:[],terrain:'Road',
  enemies:[],revealed:true,visited:true,revealResolved:true,enc:false,special:'None.',reveal:'None.',ongoing:'None.',...details});
 const origin=tile('Caster site',{E:true,S:true,N:true}),middle=tile('Empty nearer road',{W:true,E:true,N:true});
 const focus=tile('Grave Burst boundary site',{W:true,E:true}),far=tile('Three-link road',{W:true});
 const nearby=tile('Adjacent occupied road',{N:true}),blocked=tile('Blocked route',{S:true});
 const hiddenSite=tile('Unrevealed side road',{S:true},{revealed:false,faceDown:true,visited:false});
 g.tiles={'0,0':origin,'1,0':middle,'2,0':focus,'3,0':far,'0,1':nearby,'0,-1':blocked,'1,-1':hiddenSite};
 g.blockedConnections={'0,0>0,-1':true};
 const enemy=(id,name,armor=1,conditions=[])=>({...encounterEnemy320(id),name,armor,hp:22,max:22,maxHp:22,conditions});
 origin.enemies=[enemy('E001','Direct visible Raider'),enemy('E002','Direct visible Archer'),
  enemy('E039','Direct Hidden Stalker',1,['Hidden'])];
 focus.enemies=[enemy('E001','Burst Raider'),enemy('E039','Burst Hidden Stalker',0,['Hidden']),
  enemy('E002','Burst Protected Archer',20,['Protected'])];
 if(archmage)focus.enemies=[{...focus.enemies[0],hp:60,max:60,maxHp:60}];
 nearby.enemies=[enemy('E001','Adjacent control Raider')];
 far.enemies=[enemy('E002','Distant control Archer')];
 g.equipped[hero]={Weapon:archmage?'EQ067':null,Offhand:null,Armor:null,Accessory:[]};
 g.inventory[hero]=[];
 const mordren=runtimeHeroState(hero),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
 const copies=cards.filter(card=>card.id==='H014-004'),touches=cards.filter(card=>card.id==='H014-003');
 const held=[...copies,...touches.slice(0,spellEcho?2:1)];
 if(copies.length!==2||touches.length!==2||new Set(held.map(card=>card.uid)).size!==held.length)
  throw Error('Expected the two physical Grave Burst copies and a separate direct Attack.');
 Object.assign(mordren,{x:0,y:0,hp:heroMaxHp(hero),actions:3,conditions:['Hidden'],hand:held,
  deck:cards.filter(card=>!held.includes(card)),discard:[]});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:hero,turnHero:hero,adventureStarted32723:true,
  actions:3,hp:heroMaxHp('Aldric'),hero:{x:3,y:0},heroCreatedPieces3294:[],heroCreatedPiecesMigrated3294:true,
  asc329:{bone:{},totem:{},used:{},turn:{},round:{}}});
 g.campaign.downtime=false;
 if(spellEcho){
  const token='native-archmage-echo-encounter';
  g.activeEncounter320={id:'EN001',token};
  for(const enemy of [...origin.enemies,...focus.enemies])enemy.encounterToken=token;
 }
 if(!ascBattlefieldSupport1071.place(g,'2,0'))throw Error('Expected a physical Servant in the burst Location.');
 ascBattlefieldSupport1071.damage(g,ascBattlefieldSupport1071.pieces(g)[0].id,1);
 if(online)g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:hero,seq:4,activationSeq:1,
  started:{Mordren:true,Aldric:false},actions:{Mordren:3,Aldric:3},startSeqByHero:{Mordren:1,Aldric:0},
  passed:{Mordren:false,Aldric:false}};
 else lobbySetMultiplayerControls('local','','Mordren');
 lobbyClose();render();
 const state=serializableGameState();
 state.adventureStarted32723=true;state.game.adventureStarted32723=true;
 state.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 return state;
}
function snapshot(game=g){
 const hero=game.heroRuntimeStates.Mordren;
 const enemies=Object.entries(game.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>[
  enemy.name,{id:enemy.roomEnemyId3301??null,key,hp:enemy.hp,conditions:enemy.conditions||[]},
 ]));
 return {round:game.round,phase:game.phase,actions:hero.actions,archmageRound:hero.archmageStaffRound32612??null,
  spellEcho:game.archmageSpellEcho1061??null,
  hand:hero.hand.map(card=>card.uid),
  discard:hero.discard.map(card=>card.uid),concealed:hero.conditions.map(condition=>condition?.name||condition).includes('Hidden'),
  enemies:Object.fromEntries(enemies),counts:game.asc329.bone,retired:game.boneRetired1071??[],
  servants:game.heroCreatedPieces3294.filter(piece=>piece.type==='bone'&&piece.owner==='Mordren')
   .map(({id,locationKey,hp})=>({id,locationKey,hp}))};
}
function watch(page){
 let wanted=null;
 const prompts=[],commands=[],replies=[];
 page.on('dialog',dialog=>{
  const message=dialog.message();
  if(dialog.type()!=='prompt'||!/^(Grave Burst|Deathly Touch)/.test(message))return dialog.dismiss();
  prompts.push(message);
  const row=wanted&&message.split(/\\n|\n/).find(line=>line.includes(wanted));
  const answer=row?.match(/^\s*(\d+)\./)?.[1];
  return answer?dialog.accept(answer):dialog.dismiss();
 });
 page.on('websocket',socket=>{
  for(const [direction,record] of [['framesent',commands],['framereceived',replies]])
   socket.on(direction,({payload})=>{
    let message;
    try{message=JSON.parse(String(payload))}catch{return}
    if(/^COMBAT_COMMAND(?:$|_ACK$|_REJECTED$)/.test(message.type))record.push({type:message.type,data:message.data});
   });
 });
 return {prompts,commands,replies,select:label=>{wanted=label}};
}
function graveChoice(page){return page.getByRole('dialog',{name:'Grave Burst: choose a Location',exact:true})}
function choiceButton(dialog,name){return dialog.getByRole('button',{name:new RegExp(`^${name}\\b`)})}
async function castReceipt(wire,claim){
 const sent=()=>wire.commands.find(message=>message.data?.weaponAttack33621?.graveBurst1061?.cardUid===claim.cardUid);
 await expect.poll(sent).toBeTruthy();
 const command=sent().data;
 expect(command.weaponAttack33621.graveBurst1061).toEqual(claim);
 await expect.poll(()=>wire.replies.find(message=>message.data?.id===command.id)).toBeTruthy();
 const reply=wire.replies.find(message=>message.data?.id===command.id);
 expect(reply.type,reply.data.reason).toBe('COMBAT_COMMAND_ACK');
 return {claim,events:command.enemyEvents1074??[],reply:reply.type};
}

for(const online of [false,true])for(const empty of [false,true])test(
 `${online?'Room':'Solo'}: Grave Burst ${empty?'pays for an empty revealed Location and preserves concealment':'hits every Enemy at the chosen two-link Location'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages,wire=watch(owner);
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(seed,{online}),code='GRAVEBURST'+randomUUID().slice(0,8).toUpperCase();
  const saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const read=page=>page.evaluate(snapshot);
  const before=await read(owner),[first,second,touchUid]=before.hand;
  expect(before).toMatchObject({round:3,phase:'Hero Phase',actions:3,concealed:true,discard:[],
   servants:[{locationKey:'2,0',hp:1}],counts:{'2,0':1},retired:[]});
  const hand=owner.locator('#runtimeHeroHand');
  const direct=hand.getByRole('button',{name:'Deathly Touch · 1',exact:true});
  const burst=hand.getByRole('button',{name:'Grave Burst · 2',exact:true});
  const directChoice=owner.getByRole('dialog',{name:'Deathly Touch: choose an Enemy',exact:true});
  const locations=graveChoice(owner),options=[];
  await expect(burst).toHaveCount(2);
  await direct.click();
  for(const legal of ['Direct visible Raider','Direct visible Archer'])await expect(choiceButton(directChoice,legal)).toBeVisible();
  await expect(choiceButton(directChoice,'Direct Hidden Stalker')).toHaveCount(0);
  options.push(await directChoice.getByRole('button').allTextContents());
  await directChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  await burst.nth(1).click();
  for(const legal of ['Caster site','Empty nearer road','Adjacent occupied road','Grave Burst boundary site'])
   await expect(choiceButton(locations,legal)).toBeVisible();
  for(const illegal of ['Three-link road','Blocked route','Unrevealed side road'])await expect(choiceButton(locations,illegal)).toHaveCount(0);
  options.push(await locations.getByRole('button').allTextContents());
  for(const page of pages)expect(await read(page)).toEqual(before);
  expect(wire.commands).toEqual([]);

  const base=await owner.evaluate(()=>heroAttackValueFor('Mordren'));
  const outcomes=[
   ['Burst Raider',base,base],['Burst Hidden Stalker',base+1,base+1],['Burst Protected Archer',1,0],
  ];
  const enemies=structuredClone(before.enemies);
  if(!empty)for(const [label,,damage] of outcomes){
   enemies[label].hp-=damage;
   if(label==='Burst Protected Archer')enemies[label].conditions=[];
  }
  const after={...before,actions:1,hand:[first,touchUid],discard:[second],concealed:empty,enemies};
  await choiceButton(locations,empty?'Empty nearer road':'Grave Burst boundary site').click();
  expect(wire.prompts).toEqual([]);
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(after);
  let receipt=null;
  if(peer){
   const targets=empty?[]:outcomes.map(([label])=>before.enemies[label].id);
   receipt=await castReceipt(wire,{cardUid:second,locationKey:empty?'1,0':'2,0',targets});
   const expected=empty?[]:outcomes.map(([label,incoming,damage])=>{
    const enemyId=before.enemies[label].id;
    return {enemyId,incoming,afterDamage:damage,attack:{attackerId:'Mordren',attackerKind:'hero',
     equipmentCard1061:'H014-004',isAttack:true,ranged:true,graveBurstArea1061:true,graveBurstTarget1061:enemyId}};
   });
   expect(receipt.events).toMatchObject(expected);
   expect(snapshot(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(after);
   await open(owner,true);await join(owner,code,'Mordren');
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Grave Burst'));
   expect(snapshot(save.state.game)).toEqual(after);
   await open(owner,true);
   await owner.evaluate(payload=>{
    lobbySetMultiplayerControls('local','','Mordren');
    applyLoadedSave(payload);
    lobbyClose();
   },save);
  }
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('grave-burst-paid-location-and-attack-roster',{body:JSON.stringify({before,after,base,outcomes,
   options,prompts:wire.prompts,receipt},null,2),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`${online?'Room':'Solo'}: EQ067 Spell Echo chooses a different held card after nonlethal Grave Burst`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages,wire=watch(owner);
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(seed,{online,archmage:true,spellEcho:true});
  const code='SPELLECHO'+randomUUID().slice(0,8).toUpperCase(),saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const read=page=>page.evaluate(snapshot),before=await read(owner),[grave,nextGrave,touch,nextTouch]=before.hand;
  const hand=owner.locator('#runtimeHeroHand'),offer=owner.locator('#archmageSpellEchoOffer1061');
  const options=offer.getByRole('button',{name:'Deathly Touch · 0 Actions',exact:true});
  const base=await owner.evaluate(()=>heroAttackValueFor('Mordren'));
  await expect(offer).toHaveCount(0);
  await hand.getByRole('button',{name:'Grave Burst · 1',exact:true}).first().click();
  await choiceButton(graveChoice(owner),'Grave Burst boundary site').click();
  await expect(offer).toBeVisible();
  await expect(options).toHaveCount(2);
  await expect(offer.getByRole('button',{name:/Grave Burst/})).toHaveCount(0);
  const offered=await read(owner),offerId=offered.spellEcho.offer.id;
  expect(offered).toMatchObject({round:3,actions:2,hand:[nextGrave,touch,nextTouch],discard:[grave],
   spellEcho:{offer:{sourceUid:grave}},enemies:{'Burst Raider':{hp:60-base}}});
  wire.select(null);
  await options.nth(1).click();
  await expect.poll(()=>wire.prompts.length).toBe(1);
  expect(await read(owner)).toEqual(offered);
  wire.select('Direct visible Raider');
  await options.nth(1).click();
  await expect(offer).toHaveCount(0);
  const expectedEnemies=structuredClone(offered.enemies);
  expectedEnemies['Direct visible Raider'].hp-=base+2;
  const spent={...offered,hand:[nextGrave,touch],discard:[grave,nextTouch],enemies:expectedEnemies,
   spellEcho:{scope:offered.spellEcho.scope,used:{sourceUid:grave,cardUid:nextTouch}}};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(spent);
  if(peer){
   const enemyId=before.enemies['Direct visible Raider'].id;
   const sent=()=>wire.commands.find(message=>message.data?.weaponAttack33621?.mordrenSpell1061?.spellEchoId===offerId);
   await expect.poll(sent).toBeTruthy();
   expect(sent().data.weaponAttack33621.mordrenSpell1061).toEqual({cardUid:nextTouch,selectedEnemyId:enemyId,spellEchoId:offerId});
   await expect.poll(()=>wire.replies.find(message=>message.data?.id===sent().data.id)?.type).toBe('COMBAT_COMMAND_ACK');
  }
  await hand.getByRole('button',{name:'Grave Burst · 2',exact:true}).click();
  await choiceButton(graveChoice(owner),'Grave Burst boundary site').click();
  await expect.poll(async()=>(await read(owner)).actions).toBe(0);
  await expect(offer).toHaveCount(0);
  const after=await read(owner);
  expect(after).toMatchObject({round:3,actions:0,hand:[touch],discard:[grave,nextTouch,nextGrave],spellEcho:spent.spellEcho});
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(after);
   expect(snapshot(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(after);
   await open(owner,true);await join(owner,code,'Mordren');
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Archmage Spell Echo'));
   expect(snapshot(save.state.game)).toEqual(after);
   await open(owner,true);
   await owner.evaluate(payload=>{
    lobbySetMultiplayerControls('local','','Mordren');applyLoadedSave(payload);lobbyClose();
   },save);
  }
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('eq067-spell-echo-exact-card',{body:JSON.stringify({before,offered,spent,after,prompts:wire.prompts,
   commands:wire.commands,replies:wire.replies},null,2),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`${online?'Room':'Solo'}: EQ067 charges 1 then 2 for two Grave Bursts in one Round`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages,wire=watch(owner);
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(seed,{online,archmage:true}),code='ARCHMAGE'+randomUUID().slice(0,8).toUpperCase();
  const saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const read=page=>page.evaluate(snapshot);
  const savedRoom=async()=>snapshot(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game);
  const before=await read(owner),[first,second,touch]=before.hand;
  expect(before).toMatchObject({round:3,phase:'Hero Phase',actions:3,archmageRound:null,concealed:true,discard:[],
   enemies:{'Burst Raider':{hp:60}}});
  expect(new Set(before.hand).size).toBe(3);
  const hand=owner.locator('#runtimeHeroHand');
  const discounted=hand.getByRole('button',{name:'Grave Burst · 1',exact:true});
  const printed=hand.getByRole('button',{name:'Grave Burst · 2',exact:true});
  await expect(discounted).toHaveCount(2);
  await expect(printed).toHaveCount(0);
  const base=await owner.evaluate(()=>heroAttackValueFor('Mordren'));
  const expectedAfter=(previous,{cost,hand,discard})=>{
   const enemies=structuredClone(previous.enemies);
   enemies['Burst Raider'].hp-=base;
   return {...previous,actions:previous.actions-cost,archmageRound:before.round,hand,discard,concealed:false,enemies};
  };
  const receipts=[];
  const cast=async(cardUid,button,expected)=>{
   await button.click();
   await choiceButton(graveChoice(owner),'Grave Burst boundary site').click();
   for(const page of pages)await expect.poll(()=>read(page)).toEqual(expected);
   if(peer){
    const enemyId=before.enemies['Burst Raider'].id;
    const receipt=await castReceipt(wire,{cardUid,locationKey:'2,0',targets:[enemyId]});
    expect(receipt.events).toMatchObject([{enemyId,incoming:base,afterDamage:base,attack:{attackerId:'Mordren',
     isAttack:true,equipmentCard1061:'H014-004',graveBurstArea1061:true,graveBurstTarget1061:enemyId}}]);
    receipts.push(receipt);
    await expect.poll(savedRoom).toEqual(expected);
   }
  };
  const middle=expectedAfter(before,{cost:1,hand:[second,touch],discard:[first]});
  await cast(first,discounted.first(),middle);
  await expect(discounted).toHaveCount(0);
  await expect(printed).toHaveCount(1);
  await expect(printed).toBeEnabled();
  const after=expectedAfter(middle,{cost:2,hand:[touch],discard:[first,second]});
  await cast(second,printed,after);
  expect(wire.prompts).toEqual([]);
  if(peer){
   await open(owner,true);await join(owner,code,'Mordren');
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Archmage Staff'));
   expect(snapshot(save.state.game)).toEqual(after);
   await open(owner,true);
   await owner.evaluate(payload=>{
    lobbySetMultiplayerControls('local','','Mordren');
    applyLoadedSave(payload);
    lobbyClose();
   },save);
  }
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('eq067-grave-burst-round-pricing',{body:JSON.stringify({before,middle,after,base,prompts:wire.prompts,receipts},null,2),
   contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
