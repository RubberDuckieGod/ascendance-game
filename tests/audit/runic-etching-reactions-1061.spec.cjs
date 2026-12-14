'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-runic-reactions-'));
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
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEquipmentInstances1061&&window.ascQuestTransition33626?.ready());
 await page.evaluate(({craft,equipMaul})=>{
  window.installReactionEtching=(0,eval)('('+craft+')');
  window.equipReactionMaul=(0,eval)('('+equipMaul+')');
  window.runicReactionPackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){runicReactionPackets.push(message);return handle.apply(this,arguments)};
 },{craft:installEtching.toString(),equipMaul:equipReactionMaul.toString()});
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function installEtching(hero,{finite=false}={}){
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:g.campaign.currentQuest,day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4},afterQuestExplore32920:{active:false}});
 Object.assign(g.tiles['0,0'],{enemies:[],revealed:true,visited:true,revealResolved:true,facilities:['Enchanting Table']});
 g.gold=50;
 if(finite){
  for(const [id,quantity] of [['LT069',2],['LT064',1]]){
   for(let count=0;count<quantity;count++){
    const index=g.lootDeck.indexOf(id);
    if(index<0)throw Error('Missing a finite Weapon Etching input '+id);
    g.lootDeck.splice(index,1);
   }
   addInventoryItem(hero,id,'loot',quantity);
  }
 }else g.inventory[hero]=[{key:'loot:LT069',kind:'loot',id:'LT069',qty:2},{key:'loot:LT064',kind:'loot',id:'LT064',qty:1}];
 const activity=ascDowntimeRules33622.act(g,hero,'Craft');
 if(activity.error)throw Error(activity.error);
 const quote=ascDowntimeRules33622.craftState(g,hero,'CR183');
 const target=quote.targets?.find(row=>row.source==='equipped'&&row.slot==='Weapon');
 if(!target)throw Error(JSON.stringify(quote));
 const crafted=ascDowntimeRules33622.craft(g,hero,'CR183',{targetReference:target.reference});
 if(crafted.error)throw Error(crafted.error);
 g.campaign.downtime=false;
 delete g.campaign.lastQuestOutcome;
}
function equipReactionMaul(hero,other){
 const deck=g.equipmentDecks.Rare,index=deck.indexOf('EQ023');
 if(index>=0){
  deck.splice(index,1);addInventoryItem(hero,'EQ023','equipment',1);
 }else if(!g.inventory[hero].some(row=>row.id==='EQ023')){
  // Standalone Valewatch can award the one stock copy to the other Hero at setup.
  if(!removeInventoryEntry(other,'equipment:EQ023'))throw Error('Expected the stocked or awarded Maul of the Mountain.');
  addInventoryItem(hero,'EQ023','equipment',1);
 }
 equipInventoryItem(hero,'equipment:EQ023');
 if(g.equipped[hero].Weapon!=='EQ023')throw Error('Could not equip the physical Maul.');
 Object.assign(g.equipped[hero],{Armor:null,Shield:null,Offhand:null,Accessory:[]});
}

function overwatchArena({online=false,etched=false,ballista=false,prevented=false}={}){
 init('Q003',online?['Rowan','Lyra']:['Rowan']);lobbyClose();
 g.campaign.instanceId32537='native-overwatch-etching';
 const weapon=ballista?'EQ058':'EQ126';
 g.equipped.Rowan={Weapon:weapon,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!==weapon);
 if(etched)installReactionEtching('Rowan');
 g.activeHero=g.turnHero='Rowan';g.round=1;g.phase='Hero Phase';
 const placed={terrain:'Forest',traits:['Outdoor'],edges:{E:true,W:true},visited:true,revealed:true,revealResolved:true,enc:false,enemies:[]};
 const ids=['L001','L002','L003','L004','L005','L006'];
 g.tiles=Object.fromEntries(ids.map((id,x)=>[`${x},0`,{...structuredClone(placed),id,name:`Overwatch course ${x}`} ]));
 g.tiles['4,0'].enemies.push({...encounterEnemy320(prevented?'E031':'E001'),hp:35,maxHp:35,enemyUid1074:'overwatch-raider',
  ...(ballista?{armor:8,conditions:[{name:'Barrier',remaining:2}]}:{})});
 const body=runtimeHeroState('Rowan');Object.assign(body,{x:0,y:0,actions:3});
 const held=[...body.deck,...body.hand].find(card=>card.id==='H005-017');
 if(!held?.uid)throw Error('Expected the actual printed Overwatch card and physical UID');
 body.deck=[...body.deck,...body.hand].filter(card=>card.uid!==held.uid);body.hand=[held];
 if(online){
  g.lyra.actions=0;g.lyraHand=[];g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Rowan',started:{Rowan:true,Lyra:false},
   actions:{Rowan:3,Lyra:0},startSeqByHero:{Rowan:1,Lyra:0},passed:{Rowan:false,Lyra:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(online)state.adventureStarted32723=true;
 return {state,uid:held.uid,instance:g.equippedInstances1061?.Rowan?.Weapon?.instanceId||null};
}
function overwatchResult(uid){
 const state=runtimeHeroState('Rowan');
 const weapon=g.equippedInstances1061?.Rowan?.Weapon;
 return {round:g.round,hp:g.tiles['3,0'].enemies.find(enemy=>enemy.enemyUid1074==='overwatch-raider')?.hp??null,
  spent:state.discard.filter(card=>card.uid===uid).length,held:state.hand.some(card=>card.uid===uid),
  instance:weapon?.instanceId||null,attachment:weapon?.attachment?.id||null};
}
async function passOverwatch(page){
 const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.evaluate(element=>element.click());
}

test('CR183 adds exactly one to native Overwatch at three connections in solo',async({page})=>{
 const decisions=[];await open(page,{overwatch:true,decisions});
 const run=async etched=>{
  decisions.length=0;const {uid,instance}=await page.evaluate(overwatchArena,{etched});
  if(etched)expect(instance).toEqual(expect.any(String));
  await passOverwatch(page);
  await expect.poll(()=>page.evaluate(overwatchResult,uid)).toMatchObject({round:2,spent:1,held:false,instance});
  expect(decisions).toHaveLength(1);
  return page.evaluate(overwatchResult,uid);
 };
 const ordinary=await run(false),etched=await run(true);
 expect(ordinary.hp).toBeLessThan(35);
 expect(etched).toMatchObject({hp:ordinary.hp-1,attachment:'CR183'});
});

test('CR183 native room Overwatch adds one to its extended-range hit and persists through rejoin',async({browser})=>{
 test.setTimeout(105000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),decisions=[],replies=[];
  await Promise.all([open(owner,{overwatch:true,decisions}),open(peer)]);
  owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));if(packet.type==='ROUND_RESOLVE_ACK'||packet.type==='ROUND_RESOLVE_REJECTED')replies.push(packet);
  }));
  const run=async etched=>{
   decisions.length=0;replies.length=0;
   const code=`RUNEOVERWATCH${etched?'ON':'OFF'}${Date.now()}`,file=path.join(server.dir,code+'.json');
   const {state,uid,instance}=await owner.evaluate(overwatchArena,{online:true,etched});
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(owner,code,'Rowan');await join(peer,code,'Lyra');
   await passOverwatch(owner);
   await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
   await peer.evaluate(()=>ascRoomTurn33618.claim());await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
   await passOverwatch(peer);
   await expect.poll(()=>replies.find(packet=>packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:18000}).toBe(2);
   await expect.poll(()=>peer.evaluate(overwatchResult,uid)).toMatchObject({round:2,spent:1,held:false,instance,attachment:etched?'CR183':null});
   expect(decisions).toHaveLength(1);
   const result=await peer.evaluate(overwatchResult,uid),saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   await expect.poll(()=>owner.evaluate(overwatchResult,uid)).toEqual(result);
   expect(saved.tiles['3,0'].enemies.find(enemy=>enemy.enemyUid1074==='overwatch-raider').hp).toBe(result.hp);
   if(etched)expect(saved.equippedInstances1061.Rowan.Weapon).toMatchObject({instanceId:instance,attachment:{id:'CR183'}});
   return {code,uid,result};
  };
  const ordinary=await run(false);
  await Promise.all([open(owner,{overwatch:true,decisions}),open(peer)]);
  const etched=await run(true);
  expect(ordinary.result.hp).toBeLessThan(35);
  expect(etched.result.hp).toBe(ordinary.result.hp-1);
  await open(peer);await join(peer,etched.code,'Lyra');
  await expect.poll(()=>peer.evaluate(overwatchResult,etched.uid)).toEqual(etched.result);
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function etchedFortressArena({hosted}){
 const hero='Lyra',party=hosted?[hero,'Aldric']:[hero];
 init('Q010',party);
 const gate=structuredClone(LOCS.find(row=>row.id==='L020'));
 const court=structuredClone(LOCS.find(row=>row.id==='L129'));
 if(!gate||!court)throw Error('Expected the printed Fortress and Spirit Court.');
 g.campaign.instanceId32537='cr183-native-fortress';
 g.campaign.factionReputation3342={spiritCourt:1};
 g.tiles['0,0']=court;
 Object.assign(g.equipped[hero],{Weapon:'EQ003',Armor:null,Shield:null,Offhand:null,Accessory:[]});
 installReactionEtching(hero,{finite:true});
 Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'},
  genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[8,8],gateHp:12,gateDefense:4}}});
 g.tiles={'0,0':{...gate,revealed:true,visited:true,revealResolved:true,enemies:[]}};
 g.activeHero=hero;
 ascStatusRules33627.body(g,hero).actions=3;
 g.adventureStarted32723=true;
 if(!hosted)lobbySetMultiplayerControls('local','FORTRESSRUNE',hero);
 lobbyClose();render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}

function etchedFortressState(){
 const hero='Lyra',counters=g.campaign.genericQuest.counters;
 return {actions:heroActionCount(hero),base:ascEnemyHeroAttack1074.preview(g,hero,{key:'0,0'}).attackValue,
  etching:ascEnemyHeroAttack1074.etchedWeaponAttack(g,hero,{tileKey:'0,0',basic:true}),
  gold:g.gold,spent:g.lootDiscard,ballistas:counters.ballistas,gateHp:counters.gateHp};
}

for(const hosted of [false,true])test(`CR183 ${hosted?'hosted':'solo'} native Q010 adds the same paid Weapon Rune to a Ballista and the Gate`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),pages=peer?[owner,peer]:[owner];
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(etchedFortressArena,{hosted}),code='FORTRESSRUNE'+Date.now();
  if(hosted){
   fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(owner,code,'Lyra');await join(peer,code,'Aldric');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  }
  const before=await owner.evaluate(etchedFortressState);
  expect(before).toMatchObject({actions:3,etching:{weaponId:'EQ003',instanceId:expect.any(String),slot:'Weapon'},
   gold:0,spent:['LT069','LT069','LT064'],ballistas:[8,8],gateHp:12});
  const check=async expected=>{for(const page of pages)await expect.poll(()=>page.evaluate(etchedFortressState)).toEqual(expected)};
  const panel=owner.locator('#questObjectiveStatus');
  await panel.getByRole('button',{name:'Attack Ballista 2 · 1 Action',exact:true}).click();
  const ballista={...before,actions:2,ballistas:[8,8-Math.max(1,before.base-2)-1]};
  await check(ballista);
  await panel.getByRole('button',{name:'Attack Fortress Gate · 1 Action',exact:true}).click();
  const gate={...ballista,actions:1,gateHp:12-Math.max(1,before.base-4)-1};
  await check(gate);
  const save=hosted?null:await owner.evaluate(()=>buildSaveFile('Etched strikes at Fortress Gate'));
  await open(owner);
  if(hosted)await join(owner,code,'Lyra');
  else await owner.evaluate(save=>{lobbySetMultiplayerControls('local','FORTRESSRUNE','Lyra');applyLoadedSave(save);lobbyClose()},save);
  await check(gate);
  await info.attach('cr183-q010-etched-weapon-fortress-hits',{contentType:'application/json',
   body:JSON.stringify({before,ballista,gate,reloaded:await owner.evaluate(etchedFortressState)})});
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function stateBallistaOverwatch(uid){
 const body=runtimeHeroState('Rowan');
 const enemy=Object.values(g.tiles).flatMap(tile=>tile.enemies).find(piece=>piece.enemyUid1074==='overwatch-raider');
 return {round:g.round,hp:enemy?.hp,barrier:enemy?.conditions.find(condition=>condition.name==='Barrier')?.remaining,
  spent:body.discard.filter(card=>card.uid===uid).length,held:body.hand.some(card=>card.uid===uid),
  exhausted:g.arcaneBallistaExhausted1061??null};
}

test('EQ058 solo Overwatch fires the exact saved card and exhausts on the entering Enemy',async({page})=>{
 const decisions=[];
 await open(page,{overwatch:true,decisions});
 const {uid}=await page.evaluate(overwatchArena,{ballista:true});
 await page.evaluate(()=>{
  window.nativeBallistaBeforeReady=[];
  const basic=window.extraBasicAttackAgainst;
  window.extraBasicAttackAgainst=function(hero,target,label,cardUid){
   const result=basic.apply(this,arguments);
   if(hero==='Rowan'&&label==='Overwatch')nativeBallistaBeforeReady.push({cardUid,hp:target.en.hp,
    exhausted:structuredClone(g.arcaneBallistaExhausted1061),actions:runtimeHeroState(hero).actions});
   return result;
  };
 });
 await passOverwatch(page);
 await expect.poll(()=>page.evaluate(stateBallistaOverwatch,uid)).toMatchObject({round:2,barrier:2,spent:1,held:false});
 const strikes=await page.evaluate(()=>nativeBallistaBeforeReady);
 expect(strikes).toHaveLength(1);
 expect(strikes[0]).toMatchObject({cardUid:uid,hp:expect.any(Number),exhausted:{EQ058:true},actions:2});
 expect(strikes[0].hp).toBeLessThan(35);expect(decisions).toHaveLength(1);
});

for(const prevented of [false,true])test(`EQ058 room Overwatch ${prevented?'exhausts on the prevented hit':'fires at three connections'} with distinct Rowan and phase worker`,async({browser})=>{
 test.setTimeout(65000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],decisions=[];
 try{
  worker.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return}
    if(/^(ENEMY_CHOICE|ROUND_RESOLVE)/.test(packet.type))wire.push({direction,...packet});
   });
  });
  await Promise.all([open(worker),open(owner,{overwatch:true,decisions})]);
  const code=`BALLISTAOVERWATCH${prevented?'ZERO':'HIT'}${Date.now()}`,file=path.join(server.dir,code+'.json');
  const {state,uid,instance}=await owner.evaluate(overwatchArena,{online:true,ballista:true,etched:prevented,prevented});
  const copy=instance?`EQ058:copy:${instance}`:'EQ058';
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(worker,code,'Lyra');await join(owner,code,'Rowan');
  await worker.evaluate(()=>{
   window.nativeOverwatchPayment=[];
   const spend=window.spendExtraReaction;
   window.spendExtraReaction=function(hero,card){
    const before=runtimeHeroState(hero).actions,result=spend.apply(this,arguments);
    if(hero==='Rowan'&&card.id==='H005-017')nativeOverwatchPayment.push({uid:card.uid,before,after:runtimeHeroState(hero).actions});
    return result;
   };
  });
  await passOverwatch(owner);
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
  await worker.evaluate(()=>ascRoomTurn33618.claim());await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  await passOverwatch(worker);
  const offer=await reactionOffer(owner,'H005-017.Overwatch');
  expect(offer).toMatchObject({hero:'Rowan',responderRole:'Rowan',resolverRole:'Lyra'});
  await owner.locator('#reactionOverlay').getByRole('button',{name:/Play Overwatch/}).click();
  await expect.poll(()=>wire.find(packet=>packet.type==='ROUND_RESOLVE_ACK')?.data.toRound,{timeout:22000}).toBe(2);
  const request=wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.dragonfireOverwatchStage==='settle');
  expect(request?.data.strike.attack).toMatchObject({weaponId:'EQ058',weaponAttack:true,damageType:'Force',ranged:true,
   arcaneBallista1061:{copy,cardUid:uid}});
  expect(await worker.evaluate(()=>nativeOverwatchPayment)).toEqual([{uid,before:3,after:2}]);
  expect(decisions).toHaveLength(0);
  const result=await owner.evaluate(stateBallistaOverwatch,uid);
  expect(result).toMatchObject({round:2,barrier:2,spent:1,held:false,exhausted:{[copy]:true}});
  if(prevented)expect(result.hp).toBe(35);else expect(result.hp).toBeLessThan(35);
  await expect.poll(()=>worker.evaluate(stateBallistaOverwatch,uid)).toEqual(result);
  await open(owner,{overwatch:true,decisions});await join(owner,code,'Rowan');
  await expect.poll(()=>owner.evaluate(stateBallistaOverwatch,uid)).toEqual(result);
  await owner.evaluate(()=>ascRoomTurn33618.claim());await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Rowan');
  for(const page of [owner,worker])await expect.poll(()=>page.evaluate(stateBallistaOverwatch,uid)).toMatchObject({exhausted:null});
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function braceArena({etched,hp,maul=false,vampiric=false,blocked=false,online=true,receivingSpear=false}){
 init('Q013',online?['Aldric','Lyra']:['Aldric']);lobbyClose();
 g.campaign.instanceId32537='native-brace-etching';
 if(maul)equipReactionMaul('Aldric','Lyra');
 else if(vampiric){
  const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ007');
  if(index<0)throw Error('Expected the stocked Vampiric Longsword.');
  deck.splice(index,1);addInventoryItem('Aldric','EQ007','equipment',1);equipInventoryItem('Aldric','equipment:EQ007');
  if(g.equipped.Aldric.Weapon!=='EQ007')throw Error('Aldric must wear the physical Vampiric Longsword.');
  Object.assign(g.equipped.Aldric,{Armor:null,Shield:null,Offhand:null,Accessory:[]});
 }
 else{
  g.equipped.Aldric={Weapon:'EQ024',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!=='EQ024');
 }
 if(etched)installReactionEtching('Aldric');
 if(receivingSpear){
  const deck=Object.values(g.equipmentDecks).find(cards=>cards.includes('EQ030'));
  if(!deck)throw Error('Expected the stocked Steel Spear.');
  deck.splice(deck.indexOf('EQ030'),1);
  addInventoryItem('Lyra','EQ030','equipment',1);
  equipInventoryItem('Lyra','equipment:EQ030');
  if(g.equipped.Lyra.Weapon!=='EQ030')throw Error('Lyra must wear the physical Steel Spear.');
 }
 const road=g.pool.find(tile=>tile.id==='L052');
 if(!road)throw Error('Expected the Campaign II road.');
 const soldier={...encounterEnemy320('E040'),attack:8,hp,maxHp:35,encounterToken:'runic-brace',enemyUid1074:'runic-brace-soldier'};
 if(blocked)soldier.conditions=['Immovable'];
 const archer={...encounterEnemy320('E041'),hp:1,conditions:['Stunned'],encounterToken:'runic-brace',enemyUid1074:'runic-brace-archer'};
 const tile={...road,revealed:true,visited:true,revealResolved:true,edges:{}};
 g.tiles={'0,0':{...tile,enemies:[soldier,archer]},'2,0':{...tile,id:'L053',enemies:[]}};
 if(maul){
  g.tiles['0,0'].edges={E:true};
  g.tiles['1,0']={...tile,id:'L054',name:'Revealed escape route',edges:{W:true},enemies:[]};
 }
 const cards=[...g.heroHand,...g.heroDeck,...g.heroDiscard];
 const brace=cards.find(card=>card.id==='H001-010');
 if(!brace?.uid)throw Error('Expected the printed Brace card with its physical UID.');
 Object.assign(g,{hero:{x:0,y:0},hp:11,actions:3,conditions:[],heroHand:[brace],heroDeck:online?[]:cards.filter(card=>card.uid!==brace.uid),heroDiscard:[],
  round:1,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',lyraHand:[],adventureStarted32723:true,
  activeEncounter320:{id:'EN039',name:'Gravebound Patrol',token:'runic-brace',origin:{x:0,y:0}}});
 Object.assign(g.lyra,{x:receivingSpear?1:2,y:0,actions:0});
 if(online)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
  actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,uid:brace.uid,instance:g.equippedInstances1061?.Aldric?.Weapon?.instanceId||null};
}

async function reactionOffer(page,ability){
 const offer=await page.waitForFunction(ability=>runicReactionPackets.find(packet=>
  packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability===ability)?.data,ability);
 return offer.jsonValue();
}

test('CR183 makes a real room Brace counter lethal at the extra point and earns its Morningstar heal',async({browser})=>{
 test.setTimeout(105000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  const run=async(etched,hp)=>{
   await Promise.all([open(owner),open(peer)]);
   const code=`RUNEBRACE${etched?'ON':'OFF'}${Date.now()}`,file=path.join(server.dir,code+'.json');
   const {state,uid,instance}=await owner.evaluate(braceArena,{etched,hp});
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(owner,code,'Aldric');
   await join(peer,code,'Lyra');
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
   await peer.evaluate(()=>ascRoomTurn33618.end());
   const reaction=owner.locator('#reactionOverlay');
   const declaration=await reactionOffer(owner,'H001-010.Brace');
   expect(declaration).toMatchObject({hero:'Aldric',braceStage:'play'});
   await reaction.getByRole('button',{name:/Use Brace/}).click();
   const counter=await reactionOffer(owner,'H001-010.Counter');
   expect(counter).toMatchObject({hero:'Aldric',braceStage:'counter'});
   const incoming=Number(counter.prompt.match(/dealt (\d+) damage/)?.[1]);
   expect(incoming).toBeGreaterThan(2);
   await reaction.getByRole('button',{name:/Make basic Attack/}).click();
   await owner.waitForFunction(()=>runicReactionPackets.some(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2));
   await peer.waitForFunction(()=>g.round===2);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actual=saved.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='runic-brace-soldier')?.hp??0;
   expect(saved.hp).toBe(11-incoming+(etched?2:0));
   expect(saved.divineResolve1061||[]).toHaveLength(etched?1:0);
   expect(saved.heroDiscard.filter(card=>card.uid===uid)).toHaveLength(1);
   expect(saved.tiles['0,0'].enemies.some(enemy=>enemy.enemyUid1074==='runic-brace-archer')).toBe(true);
   if(etched)expect(saved.equippedInstances1061.Aldric.Weapon).toMatchObject({instanceId:instance,attachment:{id:'CR183'}});
   return {actual,code};
  };
  const ordinary=await run(false,35);
  expect(ordinary.actual).toBeGreaterThan(0);
  expect(ordinary.actual).toBeLessThan(35);
  const etched=await run(true,35-ordinary.actual+1);
  expect(etched.actual).toBe(0);
  await open(peer);await join(peer,etched.code,'Lyra');
  await expect.poll(()=>peer.evaluate(()=>({uses:g.divineResolve1061?.length||0,
   alive:g.tiles['0,0'].enemies.some(enemy=>enemy.enemyUid1074==='runic-brace-soldier')}))).toEqual({uses:1,alive:false});
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

function braceMaulResult(uid){
 const source=Object.entries(g.tiles).map(([tileKey,tile])=>({tileKey,enemy:tile.enemies.find(enemy=>enemy.enemyUid1074==='runic-brace-soldier')})).find(row=>row.enemy);
 const weapon=g.equippedInstances1061?.Aldric?.Weapon;
 return {round:g.round,tileKey:source?.tileKey,hp:source?.enemy.hp,aldricHp:g.hp,
  spent:g.heroDiscard.filter(card=>card.uid===uid).length,held:g.heroHand.some(card=>card.uid===uid),
  paymentLogs:g.adventureLog.filter(line=>line.includes('Aldric plays Brace, spends 2 saved Actions')).length,
  instance:weapon?.instanceId,attachment:weapon?.attachment?.id};
}

function vampiricBraceResult(uid){
 return {round:g.round,hp:g.hp,attack:ascEnemyWorld1074.buffs(g,'Aldric','attack'),
  inspired:ascStatusRules33627.has(g,'Inspired'),
  original:g.tiles['0,0'].enemies.some(enemy=>enemy.enemyUid1074==='runic-brace-soldier'),
  unaffected:g.tiles['0,0'].enemies.some(enemy=>enemy.enemyUid1074==='runic-brace-archer'),
  discard:g.heroDiscard.filter(card=>card.uid===uid).length,held:g.heroHand.some(card=>card.uid===uid),
  payment:g.adventureLog.filter(line=>line.includes('Aldric plays Brace, spends 2 saved Actions')).length,
  recovery:g.enemyRules1074?.receipts?.lifeDrain1061?.Aldric??null,
  instance:g.equippedInstances1061?.Aldric?.Weapon?.instanceId};
}

test('EQ007 Aldric’s paid Brace commits the original attacker, Life Drain and Blood Hunger in two clients',async({browser},info)=>{
 test.setTimeout(75000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 try{
  worker.on('websocket',socket=>{for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
   const packet=JSON.parse(String(payload));
   if(/^(?:ENEMY_CHOICE|ROUND_RESOLVE|COMBAT_COMMAND)/.test(packet.type))wire.push({direction,...packet});
  })});
  await Promise.all([open(worker),open(owner)]);
  const code='VAMPIRICBRACE'+Date.now(),file=path.join(server.dir,code+'.json');
  const {state,uid,instance}=await worker.evaluate(braceArena,{etched:true,hp:2,vampiric:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(worker,code,'Lyra');await join(owner,code,'Aldric');
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
  await worker.evaluate(()=>ascRoomTurn33618.claim());
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  await worker.evaluate(()=>ascRoomTurn33618.end());
  const overlay=owner.locator('#reactionOverlay');
  const declaration=await reactionOffer(owner,'H001-010.Brace');
  expect(declaration).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra',braceStage:'play'});
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await overlay.getByRole('button',{name:/Use Brace.*2 Actions/}).click();
  const counter=await reactionOffer(owner,'H001-010.Counter');
  const received=Number(counter.prompt.match(/dealt (\d+) damage/)?.[1]);
  expect(received).toBeGreaterThan(2);
  await overlay.getByRole('button',{name:'Make basic Attack',exact:true}).click();
  await expect.poll(()=>wire.find(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2),{timeout:17000}).toBeTruthy();
  const responses=wire.filter(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.vampiricBrace);
  expect(responses).toHaveLength(1);
  const proof=responses[0].data.vampiricBrace;
  expect(proof).toMatchObject({hero:'Aldric',weapon:instance,heroHpBefore:11-received,heroHpAfter:12-received,
   enemyHpBefore:2,enemyHpAfter:0,effects:{lifeDrain:{turn:proof.turn,healed:1},blood:{sourceId:'EQ007',amount:1,duration:'endNextHeroActivation'}}});
  expect(proof.turn).toContain(':round:1:Enemy:runic-brace-soldier:');
  const strike=wire.find(packet=>packet.direction==='framesent'&&packet.data?.braceStage==='settle')?.data.strike;
  expect(strike).toMatchObject({enemyId:proof.enemyId,vampiricWeapon1061:instance,attack:{eventId:proof.eventId,weaponAttack:true,
   etchedWeapon1061:{weaponId:'EQ007',instanceId:instance}}});
  const submitted=wire.find(packet=>packet.type==='ROUND_RESOLVE_RESULT'&&packet.direction==='framesent')?.data.state.game;
  expect(submitted.vampiricBraceReceipts1061).toEqual({[proof.eventId]:proof});
  const expected={round:2,hp:12-received,attack:1,inspired:false,original:false,unaffected:true,discard:1,held:false,payment:1,
   recovery:proof.turn,instance};
  await expect.poll(()=>owner.evaluate(vampiricBraceResult,uid)).toEqual(expected);
  await expect.poll(()=>worker.evaluate(vampiricBraceResult,uid)).toEqual(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.vampiricBraceReceipts1061).toBeUndefined();
  expect(saved.enemyRules1074.effects).toContainEqual(proof.effects.blood);
  await open(owner);await join(owner,code,'Aldric');
  await expect.poll(()=>owner.evaluate(vampiricBraceResult,uid)).toEqual(expected);
 }catch(error){
  await info.attach('vampiric-brace-wire',{contentType:'application/json',body:JSON.stringify(wire.map(packet=>({
   type:packet.type,direction:packet.direction,stage:packet.data?.braceStage,reason:packet.data?.reason,
  })))});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('EQ023 Aldric’s native solo Brace can Push the same attacker after surviving the qualifying hit',async({page})=>{
 await open(page,{brace:true});
 const {uid,instance}=await page.evaluate(braceArena,{online:false,etched:true,hp:35,maul:true});
 await passOverwatch(page);
 const overlay=page.locator('#reactionOverlay');
 await overlay.getByRole('button',{name:/Use Brace/}).click();
 await expect(overlay.locator('#reactionText')).toContainText('Earthbreaker');
 await expect(overlay.locator('#useReaction')).toHaveText(/^Push to /);
 await overlay.locator('#useReaction').click();
 await expect.poll(()=>page.evaluate(braceMaulResult,uid)).toMatchObject({round:2,tileKey:'1,0',spent:1,held:false,paymentLogs:1,instance,attachment:'CR183'});
 const result=await page.evaluate(braceMaulResult,uid);
 expect(result.hp).toBeGreaterThan(0);
 expect(result.hp).toBeLessThan(35);
 expect(result.aldricHp).toBeLessThan(9);
});

test('EQ023 authentic Aldric Brace owns Earthbreaker and adds one damage only when immovable',async({browser})=>{
 test.setTimeout(150000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),requests=[];
  worker.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.braceStage==='settle')requests.push(packet.data);
  }));
  const run=async mode=>{
   requests.length=0;
   await Promise.all([open(worker),open(owner)]);
   const code=`MAULBRACE${mode}${Date.now()}`.toUpperCase(),file=path.join(server.dir,code+'.json');
   const {state,uid,instance}=await worker.evaluate(braceArena,{etched:true,hp:35,maul:true,blocked:mode==='blocked'});
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(worker,code,'Lyra');await join(owner,code,'Aldric');
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
   await worker.evaluate(()=>ascRoomTurn33618.claim());
   await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
   await worker.evaluate(()=>ascRoomTurn33618.end());
   const overlay=owner.locator('#reactionOverlay');
   const declaration=await reactionOffer(owner,'H001-010.Brace');
   expect(declaration).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra',braceStage:'play'});
   await overlay.getByRole('button',{name:/Use Brace/}).click();
   const counter=await reactionOffer(owner,'H001-010.Counter');
   const incoming=Number(counter.prompt.match(/dealt (\d+) damage/)?.[1]);
   expect(incoming).toBeGreaterThan(2);
   await overlay.getByRole('button',{name:/Make basic Attack/}).click();
   if(mode!=='blocked'){
    const offer=await reactionOffer(owner,'EQ023.Earthbreaker');
    expect(offer).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra',phaseMaulCounter1061:true});
    expect(offer.options.map(option=>option.id)).toEqual(['decline','1,0']);
    expect(await worker.evaluate(()=>g.actions)).toBe(1);
    await expect(worker.locator('#reactionOverlay')).toBeHidden();
    if(mode==='push'){
     await worker.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'1,0'}),offer.id);
     await worker.waitForFunction(id=>runicReactionPackets.some(packet=>packet.type==='ENEMY_CHOICE_REJECTED1074'&&packet.data.id===id&&/assigned Hero owner/.test(packet.data.reason)),offer.id);
     await open(owner);await join(owner,code,'Aldric');
     expect(await reactionOffer(owner,'EQ023.Earthbreaker')).toMatchObject({id:offer.id,hero:'Aldric',responderRole:'Aldric'});
    }
    await owner.locator(mode==='push'?'#useReaction':'#declineReaction').click();
   }
   await worker.waitForFunction(()=>runicReactionPackets.some(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2));
   await expect.poll(()=>worker.evaluate(braceMaulResult,uid)).toMatchObject({round:2,tileKey:mode==='push'?'1,0':'0,0',aldricHp:11-incoming,
    spent:1,held:false,paymentLogs:1,instance,attachment:'CR183'});
   const result=await worker.evaluate(braceMaulResult,uid);
   await expect.poll(()=>owner.evaluate(braceMaulResult,uid)).toEqual(result);
   expect(requests).toHaveLength(1);
   expect(requests[0]).toMatchObject({cardUid:uid,strike:{enemyHpAfter:result.hp,maulWeapon1061:instance,
    attack:{weaponAttack:true,etchedWeapon1061:{weaponId:'EQ023',instanceId:instance}}}});
   if(mode==='blocked')expect(await owner.evaluate(()=>runicReactionPackets.some(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='EQ023.Earthbreaker'))).toBe(false);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.tiles[result.tileKey].enemies).toContainEqual(expect.objectContaining({enemyUid1074:'runic-brace-soldier',hp:result.hp}));
   expect(saved.tiles['0,0'].enemies.some(enemy=>enemy.enemyUid1074==='runic-brace-archer')).toBe(true);
   if(mode==='push'){
    await open(owner);await join(owner,code,'Aldric');
    await expect.poll(()=>owner.evaluate(braceMaulResult,uid)).toEqual(result);
   }
   return result.hp;
  };
  const pushed=await run('push'),declined=await run('decline'),blocked=await run('blocked');
  expect(declined).toBe(pushed);
  expect(blocked).toBe(pushed-1);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('EQ030 hosted native Steel Spear follows the Enemy-phase Earthbreaker Push from Aldric’s paid Brace',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),sent=[];
  worker.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(packet.type==='ENEMY_CHOICE_REQUEST1074'&&(packet.data.braceStage==='settle'||packet.data.steelSpearBrace1061))
    sent.push(packet.data);
  }));
  await Promise.all([open(worker),open(owner)]);
  const code=`SPEARMAUL${Date.now()}`,file=path.join(server.dir,code+'.json');
  const {state,uid}=await worker.evaluate(braceArena,{etched:true,hp:35,maul:true,receivingSpear:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(worker,code,'Lyra');await join(owner,code,'Aldric');
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
  await worker.evaluate(()=>ascRoomTurn33618.claim());
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  await worker.evaluate(()=>ascRoomTurn33618.end());
  const overlay=owner.locator('#reactionOverlay');
  await reactionOffer(owner,'H001-010.Brace');
  await overlay.getByRole('button',{name:/Use Brace/}).click();
  await reactionOffer(owner,'H001-010.Counter');
  await overlay.getByRole('button',{name:/Make basic Attack/}).click();
  const pushed=await reactionOffer(owner,'EQ023.Earthbreaker');
  expect(pushed.options.map(option=>option.label)).toEqual(['Decline Push','Push to Revealed escape route']);
  expect(await worker.evaluate(()=>g.actions)).toBe(1);
  await overlay.getByRole('button',{name:'Push to Revealed escape route',exact:true}).click();
  const dialog=worker.getByRole('dialog',{name:'Steel Spear — Brace',exact:true});
  const attack=dialog.getByRole('button',{name:/^Brace against /});
  await expect(attack).toBeVisible();
  await expect(owner.getByRole('dialog',{name:'Steel Spear — Brace',exact:true})).toHaveCount(0);
  await attack.click();
  await worker.waitForFunction(()=>runicReactionPackets.some(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2));
  const receipts=await worker.evaluate(()=>runicReactionPackets.flatMap(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&
   (packet.data.maulCounter||packet.data.steelSpearBrace1061)?[packet.data]:[]));
  const maul=receipts.find(result=>result.maulCounter),spear=receipts.find(result=>result.steelSpearBrace1061);
  expect(maul.maulCounter.destination).toBe('1,0');
  expect(spear).toMatchObject({optionId:'brace',answeredBy:'Lyra',steelSpearBrace1061:{hero:'Lyra',copy:'EQ030',defeated:false}});
  expect(sent).toHaveLength(2);
  expect(sent[1].steelSpearBrace1061).toMatchObject({forcedEntryId:maul.maulCounter.offer.id,route:['0,0','1,0'],
   enemyHpBefore:sent[0].strike.enemyHpAfter});
  expect(spear.steelSpearBrace1061.hpAfter).toBeLessThan(sent[0].strike.enemyHpAfter);
  const result=await worker.evaluate(braceMaulResult,uid);
  const savedPayment={round:2,tileKey:'1,0',hp:spear.steelSpearBrace1061.hpAfter,spent:1,held:false};
  expect(result).toMatchObject(savedPayment);
  await expect.poll(()=>owner.evaluate(braceMaulResult,uid)).toMatchObject(savedPayment);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.tiles['1,0'].enemies).toContainEqual(
   expect.objectContaining({enemyUid1074:'runic-brace-soldier',hp:result.hp}));
  await open(owner);await join(owner,code,'Aldric');
  await expect.poll(()=>owner.evaluate(braceMaulResult,uid)).toMatchObject(savedPayment);
  await info.attach('steel-spear-earthbreaker-phase',{body:JSON.stringify({sent,receipts,result}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function immediateBraceArena({room}){
 init('Q003',['Aldric','Lyra']);lobbyClose();
 g.campaign.instanceId32537='native-immediate-maul-brace';
 equipReactionMaul('Aldric','Lyra');installReactionEtching('Aldric');
 const bow=g.equipmentDecks.Common,index=bow.indexOf('EQ045');
 if(index<0)throw Error('Expected a stocked Hunting Bow.');
 bow.splice(index,1);addInventoryItem('Lyra','EQ045','equipment',1);equipInventoryItem('Lyra','equipment:EQ045');
 if(g.equipped.Lyra.Weapon!=='EQ045')throw Error('Lyra must equip her actual ranged Weapon.');
 const loot=g.lootDeck.indexOf('LT147');
 if(loot<0)throw Error('Expected the stocked Dragonfire Ember.');
 g.lootDeck.splice(loot,1);addInventoryItem('Aldric','LT147','loot',1);
 const tile=(id,edges)=>({...structuredClone(LOCS.find(row=>row.id===id)),edges,revealed:true,visited:true,revealResolved:true,enemies:[],enc:false});
 const throne=tile('L021',{E:true}),exit=tile('L001',{W:true});exit.name='Brace passage';
 const king={...encounterEnemy320('E032'),enemyId:'E032',enemyUid1074:'brace-last-stand-king',name:'The Goblin King',hp:17,
  attack:8,conditions:[]};
 throne.enemies.push(king);g.tiles={'0,0':throne,'1,0':exit};
 const brace=[...g.heroHand,...g.heroDeck,...g.heroDiscard].find(card=>card.id==='H001-010');
 if(!brace?.uid)throw Error('Expected Aldric’s physical Brace card.');
 Object.assign(g,{hero:{x:0,y:0},hp:12,actions:3,conditions:[],heroHand:[brace],heroDeck:[],heroDiscard:[],
  round:1,phase:'Hero Phase',activeHero:'Lyra',turnHero:'Lyra',adventureStarted32723:true,adventureLog:[]});
 Object.assign(g.lyra,{x:1,y:0,actions:3,conditions:[]});
 if(room)g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Lyra',started:{Aldric:true,Lyra:true},
  actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:1},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 else lobbySetMultiplayerControls('local','LOCAL-IMMEDIATE-MAUL-BRACE','Lyra');
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,uid:brace.uid,instance:g.equippedInstances1061.Aldric.Weapon.instanceId};
}

function immediateBraceState(uid){
 const king=Object.entries(g.tiles).map(([tileKey,tile])=>({tileKey,enemy:tile.enemies.find(enemy=>enemy.enemyUid1074==='brace-last-stand-king')})).find(row=>row.enemy);
 return {round:g.round,phase:g.phase,aldricHp:g.hp,aldricActions:g.actions,lyraActions:g.lyra.actions,
  hp:king?.enemy.hp,tileKey:king?.tileKey,lastStand:!!king?.enemy.enemyState1074?.lastStand,
  heroKey:g.hero.x+','+g.hero.y,held:g.heroHand.some(card=>card.uid===uid),spent:g.heroDiscard.filter(card=>card.uid===uid).length,
  paymentLogs:g.adventureLog.filter(line=>line.includes('Aldric plays Brace, spends 2 saved Actions')).length,
  attachment:g.equippedInstances1061?.Aldric?.Weapon?.attachment?.id,ember:g.dragonfireEmber1061?.Aldric?.round??null};
}

for(const room of [false,true])test(`EQ023 Brace counters the Goblin King’s real immediate Last Stand in ${room?'two clients':'solo'}`,async({browser},info)=>{
 test.setTimeout(100000);
 const contexts=await Promise.all(Array.from({length:room?2:1},()=>browser.newContext()));
 const [worker,peer]=await Promise.all(contexts.map(context=>context.newPage())),owner=peer||worker,wire=[];
 try{
  worker.on('websocket',socket=>{for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
   const packet=JSON.parse(String(payload));
   if(/^(?:ENEMY_CHOICE|ENEMY_ACTIVATION|COMBAT_COMMAND)/.test(packet.type))wire.push({direction,...packet});
  })});
  await open(worker);
  const {state,uid,instance}=await worker.evaluate(immediateBraceArena,{room}),code='MAULBRACEIMMEDIATE'+Date.now();
  if(peer){
   await open(owner);
   fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
   await join(worker,code,'Lyra');await join(owner,code,'Aldric');
   await worker.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  }
  await expect(worker.locator('#attack')).toBeEnabled();
  await worker.locator('#attack').click();
  const overlay=owner.locator('#reactionOverlay');
  await expect(overlay.locator('#reactionText')).toContainText('The Goblin King');
  if(room){
   const declaration=await reactionOffer(owner,'H001-010.Brace');
   expect(declaration).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra',braceStage:'play'});
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
  }
  await overlay.getByRole('button',{name:/Use Brace.*2 Actions/}).click();
  let received;
  if(room){
   const attack=await reactionOffer(owner,'H001-010.Counter');
   received=Number(attack.prompt.match(/dealt (\d+) damage/)?.[1]);
   expect(received).toBeGreaterThan(2);
   await overlay.getByRole('button',{name:'Make basic Attack',exact:true}).click();
   const push=await reactionOffer(owner,'EQ023.Earthbreaker');
   expect(push).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra'});
   expect(push.options.map(option=>option.id)).toEqual(['decline','1,0']);
   await worker.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'1,0'}),push.id);
   await worker.waitForFunction(id=>runicReactionPackets.some(packet=>packet.type==='ENEMY_CHOICE_REJECTED1074'&&packet.data.id===id&&/assigned Hero owner/.test(packet.data.reason)),push.id);
  }else{
   const counter=owner.getByRole('dialog',{name:'Brace counterattack',exact:true});
   await counter.getByRole('button',{name:'Make basic Attack',exact:true}).click();
  }
  await expect(overlay.locator('#reactionText')).toContainText('Earthbreaker');
  await overlay.getByRole('button',{name:'Push to Brace passage',exact:true}).click();
  if(room){
   await expect.poll(()=>wire.find(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'&&!packet.data.duplicate),{timeout:14000}).toBeTruthy();
   const job=wire.find(packet=>packet.type==='ENEMY_ACTIVATION_RESOLVE1074')?.data;
   const requests=wire.filter(packet=>packet.direction==='framesent'&&packet.data?.braceStage);
   expect(requests.map(packet=>packet.data.braceStage)).toEqual(['play','counter','settle']);
   const [declaration,counter,strike]=requests.map(packet=>packet.data);
   expect(declaration.phaseTxnId).toBe(job.token);
   expect(counter.hit).toMatchObject({hitId:declaration.immediate.hitId,attackResolved:true,heroHpBefore:12,heroHpAfter:12-received});
   expect(strike).toMatchObject({cardUid:uid,strike:{enemyId:declaration.sourceUid,maulWeapon1061:instance,
    attack:{weaponAttack:true,etchedWeapon1061:{weaponId:'EQ023',instanceId:instance}}}});
   expect(wire.filter(packet=>packet.type==='COMBAT_COMMAND'&&packet.direction==='framesent').flatMap(packet=>packet.data.enemyEvents1074||[])
    .some(event=>event.attack?.attackerId==='Aldric')).toBe(false);
  }
  await expect.poll(()=>worker.evaluate(immediateBraceState,uid)).toMatchObject({round:1,phase:'Hero Phase',
   aldricActions:1,lyraActions:2,tileKey:'1,0',heroKey:'1,0',lastStand:true,held:false,spent:1,paymentLogs:1,attachment:'CR183',ember:1});
  const snapshot=await worker.evaluate(immediateBraceState,uid);
  expect(snapshot.aldricHp).toBeLessThan(10);expect(snapshot.hp).toBeGreaterThan(0);expect(snapshot.hp).toBeLessThan(14);
  if(peer){
   expect(snapshot.aldricHp).toBe(12-received);
   const strike=wire.find(packet=>packet.data?.braceStage==='settle'&&packet.direction==='framesent').data.strike;
   expect(snapshot.hp).toBe(strike.enemyHpAfter-1);
   await expect.poll(()=>owner.evaluate(immediateBraceState,uid)).toEqual(snapshot);
   await open(owner);await join(owner,code,'Aldric');
   await expect.poll(()=>owner.evaluate(immediateBraceState,uid)).toEqual(snapshot);
  }
 }catch(error){
  await info.attach('immediate-brace-wire',{contentType:'application/json',body:JSON.stringify(wire.map(packet=>({
   direction:packet.direction,type:packet.type,reason:packet.data?.reason,stage:packet.data?.braceStage,
  })))});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function uncannyArena({etched,online,maul=false,blocked=false,vampiric=false}){
 init('Q013',online?['Aldric','Lyra']:['Lyra']);lobbyClose();
 g.campaign.instanceId32537='native-uncanny-etching';
 if(maul)equipReactionMaul('Lyra','Aldric');
 else if(vampiric){
  const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ007');
  if(index>=0){
   deck.splice(index,1);
   addInventoryItem('Lyra','EQ007','equipment',1);
  }else if(!heroInventory('Lyra').some(row=>row.id==='EQ007')){
   if(!removeInventoryEntry('Aldric','equipment:EQ007'))throw Error('Expected the one stocked or awarded Vampiric Longsword.');
   addInventoryItem('Lyra','EQ007','equipment',1);
  }
  equipInventoryItem('Lyra','equipment:EQ007');
  if(g.equipped.Lyra.Weapon!=='EQ007')throw Error('Lyra did not equip the physical Vampiric Longsword.');
  Object.assign(g.equipped.Lyra,{Armor:null,Shield:null,Offhand:null,Accessory:[]});
  const plate=g.equipmentDecks.Epic.indexOf('EQ093');
  if(plate>=0){
   g.equipmentDecks.Epic.splice(plate,1);
   addInventoryItem('Lyra','EQ093','equipment',1);
  }else if(!heroInventory('Lyra').some(row=>row.id==='EQ093')){
   if(!removeInventoryEntry('Aldric','equipment:EQ093'))throw Error('Expected the one stocked Fortress Plate.');
   addInventoryItem('Lyra','EQ093','equipment',1);
  }
  equipInventoryItem('Lyra','equipment:EQ093');
  if(g.equipped.Lyra.Armor!=='EQ093')throw Error('Expected the actual Fortress Plate to protect the counter window.');

 }
 else{
  g.equipped.Lyra={Weapon:'EQ037',Armor:null,Shield:null,Offhand:null,Accessory:[]};
  for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!=='EQ037');
 }
 if(etched)installReactionEtching('Lyra',{finite:vampiric});
 const location=g.pool.find(tile=>tile.id==='L052');
 if(!location)throw Error('Expected the Campaign II road.');
 const attacker={...encounterEnemy320('E040'),attack:1,hp:vampiric?2:35,maxHp:35,enemyUid1074:'runic-uncanny-soldier'};
 if(blocked)attacker.conditions=['Immovable'];
 const tile={...location,revealed:true,visited:true,revealResolved:true,edges:{}};
 g.tiles={'0,0':{...tile,enemies:[attacker]},'2,0':{...tile,id:'L053',enemies:[]}};
 if(maul){
  g.tiles['0,0'].edges={E:true};
  g.tiles['1,0']={...tile,id:'L054',name:'Revealed escape route',edges:{W:true},enemies:[]};
 }
 const cards=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard];
 const card=cards.find(entry=>entry.id==='H002-010');
 if(!card?.uid)throw Error('Expected Uncanny Reflexes with its physical UID.');
 const hero=online?'Aldric':'Lyra';
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:hero,turnHero:hero,hero:{x:2,y:0},actions:3,heroHand:[],
  lyraHand:[card],lyraDeck:online?[]:cards.filter(entry=>entry.uid!==card.uid),lyraDiscard:[]});
 Object.assign(g.lyra,{x:0,y:0,hp:vampiric?5:8,actions:online?0:3,conditions:vampiric?['Protected',{name:'Barrier',remaining:3}]:[]});
 if(online){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();if(online)state.adventureStarted32723=true;
 return {state,uid:card.uid,instance:g.equippedInstances1061?.Lyra?.Weapon?.instanceId||null};
}

async function chooseUncannyCounter(owner,{worker,decisions}={}){
 const dialog=owner.getByRole('dialog',{name:'Uncanny Reflexes',exact:true});
 await expect(dialog).toBeVisible();
 if(worker)await expect(worker.getByRole('dialog',{name:'Uncanny Reflexes',exact:true})).toBeHidden();
 if(decisions)decisions.push(await dialog.innerText());
 await dialog.getByRole('button',{name:'After this Attack, make a basic Attack against the attacker if legal',exact:true}).click();
}

function uncannyResult(uid){
 const weapon=g.equippedInstances1061?.Lyra?.Weapon;
 const entry=Object.entries(g.tiles).map(([tileKey,tile])=>({tileKey,enemy:tile.enemies.find(enemy=>enemy.enemyUid1074==='runic-uncanny-soldier')})).find(row=>row.enemy);
 return {round:g.round,hp:entry?.enemy.hp??0,tileKey:entry?.tileKey,lyraHp:g.lyra.hp,
  held:g.lyraHand.some(card=>card.uid===uid),spent:g.lyraDiscard.filter(card=>card.uid===uid).length,
  instance:weapon?.instanceId||null,attachment:weapon?.attachment?.id||null};
}

function vampiricUncannyResult(game,uid){
 const weapon=game.equippedInstances1061?.Lyra?.Weapon;
 return {round:game.round,hp:game.lyra.hp,weapon:weapon?.instanceId,attachment:weapon?.attachment?.id,
  original:game.tiles['0,0'].enemies.some(enemy=>enemy.enemyUid1074==='runic-uncanny-soldier'),
  kills:game.heroKills3259?.Lyra||0,spent:game.lyraDiscard.filter(card=>card.uid===uid).length,
  held:game.lyraHand.some(card=>card.uid===uid),drain:game.enemyRules1074?.receipts?.lifeDrain1061?.Lyra??null,
  blood:(game.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId==='Lyra')};
}

test('EQ007 Lyra’s owned room Uncanny Reflexes drains once and grants Blood Hunger on its actual defeat',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],decisions=[];
 const live=(page,uid)=>page.evaluate(({view,uid})=>(0,eval)('('+view+')')(g,uid),{view:vampiricUncannyResult.toString(),uid});
 try{
  for(const [page,role] of [[worker,'Aldric'],[owner,'Lyra']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
    if(/^(?:ENEMY_CHOICE|ROUND_RESOLVE)/.test(packet.type))wire.push({role,direction,...packet});
   });
  });
  await Promise.all([open(worker),open(owner)]);
  const code='VAMPIRICUNCANNY'+Date.now(),file=path.join(server.dir,code+'.json');
  const {state,uid,instance}=await worker.evaluate(uncannyArena,{etched:true,online:true,vampiric:true});
  expect(state.game.equippedInstances1061.Lyra.Weapon).toMatchObject({id:'EQ007',instanceId:instance,attachment:{id:'CR183'}});
  expect(state.game.equipmentDecks.Epic).not.toContain('EQ007');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(worker,code,'Aldric');await join(owner,code,'Lyra');
  const before=await live(owner,uid);
  expect(before).toMatchObject({round:1,hp:5,weapon:instance,attachment:'CR183',original:true,spent:0,held:true,drain:null,blood:[]});
  await passOverwatch(worker);
  await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  await passOverwatch(owner);
  const offer=await reactionOffer(owner,'H002-010');
  expect(offer).toMatchObject({hero:'Lyra',responderRole:'Lyra',resolverRole:'Aldric',lyraStage:'declare'});
  expect(offer.options).toContainEqual(expect.objectContaining({id:'counter'}));
  await chooseUncannyCounter(owner,{worker,decisions});
  await expect.poll(()=>wire.some(packet=>packet.role==='Lyra'&&packet.direction==='framesent'&&packet.type==='ENEMY_CHOICE_RESPONSE1074'&&
   packet.data.id===offer.id&&packet.data.optionId==='counter')).toBe(true);
  expect(decisions).toHaveLength(1);
  await expect.poll(()=>wire.some(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2),{timeout:20000}).toBe(true);
  const requests=wire.filter(packet=>packet.direction==='framesent'&&packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-counter');
  expect(requests).toHaveLength(1);
  const {strike}=requests[0].data;
  const turn=strike.beforeState.activationToken;
  expect(turn).toContain(':round:1:Enemy:runic-uncanny-soldier:');
  expect(strike).toMatchObject({sourceEnemyId:strike.enemyId,vampiricWeapon1061:instance,
   enemyHpBefore:2,enemyHpAfter:0,afterDamage:2,payment:{cardUid:uid,discarded:true},
   attack:{weaponAttack:true,etchedWeapon1061:{weaponId:'EQ007',instanceId:instance}}});
  expect(strike.payment.before-strike.payment.after).toBe(1);
  const replies=wire.filter(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.vampiricUncanny);
  expect(replies).toHaveLength(1);
  const proof=replies[0].data.vampiricUncanny;
  expect(proof).toMatchObject({hero:'Lyra',weapon:instance,turn,enemyId:strike.enemyId,eventId:strike.attack.eventId,
   heroHpBefore:before.hp,heroHpAfter:before.hp+1,enemyHpBefore:2,enemyHpAfter:0,
   effects:{lifeDrain:{turn,healed:1},blood:{sourceId:'EQ007',targetId:'Lyra',stat:'attack',amount:1,duration:'endNextHeroActivation'}}});
  const submitted=wire.find(packet=>packet.type==='ROUND_RESOLVE_RESULT'&&packet.direction==='framesent')?.data.state.game;
  expect(submitted.vampiricBraceReceipts1061).toEqual({[proof.eventId]:proof});
  const expected={...before,round:2,hp:6,original:false,kills:before.kills+1,spent:1,held:false,drain:turn,blood:[proof.effects.blood]};
  await expect.poll(()=>live(worker,uid)).toEqual(expected);
  await expect.poll(()=>live(owner,uid)).toEqual(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.vampiricBraceReceipts1061).toBeUndefined();
  expect(vampiricUncannyResult(saved,uid)).toEqual(expected);
  await open(owner);await join(owner,code,'Lyra');
  await expect.poll(()=>live(owner,uid)).toEqual(expected);
 }catch(error){
  await info.attach('vampiric-uncanny-wire',{contentType:'application/json',body:JSON.stringify(wire.map(packet=>({
   role:packet.role,type:packet.type,direction:packet.direction,stage:packet.data?.lyraStage,
   reason:packet.data?.reason,proof:packet.data?.vampiricUncanny,
  })))});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

function immediateVampiricUncannyArena(){
 init('Q003',['Aldric','Lyra']);lobbyClose();
 g.campaign.instanceId32537='native-immediate-vampiric-uncanny';
 for(const [hero,id,rarity] of [['Lyra','EQ007','Epic'],['Aldric','EQ045','Common'],['Lyra','EQ093','Epic']]){
  const deck=g.equipmentDecks[rarity],index=deck.indexOf(id);
  if(index<0)throw Error('Expected the finite equipped copy of '+id);
  deck.splice(index,1);addInventoryItem(hero,id,'equipment',1);equipInventoryItem(hero,'equipment:'+id);
 }
 if(g.equipped.Lyra.Weapon!=='EQ007'||g.equipped.Aldric.Weapon!=='EQ045'||g.equipped.Lyra.Armor!=='EQ093'){
  throw Error('The genuine Last Stand fixture needs the physical Sword, Bow and Plate.');
 }
 installReactionEtching('Lyra',{finite:true});
 const throne={...structuredClone(LOCS.find(row=>row.id==='L021')),edges:{E:true},revealed:true,visited:true,revealResolved:true,enc:false,
  enemies:[{...encounterEnemy320('E032'),enemyId:'E032',enemyUid1074:'vampiric-uncanny-king',hp:17,attack:0,armor:0,conditions:[]}]};
 const approach={...structuredClone(LOCS.find(row=>row.id==='L001')),edges:{W:true},revealed:true,visited:true,revealResolved:true,enc:false,enemies:[]};
 const card=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard].find(entry=>entry.id==='H002-010');
 if(!card?.uid)throw Error('Expected Lyra’s physical Uncanny Reflexes.');
 Object.assign(g,{tiles:{'0,0':throne,'1,0':approach},hero:{x:1,y:0},hp:12,actions:3,conditions:[],heroHand:[],
  lyraHand:[card],lyraDeck:[],lyraDiscard:[],round:1,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',
  adventureStarted32723:true,adventureLog:[]});
 Object.assign(g.lyra,{x:0,y:0,hp:5,actions:3,conditions:['Protected',{name:'Barrier',remaining:2}]});
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:true},
  actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:1},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,uid:card.uid,instance:g.equippedInstances1061.Lyra.Weapon.instanceId};
}

function immediateVampiricUncannyResult(game,uid){
 const king=Object.values(game.tiles).flatMap(tile=>tile.enemies).find(enemy=>enemy.enemyUid1074==='vampiric-uncanny-king');
 return {round:game.round,phase:game.phase,kingHp:king?.hp,lastStand:king?.enemyState1074?.lastStand===true,lyraHp:game.lyra.hp,
  lyraActions:game.roomAuthority3300.actions.Lyra,aldricActions:game.roomAuthority3300.actions.Aldric,
  held:game.lyraHand.some(card=>card.uid===uid),spent:game.lyraDiscard.filter(card=>card.uid===uid).length,
  weapon:game.equippedInstances1061.Lyra.Weapon.instanceId,drain:game.enemyRules1074?.receipts?.lifeDrain1061?.Lyra??null,
  blood:(game.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId==='Lyra')};
}

test('EQ007 Lyra’s owned room Uncanny Reflexes drains during the Goblin King’s immediate Last Stand',async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],decisions=[];
 const live=(page,uid)=>page.evaluate(({view,uid})=>(0,eval)('('+view+')')(g,uid),{view:immediateVampiricUncannyResult.toString(),uid});
 try{
  for(const [page,role] of [[worker,'Aldric'],[owner,'Lyra']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
    if(/^(?:ENEMY_CHOICE|ENEMY_ACTIVATION)/.test(packet.type))wire.push({role,direction,...packet});
   });
  });
  await Promise.all([open(worker),open(owner)]);
  const code='VAMPIRICUNCANNYKING'+Date.now(),file=path.join(server.dir,code+'.json');
  const {state,uid,instance}=await worker.evaluate(immediateVampiricUncannyArena);
  expect(state.game.equippedInstances1061.Lyra.Weapon).toMatchObject({id:'EQ007',instanceId:instance,attachment:{id:'CR183'}});
  expect(state.game.equipmentDecks.Epic).not.toContain('EQ007');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(worker,code,'Aldric');await join(owner,code,'Lyra');
  const before=await live(owner,uid);
  expect(before).toMatchObject({round:1,phase:'Hero Phase',kingHp:17,lastStand:false,lyraHp:5,lyraActions:3,aldricActions:3,
   held:true,spent:0,weapon:instance,drain:null,blood:[]});
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric');
  const attack=worker.locator('#attack');
  await expect(attack).toBeEnabled();await attack.click();
  const offer=await reactionOffer(owner,'H002-010');
  expect(offer).toMatchObject({hero:'Lyra',responderRole:'Lyra',resolverRole:'Aldric',lyraStage:'declare'});
  expect(offer.options).toContainEqual(expect.objectContaining({id:'counter'}));
  await chooseUncannyCounter(owner,{worker,decisions});
  await expect.poll(()=>wire.some(packet=>packet.role==='Lyra'&&packet.direction==='framesent'&&packet.type==='ENEMY_CHOICE_RESPONSE1074'&&
   packet.data.id===offer.id&&packet.data.optionId==='counter')).toBe(true);
  expect(decisions).toHaveLength(1);
  await expect.poll(()=>wire.some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'&&!packet.data.duplicate),{timeout:20000}).toBe(true);
  const job=wire.find(packet=>packet.type==='ENEMY_ACTIVATION_RESOLVE1074')?.data;
  const requests=wire.filter(packet=>packet.direction==='framesent'&&packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage);
  expect(requests.map(packet=>packet.data.lyraStage)).toEqual(['declare','settle-counter']);
  const [declaration,settlement]=requests.map(packet=>packet.data);
  const {strike}=settlement,turn=declaration.vampiricTurn1061;
  expect(turn).toContain(':round:1:Enemy:vampiric-uncanny-king:');
  expect(declaration).toMatchObject({phaseTxnId:job.token,sourceUid:strike.sourceEnemyId,cardUid:uid});
  expect(strike).toMatchObject({sourceEnemyId:strike.enemyId,vampiricWeapon1061:instance,vampiricTurn1061:turn,
   beforeState:{activationToken:turn},payment:{cardUid:uid,discarded:true},
   attack:{weaponAttack:true,etchedWeapon1061:{weaponId:'EQ007',instanceId:instance}}});
  expect(strike.enemyHpBefore).toBeLessThan(before.kingHp);
  expect(strike.enemyHpAfter).toBeGreaterThan(0);
  expect(strike.afterDamage).toBeGreaterThan(0);
  expect(strike.payment.before-strike.payment.after).toBe(1);
  const replies=wire.filter(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.vampiricUncanny);
  expect(replies).toHaveLength(1);
  const proof=replies[0].data.vampiricUncanny;
  expect(proof).toMatchObject({hero:'Lyra',weapon:instance,turn,enemyId:strike.enemyId,sourceEnemyId:declaration.sourceUid,eventId:strike.attack.eventId,
   heroHpBefore:before.lyraHp,heroHpAfter:before.lyraHp+1,enemyHpBefore:strike.enemyHpBefore,enemyHpAfter:strike.enemyHpAfter,
   effects:{lifeDrain:{turn,healed:1},blood:null}});
  const submitted=wire.find(packet=>packet.type==='ENEMY_ACTIVATION_RESULT1074'&&packet.direction==='framesent')?.data;
  expect(submitted.state.game.vampiricBraceReceipts1061).toEqual({[proof.eventId]:proof});
  const expected={...before,kingHp:proof.enemyHpAfter,lastStand:true,lyraHp:6,lyraActions:2,aldricActions:2,held:false,spent:1,drain:turn};
  await expect.poll(()=>live(worker,uid)).toEqual(expected);
  await expect.poll(()=>live(owner,uid)).toEqual(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.vampiricBraceReceipts1061).toBeUndefined();
  expect(immediateVampiricUncannyResult(saved,uid)).toEqual(expected);
  await open(owner);await join(owner,code,'Lyra');
  await expect.poll(()=>live(owner,uid)).toEqual(expected);
  const past=wire.length;
  await worker.evaluate(data=>mpSend('ENEMY_ACTIVATION_RESULT1074',data),submitted);
  await expect.poll(()=>wire.slice(past).some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'&&packet.data.duplicate)).toBe(true);
  await expect.poll(()=>live(owner,uid)).toEqual(expected);
 }catch(error){
  await info.attach('vampiric-uncanny-immediate-wire',{contentType:'application/json',body:JSON.stringify(wire.map(packet=>({
   role:packet.role,type:packet.type,direction:packet.direction,stage:packet.data?.lyraStage,
   reason:packet.data?.reason,proof:packet.data?.vampiricUncanny,
  })))});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()));}
});

function immediateAcrobaticArena(paired){
 const evasive=paired==='evasive';
 init(evasive?'Q012':'Q003',['Aldric','Lyra']);lobbyClose();
 g.campaign.instanceId32537=evasive?'native-q012-evasive':'native-immediate-acrobatic-escape';
 for(const [hero,id,rarity] of evasive?[['Aldric','EQ045','Common']]:[['Aldric','EQ045','Common'],['Lyra','EQ093','Epic']]){
  const deck=g.equipmentDecks[rarity],index=deck.indexOf(id);
  if(index<0)throw new Error('Expected the finite equipped copy of '+id);
  deck.splice(index,1);addInventoryItem(hero,id,'equipment',1);equipInventoryItem(hero,'equipment:'+id);
 }
 if(g.equipped.Aldric.Weapon!=='EQ045'||!evasive&&(g.equipped.Lyra.Armor!=='EQ093'||lyraArmor()<6)){
  throw new Error('The Last Stand fixture needs the physical Bow and Plate and at least 6 Armor.');
 }
 const ids=evasive?['H002-007']:paired?['H002-008','H002-011']:['H002-011'];
 const cards=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard];
 const held=ids.map(id=>cards.find(card=>card.id===id));
 if(held.some(card=>!card?.uid))throw new Error('Expected Lyra’s physical Reactions.');
 const copyIds=held.map(card=>card.uid);
 const remaining=cards.filter(card=>!held.includes(card));
 const deck=[...remaining.filter(card=>card.speed!=='Reaction'),...remaining.filter(card=>card.speed==='Reaction')];
 const location=(id,edges)=>({...structuredClone(LOCS.find(row=>row.id===id)),traits:[],edges,
  revealed:true,visited:true,revealResolved:true,enc:false,enemies:[]});
 const throne=location('L021',evasive?{S:true}:{E:true,S:true});
 throne.enemies=[{...encounterEnemy320('E032'),enemyId:'E032',enemyUid1074:'acrobatic-escape-king',
  ...(evasive?{hp:15}:{hp:17,attack:0,armor:0}),conditions:[]}];
 const ruins=location(evasive?'L020':'L005',{N:true});
 const tiles={'0,0':throne,'0,1':ruins};
 if(evasive){
  g.equipped.Lyra.Armor=null;
  g.campaign.questStatus.Q012='Available';
  g.campaign.genericQuest={id:'Q012',resolved:false,flags:{q012Setup:true},counters:{banners:0}};
  g.q012BannerAuthority1061={tileKey:'0,0',remaining:0,payments:[],legacy:true};
 }else tiles['1,0']=location('L001',{W:true});
 Object.assign(g,{tiles,hero:evasive?{x:0,y:1}:{x:1,y:0},hp:12,actions:3,conditions:[],heroHand:[],
  lyraHand:[...held],lyraDeck:deck,lyraDiscard:[],round:1,phase:'Hero Phase',activeHero:'Aldric',turnHero:'Aldric',
  adventureStarted32723:true,adventureLog:[]});
 Object.assign(g.lyra,{x:0,y:0,hp:8,actions:3,conditions:[],stealth:false});
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:true},
  actions:{Aldric:3,Lyra:3},startSeqByHero:{Aldric:1,Lyra:1},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return {state,copyIds,destination:ruins.name};
}

function immediateAcrobaticResult(game,copyIds){
 const king=game.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='acrobatic-escape-king');
 return {round:game.round,phase:game.phase,kingHp:king?.hp,lastStand:king?.enemyState1074?.lastStand===true,
  lyraHp:game.lyra.hp,lyraPosition:[game.lyra.x,game.lyra.y],stealth:!!game.lyra.stealth,
  lyraActions:game.roomAuthority3300.actions.Lyra,aldricActions:game.roomAuthority3300.actions.Aldric,
  held:game.lyraHand.filter(card=>copyIds.includes(card.uid)).map(card=>card.uid),
  spent:game.lyraDiscard.filter(card=>copyIds.includes(card.uid)).map(card=>card.uid)};
}

for(const paired of [false,true])test(
 `H002-011 Acrobatic Escape ${paired?'follows Smoke Bomb on the same':'recovers the actual hit from an'} immediate Last Stand Attack`,async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 const [worker,lyra]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],native=[];
 const live=(page,copyIds)=>page.evaluate(({read,copyIds})=>(0,eval)('('+read+')')(g,copyIds),
  {read:immediateAcrobaticResult.toString(),copyIds});
 try{
  for(const [page,role] of [[worker,'Aldric'],[lyra,'Lyra']])page.on('websocket',socket=>{
   for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
    let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
    if(/^(?:ENEMY_CHOICE|ENEMY_ACTIVATION)/.test(packet.type))wire.push({role,direction,...packet});
   });
  });
  await Promise.all([open(worker),open(lyra)]);
  for(const page of [worker,lyra]){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
  }
  const code='ACROBATICLASTSTAND'+Date.now()+(paired?'PAIR':'SOLO'),file=path.join(server.dir,code+'.json');
  const {state,copyIds,destination}=await worker.evaluate(immediateAcrobaticArena,paired);
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(worker,code,'Aldric');await join(lyra,code,'Lyra');
  const before=await live(lyra,copyIds);
  expect(before).toMatchObject({round:1,phase:'Hero Phase',kingHp:17,lastStand:false,lyraHp:8,lyraPosition:[0,0],
   stealth:false,lyraActions:3,aldricActions:3,held:copyIds,spent:[]});
  await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric');
  await worker.locator('#attack').click();

  if(paired){
   const smoke=await reactionOffer(lyra,'H002-008.SmokeBomb');
   expect(smoke).toMatchObject({responderRole:'Lyra',resolverRole:'Aldric',lyraStage:'smoke'});
   const smokeOverlay=lyra.locator('#reactionOverlay');
   await expect(smokeOverlay).toContainText('Smoke Bomb');
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await smokeOverlay.getByRole('button',{name:'Use Smoke Bomb without moving (1 Action)',exact:true}).click();
   await expect(smokeOverlay).toBeHidden();
  }
  const escape=await reactionOffer(lyra,'H002-011.AcrobaticEscape');
  expect(escape).toMatchObject({responderRole:'Lyra',resolverRole:'Aldric',lyraStage:'escape'});
  expect(escape.prompt).toContain('dealt 1 damage to Lyra');
  await expect(worker.getByRole('dialog',{name:'Acrobatic Escape',exact:true})).toHaveCount(0);
  const dialog=lyra.getByRole('dialog',{name:'Acrobatic Escape',exact:true});
  const optionId=paired?'move:0,1':'stealth';
  await dialog.getByRole('button',{name:paired?`Move to ${destination} (1 Action)`:'Gain Stealth (1 Action)',exact:true}).click();
  await expect.poll(()=>wire.some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'&&!packet.data.duplicate),{timeout:20000}).toBe(true);
  const request=(stage)=>wire.find(packet=>packet.direction==='framesent'&&packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage===stage)?.data;
  const activation=wire.find(packet=>packet.type==='ENEMY_ACTIVATION_RESOLVE1074')?.data;
  const sourceUid=activation.state.game.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='acrobatic-escape-king').roomEnemyId3301;
  expect(request('escape')).toMatchObject({phaseTxnId:activation.token,sourceUid,cardUid:copyIds.at(-1),
   escapeProof:{actions:paired?2:3,from:'0,0',hit:{before:8,after:7}}});
  const settled=request('settle-escape');
  expect(settled).toMatchObject({priorId:escape.id,escapeResult:{beforeActions:paired?2:3,afterActions:paired?1:2,
   to:paired?'0,1':null,reduced:1,beforeHealth:8,afterHealth:8}});
  const answer=wire.find(packet=>packet.role==='Lyra'&&packet.direction==='framesent'&&packet.type==='ENEMY_CHOICE_RESPONSE1074'&&packet.data.id===escape.id);
  expect(answer?.data.optionId).toBe(optionId);
  if(paired){
   expect(request('smoke')).toMatchObject({phaseTxnId:activation.token,sourceUid,cardUid:copyIds[0],
    smokeProof:{hitId:request('escape').escapeProof.hitId,actions:3}});
   expect(request('settle-smoke')?.smokeResult).toMatchObject({beforeActions:3,afterActions:2,to:null});
  }
  const expected={...before,kingHp:expect.any(Number),lastStand:true,lyraHp:8,lyraPosition:paired?[0,1]:[0,0],
   stealth:true,lyraActions:paired?1:2,aldricActions:2,held:[],spent:copyIds};
  for(const page of [worker,lyra])await expect.poll(()=>live(page,copyIds)).toMatchObject(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(immediateAcrobaticResult(saved,copyIds)).toMatchObject(expected);
  await open(lyra);await join(lyra,code,'Lyra');
  await expect.poll(()=>live(lyra,copyIds)).toMatchObject(expected);
  expect(native).toEqual([]);
 }catch(error){
  await info.attach('acrobatic-immediate-wire',{contentType:'application/json',body:JSON.stringify({wire,native})});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function immediateEvasiveResult(game,uid){
 const king=game.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='acrobatic-escape-king');
 const attack=(game.adventureLog||[]).find(line=>/Goblin King.*Lyra Armor.*damage to Lyra/.test(line));
 return {round:game.round,phase:game.phase,kingHp:king?.hp,lastStand:king?.enemyState1074?.lastStand===true,
  health:game.lyra.hp,actions:game.lyra.actions,aldricActions:game.actions,attack,
  held:game.lyraHand.some(card=>card.uid===uid),discard:game.lyraDiscard.filter(card=>card.uid===uid).length};
}

for(const online of [false,true])test(`H002-007 Evasive Maneuver adds Armor to the real immediate Q012 Last Stand Attack in ${online?'two clients':'solo'}`,async({browser},info)=>{
 test.setTimeout(90000);
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [worker,owner=worker]=await Promise.all(contexts.map(context=>context.newPage())),wire=[],dialogs=[];
 const read=(page,uid)=>page.evaluate(({fn,uid})=>(0,eval)('('+fn+')')(g,uid),{fn:immediateEvasiveResult.toString(),uid});
 try{
  for(const page of new Set([worker,owner])){
   page.on('websocket',socket=>{
    for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
     let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
     if(/^(?:ENEMY_CHOICE|ENEMY_ACTIVATION)/.test(packet.type))wire.push({direction,...packet});
    });
   });
   await open(page);
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{dialogs.push(dialog.message());void dialog.dismiss()});
  }
  const code='EVASIVELASTSTAND'+Date.now(),file=path.join(server.dir,code+'.json');
  const {state,copyIds:[uid]}=await worker.evaluate(immediateAcrobaticArena,'evasive');
  if(online){
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(worker,code,'Aldric');await join(owner,code,'Lyra');
   await worker.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Aldric');
  }else await worker.evaluate(()=>{lobbySetMultiplayerControls('local','LOCAL-EVASIVE','Aldric');lobbyClose();render()});
  const before=await read(owner,uid),armor=await owner.evaluate(()=>lyraArmor());
  expect(before).toMatchObject({round:1,phase:'Hero Phase',kingHp:15,lastStand:false,health:8,actions:3,aldricActions:3,held:true,discard:0});
  await worker.locator('#attack').click();
  let offer;
  const prompt=online?owner.locator('#reactionOverlay'):owner.getByRole('dialog',{name:'Evasive Maneuver',exact:true});
  if(online){
   offer=await reactionOffer(owner,'H002-007.Evasive');
   expect(offer).toMatchObject({responderRole:'Lyra',resolverRole:'Aldric',lyraStage:'evasive'});
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
  }
  await prompt.getByRole('button',{name:'Gain +2 Armor against this Attack (1 Action)',exact:true}).click();
  if(online)await expect.poll(()=>wire.some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'&&!packet.data.duplicate)).toBe(true);
  await expect.poll(()=>read(owner,uid)).toMatchObject({lastStand:true,actions:2,aldricActions:2,held:false,discard:1});
  const after=await read(owner,uid);
  const hit=after.attack?.match(/(\d+) \+ Attack (\d+) − Lyra Armor (\d+) = (\d+) damage to Lyra/);
  expect(hit).toBeTruthy();
  const [die,attack,usedArmor,damage]=hit.slice(1).map(Number);
  expect(usedArmor).toBe(armor+2);
  expect(damage).toBe(Math.max(1,die+attack-usedArmor));
  expect(after.health).toBe(before.health-damage);
  if(online){
   const activation=wire.find(packet=>packet.type==='ENEMY_ACTIVATION_RESOLVE1074').data;
   expect(activation.effect.ability).toBe('E032.TheKingsLastStand');
   const settled=wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-evasive').data;
   expect(settled).toMatchObject({phaseTxnId:activation.token,priorId:offer.id,cardUid:uid,
    evasiveResult:{beforeActions:3,afterActions:2,to:null}});
   expect(immediateEvasiveResult(JSON.parse(fs.readFileSync(file,'utf8')).state.game,uid)).toEqual(after);
   await open(owner);await join(owner,code,'Lyra');
   await expect.poll(()=>read(owner,uid)).toEqual(after);
  }
  expect(dialogs).toEqual([]);
  await info.attach('evasive-last-stand',{contentType:'application/json',body:JSON.stringify({online,before,after,armor,offer})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('CR183 adds one to Lyra’s native Uncanny Reflexes counter in solo',async({page})=>{
 const decisions=[];
 await open(page);
 const run=async etched=>{
  decisions.length=0;
  const {uid,instance}=await page.evaluate(uncannyArena,{etched,online:false});
  await passOverwatch(page);
  await chooseUncannyCounter(page,{decisions});
  await expect.poll(()=>page.evaluate(uncannyResult,uid)).toMatchObject({round:2,held:false,spent:1,instance});
  expect(decisions).toHaveLength(1);
  return page.evaluate(uncannyResult,uid);
 };
 const ordinary=await run(false),etched=await run(true);
 expect(ordinary.hp).toBeGreaterThan(0);
 expect(ordinary.hp).toBeLessThan(35);
 expect(etched).toMatchObject({hp:ordinary.hp-1,attachment:'CR183'});
});

test('EQ023 Lyra’s native solo Uncanny Reflexes can Push the same attacker after the hit',async({page})=>{
 const decisions=[];
 await open(page);
 const {uid,instance}=await page.evaluate(uncannyArena,{etched:true,online:false,maul:true});
 await passOverwatch(page);
 await chooseUncannyCounter(page,{decisions});
 const overlay=page.locator('#reactionOverlay');
 await expect.poll(()=>page.evaluate(()=>({prompt:document.querySelector('#reactionText').textContent,
  visible:!document.querySelector('#reactionOverlay').classList.contains('hidden'),
  round:g.round,phase:g.phase,log:g.adventureLog.slice(0,8)}))).toMatchObject({prompt:expect.stringContaining('Earthbreaker'),visible:true});
 await expect(overlay.locator('#useReaction')).toHaveText(/^Push to /);
 await overlay.locator('#useReaction').click();
 await expect.poll(()=>page.evaluate(uncannyResult,uid)).toMatchObject({round:2,tileKey:'1,0',held:false,spent:1,instance,attachment:'CR183'});
 const result=await page.evaluate(uncannyResult,uid);
 expect(result.hp).toBeGreaterThan(0);
 expect(result.hp).toBeLessThan(35);
 expect(decisions).toHaveLength(1);
});

test('EQ023 authentic room Uncanny Reflexes owns the Earthbreaker choice and adds one only when immovable',async({browser})=>{
 test.setTimeout(150000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [worker,owner]=await Promise.all(contexts.map(context=>context.newPage())),requests=[];
  worker.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.lyraStage==='settle-counter')requests.push(packet.data);
  }));
  const run=async mode=>{
   requests.length=0;
   await Promise.all([open(worker),open(owner)]);
   const code=`MAULUNCANNY${mode}${Date.now()}`.toUpperCase(),file=path.join(server.dir,code+'.json');
   const {state,uid,instance}=await worker.evaluate(uncannyArena,{etched:true,online:true,maul:true,blocked:mode==='blocked'});
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(worker,code,'Aldric');await join(owner,code,'Lyra');
   await passOverwatch(worker);
   await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
   await passOverwatch(owner);
   const original=await reactionOffer(owner,'H002-010');
   expect(original).toMatchObject({hero:'Lyra',responderRole:'Lyra',lyraStage:'declare'});
   await chooseUncannyCounter(owner,{worker});
   if(mode!=='blocked'){
    const offer=await reactionOffer(owner,'EQ023.Earthbreaker');
    expect(offer).toMatchObject({hero:'Lyra',responderRole:'Lyra',resolverRole:'Aldric',phaseMaulCounter1061:true});
    expect(offer.options.map(option=>option.id)).toEqual(['decline','1,0']);
    await expect(worker.locator('#reactionOverlay')).toBeHidden();
    if(mode==='push'){
     await worker.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'1,0'}),offer.id);
     await worker.waitForFunction(id=>runicReactionPackets.some(packet=>packet.type==='ENEMY_CHOICE_REJECTED1074'&&packet.data.id===id&&/assigned Hero owner/.test(packet.data.reason)),offer.id);
     await open(owner);await join(owner,code,'Lyra');
     expect(await reactionOffer(owner,'EQ023.Earthbreaker')).toMatchObject({id:offer.id,hero:'Lyra',responderRole:'Lyra'});
    }
    const button=mode==='push'?owner.locator('#useReaction'):owner.locator('#declineReaction');
    await expect(button).toBeEnabled();await button.click();
   }
   await worker.waitForFunction(()=>runicReactionPackets.some(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2));
   await expect.poll(()=>worker.evaluate(uncannyResult,uid)).toMatchObject({round:2,tileKey:mode==='push'?'1,0':'0,0',held:false,spent:1,instance,attachment:'CR183'});
   const result=await worker.evaluate(uncannyResult,uid);
   await expect.poll(()=>owner.evaluate(uncannyResult,uid)).toEqual(result);
   expect(requests).toHaveLength(1);
   const strike=requests[0].strike;
   expect(strike).toMatchObject({enemyHpAfter:result.hp,sourceEnemyId:strike.enemyId,maulWeapon1061:instance,
    payment:{cardUid:uid,discarded:true},attack:{weaponAttack:true,etchedWeapon1061:{weaponId:'EQ023',instanceId:instance}}});
   expect(strike.payment.before-strike.payment.after).toBe(1);
   if(mode==='blocked')expect(await owner.evaluate(()=>runicReactionPackets.some(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='EQ023.Earthbreaker'))).toBe(false);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.tiles[result.tileKey].enemies).toContainEqual(expect.objectContaining({enemyUid1074:'runic-uncanny-soldier',hp:result.hp}));
   if(mode==='push'){
    await open(owner);await join(owner,code,'Lyra');
    await expect.poll(()=>owner.evaluate(uncannyResult,uid)).toEqual(result);
   }
   return result.hp;
  };
  const pushed=await run('push'),declined=await run('decline'),blocked=await run('blocked');
  expect(declined).toBe(pushed);
  expect(blocked).toBe(pushed-1);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('CR183 adds one to an owner-selected room Uncanny Reflexes counter and persists it through rejoin',async({browser})=>{
 test.setTimeout(120000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [peer,owner]=await Promise.all(contexts.map(context=>context.newPage()));
  const responses=new Map(),decisions=[];
  owner.on('websocket',socket=>socket.on('framesent',({payload})=>{
   const packet=JSON.parse(String(payload));
   if(packet.type==='ENEMY_CHOICE_RESPONSE1074')responses.set(packet.data.id,packet.data.optionId);
  }));
  const run=async etched=>{
   decisions.length=0;
   await Promise.all([open(peer),open(owner)]);
   const code=`RUNEUNCANNY${etched?'ON':'OFF'}${Date.now()}`,file=path.join(server.dir,code+'.json');
   const {state,uid,instance}=await peer.evaluate(uncannyArena,{etched,online:true});
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(peer,code,'Aldric');
   await join(owner,code,'Lyra');
   await passOverwatch(peer);
   await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
   await passOverwatch(owner);
   const offer=await reactionOffer(owner,'H002-010');
   expect(offer).toMatchObject({hero:'Lyra',responderRole:'Lyra',lyraStage:'declare'});
   expect(offer.options).toContainEqual(expect.objectContaining({id:'counter'}));
   await chooseUncannyCounter(owner,{worker:peer,decisions});
   await expect.poll(()=>responses.get(offer.id)).toBe('counter');
   expect(decisions).toHaveLength(1);
   await peer.waitForFunction(()=>runicReactionPackets.some(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.data.toRound===2));
   await expect.poll(()=>peer.evaluate(uncannyResult,uid)).toMatchObject({round:2,held:false,spent:1,instance,attachment:etched?'CR183':null});
   const result=await peer.evaluate(uncannyResult,uid);
   await expect.poll(()=>owner.evaluate(uncannyResult,uid)).toEqual(result);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.tiles['0,0'].enemies[0].hp).toBe(result.hp);
   expect(saved.lyraDiscard.filter(card=>card.uid===uid)).toHaveLength(1);
   if(etched)expect(saved.equippedInstances1061.Lyra.Weapon).toMatchObject({instanceId:instance,attachment:{id:'CR183'}});
   return {result,code,uid};
  };
  const ordinary=await run(false),etched=await run(true);
  expect(ordinary.result.hp).toBeGreaterThan(0);
  expect(ordinary.result.hp).toBeLessThan(35);
  expect(etched.result.hp).toBe(ordinary.result.hp-1);
  await open(peer);await join(peer,etched.code,'Aldric');
  await expect.poll(()=>peer.evaluate(uncannyResult,etched.uid)).toEqual(etched.result);
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});
