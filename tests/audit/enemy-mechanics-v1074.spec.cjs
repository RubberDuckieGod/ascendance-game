const {test,expect}=require('@playwright/test');
const {finishTwinBlades}=require('./legacy-hand-choices.cjs');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

// These are real browser consumers of the v10.59 source contracts. The pure
// Enemy suites record printed-clause coverage; this smaller suite tests integration
// with actual Hero Actions, reactions, room authority, phase jobs, and saves.
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-enemies1074-'));
 const port=await new Promise((resolve,reject)=>{const listener=net.createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const p=listener.address().port;listener.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>output=(output+data).slice(-24000));
 const url='http://127.0.0.1:'+port+'/';
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
 server={dir,url,output:()=>output,close:async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}};
});
test.afterAll(async()=>{await server?.close()});

async function open(page){
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
 await observe(page);
}
async function chooseAttackTarget(page,title,name){
 const chooser=page.getByRole('dialog',{name:title,exact:true});
 await chooser.getByRole('button',{name:new RegExp(`^${name}\\b`)}).click();
}
function uncannyReflexesPicker(page){
 return page.getByRole('dialog',{name:'Uncanny Reflexes',exact:true});
}
async function answerUncannyReflexes(page,option='counter'){
 const labels={counter:'After this Attack, make a basic Attack against the attacker if legal',stealth:'Gain Stealth',decline:'Decline Reaction'};
 await uncannyReflexesPicker(page).getByRole('button',{name:labels[option],exact:true}).click();
}
async function observe(page){
 await page.evaluate(()=>{
  window.enemyAudit1074={attacks:[],activations:[],reactions:[],commands:[],packets:[],sent:[],objectiveTrace:[]};
  const objectiveState=game=>game?.campaign?.currentQuest==='Q030'?{actions:game.lyra?.actions,objectives:Object.fromEntries(Object.entries(game.campaign.c34Quest?.objectives||{}).map(([id,o])=>[id,o.hp]))}:null;
  const traceObjective=(direction,message)=>{const local=objectiveState(g),wire=objectiveState(message.data?.state?.game||message.data?.game);if((local||wire)&&['STATE','GAME_PATCH_3322','TURN_COMMAND','TURN_COMMAND_ACK','TURN_STATE','ROOM_STATE','GAME_PATCH_REJECTED_3322'].includes(message.type))enemyAudit1074.objectiveTrace.push({direction,type:message.type,id:message.data?.id,revision:message.revision,baseRevision:message.data?.baseRevision,op:message.data?.op,delta:message.data?.delta,local,wire})};
  const activate=ascEnemyWorld1074.activationStart;ascEnemyWorld1074.activationStart=function(game,enemy){enemyAudit1074.activations.push({enemy:enemyId322(enemy),uid:enemy.roomEnemyId3301||enemy.enemyUid1074,round:game.round,phase:game.phase});return activate.apply(this,arguments)};
  const reaction=spendExtraReaction;spendExtraReaction=function(hero,card){const before=heroActionCount(hero),out=reaction.apply(this,arguments),body=runtimeHeroState(hero);enemyAudit1074.reactions.push({hero,id:card.id,accepted:!!out,before,after:heroActionCount(hero),inHand:body.hand.some(c=>c.uid===card.uid),inDiscard:body.discard.some(c=>c.uid===card.uid)});return out};
  const receive=mpHandleMessage;mpHandleMessage=function(message){enemyAudit1074.packets.push(message);traceObjective('receive',message);return receive.apply(this,arguments)};
  const send=WebSocket.prototype.send;WebSocket.prototype.send=function(text){try{const message=JSON.parse(text);traceObjective('send',message);if(['ROUND_RESOLVE_RESULT','ENEMY_ACTIVATION_RESULT1074'].includes(message.type)||message.type==='ENEMY_CHOICE_REQUEST1074'&&message.data?.lyraStage==='settle-counter')enemyAudit1074.sent.push(message);if(['COMBAT_COMMAND','HERO_COMMAND'].includes(message.type)||message.type==='MECHANICS_COMMAND'&&message.data?.op==='RELOAD_HEAVY_CROSSBOW_1061')enemyAudit1074.commands.push({message,stack:new Error('actual command dispatch').stack})}catch{}return send.apply(this,arguments)};
  for(const [name,hero]of [['runtimeHeroReactionWindow',null],['lyraDeclaredReactionWindow','Lyra'],['reactionWindow','Aldric']]){
   const original=window[name];if(typeof original!=='function')continue;
   window[name]=function(enemy,target){const location=findE(enemy);enemyAudit1074.attacks.push({enemy:enemyId322(enemy),uid:enemy.roomEnemyId3301||enemy.enemyUid1074,hero:hero||target?.id,key:location?location.x+','+location.y:null,round:g.round,...(name==='runtimeHeroReactionWindow'?{die:Number(arguments[2]),attackValue:Number(arguments[3]),rawDamage:Number(arguments[4])}:{})});
    const gate=enemyAudit1074.pauseKing&&enemyId322(enemy)==='E032'?'kingGate':enemyAudit1074.pauseEnemy===enemyId322(enemy)?'enemyGate':null;
    if(gate&&!enemyAudit1074[gate]){
     const self=this,args=arguments;
     return new Promise((resolve,reject)=>{enemyAudit1074[gate]={paused:true,release:async()=>{try{resolve(await original.apply(self,args))}catch(error){reject(error)}}}});
    }
    return original.apply(this,arguments)};
  }
 });
}
function fixture(options={}){
 const party=options.party||['Mira','Lyra'],actor=options.actor||party[0];
 init(options.quest||'Q003',party);
 const base=g.tiles['0,0'];Object.assign(base,{id:'L003',name:'Enemy rules road',terrain:'Road',enemies:[],visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'None.',ongoing:'None.',reveal:'None.'});
 g.tiles={};
 for(let x=-2;x<=3;x++)g.tiles[x+',0']={...structuredClone(base),name:'Enemy rules road '+x,edges:{W:x>-2,E:x<3}};
 for(const [key,patch]of Object.entries(options.tiles||{}))Object.assign(g.tiles[key]??=structuredClone(base),patch);
 if(options.exploreRevealLocation1061){
  delete g.tiles['1,0'];
  g.pool=[structuredClone(LOCS.find(tile=>tile.id===options.exploreRevealLocation1061))];
 }
 if(options.searchLocation){
  const tile=LOCS.find(location=>location.id===options.searchLocation);
  if(!tile)throw new Error('Expected authored Search Location '+options.searchLocation);
  g.tiles['0,0']={...structuredClone(tile),visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1};
 }
 if(options.rockyPassSearch1061){
  const tile=structuredClone(LOCS.find(row=>row.id==='L009'));
  g.tiles['1,0']={...tile,edges:{W:1,E:1},visited:false,revealed:true,revealResolved:true,enemies:[],searchCount:1};
  g.searchDeck=['SD018',...(options.rockyPassSearch1061==='eligible'?['SD002']:[])].map(id=>({
   ...structuredClone(SEARCH.find(card=>card.id===id)),uid:`rocky-pass-native-${id}`,
  }));
  g.partySearchDiscard1058=[];
 }
 g.round=options.round??3;g.phase='Hero Phase';g.activeHero=actor;g.actions=3;g.hero={x:0,y:0};g.conditions=[];
 if(options.poolCards)g.pool=options.poolCards.map(id=>{
  const tile=LOCS.find(row=>row.id===id);if(!tile)throw Error('Missing authored Location '+id);
  return structuredClone(tile);
 });
 g.asc329={bone:{},totem:{},used:{},turn:{},round:{}};g.heroCreatedPieces3294=[];g.heroCreatedPiecesMigrated3294=true;
 g.campaign.q003={watchtowerRevealed:false,spawned:false,beaconLit:false,emptyRounds:0,resolved:false};
 if(options.questState)Object.assign(g.campaign,structuredClone(options.questState));
 if(options.q030History)ascEnemyWorld1074.state(g).q030=structuredClone(options.q030History);
 if(options.partyQuestItems)g.partyQuestItems=structuredClone(options.partyQuestItems);
 for(const hero of party){
  const body=ascStatusRules33627.body(g,hero),placement=options.heroes?.[hero]||{},point=(placement.key||'0,0').split(',').map(Number);
  // High Health is fixture isolation for repeated boss attacks, not an override
  // of printed Hero stats or an assertion that ordinary Heroes have this Health.
  Object.assign(body,{actions:options.turnActions?.[hero]??3,hp:80,maxHp:80,conditions:[],stealth:false,...placement});delete body.key;
  if(hero==='Aldric')g.hero={x:point[0],y:point[1]};else Object.assign(body,{x:point[0],y:point[1]});
  g.levels[hero]=options.heroLevels?.[hero]??1;g.xp[hero]=options.heroXp?.[hero]??0;
  const startingWeapon=g.equipped[hero]?.Weapon;
  if(options.keepStartingEquipment!==hero){
   g.equipped[hero]={Weapon:options.startingWeapon===hero?startingWeapon:null,Offhand:null,Armor:null,Accessory:[],...options.equipped?.[hero]};
   g.inventory[hero]=[];
  }
  if(options.equippedInstances?.[hero])
   (g.equippedInstances1061??={})[hero]=structuredClone(options.equippedInstances[hero]);
  for(const item of [g.equipped[hero].Weapon,g.equipped[hero].Armor]){
   if(!['EQ011','EQ041','EQ058','EQ073','EQ019','EQ026','EQ034','EQ090','EQ093'].includes(item))continue;
   const stock=g.equipmentDecks.Epic,index=stock.indexOf(item);
   if(index<0)throw Error('Expected the stocked Epic Equipment.');
   stock.splice(index,1);
  }
  for(const item of ['EQ107','EQ108'])if(g.equipped[hero].Accessory.includes(item)){
   const stock=g.equipmentDecks.Epic,index=stock.indexOf(item);
   if(index<0)throw Error('Missing the physical Epic accessory '+item+'.');
   stock.splice(index,1);
  }
  if(g.equipped[hero].Accessory.includes('EQ106')){
   const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ106');
   if(index<0)throw Error('Missing the physical Arcane Lens.');
   stock.splice(index,1);addInventoryItem(hero,'EQ106','equipment',1);
  }
  if(['EQ016','EQ048'].includes(g.equipped[hero].Weapon)){
   const stock=g.equipmentDecks.Rare,index=stock.indexOf(g.equipped[hero].Weapon);
   if(index<0)throw Error('Expected the stocked Rare Weapon '+g.equipped[hero].Weapon);
   stock.splice(index,1);
  }
  const rareArmor=g.equipped[hero].Armor;
  if(['EQ084','EQ088','EQ089','EQ092','EQ096'].includes(rareArmor)){
   const stock=g.equipmentDecks.Rare,index=stock.indexOf(rareArmor);
   if(index<0)throw Error('Missing the physical Rare Armor '+rareArmor);
   stock.splice(index,1);
  }
  for(const item of [g.equipped[hero].Shield,g.equipped[hero].Armor]){
   if(!['EQ077','EQ081','EQ082','EQ137','EQ138'].includes(item))continue;
   const stock=g.equipmentDecks.Common,index=stock.indexOf(item);
   if(index<0)throw Error('Expected the stocked Common Equipment.');
   stock.splice(index,1);
  }
  if(g.equipped[hero].Shield==='EQ080'){
   const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ080');
   if(index<0)throw Error('Expected the stocked Spiked Shield.');
   stock.splice(index,1);
  }
  const weapon=g.equipped[hero].Weapon;
  if(['EQ001','EQ005','EQ015','EQ023','EQ045','EQ053','EQ054','EQ070','EQ072','EQ074','EQ122','EQ030','EQ111','EQ113','EQ114','EQ115','EQ116','EQ120','EQ134'].includes(weapon)||['EQ061','EQ069'].includes(weapon)&&weapon!==startingWeapon){
   const stock=g.equipmentDecks[equipmentById(weapon).rarity],index=stock.indexOf(weapon);
   if(index<0)throw Error('Missing the physical Weapon '+weapon);
   stock.splice(index,1);
  }
  if(options.stockedTempoOwner===hero){
   const stock=g.equipmentDecks.Common,index=stock.indexOf('EQ143');
   if(index<0)throw Error('Missing the physical Common Duelist’s Token.');
   stock.splice(index,1);
   addInventoryItem(hero,'EQ143','equipment',1);
  }
  if(options.bannerOwner===hero){
   const index=g.lootDeck.indexOf('LT142');
   if(index<0)throw Error('Missing the stocked Banner of Unity.');
   g.lootDeck.splice(index,1);
   addInventoryItem(hero,'LT142','loot',1);
  }
  if(options.orbOwner===hero)addInventoryItem(hero,'LT150');
  if(options.emberOwner===hero){
   const index=g.lootDeck.indexOf('LT147');
   if(index<0)throw Error('Missing the physical Dragonfire Ember.');
   g.lootDeck.splice(index,1);
   addInventoryItem(hero,'LT147','loot',1);
  }
  const zones=hero==='Aldric'?[g.heroHand,g.heroDeck,g.heroDiscard]:hero==='Lyra'?[g.lyraHand,g.lyraDeck,g.lyraDiscard]:hero==='Seraphine'?[g.seraphineHand,g.seraphineDeck,g.seraphineDiscard]:[body.hand,body.deck,body.discard];
  const source=zones.flat(),cards=[];
  for(const id of options.cards?.[hero]||[]){
   const card=source.find(row=>(row.id===id||row.name===id)&&!cards.includes(row));
   if(!card)throw Error('Missing printed Hero card copy '+id);
   cards.push(card);
  }
  for(const zone of zones)zone.splice(0);
  zones[0].push(...cards);
  // A real non-Reaction card prevents the production empty-deck repair from
  // replacing the deliberately controlled hand with a random opening hand.
  const deckCards=(options.deckCards?.[hero]||[]).map(id=>{const card=source.find(c=>c.id===id&&!cards.includes(c));if(!card)throw Error('Missing separate printed deck card '+id);return card});
  const control=source.find(card=>card.speed!=='Reaction'&&card.category!=='Reaction'&&!cards.includes(card));
  zones[1].push(...(deckCards.length?deckCards:control?[control]:[]));
  for(const id of options.discardCards?.[hero]||[]){
   const discarded=source.find(card=>card.id===id&&!zones[0].includes(card)&&!zones[1].includes(card));
   if(!discarded)throw Error('Missing printed discarded card '+id);
   zones[2].push(discarded);
  }
 }
 for(const [index,spec]of (options.enemies||[]).entries()){
  const enemy=encounterEnemy320(spec.id);Object.assign(enemy,structuredClone(spec.patch||{}));enemy.enemyUid1074='fixture-'+spec.id+'-'+index;
  g.tiles[spec.key||'0,0'].enemies.push(enemy);
 }
 for(const location of options.boneServants||[]){
  if(!ascBattlefieldSupport1071.place(g,location))throw Error('Expected a legal resting Bone Servant at '+location);
 }
 if(options.firstServantWounded){
  const first=ascBattlefieldSupport1071.pieces(g)[0];
  if(!first)throw Error('Expected a physical Bone Servant to wound');
  ascBattlefieldSupport1071.damage(g,first.id,1);
 }
 if(options.savedBrood){
  const mother=g.tiles[options.savedBrood].enemies.find(enemy=>enemyId322(enemy)==='E023');
  ascEnemyWorld1074.activationStart(g,mother);
  for(const [tileKey,attack] of Object.entries(options.broodAttack||{})){
   const spider=g.tiles[tileKey].enemies.find(enemy=>ascKnightsLongsword1061.legacyEnemy(enemy));
   spider.attack=attack;
  }
 }
 if(options.encounterCard){
  const encounter=structuredClone(ENCS.find(card=>card.id===options.encounterCard));
  if(options.encounterFixedSeverity!==undefined)encounter.fixedSeverity=options.encounterFixedSeverity;
  g.encDeck=[encounter];g.encDiscard=[];
 }
 if(options.caseArea){
  const location=id=>structuredClone(LOCS.find(row=>row.id===id));
  g.tiles={'0,0':{...location('L001'),visited:true,revealed:true,revealResolved:true,enemies:[],edges:{N:true,S:true}}};
  g.pool=['L002','L043'].map(location);
  g.encDeck=['EN001','EN004','EN005','EN008'].map(id=>structuredClone(ENCS.find(row=>row.id===id)));
  g.encDiscard=[];
 }
 if(options.worldrootSymbol){
  const deck=g.equipmentDecks.Common,index=deck.indexOf('EQ142');
  if(index<0)throw new Error('Expected the stocked Pilgrim’s Holy Symbol.');
  deck.splice(index,1);
  g.heroAbilityRuntime3362={round:{'Thorne::Wild Growth':g.round,'Thorne::Verdant Reach':g.round},quest:{},turn:{},buffs:{},counters:{},flags:{}};
 }
 if(options.searchCard){
  g.searchDeck=[structuredClone(SEARCH.find(card=>card.id===options.searchCard))];
  if(options.searchCardUid)g.searchDeck[0].uid=options.searchCardUid;
 }
 if(options.activeEncounterToken){
  g.activeEncounter320={id:'EN001',token:options.activeEncounterToken};
  (g.mechanics33621??={}).encounterSerial=0;
  for(const tile of Object.values(g.tiles))for(const enemy of tile.enemies)
   if(!Object.hasOwn(enemy,'encounterToken'))enemy.encounterToken=options.activeEncounterToken;
 }
 // These optional starting effects use the real sourced rule hook. Dedicated
 // phase tests above/below verify how the Enemy earns them during an Attack.
 for(const effect of options.priorEnemyDamage||[]){const enemy=Object.values(g.tiles).flatMap(t=>t.enemies).find(e=>enemyId322(e)===effect.id);ascEnemyWorld1074.run(g,enemy,'afterDamage',[ascEnemyWorld1074.normalHero(g,effect.hero),effect.amount]);if(effect.sourceDefeated)for(const t of Object.values(g.tiles))t.enemies=t.enemies.filter(e=>e!==enemy)}
 for(const piece of options.enemyPieces||[])ascEnemyWorld1074.apply(g,{type:'piece',...piece});
 g.gold=options.gold??0;g.heroKills3259={};
 if(options.kaelSequenceActions)(g.equippedInstances1061??={}).Kael={Weapon:{id:'EQ054',instanceId:'native-kael-crossbow'}};
 if(options.aldricLeylineDiscount)Object.assign(g,{leylineDiscount32517:true,nextCardDiscount:1});
 lobbyClose();render();
 const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
 if(options.savedGarrukStatus)save.game.heroRuntimeStates.Garruk.conditions=[options.savedGarrukStatus];
 save.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:actor,started:Object.fromEntries(party.map(h=>[h,h===actor||Object.hasOwn(options.turnActions||{},h)])),actions:Object.fromEntries(party.map(h=>[h,options.turnActions?.[h]??(h===actor?3:0)])),startSeqByHero:Object.fromEntries(party.map(h=>[h,h===actor||Object.hasOwn(options.turnActions||{},h)?1:0])),passed:Object.fromEntries(party.map(h=>[h,false])),activationSeq:1,seq:4};
 save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 if(options.kaelSequenceActions)save.game[ascKaelPerfectSequence1061.historyField]={
  activation:ascStatusRules33627.activationToken(save.game,'Kael'),types:options.kaelSequenceActions};
 return {save,party,actor};
}
async function setup(browser,options={},multi=false){
 const contexts=[],pages=[];
 const clients=multi?(options.threeClients?3:2):1;
 for(let i=0;i<clients;i++){const context=await browser.newContext();contexts.push(context);const page=await context.newPage();pages.push(page);await open(page)}
 const code='ENEMY1074'+Date.now()+Math.floor(Math.random()*100000),{save,party,actor}=await pages[0].evaluate(fixture,options);
 if(multi){
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  for(let i=0;i<clients;i++){await pages[i].evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero:party[i]});await pages[i].waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1')}
  await pages[0].waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,actor);
 }else await pages[0].evaluate(hero=>{lobbySetMultiplayerControls('local','LOCALENEMIES1074',hero);g.activeHero=hero;render()},actor);
 return {pages,contexts,code,party,actor,multi,close:async()=>{
  const snapshots=await Promise.allSettled(pages.map(page=>page.evaluate(()=>({round:g?.round,phase:g?.phase,authority:g?.roomAuthority3300,heroes:Object.fromEntries(partyHeroes().map(h=>[h,{...ascStatusRules33627.body(g,h),hand:undefined,deck:undefined,discard:undefined}])),enemies:Object.entries(g?.tiles||{}).flatMap(([key,t])=>(t.enemies||[]).map(enemy=>({key,...enemy}))),rules:g?.enemyRules1074,audit:{attacks:enemyAudit1074.attacks,activations:enemyAudit1074.activations,objectiveTrace:enemyAudit1074.objectiveTrace,messages:enemyAudit1074.packets.map(m=>({type:m.type,id:m.data?.id,op:m.data?.op,error:m.data?.error,reason:m.data?.reason,token:m.data?.token,duplicate:m.data?.duplicate,changedFields:m.data?.changedFields})),packets:enemyAudit1074.packets.slice(-8)},log:document.querySelector('#log')?.innerText.slice(-6000)}))));
  await test.info().attach('browser-consumer-final-state',{body:JSON.stringify(snapshots,null,2),contentType:'application/json'});
  const commands=await Promise.allSettled(pages.map(page=>page.evaluate(()=>enemyAudit1074.commands)));await test.info().attach('actual-gameplay-commands',{body:JSON.stringify(commands,null,2),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }};
}
async function claim(room,hero){
 const page=room.pages[room.multi?room.party.indexOf(hero):0];
 if(room.multi){await page.evaluate(()=>ascRoomTurn33618.claim());await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero)}
 else await page.evaluate(hero=>{g.activeHero=hero;render()},hero);
 return page;
}

for(const multi of [false,true]){
 const mode=multi?'room':'solo';
 test(`EQ026 ${mode} native Judgment applies to a paid Hero card and preserves ordinary Armor below 3`,async({browser})=>{
  const room=await setup(browser,{party:multi?['Aldric','Lyra']:['Aldric'],actor:'Aldric',equipped:{Aldric:{Weapon:'EQ026'}},
   cards:{Aldric:['H001-003']},enemies:[
    {id:'E037',patch:{hp:24,max:24}},{id:'E059',patch:{hp:24,max:24}},
   ]},multi);
  const [owner]=room.pages;
  const read=page=>page.evaluate(()=>({actions:g.actions,base:aldricBaseAttackValue(),weapon:g.equipped.Aldric.Weapon,
   held:g.heroHand.find(card=>card.id==='H001-003')?.uid??null,discard:g.heroDiscard.map(card=>card.uid),
   health:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[enemyId322(en),en.hp]))}));
  try{
   const before=await read(owner);
   expect(before).toMatchObject({actions:3,weapon:'EQ026',held:expect.any(String),health:{E037:24,E059:24}});
   await owner.locator('#attack').click();
   await chooseAttackTarget(owner,'Choose attack target','Cult Enforcer');
   const basic={actions:2,health:{E037:24-(before.base-2),E059:24}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(basic);
   await owner.locator('#hand').getByRole('button',{name:/^Defensive Slash/}).click();
   await chooseAttackTarget(owner,'Defensive Slash: Choose an Enemy','Ashen Compact Shieldbearer');
   const expected={...basic,actions:1,health:{...basic.health,E059:24-before.base},held:null,discard:[before.held]};
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
   await reload(room,multi?1:0,{claimTurn:false});
   await expect.poll(()=>read(room.pages[multi?1:0])).toMatchObject(expected);
  }finally{await room.close()}
 });

 test(`EQ026 ${mode} native Protector’s Oath follows the actual Cut Dead Weight Exhausted choice`,async({browser})=>{
  const room=await setup(browser,{quest:'Q071',round:1,party:['Aldric','Lyra'],actor:'Aldric',equipped:{Aldric:{Weapon:'EQ026'}},
   heroes:{Aldric:{conditions:['Slowed']}},cards:{Aldric:['H001-001']},
   tiles:{'0,0':{id:'L228',name:'Fallen Sun Road',terrain:'Ruins',revealed:true}}},multi);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(()=>({holder:heroArmorValue('Aldric'),ally:heroArmorValue('Lyra'),
   actions:g.actions,weapon:g.equipped.Aldric.Weapon,condition:g.conditions.map(ascStatusRules33627.name),
   hand:g.heroHand.map(({id,uid})=>({id,uid})),discard:g.heroDiscard.map(({id,uid})=>({id,uid}))}));
  try{
   const arrival=owner.locator('#firstVisitDialog1061');
   await expect(arrival.getByRole('heading',{name:'Cut Dead Weight',exact:true})).toBeVisible();
   const before=await read(owner);
   expect(before).toMatchObject({weapon:'EQ026',condition:['Slowed'],discard:[]});
   const held=before.hand.find(card=>card.id==='H001-001');
   expect(held).toMatchObject({id:'H001-001',uid:expect.any(String)});
   await arrival.getByRole('button',{name:/^Aldric — /}).click();
   await arrival.getByRole('button',{name:'Shield Bash',exact:true}).first().click();
   await arrival.getByRole('button',{name:'Confirm selection',exact:true}).click();
   await expect(arrival).toBeHidden();
   const after={...before,ally:before.ally-1,condition:['Exhausted'],
    hand:before.hand.filter(card=>card.uid!==held.uid),discard:[held]};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
   await reload(room,peer?1:0,{claimTurn:false});
   await expect.poll(()=>read(peer||owner)).toEqual(after);
  }finally{await room.close()}
 });
}

async function finishRound(room){
 const next=await room.pages[0].evaluate(()=>g.round+1);
 if(room.multi){const current=await room.pages[0].evaluate(()=>ascRoomTurn33618.state()?.turnHero),order=[...(current?[current]:[]),...room.party.filter(hero=>hero!==current)];for(const hero of order){if(await room.pages[0].evaluate(hero=>ascRoomTurn33618.state()?.passed?.[hero]===true,hero))continue;const page=await claim(room,hero);await page.evaluate(()=>ascRoomTurn33618.end())}}
 else await room.pages[0].evaluate(()=>endTurn());
 for(const page of room.pages)await page.waitForFunction(round=>g.round===round&&g.phase==='Hero Phase',next,{timeout:20000});
 if(room.multi)await expect.poll(async()=>{
  const replies=await Promise.all(room.pages.map(page=>page.evaluate(round=>enemyAudit1074.packets.some(message=>
   message.type==='ROUND_RESOLVE_ACK'&&message.data?.toRound===round),next)));
  return replies.some(Boolean);
 }).toBe(true);
 return next;
}
async function canonical(page){
 const at=await page.evaluate(()=>{const at=enemyAudit1074.packets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>enemyAudit1074.packets.slice(at).some(message=>message.type==='ROOM_STATE'),at);
 return page.evaluate(at=>enemyAudit1074.packets.slice(at).find(message=>message.type==='ROOM_STATE').data.game,at);
}

for(const multi of [false,true])for(const eligible of [true,false])test(`L009 Rocky Pass First Visit ${eligible?'automatically opens its physical free Search':'awards 10 Gold when no Search is eligible'} in ${multi?'a saved room':'solo'}`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:multi?['Garruk','Aldric']:['Garruk'],actor:'Garruk',round:1,
  rockyPassSearch1061:eligible?'eligible':'none',encounterCard:'EN030',encounterFixedSeverity:1,
 },multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({gold:g.gold,actions:heroActionCount('Garruk'),position:heroPos('Garruk'),
  uses:g.tiles['1,0'].searchCount,deck:g.searchDeck.map(card=>card.uid),
  discards:(g.partySearchDiscard1058||[]).map(card=>card.uid),
  reward:(g.firstVisitCaches1061?.entries||g.firstVisitCacheSolo1061?.entries)?.L009?.reward??null,
 }));
 try{
  const before=await read(owner);
  await owner.locator('#board .tile[data-key="1,0"] .tname').click();
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN030'&&pEnc.source==='First Visit');
  await owner.locator('#resolveEnc').click();
  const pending={source:'Rocky Pass — Loose Stones',free:true,consumeSearch:false,uid:'rocky-pass-native-SD002'};
  const currentSearch=page=>page.evaluate(()=>pSearch&&({source:pSearch.source,free:pSearch.free,
   consumeSearch:pSearch.consumeSearch,uid:pSearch.card.uid}));
  if(eligible){
   await expect.poll(()=>currentSearch(owner)).toEqual(pending);
   await expect(owner.locator('#cancelSearch')).toBeHidden();
   await reload(room,0,{claimTurn:false});
   await expect.poll(()=>currentSearch(owner)).toEqual(pending);
   expect(await read(owner)).toMatchObject({gold:before.gold,actions:before.actions-1,uses:1,deck:[]});
   await expect(owner.locator('#firstVisitDialog1061')).toBeHidden();
   await owner.locator('#resolveSearch').click();
  }else{
   await expect.poll(()=>read(owner)).toMatchObject({gold:before.gold+10,actions:before.actions-1,uses:1});
   expect(await currentSearch(owner)).toBeNull();
   await reload(room,0,{claimTurn:false});
  }
  const result={gold:before.gold+(eligible?15:10),actions:before.actions-1,position:{x:1,y:0},uses:1,
   deck:['rocky-pass-native-SD018'],discards:eligible?['rocky-pass-native-SD002']:[]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(result);
  if(peer&&eligible)await expect(owner.locator('#firstVisitDialog1061').getByRole('heading',{name:'Brace Between the Rocks',exact:true})).toBeVisible();
  if(peer)expect((await canonical(peer)).firstVisitCaches1061.entries.L009.stage).toBe('resolved');
  await info.attach('l009-first-visit-search',{body:JSON.stringify({before,after:await read(owner)}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`L001 Fresh Tracks selects the named Enemy and reduces only its same-Round movement in ${multi?'a saved room':'solo'}`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:multi?['Aldric','Lyra']:['Aldric'],actor:'Aldric',
  round:1,exploreRevealLocation1061:'L001',heroes:{Lyra:{key:'-2,0',stealth:true,vanishUntargetable:true}},
  tiles:{'0,0':{edges:{E:1}},'2,0':{edges:{W:1}},'1,1':{id:'L004',name:'Southern Road',edges:{N:1}}},
  enemies:[{id:'E001',key:'2,0',patch:{move:1,range:0}},{id:'E003',key:'1,1',patch:{move:0,range:0}}],
 },multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const tile=g.tiles['1,0'];
  return {round:g.round,actions:heroActionCount('Aldric'),site:tile?{id:tile.id,resolved:tile.revealResolved,
   receipt:tile.firstReveal33627??null}:null,
   foes:Object.fromEntries(ascEnemyWorld1074.all(g).map(row=>[enemyId322(row.en),{key:row.key,
    penalty:row.en.locationMovePenalty??0,round:row.en.locationMovePenaltyRound??null}]))};
 });
 const modal=owner.getByRole('dialog',{name:'Fresh Tracks',exact:true});
 const nativePrompts=[];
 owner.on('dialog',dialog=>{if(dialog.message().includes('Fresh Tracks'))nativePrompts.push(dialog.message());});
 try{
  const before=await read(owner);
  await owner.locator('#explore').click();
  await owner.locator('#placements').getByRole('button',{name:'Place E · rotate 90°',exact:true}).click();
  await expect(modal).toBeVisible();
  await expect(modal.getByRole('button')).toHaveCount(2);
  await expect(modal.getByRole('button',{name:'Goblin Raider',exact:true})).toBeVisible();
  await expect(modal.getByRole('button',{name:'Goblin Spearman',exact:true})).toBeVisible();
  await owner.keyboard.press('Escape');
  await expect(modal).toBeVisible();
  const pending={...before,actions:before.actions-1,site:{id:'L001',resolved:false,receipt:null}};
  await expect.poll(()=>read(owner)).toEqual(pending);
  if(peer){
   await expect(peer.getByRole('dialog',{name:'Fresh Tracks',exact:true})).toHaveCount(0);
   await expect.poll(async()=>(await canonical(peer)).tiles['1,0'].revealResolved).toBe(false);
  }
  await reload(room,0,{claimTurn:false});
  await expect(modal).toBeVisible();
  await modal.getByRole('button',{name:'Goblin Raider',exact:true}).click();
  const settled={...pending,site:{id:'L001',resolved:true,receipt:{location:'L001',hero:'Aldric',round:1}},
   foes:{...before.foes,E001:{...before.foes.E001,penalty:1,round:1}}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  await finishRound(room);
  const slowed=await read(owner);
  expect(slowed.foes.E001.key).toBe('2,0');
  expect(slowed.round).toBe(2);
  await finishRound(room);
  const next=await read(owner);
  expect(next.foes.E001.key).toBe('1,0');
  expect(next.round).toBe(3);
  expect(nativePrompts).toEqual([]);
  if(peer)await expect.poll(()=>read(peer)).toEqual(next);
  await info.attach('l001-fresh-tracks-reveal',{body:JSON.stringify({before,pending,settled,slowed,next}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])for(const stop of [false,true])test(`L009 Loose Stones ${stop?'ends the owner’s movement only for that turn':'deals one Damage to the revealing Hero'} in ${multi?'a saved room':'solo'}`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:multi?['Garruk','Aldric']:['Garruk'],actor:'Garruk',round:1,
  exploreRevealLocation1061:'L009',heroes:{Garruk:{hp:9,maxHp:9},Aldric:{key:'-2,0'}},
  tiles:{'0,0':{name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],edges:{E:1}},
   '2,0':{edges:{W:1}}},
 },multi);
 const [owner,peer]=room.pages,modal=owner.getByRole('dialog',{name:'Loose Stones',exact:true});
 const site=owner.locator('#board .tile[data-key="1,0"] .tname');
 const snapshot=page=>page.evaluate(()=>{
  const tile=g.tiles['1,0'];
  return {round:g.round,hp:heroCurrentHp('Garruk'),actions:heroActionCount('Garruk'),position:heroPos('Garruk'),
   stopped:ascEnemyWorld1074.movementEnded(g,'Garruk'),alt:ascEnemyWorld1074.movementEnded(g,'Aldric'),
   site:tile?{resolved:tile.revealResolved,receipt:tile.firstReveal33627??null,searches:tile.searchCount||0}:null};
 });
 const prompts=[];owner.on('dialog',dialog=>{if(dialog.message().includes('Loose Stones'))prompts.push(dialog.message());});
 try{
  const before=await snapshot(owner);
  await expect.poll(()=>owner.evaluate(()=>legal(g.pool.find(tile=>tile.id==='L009')).some(option=>option.dir==='E'&&option.r===1))).toBe(true);
  await owner.locator('#explore').click();
  await owner.locator('#placements').getByRole('button',{name:'Place E · rotate 90°',exact:true}).click();
  await expect(modal).toBeVisible();
  await expect(modal.getByRole('button')).toHaveCount(2);
  await owner.keyboard.press('Escape');
  await expect(modal).toBeVisible();
  const waiting={...before,actions:before.actions-1,site:{resolved:false,receipt:null,searches:0}};
  await expect.poll(()=>snapshot(owner)).toEqual(waiting);
  if(peer)await expect(peer.getByRole('dialog',{name:'Loose Stones',exact:true})).toHaveCount(0);
  await reload(room,0,{claimTurn:false});
  await modal.getByRole('button',{name:stop?'End movement for this turn':'Suffer 1 Damage',exact:true}).click();
  const settled={...waiting,hp:before.hp-Number(!stop),stopped:stop,
   site:{resolved:true,receipt:{location:'L009',hero:'Garruk',round:1},searches:0}};
  for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(settled);
  if(stop){
   await site.click();
   await expect.poll(()=>owner.evaluate(()=>g.adventureLog.some(line=>typeof line==='string'&&/Movement has ended/.test(line)))).toBe(true);
   expect(await snapshot(owner)).toEqual(settled);
   await finishRound(room);
   await expect.poll(()=>snapshot(owner)).toMatchObject({round:2,stopped:false,position:before.position});
   if(peer){
    await claim(room,'Garruk');
    await expect.poll(()=>owner.evaluate(()=>({turn:ascRoomTurn33618.state()?.turnHero,actions:heroActionCount('Garruk')})))
     .toMatchObject({turn:'Garruk',actions:3});
   }
  }
  await site.click();
  await expect.poll(()=>snapshot(owner)).toMatchObject({position:{x:1,y:0},hp:settled.hp,stopped:false});
  expect(prompts).toEqual([]);
  await info.attach('l009-loose-stones-reveal',{body:JSON.stringify({before,waiting,settled,moved:await snapshot(owner)}),contentType:'application/json'});
 }finally{await room.close();}
});

async function reload(room,index=0,{claimTurn=true}={}){
 const page=room.pages[index];
 if(!room.multi){await page.evaluate(()=>{applySerializedGameState(serializableGameState());render()});return}
 const hero=room.party[index],resume=await page.evaluate(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascPhaseSync33625?.ready());await observe(page);
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);if(!mpConnected())mpConnect()},{code:room.code,hero:room.party[index]});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
 await canonical(page);
 if(resume&&claimTurn)await claim(room,hero);
}

for(const multi of [false,true])test(`H005-012 ${multi?'hosted':'solo'} native Eagle Eye orders the named Exploration Locations`,async({browser})=>{
 const room=await setup(browser,{party:['Rowan','Aldric'],actor:'Rowan',cards:{Rowan:['H005-012','H005-012']},
  poolCards:['L004','L005','L006','L007']},multi);
 const [owner,peer=owner]=room.pages,dialogs=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()})}
 const state=page=>page.evaluate(()=>({
  actions:heroActionCount('Rowan'),pool:g.pool.map(tile=>tile.id),search:g.searchDeck.map(row=>row.id),
  hand:runtimeHeroState('Rowan').hand.map(card=>card.uid),discard:runtimeHeroState('Rowan').discard.map(card=>card.uid),
  waiting:!!ascHealingSummonsRules33627.currentEagleEye1061(g),
 }));
 try{
  const before=await state(owner);
  expect(before.pool.slice(0,4)).toEqual(['L004','L005','L006','L007']);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Eagle Eye/}).first().click();
  const top=owner.getByRole('dialog',{name:'Eagle Eye: Choose the top Location',exact:true});
  await expect(top.getByRole('button',{name:'Goblin Lookout · L006',exact:true})).toBeVisible();
  await expect(top.getByRole('button',{name:/Abandoned Campsite/})).toHaveCount(0);
  const open={...before,actions:before.actions-1,hand:before.hand.slice(1),discard:[...before.discard,before.hand[0]],waiting:true};
  await expect.poll(()=>state(owner)).toEqual(open);
  if(multi){
   await expect.poll(()=>state(peer)).toEqual(open);
   await expect(peer.getByRole('button',{name:'Order Eagle Eye cards',exact:true})).toBeHidden();
  }
  await top.getByRole('button',{name:'Choose later',exact:true}).click();
  await reload(room,0,{claimTurn:false});
  await owner.getByRole('button',{name:'Order Eagle Eye cards',exact:true}).click();
  await top.getByRole('button',{name:'Goblin Lookout · L006',exact:true}).click();
  await owner.getByRole('dialog',{name:'Eagle Eye: Choose the next Location',exact:true})
   .getByRole('button',{name:'River Crossing · L004',exact:true}).click();
  const finished={...open,pool:['L006','L004','L005',...before.pool.slice(3)],waiting:false};
  for(const page of room.pages)await expect.poll(()=>state(page)).toEqual(finished);
  expect(dialogs).toEqual([]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const discard of [false,true]){
 test(`H007-011 Animal Speech ${discard?'discards one named Exploration Location':'keeps both named Exploration Locations'} in ${multi?'a room':'solo'}`,async({browser},info)=>{
  const room=await setup(browser,{party:multi?['Thorne','Aldric']:['Thorne'],turnActions:{Thorne:2},
   cards:{Thorne:['H007-011']},poolCards:['L004','L005','L006','L007'],searchCard:'SD001'},multi);
  const [owner,peer]=room.pages,prompts=[];
  const record=page=>{
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  };
  room.pages.forEach(record);
  const view=state=>({actions:state.heroRuntimeStates.Thorne.actions,hand:state.heroRuntimeStates.Thorne.hand.map(card=>card.uid),
   played:state.heroRuntimeStates.Thorne.discard.map(card=>card.uid),pool:state.pool.map(tile=>tile.id),
   discarded:(state.explorationDiscard3304||[]).map(tile=>tile.id),search:state.searchDeck.map(card=>card.id),
   tiles:Object.keys(state.tiles)});
  const read=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),view.toString());
  const choose=owner.getByRole('dialog',{name:'Animal Speech: Choose what to keep',exact:true});
  try{
   const before=await read(owner);
   expect(before).toMatchObject({actions:2,search:['SD001']});
   expect(before.pool.slice(0,4)).toEqual(['L004','L005','L006','L007']);
   const [played]=before.hand;
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Animal Speech/}).click();
   await expect(choose.getByRole('button',{name:'Discard River Crossing · L004',exact:true})).toBeVisible();
   await expect(choose.getByRole('button',{name:'Discard Ancient Ruins · L005',exact:true})).toBeVisible();
   await expect(choose.getByRole('button',{name:/Goblin Lookout|Hidden Cache/})).toHaveCount(0);
   const paid={...before,actions:1,hand:before.hand.slice(1)};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
   if(peer){
    await expect(peer.getByRole('dialog',{name:/Animal Speech/})).toHaveCount(0);
    expect((await canonical(peer)).animalSpeechOffer1061?.animalSpeechPrivate1061).toBeUndefined();
   }
   await choose.getByRole('button',{name:'Choose later',exact:true}).click();
   if(multi)await reload(room,0,{claimTurn:false});
   else{
    const saved=await owner.evaluate(()=>buildSaveFile('Animal Speech pending inspection'));
    await open(owner);
    await owner.evaluate(payload=>{lobbySetMultiplayerControls('local','ANIMAL-SPEECH-RELOAD','Thorne');lobbyClose();applyLoadedSave(payload)},saved);
   }
   record(owner);
   await owner.getByRole('button',{name:'Finish Animal Speech',exact:true}).click();
   await choose.getByRole('button',{name:discard?'Discard River Crossing · L004':'Keep the inspected cards in order',exact:true}).click();
   const settled={...paid,played:[...before.played,played]};
   const expected=discard?{...settled,pool:paid.pool.slice(1),discarded:[...paid.discarded,'L004']}:settled;
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
   if(multi){
    expect(view(await canonical(owner))).toEqual(expected);
    expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
   }
   expect(prompts).toEqual([]);
   await info.attach('animal-speech-physical-cards',{body:JSON.stringify({before,paid,expected}),contentType:'application/json'});
  }finally{await room.close()}
 });
}

for(const multi of [false,true])test(`H005-012 ${multi?'hosted':'solo'} native Maestro waits for the Eagle Eye order`,async({browser})=>{
 const room=await setup(browser,{party:['Rowan','Cassian'],actor:'Rowan',cards:{Rowan:['H005-012'],Cassian:[]},
  deckCards:{Cassian:['H008-001','H008-002']},heroLevels:{Cassian:5},heroXp:{Cassian:1400},
  heroes:{Rowan:{conditions:['Inspired']}},poolCards:['L004','L005','L006','L007']},multi);
 const [owner,cassian=owner]=room.pages,dialogs=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(()=>({
  deck:runtimeHeroState('Cassian').deck.map(card=>card.uid),hand:runtimeHeroState('Cassian').hand.map(card=>card.uid),
  actions:heroActionCount('Cassian'),inspired:ascStatusRules33627.has(runtimeHeroState('Rowan'),'Inspired'),
 }));
 try{
  const before=await read(owner);
  expect(before.inspired).toBe(true);expect(before.deck).toHaveLength(2);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Eagle Eye/}).click();
  const maestro=cassian.getByRole('dialog',{name:'Maestro: Cassian may draw 1 card',exact:true});
  const answer=cassian.getByRole('button',{name:'Answer Cassian’s Maestro',exact:true});
  await expect(maestro).toBeHidden();await expect(answer).toBeHidden();
  await owner.getByRole('dialog',{name:'Eagle Eye: Choose the top Location',exact:true})
   .getByRole('button',{name:'Goblin Lookout · L006',exact:true}).click();
  await owner.getByRole('dialog',{name:'Eagle Eye: Choose the next Location',exact:true})
   .getByRole('button',{name:'River Crossing · L004',exact:true}).click();
  if(multi){
   await expect(owner.getByText('Maestro: waiting for Cassian’s draw choice.',{exact:true})).toBeVisible();
   await answer.click();
  }
  await expect(maestro.getByRole('button',{name:'Draw 1 card',exact:true})).toBeVisible();
  expect(await read(cassian)).toEqual(before);
  await maestro.getByRole('button',{name:'Draw 1 card',exact:true}).click();
  const after={...before,deck:before.deck.slice(1),hand:[...before.hand,before.deck[0]]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  expect(dialogs).toEqual([]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const site of ['ordinary','ward','printed'])test(
 `H004-012 ${multi?'hosted':'solo'} native Arcane Intellect ${site==='ordinary'?'persists the ally’s physical discard':site==='ward'?'waives the ally discard at an active Arcane Ward':'requires the ally’s discard at unmarked Scholar’s Row'}`,
 async({browser},info)=>{
  const paidWard=site==='ward',printed=site==='printed',arcane=paidWard;
  const location=printed?{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane'],keywords:['Arcane','Investigation']}:
   {id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],keywords:['Open Ground']};
  const room=await setup(browser,{party:['Vaelis','Mira','Lyra'],actor:'Vaelis',
   cards:{Vaelis:paidWard?['H004-019','H004-012']:['H004-012'],Mira:['H010-001']},
   deckCards:{Mira:['H010-003','H010-004']},heroes:{Lyra:{key:'1,0'}},tiles:{'0,0':location}},multi);
  const [owner,peer=owner]=room.pages,dialogs=[];
  for(const page of room.pages){
   page.removeAllListeners('dialog');page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  }
  const read=(page=owner)=>page.evaluate(()=>({
   actions:heroActionCount('Vaelis'),intellect:runtimeHeroState('Vaelis').hand.find(card=>card.id==='H004-012')?.uid??null,
   paid:runtimeHeroState('Vaelis').discard.map(card=>card.uid),
   hand:runtimeHeroState('Mira').hand.map(({id,uid})=>({id,uid})),
   deck:runtimeHeroState('Mira').deck.map(({id,uid})=>({id,uid})),
   discard:runtimeHeroState('Mira').discard.map(({id,uid})=>({id,uid})),
   pending:ascHealingSummonsRules33627.currentArcaneIntellect1061(g)?.recipient??null,
  }));
  try{
   expect(await owner.evaluate(()=>ascEnemyWorld1074.arcaneLocation(g,'0,0'))).toBe(false);
   if(paidWard){
    const ward=await owner.evaluate(()=>runtimeHeroState('Vaelis').hand.find(card=>card.id==='H004-019').uid);
    await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Ward · 2',exact:true}).click();
    await selectWardTile(owner);
    await expect.poll(read).toMatchObject({actions:1,paid:[ward]});
   }
   const before=await read();
   expect(before).toMatchObject({actions:paidWard?1:3,intellect:expect.any(String),deck:[{id:'H010-003'},{id:'H010-004'}],pending:null});
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Intellect/}).click();
   const targets=owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true});
   await expect(targets.getByRole('button',{name:/Vaelis/})).toBeVisible();
   await expect(targets.getByRole('button',{name:/Lyra/})).toHaveCount(0);
   await targets.getByRole('button',{name:/Mira/}).click();
   const expected={...before,actions:before.actions-1,intellect:null,paid:[...before.paid,before.intellect],hand:[...before.hand,...before.deck],
    deck:[],pending:arcane?null:'Mira'};
   await expect.poll(read).toEqual(expected);
   if(multi)await expect.poll(()=>read(peer)).toEqual(expected);
   const discard=peer.getByRole('dialog',{name:/Arcane Intellect: choose a card for .*Mira.* to discard/});
   const resume=peer.getByRole('button',{name:/Arcane Intellect — discard for .*Mira/});
   const attach=async()=>info.attach('arcane-intellect-location-evidence',{contentType:'application/json',
    body:JSON.stringify({multi,paidWard,location:location.id,before,after:await read(peer)})});
   if(arcane){await expect(discard).toBeHidden();await expect(resume).toBeHidden();expect(dialogs).toEqual([]);await attach();return}
   if(multi){
    await expect(owner.getByText(/Arcane Intellect: waiting for Mira/)).toBeVisible();
    await expect(owner.getByRole('button',{name:/Arcane Intellect — discard for .*Mira/})).toBeHidden();
    await resume.click();
   }
   await discard.getByRole('button',{name:'Choose later',exact:true}).click();
   await reload(room,multi?1:0,{claimTurn:false});
   expect(await read(peer)).toEqual(expected);
   await resume.click();
   await discard.getByRole('button',{name:'Shock Cartridge',exact:true}).click();
   const settled={...expected,hand:expected.hand.filter(card=>card.id!=='H010-003'),discard:[before.deck[0]],pending:null};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
   expect(dialogs).toEqual([]);
   await attach();
  }finally{await room.close()}
 });

test('H004-012 solo legacy Ward save restores a scoped mark before waiving the discard',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',cards:{Vaelis:['H004-012'],Mira:['H010-001']},
  deckCards:{Mira:['H010-003','H010-004']}},false);
 const [owner]=room.pages;
 try{
  const legacy=await owner.evaluate(()=>{
   const legacy={locationKey:'0,0',triggers:1,roundTriggered:g.round};
   g.arcaneWard3259=legacy;
   g.tiles['0,0'].arcaneWard32527=legacy;
   return legacy;
  });
  await reload(room);
  const restored=await owner.evaluate(()=>ascArcaneWard1061.active(g));
  expect(restored).toMatchObject({...legacy,id:'legacy:0,0',owner:'Vaelis'});
  expect(await owner.evaluate(()=>ascEnemyWorld1074.arcaneLocation(g,'0,0'))).toBe(true);
  const before=await owner.evaluate(()=>runtimeHeroState('Mira').hand.length);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Intellect/}).click();
  await owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true}).getByRole('button',{name:/Mira/}).click();
  await expect.poll(()=>owner.evaluate(()=>runtimeHeroState('Mira').hand.length)).toBe(before+2);
  expect(await owner.evaluate(()=>ascHealingSummonsRules33627.currentArcaneIntellect1061(g))).toBeNull();
  await info.attach('arcane-intellect-legacy-ward-save',{contentType:'application/json',body:JSON.stringify({legacy,restored,waived:true})});
 }finally{await room.close()}
});

test('H004-012 hosted native Time Stop grants a named Arcane Intellect with no Actions left',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',turnActions:{Vaelis:2},
  cards:{Vaelis:['H004-020','H004-012'],Mira:['H010-001']},deckCards:{Mira:['H010-003','H010-004']},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],keywords:['Open Ground']}}},true);
 const [owner,peer]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(()=>({actions:heroActionCount('Vaelis'),
  held:runtimeHeroState('Vaelis').hand.map(card=>card.uid),paid:runtimeHeroState('Vaelis').discard.map(card=>card.uid),
  mira:runtimeHeroState('Mira').hand.map(card=>card.uid),deck:runtimeHeroState('Mira').deck.map(card=>card.uid),
  discarded:runtimeHeroState('Mira').discard.map(card=>card.uid),
  timeStop:g.runicTimeStopOffer1061?.id??null,discard:ascHealingSummonsRules33627.currentArcaneIntellect1061(g)?.recipient??null}));
 try{
  const before=await read(peer),[timeStop,intellect]=before.held;
  expect(before).toMatchObject({actions:2,held:[expect.any(String),expect.any(String)],deck:[expect.any(String),expect.any(String)]});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Time Stop/}).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:0,held:[intellect],paid:[timeStop],timeStop:expect.any(String)});
  const stopped=await read(peer);
  const offeredCard=owner.locator('#runicTimeStopOffer1061 [data-time-stop-card="H004-012"]');
  const chooser=owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true});
  await offeredCard.click();
  await chooser.getByRole('button',{name:'Keep card',exact:true}).click();
  expect(await read(peer)).toEqual(stopped);
  await offeredCard.click();
  await chooser.getByRole('button',{name:/Mira/}).click();
  const awaiting={...stopped,held:[],paid:[timeStop,intellect],mira:[...before.mira,...before.deck],
   deck:[],timeStop:null,discard:'Mira'};
  await expect.poll(()=>read(peer)).toEqual(awaiting);
  await expect(owner.getByText(/Arcane Intellect: waiting for Mira/)).toBeVisible();
  await expect(owner.locator('#arcaneIntellectDiscard1061')).toHaveCount(0);
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(peer)).toEqual(awaiting);
  await peer.locator('#arcaneIntellectDiscard1061').click();
  const discard=peer.getByRole('dialog',{name:/Arcane Intellect: choose a card for .*Mira.* to discard/});
  await discard.getByRole('button',{name:'Shock Cartridge',exact:true}).click();
  const settled={...awaiting,mira:[...before.mira,before.deck[1]],discarded:[before.deck[0]],discard:null};
  await expect.poll(()=>read(peer)).toEqual(settled);
  expect(native).toEqual([]);
  await info.attach('time-stop-arcane-intellect',{body:JSON.stringify({before,stopped,awaiting,settled}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const [weapon,record] of [['EQ061','runicApprenticeCasts1061'],['EQ074','runicWandCasts1061']])test(
 `H004-012 hosted native ${weapon} prices the first Encounter Arcane Intellect at 0`,async({browser},info)=>{
 const token='first-arcane-intellect-'+weapon;
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',turnActions:{Vaelis:1},
  equipped:{Vaelis:{Weapon:weapon}},cards:{Vaelis:['H004-012','H004-012'],Mira:['H010-001']},
  deckCards:{Mira:['H010-003','H010-004','H010-005','H010-006']},activeEncounterToken:token,
  enemies:[{id:'E001',key:'1,0'}],tiles:{'0,0':{id:'L068',name:'Scholar’s Row',terrain:'Urban',
   traits:['Urban','Academic','Arcane'],keywords:['Arcane','Investigation'],arcaneUntilRound:3}}},true);
 const [owner,peer]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(field=>({actions:heroActionCount('Vaelis'),
  held:runtimeHeroState('Vaelis').hand.map(card=>card.uid),paid:runtimeHeroState('Vaelis').discard.map(card=>card.uid),
  mira:runtimeHeroState('Mira').hand.map(card=>card.uid),deck:runtimeHeroState('Mira').deck.map(card=>card.uid),
  pending:ascHealingSummonsRules33627.currentArcaneIntellect1061(g)?.recipient??null,
  discount:g.enemyRules1074?.[field]?.Vaelis??null}),record);
 try{
  const cast=async()=>{
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Intellect/}).first().click();
   await owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true}).getByRole('button',{name:/Mira/}).click();
  };
  const before=await read(peer),[first,second]=before.held;
  expect(before).toMatchObject({actions:1,held:[expect.any(String),expect.any(String)],discount:null});
  await cast();
  const discounted={...before,held:[second],paid:[first],mira:[...before.mira,...before.deck.slice(0,2)],deck:before.deck.slice(2),
   discount:{cardId:'H004-012',cardUid:first,encounter:token,attack:false}};
  await expect.poll(()=>read(peer)).toEqual(discounted);
  await cast();
  const paid={...discounted,actions:0,held:[],paid:[first,second],mira:[...before.mira,...before.deck],deck:[]};
  await expect.poll(()=>read(peer)).toEqual(paid);
  expect(native).toEqual([]);
  await info.attach('arcane-intellect-encounter-discount',{body:JSON.stringify({weapon,before,discounted,paid}),contentType:'application/json'});
 }finally{await room.close()}
});

test('H004-012 hosted native Parallel Casting grants one discounted Arcane Intellect and keeps the ally’s discard',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',turnActions:{Vaelis:3},
  heroLevels:{Vaelis:14},heroXp:{Vaelis:10400},equipped:{Vaelis:{Weapon:'EQ069'}},
  cards:{Vaelis:['H004-020','H004-012','H004-012'],Mira:['H010-001']},
  deckCards:{Mira:['H010-003','H010-004','H010-005','H010-006']},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],keywords:['Open Ground']}}},true);
 const [owner,peer]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(()=>({
  level:g.levels.Vaelis,round:g.round,actions:heroActionCount('Vaelis'),
  held:runtimeHeroState('Vaelis').hand.map(({id,uid})=>({id,uid})),
  paid:runtimeHeroState('Vaelis').discard.map(({id,uid})=>({id,uid})),
  intact:runtimeHeroState('Mira').hand.map(card=>card.uid),deck:runtimeHeroState('Mira').deck.map(card=>card.uid),
  discarded:runtimeHeroState('Mira').discard.map(card=>card.uid),
  progress:g.enemyRules1074?.runicVaelisSpells1061??null,timed:g.runicTimeStopOffer1061?.id??null,
  pending:ascHealingSummonsRules33627.currentArcaneIntellect1061(g)?.recipient??null,
 }));
 try{
  const first=await read(peer),[timeStop,intellect,ordinary]=first.held;
  expect(first).toMatchObject({level:14,actions:3,held:[{id:'H004-020'},{id:'H004-012'},{id:'H004-012'}],deck:Array(4).fill(expect.any(String))});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Time Stop/}).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,paid:[timeStop],timed:expect.any(String)});
  await owner.locator('#runicTimeStopOffer1061 [data-time-stop-decline]').click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,timed:null});
  const cast=async({refresh=false}={})=>{
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Intellect/}).first().click();
   const target=owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true}).getByRole('button',{name:/Mira/});
   if(refresh){
    await expect(target).toBeVisible();
    await owner.evaluate(()=>{window.parallelIntellectOpenGame=g});
    const saved=await canonical(owner);
    expect(saved.roomAuthority3300).toMatchObject({turnHero:'Vaelis',actions:{Vaelis:1}});
    await owner.waitForFunction(()=>g!==window.parallelIntellectOpenGame);
   }
   await target.click();
  };
  await cast();
  const credited=[timeStop,intellect].map(({id,uid})=>({cardId:id,cardUid:uid}));
  const parallel={round:first.round,firstCardId:timeStop.id,firstCardUid:timeStop.uid,cardId:intellect.id,cardUid:intellect.uid};
  const discounted={...first,actions:1,held:[ordinary],paid:[timeStop,intellect],intact:[...first.intact,...first.deck.slice(0,2)],
   deck:first.deck.slice(2),progress:{round:first.round,resolved:credited,parallel},pending:'Mira'};
  await expect.poll(()=>read(peer)).toEqual(discounted);
  await expect(owner.getByText(/Arcane Intellect: waiting for Mira/)).toBeVisible();
  await expect(owner.locator('#arcaneIntellectDiscard1061')).toHaveCount(0);
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(peer)).toEqual(discounted);
  const discard=peer.getByRole('dialog',{name:/Arcane Intellect: choose a card for .*Mira.* to discard/});
  await peer.locator('#arcaneIntellectDiscard1061').click();
  await discard.getByRole('button',{name:'Shock Cartridge',exact:true}).click();
  for(const client of [owner,peer])await expect.poll(()=>read(client)).toMatchObject({pending:null,discarded:[first.deck[0]]});
  await cast({refresh:true});
  await expect.poll(()=>read(peer)).toMatchObject({actions:0,held:[],paid:[timeStop,intellect,ordinary],pending:'Mira',
   progress:{parallel,resolved:[...credited,{cardId:ordinary.id,cardUid:ordinary.uid}]}});
  await peer.locator('#arcaneIntellectDiscard1061').click();
  await discard.getByRole('button',{name:'Armor Breaker',exact:true}).click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:0,pending:null,discarded:[first.deck[0],first.deck[3]]});
  expect(native).toEqual([]);
  await info.attach('arcane-intellect-parallel-casting',{body:JSON.stringify({first,discounted,final:await read(peer)}),contentType:'application/json'});
 }finally{await room.close()}
});

test('H004-012 hosted native Master of Reality repeats Arcane Intellect through the ally’s named discard',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',turnActions:{Vaelis:3},
  heroLevels:{Vaelis:16},heroXp:{Vaelis:13500},equipped:{Vaelis:{Weapon:'EQ069'}},
  cards:{Vaelis:['H004-012'],Mira:['H010-001']},deckCards:{Mira:['H010-003','H010-004','H010-005','H010-006']},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],keywords:['Open Ground']}}},true);
 const [owner,peer]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(()=>({
  level:g.levels.Vaelis,actions:heroActionCount('Vaelis'),reality:!!g.runicMasterReality1061,
  echoes:Object.values(g.runicMasterReality1061?.echoes||{}),held:runtimeHeroState('Vaelis').hand.map(card=>card.uid),
  paid:runtimeHeroState('Vaelis').discard.map(card=>card.uid),recipient:ascHealingSummonsRules33627.currentArcaneIntellect1061(g)?.recipient??null,
  mira:runtimeHeroState('Mira').hand.map(card=>card.uid),deck:runtimeHeroState('Mira').deck.map(card=>card.uid),
  discarded:runtimeHeroState('Mira').discard.map(card=>card.uid),
 }));
 try{
  const first=await read(peer),[sourceUid]=first.held;
  expect(first).toMatchObject({level:16,actions:3,reality:false,held:[expect.any(String)],deck:Array(4).fill(expect.any(String))});
  await owner.locator('#heroAbilities3360 button[data-lv3360="16"]').click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:2,reality:true,echoes:[]});
  const cast=async label=>{
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:label}).click();
   await owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true}).getByRole('button',{name:/Mira/}).click();
  };
  const discard=async label=>{
   await peer.locator('#arcaneIntellectDiscard1061').click();
   await peer.getByRole('dialog',{name:/Arcane Intellect: choose a card for .*Mira.* to discard/})
    .getByRole('button',{name:label,exact:true}).click();
  };
  await cast(/^Arcane Intellect/);
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,paid:[sourceUid],recipient:'Mira',
   echoes:[{uid:expect.stringMatching(/^RUNICECHO-/),sourceUid,cardId:'H004-012',used:false}]});
  const paid=await read(peer),[echo]=paid.echoes;
  await discard('Shock Cartridge');
  await expect.poll(()=>read(peer)).toMatchObject({recipient:null,discarded:[first.deck[0]]});
  const activation=await owner.evaluate(()=>ascRoomTurn33618.state()?.startSeqByHero?.Vaelis);
  expect(activation).toEqual(expect.any(Number));
  await reload(room,0,{claimTurn:false});
  await owner.getByRole('button',{name:'Start My Turn',exact:true}).click();
  await expect.poll(()=>owner.evaluate(()=>({
   turn:ascRoomTurn33618.turnHero(),activation:ascRoomTurn33618.state()?.startSeqByHero?.Vaelis,actions:heroActionCount('Vaelis'),
  }))).toEqual({turn:'Vaelis',activation,actions:1});
  await expect(owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Echo: Arcane Intellect/})).toBeEnabled();
  await cast(/^Echo: Arcane Intellect/);
  const waiting={...paid,held:[],echoes:[{...echo,used:true}],mira:[...first.mira,...first.deck.slice(1)],
   deck:[],discarded:[first.deck[0]]};
  await expect.poll(()=>read(peer)).toEqual(waiting);
  await expect(owner.getByText(/Arcane Intellect: waiting for Mira/)).toBeVisible();
  await expect(owner.locator('#arcaneIntellectDiscard1061')).toHaveCount(0);
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(peer)).toEqual(waiting);
  await discard('Armor Breaker');
  const final={...waiting,recipient:null,mira:waiting.mira.filter(uid=>uid!==first.deck[3]),discarded:[first.deck[0],first.deck[3]]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(final);
  expect(native).toEqual([]);
  await info.attach('arcane-intellect-master-reality-echo',{body:JSON.stringify({first,paid,waiting,final}),contentType:'application/json'});
 }finally{await room.close()}
});

test('H004-012 hosted native Wand of Shadows moves at 0 Actions after the ally’s named discard',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',turnActions:{Vaelis:1},
  equipped:{Vaelis:{Weapon:'EQ072'}},cards:{Vaelis:['H004-012'],Mira:['H010-001']},
  deckCards:{Mira:['H010-003','H010-004']},tiles:{
   '0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],keywords:['Open Ground'],edges:{E:1}},
   '1,0':{name:'Shadow Step Crossing'},
  }},true);
 const [owner,peer]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(()=>({
  actions:heroActionCount('Vaelis'),position:heroPos('Vaelis'),moveActions:ascStatusRules33627.moveActionsUsed(g,'Vaelis'),
  turn:ascRoomTurn33618.turnHero(),held:runtimeHeroState('Vaelis').hand.map(card=>card.uid),paid:runtimeHeroState('Vaelis').discard.map(card=>card.uid),
  mira:runtimeHeroState('Mira').hand.map(card=>card.uid),deck:runtimeHeroState('Mira').deck.map(card=>card.uid),
  discarded:runtimeHeroState('Mira').discard.map(card=>card.uid),recipient:ascHealingSummonsRules33627.currentArcaneIntellect1061(g)?.recipient??null,
  shadow:ascWandShadows1061.offer(g,'Vaelis')??null,stock:g.equipmentDecks.Rare.filter(id=>id==='EQ072').length,
 }));
 const step=owner.getByRole('button',{name:'Shadow Step → Shadow Step Crossing',exact:true});
 try{
  const before=await read(peer),[cardUid]=before.held;
  expect(before).toMatchObject({actions:1,position:{x:0,y:0},moveActions:0,turn:'Vaelis',stock:0,shadow:null,
   held:[expect.any(String)],deck:[expect.any(String),expect.any(String)]});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Intellect/}).click();
  await owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true}).getByRole('button',{name:/Mira/}).click();
  const paid={...before,actions:0,held:[],paid:[cardUid],mira:[...before.mira,...before.deck],deck:[],recipient:'Mira'};
  await expect.poll(()=>read(peer)).toEqual(paid);
  await expect(step).toHaveCount(0);
  await expect(owner.getByText(/Arcane Intellect: waiting for Mira/)).toBeVisible();
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(peer)).toEqual(paid);
  await peer.locator('#arcaneIntellectDiscard1061').click();
  await peer.getByRole('dialog',{name:/Arcane Intellect: choose a card for .*Mira.* to discard/})
   .getByRole('button',{name:'Shock Cartridge',exact:true}).click();
  await expect(step).toBeVisible();
  await expect(peer.getByRole('button',{name:'Shadow Step → Shadow Step Crossing',exact:true})).toHaveCount(0);
  const armed=await read(owner);
  expect(armed).toMatchObject({actions:0,turn:'Vaelis',recipient:null,discarded:[before.deck[0]],
   shadow:{cardId:'H004-012',cardUid,weapon:'EQ072',from:'0,0'}});
  await step.click();
  await expect.poll(()=>read(peer)).toMatchObject({actions:0,position:{x:1,y:0},moveActions:0,shadow:null,
   paid:[cardUid],discarded:[before.deck[0]],stock:0});
  await expect(step).toHaveCount(0);
  expect(native).toEqual([]);
  await info.attach('arcane-intellect-shadow-step',{body:JSON.stringify({before,paid,armed,after:await read(peer)}),contentType:'application/json'});
 }finally{await room.close()}
});

test('EQ120 Starfall marks the Location for the next Round and enables Arcane Intellect in solo',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',equipped:{Vaelis:{Weapon:'EQ120'}},
  cards:{Vaelis:['H004-012'],Mira:['H010-001']},deckCards:{Mira:['H010-003','H010-004']},
  enemies:[{id:'E001',key:'0,0',patch:{hp:40,max:40,armor:0}},{id:'E002',key:'0,0',patch:{hp:1,max:1,armor:0}}]},false);
 const [owner]=room.pages;
 const read=()=>owner.evaluate(()=>({round:g.round,arcane:ascEnemyWorld1074.arcaneLocation(g,'0,0'),
  afterglow:g.tiles['0,0'].tempArcane33612UntilRound,stock:g.equipmentDecks.Legendary.filter(id=>id==='EQ120').length,
  enemy:g.tiles['0,0'].enemies.find(en=>enemyId322(en)==='E001')?.hp,
  archer:g.tiles['0,0'].enemies.some(en=>enemyId322(en)==='E002'),
  actions:runtimeHeroState('Vaelis').actions,kills:g.heroKills3259?.Vaelis||0,
  hand:runtimeHeroState('Mira').hand.map(card=>card.uid),
  deck:runtimeHeroState('Mira').deck.map(card=>card.uid)}));
 try{
  const before=await read();
  expect(before).toMatchObject({arcane:false,stock:0,enemy:40,archer:true});
  const location=await owner.evaluate(()=>g.tiles['0,0'].name);
  await owner.locator('#inventoryBtn').click();
  await owner.locator('#equippedList [data-active-eq="EQ120"]').click();
  await owner.getByRole('dialog',{name:'Starfall Staff — Starfall'}).getByRole('button',{name:new RegExp(location)}).click();
  const mark={arcane:true,afterglow:before.round+1,stock:0,archer:false,kills:before.kills+1};
  await expect.poll(read).toMatchObject(mark);
  const afterCast=await read();
  expect(before.enemy-afterCast.enemy).toBeGreaterThanOrEqual(7);
  expect(before.enemy-afterCast.enemy).toBeLessThanOrEqual(12);
  expect(afterCast.actions).toBe(before.actions);
  await owner.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Intellect/}).click();
  await owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true}).getByRole('button',{name:/Mira/}).click();
  await expect.poll(read).toMatchObject({...mark,hand:[...before.hand,...before.deck],deck:[]});
  expect(await owner.evaluate(()=>ascHealingSummonsRules33627.currentArcaneIntellect1061(g))).toBeNull();
  await reload(room);
  await expect.poll(read).toMatchObject(mark);
  await info.attach('starfall-arcane-location',{contentType:'application/json',body:JSON.stringify({before,after:await read()})});
 }finally{await room.close()}
});

test('EQ120 Starfall hosted native shares one roll across the named Location and preserves Afterglow on rejoin',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Mira'],actor:'Vaelis',equipped:{Vaelis:{Weapon:'EQ120'}},
  enemies:[{id:'E001',key:'1,0',patch:{hp:40,max:40,armor:1}},{id:'E002',key:'1,0',patch:{hp:40,max:40,armor:4}},
   {id:'E003',key:'3,0',patch:{hp:40,max:40,armor:0}}]},true);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({round:g.round,actions:runtimeHeroState('Vaelis').actions,
  targets:g.tiles['1,0'].enemies.map(enemy=>({id:enemyId322(enemy),hp:enemy.hp})),bystander:g.tiles['3,0'].enemies[0].hp,
  glow:g.tiles['1,0'].tempArcane33612UntilRound??null,arcane:ascEnemyWorld1074.arcaneLocation(g,'1,0'),
  eligible:!!ascEnemyWorld1074.starfallStaff1061.ready(g,'Vaelis')}));
 try{
  const opening=await read(owner),names=await owner.evaluate(()=>['1,0','3,0'].map(key=>g.tiles[key].name));
  const use=owner.locator('#equippedList [data-active-eq="EQ120"]');
  const picker=owner.getByRole('dialog',{name:'Starfall Staff — Starfall',exact:true});
  await owner.locator('#inventoryBtn').click();await use.click();
  await expect(picker.getByRole('button',{name:names[1],exact:false})).toHaveCount(0);
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await read(owner)).toEqual(opening);
  await use.click();await picker.getByRole('button',{name:names[0],exact:false}).click();
  await expect.poll(()=>read(peer)).toMatchObject({eligible:false,glow:opening.round+1,arcane:true});
  const after=await read(owner),roll=35-after.targets.find(enemy=>enemy.id==='E001').hp;
  expect(roll).toBeGreaterThanOrEqual(1);expect(roll).toBeLessThanOrEqual(6);
  expect(after.targets.find(enemy=>enemy.id==='E002').hp).toBe(38-roll);
  expect(after).toMatchObject({actions:opening.actions,bystander:opening.bystander});
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(peer)).toMatchObject({eligible:false,glow:opening.round+1,arcane:true,targets:after.targets});
  await info.attach('starfall-authoritative-cast',{contentType:'application/json',body:JSON.stringify({opening,after,roll})});
 }finally{await room.close()}
});

function state(){
 return {round:g.round,phase:g.phase,heroes:Object.fromEntries(partyHeroes().map(hero=>{const body=ascStatusRules33627.body(g,hero);return [hero,{hp:body.hp,conditions:structuredClone(body.conditions||[]),pos:heroPos(hero),actions:heroActionCount(hero)}]})),enemies:Object.entries(g.tiles).flatMap(([key,tile])=>(tile.enemies||[]).map(enemy=>({id:enemyId322(enemy),uid:enemy.roomEnemyId3301||enemy.enemyUid1074,key,hp:enemy.hp,conditions:structuredClone(enemy.conditions||[]),state:structuredClone(enemy.enemyState1074||{})}))),rules:structuredClone(g.enemyRules1074||{}),xp:structuredClone(g.xp),gold:g.gold};
}
for(const multi of [false,true])test(`H005-010 ${multi?'hosted':'solo'} Camouflage pays one physical card and breaks Hidden on the Basic Attack`,async({browser},info)=>{
 const room=await setup(browser,{party:['Rowan','Aldric'],actor:'Rowan',turnActions:{Rowan:3},
  equipped:{Rowan:{Weapon:'EQ045'}},cards:{Rowan:['H005-010']},enemies:[{id:'E001',patch:{hp:30,max:30,armor:0}}]},multi);
 const [owner]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()});}
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Rowan');
  return {actions:heroActionCount('Rowan'),enemyHp:g.tiles['0,0'].enemies[0].hp,
   hand:body.hand.filter(card=>card.id==='H005-010').map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   targetable:ascStatusRules33627.canEnemyTarget(g,'Rowan'),receipt:body.statusDurations33628?.Hidden?.sources??[]};
 });
 try{
  const before=await read(owner),[copy]=before.hand;
  expect(before).toMatchObject({actions:3,enemyHp:30,targetable:true,discard:[]});
  expect(copy).toBeTruthy();
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Camouflage\b/}).click();
  const hidden={actions:2,enemyHp:30,targetable:false,hand:[],discard:[copy],
   receipt:[expect.objectContaining({source:'H005-010',duration:'Until the start of your next turn.'})]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(hidden);
  const paid=await read(owner);
  if(multi){await reload(room,0);await expect.poll(()=>read(owner)).toEqual(paid);}
  await owner.locator('#attack').click();
  for(const page of room.pages){
   await expect.poll(()=>read(page)).toMatchObject({actions:1,targetable:true,discard:[copy],receipt:[]});
   await expect.poll(async()=> (await read(page)).enemyHp).toBeLessThan(before.enemyHp);
  }
  expect(native).toEqual([]);
  await info.attach('rowan-camouflage-paid-receipt',{contentType:'application/json',body:JSON.stringify({before,paid,after:await read(owner)})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`H012-011 ${multi?'hosted':'solo'} Battle Roar adds one Attack to the normal Basic and Savage Chop controls`,async({browser},info)=>{
 const room=await setup(browser,{party:['Garruk','Aldric'],actor:'Garruk',turnActions:{Garruk:4},
  cards:{Garruk:['H012-011','H012-001']},enemies:[{id:'E001',patch:{hp:40,max:40,armor:0}}]},multi);
 const [owner]=room.pages;
 try{
  const read=page=>page.evaluate(()=>({
   actions:heroActionCount('Garruk'),enemyHp:g.tiles['0,0'].enemies[0].hp,
   discarded:runtimeHeroState('Garruk').discard.map(card=>card.id),
   bonus:ascHealingSummonsRules33627.battleRoarBonus1061(g,'Garruk'),
  }));
  const before=await read(owner);
  const {basic,chop,cardUid}=await owner.evaluate(()=>({basic:activeAttackValue(),chop:extraAttack('Garruk'),
   cardUid:runtimeHeroState('Garruk').hand.find(card=>card.id==='H012-011').uid}));
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Battle Roar\b/}).click();
  await expect.poll(()=>read(owner)).toEqual({...before,actions:before.actions-1,discarded:['H012-011'],bonus:1});
  await owner.locator('#attack').click();
  const first={...before,actions:before.actions-2,enemyHp:before.enemyHp-basic-1,discarded:['H012-011'],bonus:1};
  await expect.poll(()=>read(owner)).toEqual(first);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Savage Chop\b/}).click();
  const second={...first,actions:first.actions-1,enemyHp:first.enemyHp-chop-3,discarded:['H012-011','H012-001']};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(second);
  if(multi){
   const paid=await owner.evaluate(()=>ascHealingSummonsRules33627.battleRoarReceipt1061(g,'Garruk'));
   expect(paid).toEqual({cardUid,scope:expect.any(String)});
   const receipts=()=>owner.evaluate(()=>enemyAudit1074.commands.map(({message})=>message)
    .filter(message=>message.type==='COMBAT_COMMAND').flatMap(({data})=>(data.enemyEvents1074||[])
     .filter(event=>event.attack?.isAttack&&event.attack.attackerId==='Garruk').map(event=>({
      id:data.id,eventId:event.attack.eventId,receipt:event.attack.battleRoar1061,damage:event.afterDamage,
      acknowledged:enemyAudit1074.packets.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===data.id),
     }))));
   await expect.poll(receipts).toEqual([before.enemyHp-first.enemyHp,first.enemyHp-second.enemyHp].map(damage=>({
    id:expect.any(String),eventId:expect.any(String),receipt:expect.objectContaining(paid),damage,acknowledged:true,
   })));
   await info.attach('battle-roar-exact-combat-receipts',{body:JSON.stringify(await receipts()),contentType:'application/json'});
  }
 }finally{await room.close()}
});
async function evidence(info,room,contracts){
 await info.attach('printed-enemy-consumer-contracts',{body:JSON.stringify({mode:room.multi?'two real clients':'single player',source:await room.pages[0].evaluate(()=>ascEnemyCatalog1074.source),contracts,measured:await room.pages[0].evaluate(state),attacks:await room.pages[0].evaluate(()=>enemyAudit1074.attacks),activations:await room.pages[0].evaluate(()=>enemyAudit1074.activations)},null,2),contentType:'application/json'});
}

test('EQ142 Worldroot Awakening is placed by Thorne and credits his actual hosted entry heal',async({browser},info)=>{
 const room=await setup(browser,{party:['Thorne','Elara','Aldric'],threeClients:true,worldrootSymbol:true,
  heroLevels:{Thorne:12},heroXp:{Thorne:7700},turnActions:{Thorne:3,Elara:3,Aldric:1},cards:{Elara:['H003-016']},
  heroes:{Thorne:{key:'1,0'},Elara:{hp:4},Aldric:{hp:4}},equipped:{Thorne:{Accessory:['EQ142']}},
  tiles:{'1,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest'],revealResolved:true,visited:true}}},true);
 const [thorne,elara,aldric]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss();});}
 const state=game=>({marker:!!game.tiles['1,0'].worldroot3362,vines:!!game.tiles['1,0'].vineTerrain32526,
  thorneActions:game.heroRuntimeStates.Thorne.actions,thorneUse:game.heroRuntimeStates.Thorne.equipmentLoot33612?.['eq142:round']??null,
  elaraHp:game.heroRuntimeStates.Elara.hp,elaraArmor:game.heroRuntimeStates.Elara.equipmentLoot33612?.steadfastPrayerRound??null,
  aldricHp:game.hp,aldricArmor:game.equipmentLoot33612?.steadfastPrayerRound??null,
  used:!!game.heroAbilityRuntime3362?.quest['Thorne::Worldroot Awakening']});
 try{
  const before=state(await canonical(thorne));
  expect(before).toMatchObject({marker:false,used:false,thorneActions:3,elaraHp:4,aldricHp:4});
  const ability=thorne.locator('#heroAbilities3360 [data-ability3362="Worldroot Awakening"]');
  await expect(ability).toBeEnabled();
  await ability.evaluate(button=>button.click());
  await expect.poll(async()=>state(await canonical(aldric))).toMatchObject({marker:true,vines:true,used:true,thorneActions:2});
  await expect(ability).toBeDisabled();
  await thorne.evaluate(()=>ascRoomTurn33618.end());
  await elara.waitForFunction(()=>!ascRoomTurn33618.state().turnHero);
  await claim(room,'Elara');
  await elara.locator('#runtimeHeroHand').getByRole('button',{name:/^Shepherd the Faithful/}).click();
  await elara.getByRole('dialog',{name:/Shepherd the Faithful: choose the same connected Location/i}).getByRole('button',{name:'Woodland Clearing',exact:true}).click();
  await elara.getByRole('dialog',{name:/Shepherd the Faithful: after moving/i}).getByRole('button',{name:/Elara/}).click();
  const expected={marker:true,vines:true,used:true,thorneActions:2,thorneUse:3,elaraHp:7,elaraArmor:3,aldricHp:6,aldricArmor:null};
  for(const page of room.pages)await expect.poll(async()=>state(await canonical(page))).toEqual(expected);
  await reload(room,2,{claimTurn:false});
  expect(state(await canonical(aldric))).toEqual(expected);
  expect(native).toEqual([]);
  await info.attach('pilgrim-symbol-worldroot-placement-and-entry',{body:JSON.stringify({before,expected}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])for(const branch of ['draw','reveal']){
 test(`H001-017 Battlefield Assessment ${branch} uses named paid choices in ${multi?'a room':'solo'}`,async({browser},info)=>{
  const room=await setup(browser,{party:multi?['Aldric','Lyra']:['Aldric'],caseArea:true,
   turnActions:{Aldric:1},cards:{Aldric:['H001-017','H001-001']},deckCards:{Aldric:['H001-001','H001-002']},
   discardCards:{Aldric:['H001-003']}},multi);
  const [owner,peer]=room.pages,native=[];
  const listen=page=>{page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()});};
  room.pages.forEach(listen);
  const view=game=>({actions:game.actions,position:[game.hero.x,game.hero.y],tiles:Object.values(game.tiles).map(tile=>tile.id).sort(),
   hand:game.heroHand.map(card=>card.uid),deck:game.heroDeck.map(card=>card.uid),discard:game.heroDiscard.map(card=>card.uid)});
  const snapshot=page=>page.evaluate(fn=>(0,eval)(`(${fn})`)(g),view.toString());
  const play=()=>owner.locator('#hand').getByRole('button',{name:/^Battlefield Assessment/}).click();
  const chooser=owner.getByRole('dialog',{name:'Battlefield Assessment',exact:true});
  const discard=owner.getByRole('dialog',{name:'Battlefield Assessment: Discard one card',exact:true});
  const restore=async()=>{
   if(multi)await reload(room,0,{claimTurn:false});
   else{
    const saved=await owner.evaluate(()=>buildSaveFile('Battlefield Assessment'));
    await open(owner);
    await owner.evaluate(payload=>{
     lobbySetMultiplayerControls('local','ASSESSMENT-RELOAD','Aldric');lobbyClose();applyLoadedSave(payload);
    },saved);
   }
   listen(owner);
  };
  try{
   const initial=await snapshot(owner),played=await owner.evaluate(()=>g.heroHand.find(card=>card.id==='H001-017').uid);
   expect(initial).toMatchObject({actions:1,position:[0,0],tiles:['L001']});
   expect(initial.deck).toHaveLength(2);
   await play();
   await expect(discard).toHaveCount(0);
   expect(await snapshot(owner)).toEqual(initial);
   await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await snapshot(owner)).toEqual(initial);
   await play();
   await chooser.getByRole('button',{name:branch==='draw'?'Draw 2 cards, then discard 1':'Reveal one connected Location',exact:true}).click();
   const open={...initial,actions:0,hand:initial.hand.filter(uid=>uid!==played)};
   if(branch==='draw'){
    open.hand.push(...initial.deck);open.deck=[];
    await expect(discard).toBeVisible();
    if(peer)await expect(peer.getByRole('dialog',{name:/Battlefield Assessment/})).toHaveCount(0);
    expect(await discard.getByRole('button',{name:/^Shield Bash/}).count()).toBe(2);
    await owner.keyboard.press('Escape');
    await expect(discard).toBeVisible();
   }else await expect(owner.locator('#locName')).toContainText('Dense Woods');
   await expect.poll(()=>snapshot(owner)).toEqual(open);
   await restore();
   await expect.poll(()=>snapshot(owner)).toEqual(open);
   const expected=structuredClone(open);
   if(branch==='draw'){
    await discard.getByRole('button',{name:/^Shield Bash/}).nth(1).click();
    expected.hand=expected.hand.filter(uid=>uid!==initial.deck[0]);
    expected.discard.push(initial.deck[0]);
   }else{
    await expect(owner.locator('#locName')).toContainText('Dense Woods');
    await owner.locator('#placements').getByRole('button',{name:/^Place N/}).first().click();
    expected.tiles.push('L002');
   }
   expected.discard.push(played);
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(expected);
   if(multi){
    expect(view(await canonical(owner))).toEqual(expected);
    expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
   }
   expect(native).toEqual([]);
   await info.attach('battlefield-assessment-physical-choices',{body:JSON.stringify({branch,initial,open,expected}),contentType:'application/json'});
  }finally{await room.close();}
 });
}

for(const multi of [false,true]){
 test(`H002-012 Scout Ahead draw uses a named mandatory discard in ${multi?'a room':'solo'}`,async({browser},info)=>{
  const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Lyra'],turnActions:{Lyra:1},
   cards:{Lyra:['H002-012','H002-012','H002-001']},deckCards:{Lyra:['H002-001','H002-017']},
   discardCards:{Lyra:['H002-003']}},multi);
  const [owner,peer]=room.pages,prompts=[];
  const observeNative=page=>{
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  };
  room.pages.forEach(observeNative);
  const view=game=>({actions:game.lyra.actions,position:[game.lyra.x,game.lyra.y],tiles:Object.keys(game.tiles),
   hand:game.lyraHand.map(card=>card.uid),deck:game.lyraDeck.map(card=>card.uid),discard:game.lyraDiscard.map(card=>card.uid)});
  const snapshot=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),view.toString());
  const play=()=>owner.locator('#lyraHand').getByRole('button',{name:/^Scout Ahead/}).nth(1).click();
  const chooser=owner.getByRole('dialog',{name:'Scout Ahead',exact:true});
  const choice=owner.getByRole('dialog',{name:'Scout Ahead: Discard one card',exact:true});
  try{
   const before=await snapshot(owner),played=before.hand[1],discarded=before.deck[0];
   expect(before.actions).toBe(1);
   expect(before.hand).toHaveLength(3);
   expect(before.deck).toHaveLength(2);
   await play();
   await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await snapshot(owner)).toEqual(before);
   await play();
   await chooser.getByRole('button',{name:'Draw 2 cards, then discard 1',exact:true}).click();
   await expect(choice.getByRole('button',{name:/^Quick Strike/})).toHaveCount(2);
   await expect(choice.getByRole('button',{name:'Wall Runner',exact:true})).toBeVisible();
   await owner.keyboard.press('Escape');
   await expect(choice).toBeVisible();
   const pending={...before,actions:0,hand:before.hand.filter(uid=>uid!==played)};
   if(multi){
    await expect(peer.getByRole('dialog',{name:/Scout Ahead/})).toHaveCount(0);
    expect((await canonical(peer)).scoutAheadDraw1061?.scoutAheadDrawPrivate1061).toBeUndefined();
   }else{
    pending.hand.push(...before.deck);pending.deck=[];
   }
   await expect.poll(()=>snapshot(owner)).toEqual(pending);

   if(multi)await reload(room,0,{claimTurn:false});
   else{
    const saved=await owner.evaluate(()=>buildSaveFile('Scout Ahead pending discard'));
    await open(owner);
    await owner.evaluate(payload=>{lobbySetMultiplayerControls('local','SCOUT-AHEAD-RELOAD','Lyra');lobbyClose();applyLoadedSave(payload)},saved);
   }
   observeNative(owner);
   await expect(choice).toBeVisible();
   await expect.poll(()=>snapshot(owner)).toEqual(pending);
   await choice.getByRole('button',{name:/^Quick Strike/}).nth(1).click();
   const expected={...pending,hand:[...before.hand.filter(uid=>uid!==played),before.deck[1]],
    deck:[],discard:[...before.discard,discarded,played]};
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(expected);
   if(multi){
    expect(view(await canonical(owner))).toEqual(expected);
    expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
   }
   expect(prompts).toEqual([]);
   await info.attach('scout-ahead-draw-physical-choices',{body:JSON.stringify({before,pending,expected}),contentType:'application/json'});
  }finally{await room.close()}
 });
}

for(const multi of [false,true]){
 test(`H002-012 Scout Ahead reveals a named connected Location in ${multi?'a room':'solo'}`,async({browser},info)=>{
  const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Lyra'],caseArea:true,turnActions:{Lyra:1},
   cards:{Lyra:['H002-012','H002-012']},deckCards:{Lyra:['H002-001','H002-017']},
   discardCards:{Lyra:['H002-003']}},multi);
  const [owner,peer]=room.pages,prompts=[];
  const listen=page=>{
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  };
  room.pages.forEach(listen);
  const view=game=>({actions:game.lyra.actions,position:[game.lyra.x,game.lyra.y],
   tiles:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>[key,tile.id])),
   pool:game.pool.map(tile=>tile.id),hand:game.lyraHand.map(card=>card.uid),
   deck:game.lyraDeck.map(card=>card.uid),discard:game.lyraDiscard.map(card=>card.uid)});
  const snapshot=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),view.toString());
  const play=()=>owner.locator('#lyraHand').getByRole('button',{name:/^Scout Ahead/}).nth(1).click();
  const chooser=owner.getByRole('dialog',{name:'Scout Ahead',exact:true});
  const place=owner.locator('#placements').getByRole('button',{name:'Place N · rotate 0°',exact:true});
  try{
   const before=await snapshot(owner),played=before.hand[1];
   expect(before).toMatchObject({actions:1,position:[0,0],tiles:{'0,0':'L001'},pool:['L002','L043','L049']});
   await play();
   await expect(chooser.getByRole('button',{name:'Reveal and draw (Stealth)',exact:true})).toHaveCount(0);
   await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await snapshot(owner)).toEqual(before);
   await play();
   await chooser.getByRole('button',{name:'Reveal one connected Location',exact:true}).click();
   await expect(owner.locator('#locName')).toContainText('Dense Woods');
   await expect(place).toBeVisible();
   if(peer)await expect(peer.locator('#placements').getByRole('button',{name:/Place N/})).toHaveCount(0);
   const pending={...before,actions:0,pool:before.pool.slice(1),hand:[before.hand[0]]};
   await expect.poll(()=>snapshot(owner)).toEqual(pending);

   if(multi)await reload(room,0,{claimTurn:false});
   else{
    const saved=await owner.evaluate(()=>buildSaveFile('Scout Ahead pending placement'));
    await open(owner);
    await owner.evaluate(payload=>{lobbySetMultiplayerControls('local','SCOUT-AHEAD-PLACEMENT','Lyra');lobbyClose();applyLoadedSave(payload)},saved);
   }
   listen(owner);
   await expect(owner.locator('#locName')).toContainText('Dense Woods');
   await expect.poll(()=>snapshot(owner)).toEqual(pending);
   await place.click();
   const expected={...pending,tiles:{...pending.tiles,'0,-1':'L002'},discard:[...before.discard,played]};
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(expected);
   if(multi){
    expect(view(await canonical(owner))).toEqual(expected);
    expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
   }
   expect(prompts).toEqual([]);
   await info.attach('scout-ahead-reveal-physical-placement',{body:JSON.stringify({before,pending,expected}),contentType:'application/json'});
  }finally{await room.close()}
 });
}

for(const multi of [false,true]){
 test(`H002-012 Stealth Scout Ahead draws and reveals using one Action in ${multi?'a room':'solo'}`,async({browser},info)=>{
  const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Lyra'],caseArea:true,turnActions:{Lyra:1},
   heroes:{Lyra:{conditions:['Stealth']}},cards:{Lyra:['H002-012','H002-012','H002-001']},
   deckCards:{Lyra:['H002-001','H002-017']},discardCards:{Lyra:['H002-003']}},multi);
  const [owner,peer]=room.pages,prompts=[];
  const listen=page=>{
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  };
  room.pages.forEach(listen);
  const view=game=>({actions:game.lyra.actions,position:[game.lyra.x,game.lyra.y],
   tiles:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>[key,tile.id])),
   pool:game.pool.map(tile=>tile.id),hand:game.lyraHand.map(card=>card.uid),
   deck:game.lyraDeck.map(card=>card.uid),discard:game.lyraDiscard.map(card=>card.uid)});
  const snapshot=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),view.toString());
  const play=()=>owner.locator('#lyraHand').getByRole('button',{name:/^Scout Ahead/}).nth(1).click();
  const chooser=owner.getByRole('dialog',{name:'Scout Ahead',exact:true});
  const discard=owner.getByRole('dialog',{name:'Scout Ahead: Discard one card',exact:true});
  const placement=owner.locator('#placements').getByRole('button',{name:'Place N · rotate 0°',exact:true});
  const restore=async()=>{
   if(multi)await reload(room,0,{claimTurn:false});
   else{
    const saved=await owner.evaluate(()=>buildSaveFile('Scout Ahead combined'));
    await open(owner);
    await owner.evaluate(payload=>{lobbySetMultiplayerControls('local','SCOUT-AHEAD-BOTH','Lyra');lobbyClose();applyLoadedSave(payload)},saved);
   }
   listen(owner);
  };
  try{
   const before=await snapshot(owner),played=before.hand[1],discarded=before.deck[0];
   expect(before).toMatchObject({actions:1,position:[0,0],tiles:{'0,0':'L001'},pool:['L002','L043','L049']});
   await play();
   await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await snapshot(owner)).toEqual(before);
   await play();
   await chooser.getByRole('button',{name:'Reveal and draw (Stealth)',exact:true}).click();
   await expect(discard).toBeVisible();
   await expect(placement).toHaveCount(0);
   if(peer)await expect(peer.getByRole('dialog',{name:/Scout Ahead/})).toHaveCount(0);
   const physicalHand=before.hand.filter(uid=>uid!==played);
   const drawing={...before,actions:0,hand:multi?physicalHand:[...physicalHand,...before.deck],deck:multi?before.deck:[]};
   await expect.poll(()=>snapshot(owner)).toEqual(drawing);
   await restore();
   await expect(discard).toBeVisible();
   await discard.getByRole('button',{name:/^Quick Strike/}).nth(1).click();
   await expect(placement).toBeVisible();
   const placing={...drawing,hand:[...physicalHand,before.deck[1]],deck:[],discard:[...before.discard,discarded],pool:before.pool.slice(1)};
   await expect.poll(()=>snapshot(owner)).toEqual(placing);
   await restore();
   await expect(placement).toBeVisible();
   await placement.click();
   const settled={...placing,tiles:{...placing.tiles,'0,-1':'L002'},discard:[...placing.discard,played]};
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(settled);
   if(multi){
    expect(view(await canonical(owner))).toEqual(settled);
    expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(settled);
   }
   expect(prompts).toEqual([]);
   await info.attach('scout-ahead-stealth-combined',{body:JSON.stringify({before,drawing,placing,settled}),contentType:'application/json'});
  }finally{await room.close()}
 });
}

for(const [multi,stealth,branch] of [[false,false,'inspect'],[false,false,'reveal'],[true,true,'both']]){
 test(`H002-019 Case the Area ${branch} uses named choices and one paid card in ${multi?'a room':'solo'}`,async({browser},info)=>{
  const actions=branch==='inspect'?2:1;
  const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Lyra'],caseArea:true,turnActions:{Lyra:actions},
   cards:{Lyra:['H002-019']},heroes:{Lyra:{stealth}}},multi);
  const [owner,peer]=room.pages,native=[];
  for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()});}
  const view=game=>({actions:game.lyra.actions,position:[game.lyra.x,game.lyra.y],order:game.encDeck.map(card=>card.id),
   held:game.lyraHand.filter(card=>card.id==='H002-019').map(card=>card.uid),
   discard:game.lyraDiscard.filter(card=>card.id==='H002-019').map(card=>card.uid),
   tiles:Object.values(game.tiles).map(tile=>tile.id).sort()});
  const snapshot=page=>page.evaluate(fn=>(0,eval)('('+fn+')')(g),view.toString());
  const play=()=>owner.locator('#lyraHand').getByRole('button',{name:/^Case the Area/}).click();
  const chooser=owner.getByRole('dialog',{name:'Case the Area',exact:true});
  const reorder=owner.getByRole('dialog',{name:'Case the Area: Reorder Encounters',exact:true});
  const second=owner.getByRole('dialog',{name:'Case the Area: Reveal another Location?',exact:true});
  const inspect=branch!=='reveal',reveal=branch!=='inspect';
  const branchLabel={inspect:'Inspect and reorder the top Encounter cards',reveal:'Reveal up to two connected Locations',both:'Reveal Locations and reorder Encounters (Stealth)'}[branch];
  const reject=async(page,body)=>{
   await page.evaluate(command=>mpSend('EXPLORATION_COMMAND',command),body);
   const packet=await page.waitForFunction(id=>enemyAudit1074.packets.find(message=>message.type==='EXPLORATION_COMMAND_REJECTED'&&message.data.id===id)?.data,body.id);
   return (await packet.jsonValue()).reason;
  };
  const restoreSolo=async()=>{
   const saved=await owner.evaluate(()=>buildSaveFile('Case the Area'));
   await open(owner);
   owner.removeAllListeners('dialog');
   owner.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss();});
   await owner.evaluate(payload=>{
    lobbySetMultiplayerControls('local','CASE-AREA-RELOAD','Lyra');lobbyClose();applyLoadedSave(payload);
   },saved);
  };
  try{
   const initial=await snapshot(owner);
   expect(initial).toMatchObject({actions,position:[0,0],order:['EN001','EN004','EN005','EN008'],discard:[],tiles:['L001']});
   expect(initial.held).toHaveLength(1);
   if(peer){
    const top=await owner.evaluate(()=>ascEncounterDeckRules33624.caseAreaTop(g.encDeck));
    const command={op:'CASE_AREA_1061',hero:'Lyra',round:3,choice:'both',cardUid:initial.held[0],top};
    expect(await reject(peer,{...command,id:'other-owner-case-area',order:[2,0,1]})).toContain('their own Hero');
    expect(await reject(owner,{...command,id:'duplicate-case-area-order',order:[2,0,0]})).toContain('top Encounter cards changed');
    expect(await snapshot(owner)).toEqual(initial);
   }
   await play();
   await expect(chooser.getByRole('button',{name:/Stealth/})).toHaveCount(stealth?1:0);
   if(peer)await expect(peer.getByRole('dialog',{name:'Case the Area',exact:true})).toHaveCount(0);
   if(inspect){await chooser.getByRole('button',{name:branchLabel,exact:true}).click();await reorder.getByRole('button',{name:'Keep Card',exact:true}).click();}
   else await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await snapshot(owner)).toEqual(initial);
   await play();
   await chooser.getByRole('button',{name:branchLabel,exact:true}).click();
   if(inspect){
    await reorder.getByRole('button',{name:await owner.evaluate(()=>g.encDeck[2].name),exact:true}).click();
    await reorder.getByRole('button',{name:'Keep remaining order',exact:true}).click();
   }
   const expected={...initial,actions:actions-1,held:[],discard:initial.held,order:inspect?['EN005','EN001','EN004','EN008']:initial.order};
   await expect.poll(()=>snapshot(owner)).toEqual(expected);
   if(reveal){
    if(!multi)await restoreSolo();
    await expect(owner.locator('#locName')).toContainText('Dense Woods');
    await owner.locator('#placements').getByRole('button',{name:/^Place N/}).first().click();
    expected.tiles=['L001','L002'];
    await expect.poll(()=>snapshot(owner)).toEqual(expected);
    if(multi){
     expect((await canonical(peer)).roomAuthority3300.turnHero).toBe('Lyra');
     await reload(room);
     await owner.getByRole('button',{name:'Reveal another Location',exact:true}).click();
     await expect(owner.locator('#locName')).toContainText('Foggy Meadow');
     await owner.locator('#placements').getByRole('button',{name:/^Place S/}).first().click();
     expected.tiles.push('L043');
     await expect.poll(async()=>!!(await canonical(owner)).caseAreaFollowUp1061).toBe(false);
    }else{
     expect(await owner.evaluate(()=>g.round)).toBe(3);
     await expect(second).toBeVisible();
     await restoreSolo();
     await expect.poll(()=>snapshot(owner)).toEqual(expected);
     await second.getByRole('button',{name:'Finish after one reveal',exact:true}).click();
     await expect.poll(()=>owner.evaluate(()=>g.caseAreaRevealsRemaining||0)).toBe(0);
     expect((await snapshot(owner)).tiles).toEqual(expected.tiles);
     expect(native).toEqual([]);
     await info.attach('case-area-physical-choices',{body:JSON.stringify({branch,stealth,initial,expected}),contentType:'application/json'});
     return;
    }
   }
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(expected);
   if(multi){
    expect(view(await canonical(owner))).toEqual(expected);
    expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
   }
   expect(native).toEqual([]);
   await info.attach('case-area-physical-choices',{body:JSON.stringify({branch,stealth,initial,expected}),contentType:'application/json'});
  }finally{await room.close();}
 });
}

test('Room: H010-013 Tactical Upgrade names its ally and preserves the held card on Cancel',async({browser},info)=>{
 const room=await setup(browser,{party:['Mira','Rowan'],actor:'Mira',cards:{Mira:['H010-013','H010-013']}},true);
 const [owner,peer]=room.pages,dialogs=[];
 for(const page of room.pages){
  page.removeAllListeners('dialog');
  page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.dismiss();});
 }
 const read=game=>{
  const {Mira,Rowan}=game.heroRuntimeStates;
  return {actions:Mira.actions,hand:Mira.hand.map(card=>card.uid),discard:Mira.discard.map(card=>card.uid),
   actorBonus:Number(Mira.nextAttackBonus||0),allyBonus:Number(Rowan.nextAttackBonus||0)};
 };
 const view=page=>page.evaluate(source=>(0,eval)(`(${source})`)(g),read.toString());
 const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Tactical Upgrade · 1',exact:true});
 const picker=owner.getByRole('dialog',{name:'Tactical Upgrade',exact:true});
 try{
  const before=read(await canonical(owner));
  expect(before).toMatchObject({actions:3,discard:[],actorBonus:0,allyBonus:0});
  expect(before.hand).toHaveLength(2);
  await expect(card).toHaveCount(2);
  await card.first().click();
  await expect(picker.getByRole('button',{name:'Mira Gearwright',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Rowan Greenward',exact:true})).toBeVisible();
  await expect(peer.getByRole('dialog',{name:'Tactical Upgrade',exact:true})).toHaveCount(0);
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect.poll(()=>view(owner)).toEqual(before);
  expect(read(await canonical(peer))).toEqual(before);
  await card.first().click();
  await picker.getByRole('button',{name:'Rowan Greenward',exact:true}).click();
  const expected={...before,actions:before.actions-1,hand:[before.hand[1]],discard:[before.hand[0]],allyBonus:2};
  for(const page of room.pages){
   await expect.poll(()=>view(page)).toEqual(expected);
   await expect.poll(()=>page.evaluate(()=>ascRoomTurn33618.state()?.actions.Mira)).toBe(expected.actions);
  }
  const saved=read(await canonical(owner));
  expect(saved).toEqual(expected);
  expect(dialogs).toEqual([]);
  await info.attach('tactical-upgrade-room-choice',{body:JSON.stringify({before,after:saved}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`EQ107 ${multi?'room':'solo'} native Vanguard follows a paid Move and one Basic`,async({browser},info)=>{
 const hero='Lyra',belt='EQ107';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],actor:hero,heroes:{Aldric:{key:'3,0'}},
  equipped:{[hero]:{Accessory:[belt]}},enemies:[{id:'E001',key:'1,0',patch:{hp:30,max:30,move:0,armor:0}}]},multi);
 const [owner,peer]=room.pages;
 const view=page=>page.evaluate(()=>({x:g.lyra.x,actions:g.lyra.actions,hp:g.tiles['1,0'].enemies[0].hp,
  ready:ascEnemyWorld1074.vanguardLocation(g,'Lyra'),wearing:g.equipped.Lyra.Accessory}));
 try{
  const start=await view(owner);
  expect(start).toMatchObject({x:0,hp:30,ready:null,wearing:[belt]});
  await owner.evaluate(()=>moveLyra(1,0));
  const armed={...start,x:1,actions:start.actions-1,ready:'1,0'};
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(armed);
  const attack=owner.locator('#attack');
  await expect(attack).toBeEnabled();
  await attack.click();
  const observer=peer||owner;
  await expect.poll(()=>view(observer)).toMatchObject({x:1,actions:armed.actions-1,ready:null});
  const first=await view(observer);
  expect(first.hp).toBeLessThan(armed.hp);
  await attack.click();
  await expect.poll(()=>view(observer)).toMatchObject({x:1,actions:armed.actions-2,ready:null});
  const second=await view(observer);
  expect(armed.hp-first.hp).toBe(first.hp-second.hp+2);
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(second);
  if(multi){
   const sent=await owner.evaluate(()=>enemyAudit1074.commands.filter(entry=>entry.message.type==='COMBAT_COMMAND')
    .flatMap(entry=>entry.message.data.enemyEvents1074||[]).filter(event=>event.attack?.isAttack));
   expect(sent).toHaveLength(2);
   expect(sent[0]).toMatchObject({incoming:first.hp-second.hp,afterDamage:armed.hp-first.hp,attack:{vanguard1061:{tileKey:'1,0',minimum:1}}});
   expect(sent[1].attack.vanguard1061).toBeUndefined();
   await reload(room,0,{claimTurn:false});
   await expect.poll(()=>view(owner)).toEqual(second);
  }else{
   const savedActions=await owner.evaluate(()=>serializableGameState().game.lyra.actions);
   expect(savedActions).toBe(second.actions);
   await reload(room);
   await expect.poll(()=>view(owner)).toMatchObject({x:second.x,hp:second.hp,ready:null,wearing:second.wearing});
  }
  await info.attach('belt-of-the-vanguard',{body:JSON.stringify({start,armed,first,second}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`EQ084 ${multi?'room':'solo'} native Fade Away follows a paid defeat and next Engagement`,async({browser},info)=>{
 const hero='Lyra',armor='EQ084';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],actor:hero,heroes:{Aldric:{key:'3,0'}},
  equipped:{[hero]:{Armor:armor}},enemies:[{id:'E001',key:'0,0',patch:{hp:4,max:4,armor:0,move:0}},
   {id:'E001',key:'1,0',patch:{hp:16,max:16,armor:0,move:0}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074;
  return {tile:W.key(W.S.position(g,'Lyra')),actions:g.lyra.actions,armor:g.equipped.Lyra.Armor,
   hidden:W.S.conditions(g.lyra).filter(status=>W.S.name(status)==='Hidden'),
   canTarget:W.S.canEnemyTarget(g,'Lyra'),first:g.tiles['0,0'].enemies.length,second:g.tiles['1,0'].enemies[0].hp,
   peerHidden:W.S.has(g,'Hidden')};
 });
 try{
  const start=await read(owner);
  expect(start).toMatchObject({tile:'0,0',armor,hidden:[],canTarget:true,first:1,second:16,peerHidden:false});
  await owner.locator('#attack').click();
  const faded={...start,actions:start.actions-1,hidden:[{name:'Hidden',sourceId:armor}],canTarget:false,first:0};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(faded);
  await reload(room,0);
  await expect.poll(()=>read(owner)).toMatchObject({tile:'0,0',armor,hidden:faded.hidden,canTarget:false,first:0});
  const restored=await read(owner);
  await owner.evaluate(()=>moveLyra(1,0));
  const engaged={...restored,tile:'1,0',actions:restored.actions-1,hidden:[],canTarget:true};
  await expect.poll(()=>read(owner)).toEqual(engaged);
  if(peer)await expect.poll(()=>read(peer)).toEqual(engaged);
  await info.attach('shadowleather-coat-fade-away',{body:JSON.stringify({start,faded,restored,engaged}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`EQ084 ${multi?'room':'solo'} native Turret defeat gives Mira Hidden until her next Attack`,async({browser},info)=>{
 const hero='Mira',armor='EQ084',primary='Turret Raider',second='Distant Raider';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:4},
  equipped:{[hero]:{Armor:armor,Weapon:'EQ045'}},cards:{[hero]:['H010-009']},enemies:[
   {id:'E001',key:'0,0',patch:{name:primary,hp:2,max:2,armor:0}},
   {id:'E001',key:'1,0',patch:{name:second,hp:20,max:20,armor:0}},
  ]},multi);
 const [owner,peer]=room.pages,legacyDialogs=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',async dialog=>{legacyDialogs.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,hero='Mira',unit=W.S.body(g,hero);
  return {round:g.round,actions:unit.actions,armor:g.equipped[hero].Armor,
   hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid),kills:g.heroKills3259?.[hero]||0,
   hidden:W.S.conditions(unit).filter(status=>W.S.name(status)==='Hidden'),targetable:W.S.canEnemyTarget(g,hero),
   targetHealth:Object.fromEntries(W.all(g).map(({en})=>[en.name,en.hp])),
  };
 });
 try{
  const before=await read(owner);
  expect(before).toMatchObject({actions:4,armor,hidden:[],targetable:true,kills:0,hand:[expect.any(String)]});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Deploy Turret\b/}).click();
  const deployed={...before,actions:2,hand:[],discard:before.hand};
  await expect.poll(()=>read(peer||owner)).toEqual(deployed);
  await owner.getByRole('button',{name:'Fire Turret',exact:true}).click();
  await owner.getByRole('dialog',{name:'Turret: choose an Enemy in its Location',exact:true})
   .getByRole('button',{name:primary,exact:true}).click();
  const faded={...deployed,kills:1,hidden:[{name:'Hidden',sourceId:armor}],targetable:false,
   targetHealth:{[second]:20}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(faded);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(peer||owner)).toEqual(faded);
  await owner.locator('#attack').click();
  const after=peer||owner;
  await expect.poll(async()=>(await read(after)).targetHealth[second]).toBeLessThan(20);
  const attacked=await read(after);
  expect(attacked).toMatchObject({round:before.round,actions:1,armor,hidden:[],targetable:true,kills:1,
   hand:[],discard:before.hand});
  expect(legacyDialogs).toEqual([]);
  await info.attach('shadowleather-credited-turret',{body:JSON.stringify({before,deployed,faded,attacked}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const [weapon,price,moveFirst] of [['EQ128',40,false],['EQ131',35,true]])
 test(`${weapon} native stocked purchase, paid Attack Armor and room rejoin`,async({browser},info)=>{
  test.setTimeout(65000);
  const hero='Lyra',encounter=`native-armor-pierce-${weapon}`;
  const room=await setup(browser,{quest:'Q003',party:[hero,'Aldric'],actor:hero,turnActions:{Lyra:5},gold:100,
   heroes:{Lyra:{key:'0,0'},Aldric:{key:'3,0'}},searchCard:'SD080',activeEncounterToken:encounter,
   tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest'],searchCount:0,searchLimit:1,revealed:true}},
   enemies:[{id:'E025',key:'1,0',patch:{hp:35,max:35,move:0}}]},true);
  const [owner,peer]=room.pages;
  const hp=game=>game.tiles['1,0'].enemies[0].hp;
  try{
   const start=await canonical(owner);
   expect(start.equipmentDecks.Common.filter(id=>id===weapon)).toHaveLength(1);
   await owner.locator('#search').click();await owner.waitForFunction(()=>pSearch?.card?.id==='SD080');
   await owner.locator('#resolveSearch').click();await owner.waitForFunction(()=>!pSearch&&g.activeMerchant?.sourceCard==='SD080');
   await owner.locator('#merchantSearch3351').fill(weapon);
   await owner.locator('#merchantList .invCard').filter({hasText:weapon}).getByRole('button',{name:`Buy ${price}`,exact:true}).click();
   await expect.poll(async()=>{const game=await canonical(peer);return {gold:game.gold,held:game.inventory.Lyra.filter(row=>row.id===weapon).length,
    stock:game.equipmentDecks.Common.filter(id=>id===weapon).length};}).toEqual({gold:100-price,held:1,stock:0});
   await owner.evaluate(()=>openInventoryScreen('inventory'));
   const inventory=owner.locator('#inventoryOverlay');
   const weaponName=await owner.evaluate(id=>equipmentById(id).name,weapon);
   await inventory.locator('#inventoryList .invCard').filter({hasText:weaponName}).getByRole('button',{name:'Equip',exact:true}).click();
   await expect.poll(async()=>(await canonical(peer)).equipped.Lyra.Weapon).toBe(weapon);
   await inventory.getByRole('button',{name:'Close',exact:true}).click();
   if(moveFirst){
    await owner.evaluate(()=>moveLyra(1,0));
    await expect.poll(async()=>(await canonical(peer)).lyra.x).toBe(1);
   }
   const funds=await canonical(peer),hitButton=owner.locator('#attack');
   const events=()=>owner.evaluate(()=>enemyAudit1074.commands.filter(entry=>entry.message.type==='COMBAT_COMMAND')
    .flatMap(entry=>entry.message.data.enemyEvents1074||[]).filter(event=>event.attack?.isAttack));
   await hitButton.click();
   await expect.poll(events).toHaveLength(1);
   const [first]=await events(),basis=first.attack.encounterPiercing1061;
   expect(basis).toMatchObject({weapon,armor:2,remainingArmor:2,ignored:1,minimum:1});
   expect(first.incoming).toBe(Math.max(1,basis.withoutBonus));
   expect(first.afterDamage).toBe(Math.max(1,basis.withoutBonus+1));
   await expect.poll(async()=>hp(await canonical(peer))).toBe(hp(funds)-first.afterDamage);
   await hitButton.click();
   await expect.poll(events).toHaveLength(2);
   const [,second]=await events();
   expect(second.attack.encounterPiercing1061).toBeUndefined();
   await expect.poll(async()=>hp(await canonical(peer))).toBe(hp(funds)-first.afterDamage-second.afterDamage);
   await reload(room,0);
   const saved=await canonical(owner),uses=saved.enemyRules1074.receipts.encounterPiercing1061.Lyra[weapon];
   expect(Object.values(uses)).toEqual([{eventId:first.attack.eventId}]);
   expect(saved.equipped.Lyra.Weapon).toBe(weapon);expect(saved.gold).toBe(100-price);
   expect(hp(saved)).toBe(hp(funds)-first.afterDamage-second.afterDamage);
   await info.attach('stock-and-armor-math',{body:JSON.stringify({price,first,second,uses},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });

for(const [weapon,price,printedDamage,moveFirst] of [['EQ128',40,5,false],['EQ131',35,4,true]])
 test(`${weapon} native solo stocked purchase, paid Attack Armor and save reload`,async({browser},info)=>{
  const hero='Lyra',encounter=`solo-armor-pierce-${weapon}`;
  const room=await setup(browser,{quest:'Q003',party:[hero],actor:hero,turnActions:{Lyra:5},gold:100,
   heroes:{Lyra:{key:'0,0'}},searchCard:'SD080',activeEncounterToken:encounter,
   tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest'],searchCount:0,searchLimit:1,revealed:true}},
   enemies:[{id:'E025',key:'1,0',patch:{hp:35,max:35,move:0}}]});
  const [page]=room.pages;
  const read=()=>page.evaluate(weapon=>({
   connected:mpConnected(),gold:g.gold,stock:g.equipmentDecks.Common.filter(id=>id===weapon).length,
   held:g.inventory.Lyra.filter(row=>row.id===weapon).length,equipped:g.equipped.Lyra.Weapon,
   actions:heroActionCount('Lyra'),hp:g.tiles['1,0'].enemies[0].hp,encounter:g.activeEncounter320.token,
   uses:g.enemyRules1074?.receipts?.encounterPiercing1061?.Lyra?.[weapon]??{},
  }),weapon);
  const watchHits=()=>page.evaluate(()=>{
   const world=ascEnemyWorld1074,damageEnemy=world.damageEnemy;
   enemyAudit1074.soloPiercingAttacks=[];
   world.damageEnemy=function(game,enemy,amount,attack){
    const result=damageEnemy.apply(this,arguments);
    if(attack.attackerId==='Lyra'&&attack.isAttack===true&&enemyId322(enemy)==='E025'){
     enemyAudit1074.soloPiercingAttacks.push({amount,damage:result.damage,eventId:attack.eventId,quote:attack.encounterPiercing1061});
    }
    return result;
   };
  });
  const hits=()=>page.evaluate(()=>enemyAudit1074.soloPiercingAttacks);
  try{
   expect(await read()).toMatchObject({connected:false,gold:100,stock:1,held:0,encounter});
   await page.locator('#search').click();await page.waitForFunction(()=>pSearch?.card?.id==='SD080');
   await page.locator('#resolveSearch').click();await page.waitForFunction(()=>g.activeMerchant?.sourceCard==='SD080');
   await page.locator('#merchantSearch3351').fill(weapon);
   await page.locator('#merchantList .invCard').filter({hasText:weapon}).getByRole('button',{name:`Buy ${price}`,exact:true}).click();
   await expect.poll(read).toMatchObject({gold:100-price,stock:0,held:1});
   await page.evaluate(()=>openInventoryScreen('inventory'));
   const inventory=page.locator('#inventoryOverlay');
   const weaponName=await page.evaluate(id=>equipmentById(id).name,weapon);
   await inventory.locator('#inventoryList .invCard').filter({hasText:weaponName}).getByRole('button',{name:'Equip',exact:true}).click();
   await expect.poll(read).toMatchObject({equipped:weapon});
   await inventory.getByRole('button',{name:'Close',exact:true}).click();
   if(moveFirst)await page.evaluate(()=>moveLyra(1,0));
   const before=await read();
   await watchHits();await page.locator('#attack').click();
   await expect.poll(hits).toHaveLength(1);
   const [first]=await hits(),spent=await read();
   expect(first).toMatchObject({amount:printedDamage+1,damage:printedDamage+1,
    quote:{weapon,armor:2,remainingArmor:2,ignored:1,minimum:1,withoutBonus:printedDamage}});
   expect(spent).toMatchObject({hp:before.hp-first.damage,actions:before.actions-1,encounter});
   expect(spent.uses).toEqual({[first.quote.encounter]:{eventId:first.eventId}});

   const downloaded=page.waitForEvent('download');
   await page.evaluate(()=>saveGameFile());
   const file=await downloaded,filePath=await file.path();
   expect(JSON.parse(fs.readFileSync(filePath,'utf8'))).toMatchObject({format:'ascendance-save',room:null});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
   await observe(page);
   const chooser=page.waitForEvent('filechooser');
   await page.evaluate(hero=>{lobbySetMultiplayerControls('local','LOCALENEMIES1074',hero);lobbyClose();loadGameFile()},hero);
   await (await chooser).setFiles(filePath);
   await page.waitForFunction(token=>g.activeEncounter320?.token===token,encounter);
   await expect.poll(read).toEqual(spent);

   await watchHits();await page.locator('#attack').click();
   await expect.poll(hits).toHaveLength(1);
   const [second]=await hits(),after=await read();
   expect(second).toMatchObject({amount:printedDamage,damage:printedDamage});
   expect(second.quote).toBeUndefined();
   expect(after).toEqual({...spent,hp:spent.hp-printedDamage,actions:spent.actions-1});
   await info.attach('solo-stock-and-armor-save',{body:JSON.stringify({price,before,first,spent,second,after},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });

async function selectWardTile(page,tileKey='0,0'){
 const name=await page.evaluate(tileKey=>g.tiles[tileKey].name,tileKey);
 await page.getByRole('dialog',{name:'Arcane Ward',exact:true}).getByRole('button',{name,exact:true}).click();
}
for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ067 Arcane Ward spends 1 and leaves the next card its own price`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:['Vaelis','Aldric'],turnActions:{Vaelis:3},equipped:{Vaelis:{Weapon:'EQ067'}},
  cards:{Vaelis:['H004-019','H004-004']},tiles:{'0,0':{id:'L001'}},enemies:[{id:'E001',patch:{hp:40,max:40}}]},multi);
 const [owner,peer]=room.pages;
 const fields=game=>{
  const body=game.heroRuntimeStates.Vaelis;
  const enemy=Object.values(game.tiles).flatMap(tile=>tile.enemies).find(target=>
   target.enemyUid1074==='fixture-E001-0'||target.roomEnemyId3301==='fixture-E001-0');
  return {round:game.round,actions:body.actions,archmage:body.archmageStaffRound32612??null,
   encounter:game.activeEncounter320?.token??null,discard:body.discard.map(card=>card.id),
   ward:game.arcaneWard3259??null,enemy:enemy?.hp};
 };
 const read=async page=>fields(multi?await canonical(page):await page.evaluate(()=>serializableGameState().game));
 const current=()=>read(owner);
 const hand=owner.locator('#runtimeHeroHand');
 try{
  const before=await current();
  expect(before).toMatchObject({round:3,actions:3,archmage:null,encounter:null,discard:[],ward:null,enemy:40});
  await expect(hand.getByRole('button',{name:'Arcane Surge · 0',exact:true})).toBeVisible();
  await hand.getByRole('button',{name:'Arcane Ward · 1',exact:true}).click();
  await selectWardTile(owner);
  await expect.poll(current).toMatchObject({actions:2,archmage:3,discard:['H004-019'],ward:{owner:'Vaelis',triggers:0},enemy:40});
  const ward=await current();
  if(peer)await expect.poll(()=>read(peer)).toEqual(ward);
  await hand.getByRole('button',{name:'Arcane Surge · 1',exact:true}).click();
  await expect.poll(current).toMatchObject({actions:1,archmage:3,discard:['H004-019','H004-004']});
  const after=await current();
  expect(after.enemy).toBeLessThan(before.enemy);
  expect(after.ward).toEqual(ward.ward);
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(after);
   expect(fields(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(after);
   await reload(room,0);
  }else{
   const save=await owner.evaluate(()=>buildSaveFile('Archmage Arcane Ward'));
   expect(fields(save.state.game)).toEqual(after);
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
   await owner.evaluate(payload=>{lobbySetMultiplayerControls('local','','Vaelis');applyLoadedSave(payload);lobbyClose()},save);
  }
  await expect.poll(current).toEqual(after);
  await info.attach('eq067-ward-then-arcane-surge',{body:JSON.stringify({before,ward,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: unetched Apprentice’s Staff discounts Arcane Ward, remembers it on rejoin, and resets on the next Encounter',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Vaelis','Aldric'],turnActions:{Vaelis:6},equipped:{Vaelis:{Weapon:'EQ061'}},
  activeEncounterToken:'staff-first-encounter',encounterCard:'EN001',
  cards:{Vaelis:['H004-019','H004-004','H004-006','H004-003']},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007',enc:true,visited:false,firstVisitUsed:false,firstVisitTriggered:false}},
  enemies:[{id:'E001',patch:{hp:1,max:1}},{id:'E001',key:'2,0',patch:{name:'Connected Staff target',hp:20,max:20,encounterToken:null}}]},true);
 const [owner,peer]=room.pages;
 const card=name=>owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(name)});
 const history=async()=>{
  const game=await canonical(owner),body=game.heroRuntimeStates.Vaelis;
  return {round:game.round,actions:body.actions,active:game.activeEncounter320?.token??null,
   used:game.enemyRules1074?.runicApprenticeCasts1061?.Vaelis?.encounter??body.apprenticeStaffUsedEncounter32611??null,
   discard:body.discard.map(({id})=>id)};
 };
 try{
  expect(await owner.evaluate(()=>ascEquipmentInstances1061.weaponEtchingDamage(g,'Vaelis','EQ061'))).toBeFalsy();
  await card('Arcane Ward').click();
  await selectWardTile(owner);
  const ward={round:3,actions:5,active:'staff-first-encounter',used:'staff-first-encounter',discard:['H004-019']};
  await expect.poll(history).toEqual(ward);
  await reload(room,0);
  expect(await history()).toEqual(ward);
  await card('Arcane Surge').click();
  await expect.poll(history).toMatchObject({round:3,actions:4,active:null,discard:['H004-019','H004-004']});
  await owner.evaluate(()=>runtimeHeroMove(1,0));
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN001');
  await owner.locator('#resolveEnc').click();
  await owner.waitForFunction(()=>!!g.activeEncounter320?.token&&!pEnc);
  const next=await history();
  expect(next).toMatchObject({round:3,actions:3});
  expect(next.active).not.toBe(ward.active);
  await card('Meteor Shard').click();
  await expect.poll(history).toMatchObject({round:3,actions:2,used:next.active,
   discard:['H004-019','H004-004','H004-006']});
  await reload(room,0);
  expect(await history()).toMatchObject({round:3,actions:2,used:next.active});
  await card('Frost Nova').click();
  const settled={round:3,actions:0,discard:['H004-019','H004-004','H004-006','H004-003']};
  await expect.poll(history).toMatchObject(settled);
  await expect.poll(()=>peer.evaluate(()=>runtimeHeroState('Vaelis').discard.map(({id})=>id))).toEqual(settled.discard);
  await info.attach('unetched-apprentice-staff',{
   body:JSON.stringify({ward,next,settled}),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: unetched Apprentice’s Wand grants Quick Cast once per Round and preserves the use on rejoin',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Vaelis','Aldric'],turnActions:{Vaelis:3},equipped:{Vaelis:{Weapon:'EQ069'}},
  cards:{Vaelis:['H004-001','H004-002','H004-004']},
  deckCards:{Vaelis:['H004-003','H004-005','H004-006','H004-018','H004-020']},tiles:{'0,0':{id:'L001'}},
  enemies:[{id:'E001',patch:{hp:40,max:40}}]},true);
 const [owner,peer]=room.pages;
 const read=async()=>{
  const game=await canonical(owner),body=game.heroRuntimeStates.Vaelis;
  const enemy=Object.values(game.tiles).flatMap(tile=>tile.enemies).find(row=>row.enemyUid1074==='fixture-E001-0');
  return {hp:enemy?.hp,round:game.round,discard:body.discard.map(({id})=>id),
   quickCast:game.enemyRules1074.apprenticeWandCasts1061?.Vaelis?.cardId??null};
 };
 const cast=name=>owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(name)}).click();
 try{
  expect(await owner.evaluate(()=>ascEquipmentInstances1061.weaponEtchingDamage(g,'Vaelis','EQ069'))).toBeFalsy();
  const {printedAttack,armor}=await owner.evaluate(()=>({printedAttack:heroAttackValueFor('Vaelis'),armor:effArmor(g.tiles['0,0'].enemies[0])}));
  const spellDamage=printedAttack+1-armor;
  const first={round:3,hp:40-spellDamage,discard:['H004-001'],quickCast:'H004-001'};
  await cast('Arcane Bolt');
  await expect.poll(read).toEqual(first);
  await reload(room,0);
  expect(await read()).toEqual(first);
  await cast('Arcane Missile');
  const second={round:3,hp:first.hp-spellDamage,discard:['H004-001','H004-002'],quickCast:'H004-001'};
  await expect.poll(read).toEqual(second);
  await finishRound(room);
  await claim(room,'Vaelis');
  await cast('Arcane Surge');
  const next={round:4,hp:second.hp-spellDamage,discard:['H004-001','H004-002','H004-004'],quickCast:'H004-004'};
  await expect.poll(read).toEqual(next);
  await expect.poll(()=>peer.evaluate(()=>Object.values(g.tiles).flatMap(tile=>tile.enemies)
   .find(row=>row.enemyUid1074==='fixture-E001-0')?.hp)).toBe(next.hp);
  await info.attach('unetched-apprentice-wand',{
   body:JSON.stringify({printedAttack,armor,first,second,next}),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: unetched Apprentice’s Wand treats a non-damaging first Spell as the Quick Cast',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Aldric'],turnActions:{Vaelis:3},equipped:{Vaelis:{Weapon:'EQ069'}},
  cards:{Vaelis:['H004-012','H004-001']},deckCards:{Vaelis:['H004-002','H004-004']},
  tiles:{'0,0':{id:'L001',traits:['Arcane'],arcaneUntilRound:3}},enemies:[{id:'E001',patch:{hp:40,max:40}}]},true);
 const [owner]=room.pages;
 const read=async()=>{
  const game=await canonical(owner);
  return {hp:game.tiles['0,0'].enemies[0].hp,discard:game.heroRuntimeStates.Vaelis.discard.map(card=>card.id),
   quickCast:game.enemyRules1074.apprenticeWandCasts1061?.Vaelis?.cardId??null};
 };
 try{
  const damage=await owner.evaluate(()=>heroAttackValueFor('Vaelis')+1-effArmor(g.tiles['0,0'].enemies[0]));
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Intellect/}).click();
  await owner.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true})
   .getByRole('button',{name:/Vaelis/}).click();
  const intellect={hp:40,discard:['H004-012'],quickCast:'H004-012'};
  await expect.poll(read).toEqual(intellect);
  await reload(room,0);
  expect(await read()).toEqual(intellect);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Bolt/}).click();
  const bolt={hp:40-damage,discard:['H004-012','H004-001'],quickCast:'H004-012'};
  await expect.poll(read).toEqual(bolt);
  await info.attach('unetched-apprentice-wand-utility',{body:JSON.stringify({intellect,bolt}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Apprentice’s Wand counts Arcane Barrier during immediate Last Stand before Arcane Bolt`,async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Aldric'],turnActions:{Vaelis:4},equipped:{Vaelis:{Weapon:'EQ069'}},
  cards:{Vaelis:['H004-007','H004-001']},tiles:{'0,0':{id:'L021',traits:[]}},
  enemies:[{id:'E032',patch:{hp:16,armor:0}}]},multi);
 const [owner]=room.pages;
 const read=page=>page.evaluate(()=>{
  const hero=runtimeHeroState('Vaelis'),king=Object.values(g.tiles).flatMap(tile=>tile.enemies)
   .find(enemy=>enemy.enemyUid1074==='fixture-E032-0');
  return {round:g.round,actions:hero.actions,hp:king.hp,armor:effArmor(king),
   discard:hero.discard.map(card=>card.id),receipt:g.enemyRules1074.apprenticeWandCasts1061?.Vaelis?.cardId};
 });
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   if(dialog.type()==='prompt'){
    const king=dialog.message().split('\n').find(line=>line.includes('Goblin King'));
    return dialog.accept(king?.match(/^\s*(\d+)[.)]/)?.[1]||'1');
   }
   return dialog.dismiss();
  });
  await owner.locator('#attack').click();
  const barrier=multi?owner.locator('#reactionOverlay'):owner.getByRole('dialog',{name:'Arcane Barrier',exact:true});
  await barrier.getByRole('button',{name:'Play Arcane Barrier (1 Action)',exact:true}).click();
  if(multi){
   await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_ACTIVATION_ACK1074'));
  }
  await expect.poll(()=>read(owner)).toMatchObject({round:3,actions:2,discard:['H004-007'],receipt:'H004-007'});
  const afterBarrier=await read(owner);
  await reload(room,0);
  expect(await read(owner)).toEqual(afterBarrier);
  const damage=await owner.evaluate(()=>heroAttackValueFor('Vaelis')+(extraArcaneHere('Vaelis')?1:0))-afterBarrier.armor;
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Bolt/}).click();
  const afterBolt={...afterBarrier,hp:afterBarrier.hp-damage,actions:1,
   discard:['H004-007','H004-001']};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(afterBolt);
  await info.attach('apprentice-wand-barrier-then-bolt',{body:JSON.stringify({afterBarrier,afterBolt}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ074 ${multi?'room':'solo'} Accelerate gives Arcane Barrier zero Actions during Last Stand before paid Arcane Bolt`,async({browser},info)=>{
 const token='eq074-arcane-barrier-active-encounter';
 const room=await setup(browser,{party:multi?['Vaelis','Aldric']:['Vaelis'],turnActions:{Vaelis:4},
  heroes:{Aldric:{key:'-2,0'}},equipped:{Vaelis:{Weapon:'EQ074'}},cards:{Vaelis:['H004-007','H004-001']},
  tiles:{'0,0':{id:'L021',traits:[]}},activeEncounterToken:token,enemies:[{id:'E032',patch:{hp:16,armor:0}}]},multi);
 const [owner,peer]=room.pages,soloChoices=[];
 const snapshot=game=>{
  const unit=game.heroRuntimeStates.Vaelis,king=game.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='fixture-E032-0');
  return {actions:unit.actions,health:unit.hp,round:game.round,king:king.hp,
   weapon:game.equipped.Vaelis.Weapon,stocked:game.equipmentDecks.Epic.includes('EQ074'),
   encounter:game.activeEncounter320?.token??null,accelerated:unit.wandTimeEncounter32612??null,
   hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid)};
 };
 const read=page=>page.evaluate(fn=>(0,eval)(`(${fn})`)(g),snapshot.toString());
 const confirmText='Play Arcane Barrier for 0 Actions?';
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   if(!multi&&dialog.type()==='confirm'&&dialog.message().includes('Play Arcane Barrier')){
    soloChoices.push(dialog.message());
    return dialog.message().includes(confirmText)?dialog.accept():dialog.dismiss();
   }
   return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
  });
  await owner.evaluate(()=>{Math.random=()=>0.5});
  const before=await read(owner),[barrier,bolt]=before.hand;
  expect(before).toMatchObject({actions:4,round:3,king:16,weapon:'EQ074',stocked:false,encounter:token,accelerated:null,discard:[]});
  expect([barrier,bolt]).toEqual([expect.stringContaining('H004-007'),expect.stringContaining('H004-001')]);
  await owner.locator('#attack').click();
  if(multi){
   const overlay=owner.locator('#reactionOverlay');
   await expect(peer.locator('#reactionOverlay')).toBeHidden();
   await overlay.getByRole('button',{name:'Play Arcane Barrier (0 Actions)',exact:true}).click();
   await owner.waitForFunction(()=>enemyAudit1074.packets.some(packet=>packet.type==='ENEMY_ACTIVATION_ACK1074'));
  }else await expect.poll(()=>soloChoices).toEqual([expect.stringContaining(confirmText)]);
  await expect.poll(()=>read(owner)).toMatchObject({actions:3,round:3,accelerated:token,hand:[bolt],discard:[barrier]});
  const afterBarrier=await read(owner);
  expect(afterBarrier.king).toBeLessThan(before.king);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(afterBarrier);
  if(multi)expect(snapshot(await canonical(owner))).toEqual(afterBarrier);
  await reload(room);
  expect(await read(owner)).toEqual(afterBarrier);
  const damage=await owner.evaluate(()=>heroAttackValueFor('Vaelis')+(extraArcaneHere('Vaelis')?1:0)-effArmor(g.tiles['0,0'].enemies[0]));
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Bolt · 1',exact:true}).click();
  const final={...afterBarrier,actions:2,king:afterBarrier.king-damage,hand:[],discard:[barrier,bolt]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(final);
  if(multi){
   const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
   expect(snapshot(disk)).toEqual(final);
  }
  await info.attach('eq074-arcane-barrier-then-paid-bolt',{contentType:'application/json',body:JSON.stringify({before,afterBarrier,final,soloChoices})});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const harmful of [false,true])test(
 `${multi?'Room':'Solo'}: EQ069 Soul Shield prevents ${harmful?3:2} damage during Last Stand and spends the Round’s first Spell`,async({browser},info)=>{
 const reduction=harmful?3:2;
 const room=await setup(browser,{party:['Veyra','Aldric'],turnActions:{Veyra:4},equipped:{Veyra:{Weapon:'EQ069'}},
  heroes:{Aldric:{key:'-2,0'}},cards:{Veyra:['H013-015','H013-001']},tiles:{'0,0':{id:'L021',traits:[]}},
  enemies:[{id:'E032',patch:{hp:16,armor:0,conditions:harmful?['Marked']:[]}}]},multi);
 const [owner]=room.pages,dialogs=[];
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Veyra'),king=g.tiles['0,0'].enemies[0];
  return {round:g.round,actions:body.actions,health:body.hp,king:king?.hp,
   conditions:(king?.conditions||[]).map(ascStatusRules33627.name),hand:body.hand.map(({uid})=>uid),
   discard:body.discard.map(({uid})=>uid),receipt:g.enemyRules1074.apprenticeWandCasts1061?.Veyra??null};
 });
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   const text=dialog.message();dialogs.push(text);
   if(dialog.type()==='prompt'){
    const row=text.split(/\\n|\n/).find(line=>line.includes('Goblin King')&&/^\s*\d+[.)]/.test(line));
    const selected=row?.match(/^\s*(\d+)/)?.[1];
    return selected?dialog.accept(selected):dialog.dismiss();
   }
   return dialog.dismiss();
  });
  await owner.evaluate(()=>{Math.random=()=>0.5});
  const before=await read(owner),[shield,bolt]=before.hand;
  expect(before).toMatchObject({round:3,actions:4,king:16,discard:[],receipt:null});
  expect(before.conditions.includes('Marked')).toBe(harmful);
  await owner.locator('#attack').click();
  const soulShield=multi?owner.locator('#reactionOverlay'):owner.getByRole('dialog',{name:'Soul Shield',exact:true});
  await soulShield.getByRole('button',{name:`Prevent up to ${reduction} damage (1 Action)`,exact:true}).click();
  if(multi)await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_ACTIVATION_ACK1074'));
  expect(dialogs.filter(text=>text.includes('Play Soul Shield'))).toEqual([]);
  const receipt={cardId:'H013-015',cardUid:shield,round:3};
  await expect.poll(()=>read(owner)).toMatchObject({round:3,actions:2,hand:[bolt],discard:[shield],receipt});
  const reaction=await owner.evaluate(()=>enemyAudit1074.attacks.find(hit=>hit.enemy==='E032'&&hit.hero==='Veyra'));
  expect(reaction.rawDamage).toBeGreaterThan(reduction);
  const afterShield=await read(owner);
  expect(afterShield.health).toBe(before.health-reaction.rawDamage+reduction);
  expect(afterShield.king).toBeLessThan(before.king);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(afterShield);
  await reload(room);
  await expect.poll(()=>read(owner)).toEqual(afterShield);
  const target=await owner.evaluate(()=>{
   const king=g.tiles['0,0'].enemies[0],held=runtimeHeroState('Veyra').hand.find(card=>card.id==='H013-001');
   const position=heroPos('Veyra'),marked=hasCond(king,'Marked')&&Number(king.markedUntilRound||0)>=g.round;
   return {uid:king.enemyUid1074,distance:graphDistance(position.x,position.y,0,0),range:held.range,
    living:Object.values(g.tiles).flatMap(tile=>tile.enemies).filter(enemy=>enemy.hp>0).map(enemy=>enemy.enemyUid1074),
    damage:Math.max(0,heroAttackValueFor('Veyra')+1+Number(marked)-effArmor(king))};
  });
  expect(target).toMatchObject({uid:'fixture-E032-0',range:'Within 2 Connections',living:['fixture-E032-0']});
  expect(target.distance).toBeLessThanOrEqual(2);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Shadow Bolt/}).click();
  const afterBolt={...afterShield,king:afterShield.king-target.damage,actions:1,hand:[],discard:[shield,bolt]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(afterBolt);
  await info.attach('eq069-soul-shield-first-spell',{
   body:JSON.stringify({before,reaction,reduction,afterShield,target,afterBolt,dialogs},null,2),contentType:'application/json',
  });
 }finally{await room.close()}
});

for(const accept of [false,true])test(`Solo: an ordinary Enemy Attack ${accept?'uses':'declines'} the held Soul Shield with a named button`,async({browser},info)=>{
 const hero='Veyra',room=await setup(browser,{party:[hero],actor:hero,turnActions:{[hero]:2},
  heroes:{[hero]:{hp:16,maxHp:16}},equipped:{[hero]:{Weapon:'EQ069'}},
  cards:{[hero]:['H013-015']},enemies:[{id:'E001',patch:{attack:6,move:0,range:0}}]});
 const [page]=room.pages,systemDialogs=[];
 const read=()=>page.evaluate(()=>{
  const unit=runtimeHeroState('Veyra');
  return {health:unit.hp,round:g.round,actions:unit.actions,hand:unit.hand.map(card=>card.uid),
   discard:unit.discard.map(card=>card.uid),receipt:g.enemyRules1074.apprenticeWandCasts1061?.Veyra??null};
 });
 try{
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>{systemDialogs.push(dialog.message());return dialog.dismiss();});
  const before=await read(),[cardUid]=before.hand;
  expect(before).toMatchObject({health:16,actions:2,hand:[expect.any(String)],discard:[],receipt:null});
  const activation=page.evaluate(async()=>{
   g.phase='Enemy Phase';
   const random=Math.random;Math.random=()=>0.5;
   try{await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);}
   finally{Math.random=random;}
  });
  const shield=page.getByRole('dialog',{name:'Soul Shield',exact:true});
  await expect(shield).toContainText('Goblin Raider would damage Veyra.');
  expect(await read()).toEqual(before);
  await shield.getByRole('button',{name:accept?'Prevent up to 2 damage (1 Action)':'Decline Reaction',exact:true}).click();
  await activation;
  const hit=await page.evaluate(()=>enemyAudit1074.attacks.find(row=>row.enemy==='E001'&&row.hero==='Veyra'));
  expect(hit?.rawDamage).toBeGreaterThan(2);
  const expected={...before,health:before.health-hit.rawDamage+(accept?2:0),actions:before.actions-Number(accept),
   hand:accept?[]:[cardUid],discard:accept?[cardUid]:[],
   receipt:accept?{cardId:'H013-015',cardUid,round:before.round}:null};
  expect(await read()).toEqual(expected);
  await reload(room);
  expect(await read()).toEqual(expected);
  expect(systemDialogs).toEqual([]);
  await info.attach('ordinary-held-soul-shield',{contentType:'application/json',
   body:JSON.stringify({before,attack:hit,after:expected,accept},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room Apprentice’s Wand':'Solo Apprentice’s Staff'}: Blink moves and draws during the King’s immediate Attack`,async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Aldric'],turnActions:{Vaelis:multi?4:1},equipped:{Vaelis:{Weapon:multi?'EQ069':'EQ061'}},
  cards:{Vaelis:['H004-008']},deckCards:{Vaelis:['H004-001','H004-018','H004-012','H004-004']},
  tiles:{'0,0':{id:'L021',traits:[]},'1,0':{id:'L068',name:'Scholar’s Row',traits:['Arcane'],arcaneUntilRound:3,visited:true,revealResolved:true}},
  enemies:[{id:'E032',patch:{hp:16,armor:0}}],activeEncounterToken:'native-blink-encounter'},multi);
 const [owner]=room.pages;
 const read=page=>page.evaluate(()=>{
  const unit=runtimeHeroState('Vaelis'),king=Object.values(g.tiles).flatMap(tile=>tile.enemies)
   .find(enemy=>enemy.enemyUid1074==='fixture-E032-0');
  return {round:g.round,x:unit.x,actions:unit.actions,hp:unit.hp,kingHp:king.hp,hand:unit.hand.map(card=>card.uid),
   discard:unit.discard.map(card=>card.uid),staff:unit.apprenticeStaffUsedEncounter32611,
   wand:g.enemyRules1074.apprenticeWandCasts1061?.Vaelis};
 });
 try{
  const before=await read(owner),draw=await owner.evaluate(()=>runtimeHeroState('Vaelis').deck[0].uid);
  const browserBlinkDialogs=[];
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   const message=dialog.message();
   if(/Blink/.test(message)){browserBlinkDialogs.push(message);return dialog.dismiss();}
   if(dialog.type()==='prompt'){
    const line=message.split('\n').find(line=>line.includes('Goblin King'));
    return dialog.accept(line?.match(/^\s*(\d+)[.)]/)?.[1]||'1');
   }
   return dialog.dismiss();
  });
  await owner.locator('#attack').click();
  if(multi){
   await owner.locator('#reactionOverlay').getByRole('button',{name:'Blink to Scholar’s Row (1 Action)'}).click();
   await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_ACTIVATION_ACK1074'));
  }else{
   const blink=owner.getByRole('dialog',{name:'Blink',exact:true});
   await blink.getByRole('button',{name:'Blink to Scholar’s Row (0 Actions)',exact:true}).click();
  }
  const first=before.hand[0],moved={...before,x:1,actions:multi?2:0,kingHp:13,hand:[...before.hand.slice(1),draw],discard:[first],
   staff:multi?undefined:'native-blink-encounter',wand:multi?{cardId:'H004-008',cardUid:first,round:3}:undefined};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(moved);
  expect(browserBlinkDialogs).toEqual([]);
  await reload(room,0);
  expect(await read(owner)).toEqual(moved);
  if(multi){
   const {damage,bolt}=await owner.evaluate(()=>({damage:heroAttackValueFor('Vaelis')+1,
    bolt:runtimeHeroState('Vaelis').hand.find(card=>card.id==='H004-001').uid}));
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Bolt/}).click();
   const next={...moved,actions:1,kingHp:moved.kingHp-damage,hand:moved.hand.filter(uid=>uid!==bolt),discard:[first,bolt]};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(next);
  }
  await info.attach('blink-immediate-cast',{body:JSON.stringify({before,moved,completed:await read(owner)}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room Apprentice’s Wand':'Solo Apprentice’s Staff'}: Temporal Stasis prevents Drowning Toll defeat and returns Lyra at Vaelis’s turn`,async({browser},info)=>{
 const fixture={party:['Lyra','Vaelis'],turnActions:{Lyra:2,Vaelis:multi?2:1},
  heroes:{Lyra:{key:'0,0',hp:1},Vaelis:{key:'1,0'}},equipped:{Vaelis:{Weapon:multi?'EQ069':'EQ061'}},
  tiles:{'1,0':{id:'L068',name:'Scholar’s Row',traits:['Arcane'],arcaneUntilRound:3,visited:true,revealResolved:true}},
  cards:{Vaelis:['H004-011']},deckCards:{Lyra:['H002-001','H002-002','H002-003','H002-004'],Vaelis:['H004-001','H004-002','H004-003']},
  enemies:[{id:'E097',patch:{hp:25,move:0,attack:0}}],activeEncounterToken:'stasis-drowning-toll'};
 const room=await setup(browser,fixture,multi);
 const [host,guest]=room.pages,owner=guest||host;
 const read=page=>page.evaluate(()=>{
  const caster=runtimeHeroState('Vaelis');
  return {round:g.round,x:g.lyra.x,y:g.lyra.y,hp:g.lyra.hp,hand:g.lyraHand.map(card=>card.uid),top:g.lyraDeck[0]?.uid,
   marker:g.lyra.temporalStasis33611,hidden:!heroCanBeEnemyTarget('Lyra'),used:caster.discard.find(card=>card.id==='H004-011')?.uid,
   staff:caster.apprenticeStaffUsedEncounter32611,wand:g.enemyRules1074.apprenticeWandCasts1061?.Vaelis};
 });
 try{
  const phase=finishRound(room);
  if(multi){
   await expect(owner.locator('#reactionOverlay')).toContainText('would reduce Lyra to 0 Health');
   await expect(host.locator('#reactionOverlay')).toBeHidden();
   await owner.locator('#reactionOverlay').getByRole('button',{name:'Play Temporal Stasis (2 Actions)'}).click();
  }else{
   const stasis=owner.getByRole('dialog',{name:'Temporal Stasis',exact:true});
   await expect(stasis).toContainText('Lyra would be defeated.');
   await stasis.getByRole('button',{name:'Play Temporal Stasis (1 Action)',exact:true}).click();
  }
  await phase;
  await expect.poll(()=>read(owner)).toMatchObject({x:9999,y:9999,hp:1,hidden:true,marker:{from:'0,0',draw:true},used:expect.any(String)});
  const waiting=await read(owner);
  await reload(room,0);
  expect(await read(host)).toEqual(waiting);
  await host.setViewportSize({width:390,height:844});
  await expect(host.locator('#phoneLocation1074')).toHaveText('Temporal Stasis');
  await claim(room,'Vaelis');
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:0,y:0,hp:1,hidden:false,marker:undefined,
   hand:[...waiting.hand,waiting.top],used:waiting.used});
  const restored=await read(owner);
  if(multi)expect(restored.wand).toMatchObject({cardId:'H004-011',cardUid:waiting.used,round:3});
  else expect(restored.staff).toBe('stasis-drowning-toll');
  await info.attach('temporal-stasis-next-start',{body:JSON.stringify({waiting,restored}),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room Temporal Stasis retains the Arcane draw when Vaelis moves away before the next turn',async({browser},info)=>{
 const room=await setup(browser,{party:['Vaelis','Lyra'],turnActions:{Vaelis:5},
  heroes:{Vaelis:{key:'1,0'},Lyra:{key:'0,0',hp:1}},equipped:{Vaelis:{Weapon:'EQ069'}},
  tiles:{'1,0':{id:'L068',name:'Scholar’s Row',traits:['Arcane'],arcaneUntilRound:3,visited:true,revealResolved:true}},
  cards:{Vaelis:['H004-011']},deckCards:{Lyra:['H002-001','H002-002','H002-003','H002-004']},
  enemies:[{id:'E032',patch:{hp:16,armor:0,move:0}}]},true);
 const [owner,victim]=room.pages;
 const read=page=>page.evaluate(()=>({round:g.round,caster:heroPos('Vaelis').x,victim:heroPos('Lyra').x,hp:g.lyra.hp,
  marker:g.lyra.temporalStasis33611,top:g.lyraDeck[0]?.uid,hand:g.lyraHand.map(card=>card.uid)}));
 try{
  await owner.locator('#attack').click();
  await owner.locator('#reactionOverlay').getByRole('button',{name:'Play Temporal Stasis (2 Actions)'}).click();
  await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_ACTIVATION_ACK1074'));
  await expect.poll(()=>read(victim)).toMatchObject({round:3,caster:1,victim:9999,hp:1,marker:{from:'0,0',draw:true}});
  await owner.evaluate(()=>runtimeHeroMove(2,0));
  await expect.poll(()=>read(victim)).toMatchObject({round:3,caster:2,victim:9999,hp:1});
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await expect.poll(()=>read(victim)).toMatchObject({round:4,caster:2,victim:9999,hp:1});
  const waiting=await read(victim);
  await claim(room,'Vaelis');
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({round:4,caster:2,victim:0,hp:1,
   marker:undefined,hand:[...waiting.hand,waiting.top]});
  await info.attach('temporal-stasis-arcane-cast',{body:JSON.stringify({waiting,returned:await read(victim)}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const prevented of [false,true])test(
 `EQ048 native paid Quick Shot uses a different named target ${prevented?'after a prevented opening':'after a paid Move'} in ${multi?'two clients':'solo'}`,
 async({browser},info)=>{
  const openingKey=prevented?'3,0':'4,0',secondaryKey=prevented?'2,0':'3,0';
  const room=await setup(browser,{party:['Rowan','Aldric'],actor:'Rowan',turnActions:{Rowan:3},
   cards:{Rowan:['H005-002']},equipped:{Rowan:{Weapon:'EQ048'}},equippedInstances:{Rowan:{Weapon:{
    id:'EQ048',kind:'equipment',key:'equipment:EQ048',qty:1,instanceId:'native-rowan-quick-shot-bow'}}},
   tiles:{'0,0':{id:'L004'},'1,0':{id:'L004'},'2,0':{id:'L004'},
    '3,0':{id:'L004',edges:{W:true,E:!prevented}},'4,0':{id:'L004',name:'Quick Shot outer road',edges:{W:true}}},
   enemies:[
    {id:prevented?'E031':'E001',key:openingKey,patch:{name:'Quick Shot opener',hp:30,max:30,armor:0}},
    {id:'E001',key:secondaryKey,patch:{name:'Rapid Shot target',hp:30,max:30,armor:0}},
    {id:'E001',key:openingKey,patch:{name:'Beyond Recurve range',hp:30,max:30,armor:0}},
   ]},multi);
  const [owner,peer]=room.pages,dialogs=[];
  owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  const read=page=>page.evaluate(()=>{
   const unit=runtimeHeroState('Rowan');
   return {round:g.round,actions:heroActionCount('Rowan'),x:heroPos('Rowan').x,
    hand:unit.hand.filter(card=>card.id==='H005-002').map(card=>card.uid),
    discard:unit.discard.filter(card=>card.id==='H005-002').map(card=>card.uid),
    stock:g.equipmentDecks.Rare.filter(id=>id==='EQ048').length,
    health:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp])))};
  });
  const play=owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Quick Shot\b/});
  const move=async()=>owner.locator('#board .tile[data-key="1,0"] .tname').click();
  const target=owner.getByRole('dialog',{name:'Quick Shot: choose an Enemy',exact:true});
  const rapid=owner.getByRole('dialog',{name:'Recurve Bow — Rapid Shot',exact:true});
  try{
   const initially=await read(owner),[uid]=initially.hand;
   expect(initially).toMatchObject({actions:3,x:0,discard:[]});
   expect(uid).toMatch(/^H005-002-/);
   if(!prevented){
    await move();
    for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({actions:2,x:1});
   }
   const before=await read(owner);
   const amount=await owner.evaluate(()=>heroAttackValueFor('Rowan')-1);
   await play.click();
   await target.getByRole('button',{name:'Cancel',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await play.click();await target.getByRole('button',{name:'Quick Shot opener',exact:true}).click();
   await expect(rapid.getByRole('button',{name:'Quick Shot opener',exact:true})).toHaveCount(0);
   await expect(rapid.getByRole('button',{name:'Beyond Recurve range',exact:true})).toHaveCount(0);
   if(peer){
    expect(await read(peer)).toEqual(before);
    await expect(peer.getByRole('dialog',{name:'Recurve Bow — Rapid Shot',exact:true})).toHaveCount(0);
   }
   await rapid.getByRole('button',{name:'Rapid Shot target',exact:true}).click();
   const settled={...before,actions:before.actions-1,hand:[],discard:[uid],
    health:{'Quick Shot opener':prevented?30:30-amount,'Rapid Shot target':30-amount,'Beyond Recurve range':30}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
   let wire;
   if(peer){
    wire=await owner.evaluate(()=>enemyAudit1074.commands.map(row=>row.message.data)
     .find(packet=>packet.enemyEvents1074?.some(row=>row.attack?.quickShotCard1061)));
    expect(wire?.enemyEvents1074).toHaveLength(2);
    const [opening,secondary]=wire.enemyEvents1074;
    expect(opening.attack.quickShotCard1061).toEqual({cardUid:uid,selectedEnemyId:opening.enemyId});
    expect(secondary.attack.rapidShot1061).toMatchObject({priorEventId:opening.attack.eventId,weaponId:'EQ048'});
    expect(secondary.enemyId).not.toBe(opening.enemyId);
   }
   await reload(room,multi?1:0,{claimTurn:false});
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
   if(prevented){
    if(peer)await claim(room,'Rowan');
    await move();
    for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({...settled,actions:1,x:1});
   }
   expect(dialogs).toEqual([]);
   await info.attach('rowan-quick-shot-rapid-shot',{body:JSON.stringify({initially,before,settled,final:await read(owner),wire}),
    contentType:'application/json'});
  }finally{await room.close()}
});

for(const multi of [false,true])for(const [cardId,marked,prevented] of [
 ['H005-001',true,false],['H005-001',true,true],['H005-001',false,false],['H005-003',false,false],['H005-003',false,true],
]){
 const cardName=cardId==='H005-001'?"Hunter's Shot":'Pinning Arrow';
 const scenario=prevented?'prevented opening':marked?'Marked opener':cardId==='H005-001'?'Marked follow-up only':'damaging opening';
 test(`EQ048 native paid ${cardName} names two Enemies and preserves the opening effect (${scenario}, ${multi?'two clients':'solo'})`,async({browser},info)=>{
  const instanceId='native-rowan-opening-bow';
  const room=await setup(browser,{party:['Rowan','Aldric'],actor:'Rowan',turnActions:{Rowan:3},
   cards:{Rowan:[cardId]},deckCards:{Rowan:['H005-004','H005-006']},equipped:{Rowan:{Weapon:'EQ048'}},equippedInstances:{Rowan:{Weapon:{
    id:'EQ048',kind:'equipment',key:'equipment:EQ048',qty:1,instanceId}}},
   tiles:{'0,0':{id:'L004'},'1,0':{id:'L004'},'2,0':{id:'L004',edges:{W:true,E:true}},'3,0':{id:'L004',edges:{W:true}}},
   enemies:[
    {id:prevented?'E031':'E001',key:'3,0',patch:{name:'Opening target',hp:30,max:30,armor:0,conditions:marked?['Marked']:[]}},
    {id:'E001',key:'2,0',patch:{name:'Rapid Shot target',hp:30,max:30,armor:0,conditions:['Marked']}},
    {id:'E001',key:'3,0',patch:{name:'Beyond Recurve range',hp:30,max:30,armor:0}},
   ]},multi);
  const [owner,peer]=room.pages,dialogs=[];
  owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  const read=page=>page.evaluate(()=>{
   const unit=runtimeHeroState('Rowan'),S=ascStatusRules33627;
   return {actions:heroActionCount('Rowan'),hand:unit.hand.map(card=>card.uid),deck:unit.deck.map(card=>card.uid),
    discard:unit.discard.map(card=>card.uid),stock:g.equipmentDecks.Rare.filter(id=>id==='EQ048').length,
    targets:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,{
     hp:enemy.hp,marked:S.has(enemy,'Marked'),rooted:S.has(enemy,'Rooted'),duration:enemy.statusDurations33628?.Rooted?.duration??null,
    }])))};
  });
  const play=owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(`^${cardName}\\b`)});
  const picker=owner.getByRole('dialog',{name:`${cardName}: choose an Enemy`,exact:true});
  const rapid=owner.getByRole('dialog',{name:'Recurve Bow — Rapid Shot',exact:true});
  try{
   const before=await read(owner),[uid]=before.hand,[top,...remaining]=before.deck;
   expect(before).toMatchObject({actions:3,hand:[expect.stringMatching(new RegExp(`^${cardId}-`))],discard:[]});
   expect(top).toEqual(expect.any(String));
   const primary=await owner.evaluate(()=>heroAttackValueFor('Rowan'));
   await play.click();await picker.getByRole('button',{name:'Cancel',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await play.click();await picker.getByRole('button',{name:'Opening target',exact:true}).click();
   await expect(rapid.getByRole('button',{name:'Rapid Shot target',exact:true})).toBeVisible();
   await expect(rapid.getByRole('button',{name:'Opening target',exact:true})).toHaveCount(0);
   await expect(rapid.getByRole('button',{name:'Beyond Recurve range',exact:true})).toHaveCount(0);
   if(peer){
    expect(await read(peer)).toEqual(before);
    await expect(peer.getByRole('dialog',{name:'Recurve Bow — Rapid Shot',exact:true})).toHaveCount(0);
   }
   await rapid.getByRole('button',{name:'Rapid Shot target',exact:true}).click();
   const rooted=cardId==='H005-003'&&!prevented,draw=cardId==='H005-001'&&marked;
   const after={...before,actions:2,hand:draw?[top]:[],deck:draw?remaining:before.deck,discard:[uid],targets:{
    ...before.targets,'Opening target':{hp:prevented?30:30-primary,marked,rooted,duration:rooted?'Until the end of its next activation.':null},
    'Rapid Shot target':{...before.targets['Rapid Shot target'],hp:31-primary},
   }};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
   let wire;
   if(peer){
    wire=await owner.evaluate(id=>{
     const claim=ascEnemyHeroAttack1074.paidRecurveBowCard1061(id).claim;
     const packet=enemyAudit1074.commands.map(row=>row.message.data)
      .find(row=>row.enemyEvents1074?.some(event=>event.attack?.[claim]));
     return {claim,id:packet?.id,events:packet?.enemyEvents1074.filter(event=>event.attack?.isAttack)};
    },cardId);
    const [first,follow]=wire.events;
    expect(wire.events).toHaveLength(2);
    expect(first.attack[wire.claim]).toEqual({cardUid:uid,selectedEnemyId:first.enemyId});
    expect(follow.attack[wire.claim]).toBeUndefined();
    expect([first.incoming,follow.incoming]).toEqual([primary,primary-1]);
    expect(follow.attack).toMatchObject({equipmentCard1061:'BASIC-EQ',rapidShot1061:{priorEventId:first.attack.eventId,weaponId:'EQ048',instanceId}});
    expect(follow.enemyId).not.toBe(first.enemyId);
    await expect.poll(()=>owner.evaluate(id=>enemyAudit1074.packets.some(message=>message.type==='COMBAT_COMMAND_ACK'&&message.data?.id===id),wire.id)).toBe(true);
   }
   await reload(room,multi?1:0,{claimTurn:false});
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
   expect(dialogs).toEqual([]);
   await info.attach('rowan-bow-opening-and-rapid-shot',{body:JSON.stringify({cardId,before,after:await read(owner),wire}),
    contentType:'application/json'});
  }finally{await room.close()}
 });
}

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ053 Light Crossbow combines its 1 Armor bypass with the independent Armor Piercer card`,async({browser},info)=>{
 const room=await setup(browser,{party:['Rowan','Aldric'],turnActions:{Rowan:3},cards:{Rowan:['H005-005']},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'}},equipped:{Rowan:{Weapon:'EQ053'}},
  enemies:[{id:'E018',key:'1,0',patch:{hp:40,max:40}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({hp:g.tiles['1,0'].enemies[0].hp,actions:heroActionCount('Rowan'),
  discarded:runtimeHeroState('Rowan').discard.filter(card=>card.id==='H005-005').length}));
 try{
  const {value,terrain}=await owner.evaluate(()=>({value:heroAttackValueFor('Rowan'),
   terrain:locationRangedAttackModifier(g.tiles['0,0'],g.tiles['1,0'],'Rowan').mod}));
  expect(terrain).toBe(0);
  await expect.poll(()=>read(owner)).toEqual({hp:40,actions:3,discarded:0});
  const basic=owner.locator('#attack');
  await expect(basic).toBeEnabled();
  await basic.evaluate(element=>element.click());
  const afterBasic={hp:40-(value-2),actions:2,discarded:0};
  await expect.poll(()=>read(owner)).toEqual(afterBasic);
  await expect(owner.locator('#log')).toContainText(`Enemy Armor 2 · Damage ${value-2}`);
  const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Armor Piercer/}).first();
  await expect(card).toBeEnabled();
  await card.evaluate(element=>element.click());
  const expected={hp:afterBasic.hp-(value+2),actions:0,discarded:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  const checkCommands=()=>owner.evaluate(()=>{
   const sent=enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND'&&
    row.message.data?.enemyEvents1074?.some(event=>event.attack?.attackerId==='Rowan'));
   return sent.map(row=>({weaponAttack:row.message.data.enemyEvents1074[0].attack.isAttack,
    damage:row.message.data.enemyEvents1074[0].afterDamage,
    acknowledged:enemyAudit1074.packets.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===row.message.data.id)}));
  });
  if(peer){
   await expect.poll(checkCommands).toEqual([{weaponAttack:true,damage:value-2,acknowledged:true},{weaponAttack:true,damage:value+2,acknowledged:true}]);
   expect((await canonical(owner)).tiles['1,0'].enemies[0]?.hp).toBe(expected.hp);
  }
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await read(page)).toEqual(expected);
  await info.attach('light-crossbow-armor-deltas',{body:JSON.stringify({value,afterBasic,expected,commands:await checkCommands()},null,2),contentType:'application/json'});
  await evidence(info,room,[{equipment:'EQ053',clauses:['a paid ranged Basic Attack ignores exactly one Armor',
   'the independent H005-005 Hero card adds its own two points of Armor bypass and +2 Attack','the resulting damage and Action payment persist on save or rejoin']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ111 uses Reach and keeps one Brace through Enemy entry and the next Round`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Lyra'],round:3,turnActions:{Aldric:3},
  tiles:{'0,0':{id:'L007',name:'Abandoned Campsite',terrain:'Forest',revealed:true},
   '1,0':{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true}},equipped:{Aldric:{Weapon:'EQ111'}},
  enemies:[{id:'E001',key:'1,0',patch:{hp:45,max:45}}]},multi);
 const [owner,peer]=room.pages;
 const inspect=()=>owner.evaluate(()=>{
  const match=ascEnemyWorld1074.all(g).find(({en})=>enemyId322(en)==='E001');
  return {key:match?.key,hp:match?.en.hp,base:heroAttackValueFor('Aldric'),armor:match?effArmor(match.en):null,
   enemy:match?.en&&(match.en.enemyUid1074||match.en.roomEnemyId3301),round:g.round,
   actions:heroActionCount('Aldric'),brace:g.militiaSpearBrace1061?.targetsByHero?.Aldric||[]};
 });
 const click=async()=>{
  const attack=owner.locator('#attack');
  await expect(attack).toBeEnabled();
  await attack.evaluate(element=>element.click());
 };
 try{
  const before=await inspect();
  expect(before).toMatchObject({key:'1,0',hp:45,actions:3,brace:[]});
  await click();
  const firstHp=before.hp-Math.max(1,before.base-before.armor);
  await expect.poll(inspect).toMatchObject({key:'1,0',hp:firstHp,actions:2,brace:[]});
  await Promise.all([finishRound(room),owner.locator('#reactionOverlay #declineReaction').click({timeout:10000})]);
  await expect.poll(inspect).toMatchObject({key:'0,0',hp:firstHp,round:4,brace:[before.enemy]});
  await reload(room);
  await claim(room,'Aldric');
  const armed=await inspect();
  expect(armed).toMatchObject({key:'0,0',hp:firstHp,round:4,brace:[before.enemy]});
  if(peer)expect((await canonical(peer)).militiaSpearBrace1061?.targetsByHero?.Aldric).toEqual([before.enemy]);
  await click();
  const bracedHp=armed.hp-Math.max(1,armed.base+1-armed.armor);
  await expect.poll(inspect).toMatchObject({key:'0,0',hp:bracedHp,actions:armed.actions-1,brace:[]});
  const now=await inspect();
  await click();
  const settled=now.hp-Math.max(1,now.base-now.armor);
  await expect.poll(inspect).toMatchObject({key:'0,0',hp:settled,actions:now.actions-1,brace:[]});
  if(peer){
   const saved=await canonical(peer);
   expect(saved.militiaSpearBrace1061).toBeUndefined();
   expect(saved.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074===before.enemy||enemy.roomEnemyId3301===before.enemy).hp).toBe(settled);
  }
  await info.attach('militia-spear-native',{body:JSON.stringify({before,firstHp,armed,bracedHp,settled},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ138 Close Guard protects the wearer against the first entering Enemy once`,async({browser},info)=>{
 const room=await setup(browser,{party:multi?['Aldric','Lyra']:['Aldric'],round:3,
  heroes:{Lyra:{key:'-2,0'}},equipped:{Aldric:{Armor:'EQ138'}},
  enemies:[{id:'E001',key:'1,0'}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const foe=ascEnemyWorld1074.all(g).find(({en})=>enemyId322(en)==='E001');
  return {round:g.round,hp:g.hp,key:foe?.key,uid:foe?.uid,inherentArmor:equipmentArmor('Aldric'),
   armor:aldricArmor(),guard:g.brigandineCloseGuard1061||null,
   lines:g.adventureLog.filter(line=>line.startsWith('ENEMY ATTACK —')||line.includes('Brigandine Vest — Close Guard'))};
 });
 const completeRound=async()=>{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.99});
  const end=finishRound(room),decline=owner.locator('#reactionOverlay #declineReaction');
  if(await Promise.race([end.then(()=>false),decline.waitFor({state:'visible',timeout:10000}).then(()=>true)]))
   await decline.click();
  await end;
 };
 const check=damageLine=>damageLine?.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/)?.slice(1).map(Number);
 try{
  const before=await read(owner);
  expect(before).toMatchObject({round:3,key:'1,0',inherentArmor:2,guard:null});
  await completeRound();
  const first=await read(owner),attacks=first.lines.filter(line=>line.startsWith('ENEMY ATTACK — Goblin Raider'));
  expect(attacks).toHaveLength(1);
  const [die,attack,armor,damage]=check(attacks[0])||[];
  expect(armor).toBe(before.armor+1);
  expect(damage).toBe(Math.max(1,die+attack-armor));
  expect(first).toMatchObject({round:4,key:'0,0',hp:before.hp-damage});
  expect(Object.values(first.guard.byHero.Aldric)).toEqual([{enemy:before.uid,round:3,spent:true}]);
  expect(first.lines.filter(line=>line.includes('Brigandine Vest — Close Guard'))).toHaveLength(1);
  if(peer){
   const committed=await canonical(peer);
   expect(committed.brigandineCloseGuard1061).toEqual(first.guard);
   expect(committed.hp).toBe(first.hp);
  }
  await reload(room,multi?1:0);
  expect(await read(peer||owner)).toMatchObject({hp:first.hp,guard:first.guard});
  await completeRound();
  const second=await read(owner),latest=second.lines.find(line=>line.startsWith('ENEMY ATTACK — Goblin Raider'));
  expect(check(latest)?.[2]).toBe(first.armor);
  expect(second).toMatchObject({round:5,hp:first.hp-check(latest)[3],guard:first.guard});
  expect(second.lines.filter(line=>line.includes('Brigandine Vest — Close Guard'))).toHaveLength(1);
  await info.attach('brigandine-close-guard-native',{contentType:'application/json',body:JSON.stringify({before,first,second},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: ordinary EQ070 Basic Attack keeps a lethal Arc Lightning choice in the paid Attack`,async({browser},info)=>{
 const hero='Mira',openingActions=multi?1:2,room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],turnActions:{[hero]:openingActions},
  equipped:{[hero]:{Weapon:'EQ070'}},enemies:[
   {id:'E001',key:'1,0',patch:{name:'Primary Raider',hp:1,max:1}},
   {id:'E001',key:'1,0',patch:{name:'First Nearby Raider',hp:6,max:6}},
   {id:'E001',key:'1,0',patch:{name:'Second Nearby Raider',hp:1,max:1}},
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:6,max:6}},
  ]},multi);
 const [owner,peer]=room.pages,legacyPrompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',async dialog=>{legacyPrompts.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(hero=>({
  round:g.round,phase:g.phase,actions:heroActionCount(hero),kills:g.heroKills3259?.[hero]||0,
  foes:Object.fromEntries(ascEnemyWorld1074.all(g,true).map(({en})=>[en.name,en.hp])),
 }),hero);
 const toFoes=game=>Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).map(en=>[en.name,en.hp]));
 try{
  if(!multi)await owner.evaluate(()=>{g.campaign.instanceId32537||='native-basic-wand-of-sparks';ascStatus33627.syncSolo();});
  const before=await read(owner);
  expect(before).toMatchObject({actions:openingActions,kills:0,foes:{
   'Primary Raider':1,'First Nearby Raider':6,'Second Nearby Raider':1,'Distant Raider':6,
  }});
  const wire=await owner.evaluate(()=>({
   packets:enemyAudit1074.packets.length,commands:enemyAudit1074.commands.length,
   ids:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,ascEnemyWorld1074.arcLightningTargetId(g,en)])),
  }));
  const attack=owner.locator('#attack');
  await expect(attack).toBeEnabled();
  await attack.click();
  await owner.getByRole('dialog',{name:'Choose attack target',exact:true})
   .getByRole('button',{name:'Primary Raider',exact:true}).click();
  const arc=owner.getByRole('dialog',{name:'Wand of Sparks — Arc Lightning',exact:true});
  await expect(arc.getByRole('button')).toHaveCount(2);
  await expect(arc.getByRole('button',{name:'First Nearby Raider',exact:true})).toBeVisible();
  const during=await read(owner);
  expect(during).toMatchObject({round:before.round,phase:'Hero Phase',actions:openingActions-1,kills:0,foes:{...before.foes,'Primary Raider':0}});
  if(peer){
   expect(await read(peer)).toMatchObject({round:before.round,phase:'Hero Phase',actions:1,foes:before.foes});
   expect(await owner.evaluate(({hero,start})=>({actions:ascRoomTurn33618.state()?.actions?.[hero],
    hits:enemyAudit1074.commands.slice(start).filter(row=>row.message.type==='COMBAT_COMMAND').length}),{hero,start:wire.commands}))
    .toEqual({actions:1,hits:0});
  }else{
   const saved=await owner.evaluate(()=>{
    if(!ascendanceCampaignSaves32542.save(true))throw Error('The pre-Attack campaign could not be saved.');
    return ascendanceCampaignSaves32542.list().find(save=>save.id===g.campaign.instanceId32537).game;
   });
   expect(toFoes(saved)).toEqual(before.foes);
   expect(saved.heroRuntimeStates[hero].actions).toBe(openingActions);
  }
  await arc.getByRole('button',{name:'Second Nearby Raider',exact:true}).click();
  const survivors={'First Nearby Raider':6,'Distant Raider':6};
  await expect.poll(async()=>(await read(owner)).foes).toEqual(survivors);
  let evidence;
  if(peer){
   const accepted=({hero,wire})=>{
    const commands=enemyAudit1074.commands.slice(wire.commands).map(row=>row.message).filter(message=>
     message.type==='COMBAT_COMMAND'&&message.data.enemyEvents1074?.some(hit=>hit.attack?.equipmentCard1061==='BASIC'));
    const ack=enemyAudit1074.packets.slice(wire.packets).find(packet=>
     packet.type==='COMBAT_COMMAND_ACK'&&packet.data.id===commands[0]?.data.id);
    const payments=enemyAudit1074.packets.slice(wire.packets).filter(packet=>
     packet.type==='TURN_COMMAND_ACK'&&packet.data.op==='ADJUST_ACTIONS'&&packet.data.hero===hero);
    if(!ack||payments.at(-1)?.data.turn.actions[hero]!==0)return null;
    return {commands:commands.map(row=>row.data),combatAck:ack.data,payments:payments.map(row=>row.data)};
   };
   await expect.poll(()=>owner.evaluate(accepted,{hero,wire})).not.toBeNull();
   evidence=await owner.evaluate(accepted,{hero,wire});
   expect(evidence.payments).toHaveLength(1);
   expect(evidence.commands).toHaveLength(1);
   expect(evidence.commands[0].enemyEvents1074).toEqual([expect.objectContaining({
    enemyId:wire.ids['Primary Raider'],attack:expect.objectContaining({
     equipmentCard1061:'BASIC',damageType:'Lightning',arcLightningTarget1061:wire.ids['Second Nearby Raider'],
    }),
   })]);
   expect(toFoes(await canonical(peer))).toEqual(survivors);
   await reload(room,1,{claimTurn:false});
   expect(await read(peer)).toMatchObject({round:before.round,phase:'Hero Phase',actions:0,foes:survivors});
  }else{
   expect(await read(owner)).toMatchObject({round:before.round,phase:'Hero Phase',actions:openingActions-1,kills:2,foes:survivors});
   await owner.evaluate(()=>{
    if(!ascendanceCampaignSaves32542.save(true))throw Error('The completed Attack could not be saved.');
    const saved=ascendanceCampaignSaves32542.list().find(save=>save.id===g.campaign.instanceId32537);
    applySerializedGameState({game:saved.game});
   });
   expect(await read(owner)).toMatchObject({round:before.round,phase:'Hero Phase',actions:openingActions-1,kills:2,foes:survivors});
  }
  expect(legacyPrompts).toEqual([]);
  await info.attach('ordinary-basic-wand-of-sparks',{contentType:'application/json',
   body:JSON.stringify({before,during,after:await read(owner),evidence},null,2)});
 }finally{await room.close()}
});

for(const scenario of [
 {name:'Shock Cartridge',hero:'Mira',card:'H010-003',multi:false},
 {name:'Arcane Surge',hero:'Vaelis',card:'H004-004',multi:true},
])test(`${scenario.multi?'Room':'Solo'}: EQ070 Arc Lightning from ${scenario.name} and the Wand’s Basic Attack`,async({browser},info)=>{
 test.setTimeout(65000);
 const {hero,card,multi}=scenario;
 const room=await setup(browser,{party:[hero,'Aldric'],turnActions:{[hero]:4},cards:{[hero]:[card]},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest'},
   '1,0':{id:'L007',name:'Abandoned Campsite',terrain:'Forest'},
   '2,0':{id:'L004',name:'River Crossing',terrain:'Forest'}},
  equipped:{[hero]:{Weapon:'EQ070'}},enemies:[
   {id:'E001',key:'1,0',patch:{name:'Primary Raider',hp:35,max:35}},
   {id:'E001',key:'1,0',patch:{name:'First Other Raider',hp:35,max:35}},
   {id:'E001',key:'1,0',patch:{name:'Second Other Raider',hp:35,max:35}},
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:35,max:35}},
   {id:'E001',key:'1,0',patch:{name:'Third Other Raider',hp:35,max:35}},
  ]},multi);
 const [owner,peer]=room.pages,choices=[];
 const read=page=>page.evaluate(()=>Object.fromEntries(ascEnemyWorld1074.all(g).map(({key,en})=>[en.enemyUid1074,{key,hp:en.hp}])));
 const roomHits=()=>owner.evaluate(()=>enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND')
  .flatMap(row=>row.message.data.enemyEvents1074||[]).filter(row=>row.attack?.arcLightningTarget1061)
  .map(row=>({source:row.attack.equipmentCard1061,type:row.attack.damageType,chosen:row.attack.arcLightningTarget1061})));
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  const message=dialog.message();
  if(!multi){choices.push(message);return dialog.dismiss()}
  if(dialog.type()!=='prompt')return dialog.dismiss();
  if(message.startsWith('Wand of Sparks')){
   const choice=message.split('\n').find(line=>line.includes('Second Other Raider'));
   choices.push(choice||'');
   return dialog.accept(choice?.split('.')[0]||'1');
  }
  if(/^Arcane Surge: move/.test(message)){
   const destination=message.split('\n').find(line=>line.includes('River Crossing'));
   return dialog.accept(destination?.split('.')[0]||'1');
  }
  return dialog.accept('1');
 });
 try{
  if(!multi)await owner.evaluate(()=>{g.campaign.instanceId32537||='native-shock-cartridge-lightning';ascStatus33627.syncSolo()});
  const before=await read(owner),ids=Object.keys(before).sort();
  expect(ids).toHaveLength(5);
  const [primary,first,second,distant,third]=ids;
  const button=owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(scenario.name)}).first();
  await expect(button).toBeEnabled();
  await button.evaluate(element=>element.click());
  if(!multi){
   await owner.getByRole('dialog',{name:'Shock Cartridge: choose an Enemy',exact:true})
    .getByRole('button',{name:'Primary Raider — Abandoned Campsite',exact:true}).click();
   const chain=owner.getByRole('dialog',{name:'Wand of Sparks — Arc Lightning',exact:true});
   await expect(chain.getByRole('button')).toHaveCount(3);
   await expect(chain.getByRole('button',{name:'Primary Raider',exact:true})).toHaveCount(0);
   await expect(chain.getByRole('button',{name:'Distant Raider',exact:true})).toHaveCount(0);
   const waiting=await read(owner);
   expect(waiting[primary].hp).toBeLessThan(before[primary].hp);
   expect(waiting[second]).toEqual(before[second]);
   const paid=await owner.evaluate(()=>{
    if(!ascendanceCampaignSaves32542.save(true))throw Error('Shock Cartridge’s paid choice could not be saved.');
    const saved=ascendanceCampaignSaves32542.list().find(save=>save.id===g.campaign.instanceId32537).game;
    const unit=saved.heroRuntimeStates.Mira;
    return {id:unit.miraAttack1069?.card.uid,discard:unit.discard.map(row=>row.uid),actions:unit.actions,
     hp:saved.tiles['1,0'].enemies.map(enemy=>enemy.hp)};
   });
   expect(paid).toMatchObject({id:expect.any(String),actions:3,hp:[35,35,35,35]});
   expect(paid.discard).toEqual([paid.id]);
   await owner.evaluate(()=>{
    const saved=ascendanceCampaignSaves32542.list().find(save=>save.id===g.campaign.instanceId32537).game;
    applySerializedGameState({game:saved});render();
   });
   await expect(chain).toBeHidden();
   expect(await read(owner)).toEqual(before);
   await owner.getByRole('button',{name:'Resolve Shock Cartridge Attack',exact:true}).click();
   const selected=chain.getByRole('button',{name:'Second Other Raider',exact:true});
   await expect(selected).toBeEnabled();
   await selected.click();
   await expect.poll(()=>owner.evaluate(()=>{
    const unit=runtimeHeroState('Mira');
    return {actions:unit.actions,discard:unit.discard.map(row=>row.uid),pending:!!unit.miraAttack1069};
   })).toEqual({actions:paid.actions,discard:paid.discard,pending:false});
  }
  await expect.poll(async()=>(await read(owner))[second]?.hp).toBe(34);
  await expect.poll(async()=>(await read(owner))[primary]?.key).toBe(multi?'2,0':'1,0');
  const after=await read(owner);
  expect(after[primary].hp).toBeLessThan(35);
  expect(after[first].hp).toBe(35);
  expect(after[distant].hp).toBe(35);
  expect(after[third].hp).toBe(35);
  if(multi)expect(choices[0]).toContain('Second Other Raider');
  else expect(choices).toEqual([]);
  if(peer)await expect.poll(()=>read(peer)).toEqual(after);
  const firstTyped=multi?await roomHits():[];
  if(peer)expect(firstTyped).toEqual([expect.objectContaining({source:card,type:'Lightning'})]);
  await reload(room);
  if(peer)await claim(room,hero);
  expect(await read(owner)).toEqual(after);
  const basic=owner.locator('#attack');
  await expect(basic).toBeEnabled();
  const actionsBefore=await owner.evaluate(hero=>heroActionCount(hero),hero);
  await basic.evaluate(element=>element.click());
  const primaryChoice=owner.getByRole('dialog',{name:'Choose attack target'});
  const primaryLabel=multi?'First Other Raider':'Primary Raider';
  await primaryChoice.getByRole('button',{name:primaryLabel,exact:true}).click();
  const arc=owner.getByRole('dialog',{name:'Wand of Sparks — Arc Lightning'});
  const targetLabel=multi?'Second Other Raider':'First Other Raider';
  await expect(arc).toBeVisible();
  await expect(arc.getByRole('button',{name:'Third Other Raider',exact:true})).toBeVisible();
  await expect(arc.getByRole('button',{name:'Distant Raider',exact:true})).toHaveCount(0);
  await expect(arc.getByRole('button',{name:'Cancel',exact:true})).toHaveCount(0);
  const beforeArc=await read(owner);
  expect(beforeArc[multi?first:primary].hp).toBeLessThan(after[multi?first:primary].hp);
  expect(beforeArc[multi?second:first]).toEqual(after[multi?second:first]);
  if(peer){
   expect(await read(peer)).toEqual(after);
   expect(await roomHits()).toEqual([]);
   expect(await owner.evaluate(hero=>ascRoomTurn33618.state()?.actions?.[hero],hero)).toBe(actionsBefore);
  }
  await arc.getByRole('button',{name:targetLabel,exact:true}).click();
  if(multi){
   await expect.poll(async()=>(await read(owner))[second]?.hp).toBe(33);
   const final=await read(owner);
   expect(final[first].hp).toBeLessThan(35);
   expect(final[primary].hp).toBe(after[primary].hp);
   expect(final[distant].hp).toBe(35);
   expect(final[third].hp).toBe(35);
   await expect.poll(()=>read(peer)).toEqual(final);
   expect(await roomHits()).toEqual([expect.objectContaining({source:'BASIC',type:'Lightning'})]);
  }else{
   await expect.poll(async()=>(await read(owner))[first]?.hp).toBe(34);
   const final=await read(owner);
   expect(final[primary].hp).toBeLessThan(after[primary].hp);
   expect(final[second].hp).toBe(34);
   expect(final[distant].hp).toBe(35);
   expect(final[third].hp).toBe(35);
  }
  expect(choices).toHaveLength(multi?1:0);
  await expect.poll(()=>owner.evaluate(hero=>heroActionCount(hero),hero)).toBe(actionsBefore-1);
  if(peer)await expect.poll(()=>owner.evaluate(hero=>ascRoomTurn33618.state()?.actions?.[hero],hero)).toBe(actionsBefore-1);
  await info.attach('wand-of-sparks-native',{body:JSON.stringify({before,after,beforeArc,final:await read(owner),choices,primaryLabel,targetLabel,firstTyped},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: H010-003 Shock Cartridge pays for the real interceptor and expires at Round end`,async({browser},info)=>{
 test.setTimeout(65000);
 const hero='Mira',card='H010-003';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],turnActions:{[hero]:3},cards:{[hero]:[card,card]},
  deckCards:{[hero]:['H010-001','H010-002','H010-004','H010-005','H010-006','H010-007','H010-008']},
  enemies:[
   {id:'E031',key:'1,0',patch:{name:'Ethereal Forest Spirit',hp:20,max:20,armor:0,move:0}},
   {id:'E010',key:'2,0',patch:{name:'Shielded War Chief',hp:4,max:4,armor:0,move:0}},
   {id:'E018',key:'2,0',patch:{name:'Intercepting Bodyguard',hp:24,max:24,armor:0,move:0}},
   {id:'E001',key:'3,0',patch:{name:'Three-Connection Raider',hp:16,max:16,armor:0,move:0}},
  ]},multi);
 const [owner,peer]=room.pages,prompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',async dialog=>{prompts.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(({hero,card})=>{
  const S=ascStatusRules33627,body=S.body(g,hero);
  return {round:g.round,actions:heroActionCount(hero),
   hand:body.hand.filter(row=>row.id===card).map(row=>row.uid),discard:body.discard.filter(row=>row.id===card).map(row=>row.uid),
   foes:Object.fromEntries(ascEnemyWorld1074.all(g,true).map(({en})=>[en.name,{
    hp:en.hp,shocked:S.has(en,'Shocked'),duration:en.statusDurations33628?.Shocked?.sources?.find(row=>row.source===card)||null,
   }]))};
 },{hero,card});
 const play=async label=>{
  const button=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Shock Cartridge/}).first();
  await expect(button).toBeEnabled();
  await button.evaluate(element=>element.click());
  const table=owner.getByRole('dialog',{name:'Shock Cartridge: choose an Enemy',exact:true});
  await expect(table.getByRole('button',{name:/^Intercepting Bodyguard/})).toBeVisible();
  await expect(table.getByRole('button',{name:/^Three-Connection Raider/})).toHaveCount(0);
  await table.getByRole('button',{name:label}).click();
 };
 try{
  const before=await read(owner);
  expect(before.hand).toHaveLength(2);
  expect(new Set(before.hand).size).toBe(2);
  await play(/^Ethereal Forest Spirit/);
  const paidOnce={actions:2,discard:[before.hand[0]],hand:[before.hand[1]],foes:before.foes};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(paidOnce);
  await play(/^Shielded War Chief/);
  const bodyguard='Intercepting Bodyguard',grant={source:card,round:before.round,duration:'Until triggered or end of round.'};
  const paidTwice={actions:1,discard:before.hand,hand:[],foes:{
   'Ethereal Forest Spirit':before.foes['Ethereal Forest Spirit'],
   'Shielded War Chief':before.foes['Shielded War Chief'],
   'Three-Connection Raider':before.foes['Three-Connection Raider'],
   [bodyguard]:{shocked:true,duration:grant},
  }};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(paidTwice);
  const struck=await read(owner);
  expect(struck.foes[bodyguard].hp).toBeLessThan(before.foes[bodyguard].hp);
  await reload(room,peer?1:0,{claimTurn:false});
  expect(await read(peer||owner)).toMatchObject(paidTwice);
  await finishRound(room);
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({
   round:before.round+1,discard:before.hand,foes:{[bodyguard]:{shocked:false,duration:null}},
  });
  expect(prompts).toEqual([]);
  await info.attach('printed-shock-cartridge-consumer',{contentType:'application/json',body:JSON.stringify({
   before,struck,after:await read(peer||owner),
  },null,2)});
 }finally{await room.close()}
});

for(const {multi,lensPlace} of [{multi:false},{multi:true},{multi:true,lensPlace:'source'},{multi:true,lensPlace:'target'}])
test(lensPlace?`EQ106 hosted paid Arcane Bolt with Arcane at its ${lensPlace} settles damage and the chosen Hex`:
 `${multi?'Room':'Solo'}: EQ073 Arcane Bolt holds paid damage for the owner’s named Hex`,async({browser},info)=>{
 const hero='Vaelis',card='H004-001',weapon='EQ073',primary='Hex Target Raider',other='Uncursed Raider',distant='Outside Arcane Bolt range';
 const arcaneTile={id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane'],arcaneUntilRound:3};
 const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:1},
  tiles:lensPlace?{[lensPlace==='source'?'0,0':'1,0']:arcaneTile}:undefined,
  cards:{[hero]:[card]},equipped:{[hero]:{Weapon:weapon,Accessory:lensPlace?['EQ106']:[]}},enemies:[
   {id:'E001',key:lensPlace?'1,0':'0,0',patch:{name:primary,hp:30,max:30,armor:2}},
   {id:'E001',key:'0,0',patch:{name:other,hp:30,max:30,armor:2}},
   ...(lensPlace?[{id:'E001',key:'2,0',patch:{name:distant,hp:30,max:30,armor:2}}]:[]),
  ]},multi);
 const [owner,peer]=room.pages,legacyDialogs=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',async dialog=>{legacyDialogs.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,hero='Vaelis',body=runtimeHeroState(hero);
  return {phase:g.phase,round:g.round,actions:body.actions,hand:body.hand.map(row=>row.uid),
   discard:body.discard.map(row=>row.uid),foes:Object.fromEntries(W.all(g).map(({en,uid})=>[en.name,{
    id:W.arcLightningTargetId(g,en),hp:en.hp,stats:W.wandCurseStats.map(stat=>W.buffs(g,uid,stat)),
   }])),hexes:W.state(g).effects.filter(effect=>effect.sourceId==='EQ073')};
 });
 try{
  if(!multi)await owner.evaluate(()=>{g.campaign.instanceId32537||='native-arcane-bolt-named-hex';ascStatus33627.syncSolo()});
  const before=await read(owner),cardUid=before.hand[0];
  const base=lensPlace?await owner.evaluate(({hero,primary,arcane})=>{
   const enemy=ascEnemyWorld1074.all(g).find(({en})=>en.name===primary).en;
   return Math.max(0,extraAttack(hero)+Number(arcane)-effArmor(enemy));
  },{hero,primary,arcane:lensPlace==='source'}):null;
  expect(before).toMatchObject({phase:'Hero Phase',actions:1,hand:[expect.any(String)],discard:[],hexes:[]});
  const start=await owner.evaluate(()=>({commands:enemyAudit1074.commands.length,packets:enemyAudit1074.packets.length}));
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Arcane Bolt\b/}).click();
  const chooseTarget=owner.getByRole('dialog',{name:'Arcane Bolt: choose an Enemy',exact:true});
  if(lensPlace)await expect(chooseTarget.getByRole('button',{name:distant,exact:true})).toHaveCount(0);
  await chooseTarget.getByRole('button',{name:primary,exact:true}).click();
  const hex=owner.getByRole('dialog',{name:'Wand of Curses',exact:true});
  await expect(hex.getByRole('button')).toHaveCount(3);
  for(const stat of ['Attack','Armor','Movement'])await expect(hex.getByRole('button',{name:`−2 ${stat}`,exact:true})).toBeVisible();
  const waiting=await read(owner);
  expect(waiting).toMatchObject({round:before.round,phase:'Hero Phase',actions:0,hand:[],discard:[cardUid],hexes:[]});
  expect(waiting.foes[primary].hp).toBeLessThan(before.foes[primary].hp);
  if(lensPlace)expect(waiting.foes[primary].hp).toBe(before.foes[primary].hp-base-Number(lensPlace==='source'));
  expect(waiting.foes[other]).toEqual(before.foes[other]);
  if(peer){
   expect(await read(peer)).toMatchObject(before);
   await expect(peer.getByRole('dialog',{name:'Wand of Curses',exact:true})).toHaveCount(0);
   const unpaid=await owner.evaluate(({hero,start})=>({actions:ascRoomTurn33618.state()?.actions?.[hero],
    sent:enemyAudit1074.commands.slice(start.commands).filter(row=>row.message.type==='COMBAT_COMMAND').length}),{hero,start});
   expect(unpaid).toEqual({actions:1,sent:0});
  }else{
   const saved=await owner.evaluate(()=>{
    if(!ascendanceCampaignSaves32542.save(true))throw Error('Could not save the pre-Hex game.');
    return ascendanceCampaignSaves32542.list().find(save=>save.id===g.campaign.instanceId32537).game;
   });
   expect(saved.heroRuntimeStates.Vaelis).toMatchObject({actions:1,hand:[expect.objectContaining({uid:cardUid})],discard:[]});
  }
  await hex.getByRole('button',{name:'−2 Movement',exact:true}).click();
  const observer=peer||owner,expected={actions:0,hand:[],discard:[cardUid],foes:{
   [primary]:{...waiting.foes[primary],stats:[0,0,-2]},[other]:before.foes[other],
  },hexes:[expect.objectContaining({sourceHero:hero,stat:'movement',amount:-2,duration:'endNextEnemyActivation'})]};
  await expect.poll(()=>read(observer)).toMatchObject(expected);
  if(peer){
   const wire=()=>owner.evaluate(({commands,packets})=>enemyAudit1074.commands.slice(commands).map(entry=>entry.message)
    .filter(message=>message.type==='COMBAT_COMMAND').flatMap(({data})=>(data.enemyEvents1074||[])
     .filter(event=>event.attack?.equipmentCard1061==='H004-001').map(event=>({
      enemyId:event.enemyId,hex:event.attack.wandCurseHex1061,paidCard:event.attack.namedArcaneBolt1061,
      acknowledged:enemyAudit1074.packets.slice(packets)
       .some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===data.id),
     }))),start);
   const receipt={hero,round:before.round,targetId:before.foes[primary].id,stat:'movement'};
   await expect.poll(wire).toEqual([{enemyId:receipt.targetId,hex:receipt,
    paidCard:expect.objectContaining({cardUid,targetId:receipt.targetId}),acknowledged:true}]);
   if(lensPlace){
    const wireDamage=await owner.evaluate(start=>enemyAudit1074.commands.slice(start).map(entry=>entry.message)
     .filter(message=>message.type==='COMBAT_COMMAND').flatMap(({data})=>data.enemyEvents1074||[])
     .filter(event=>event.attack?.namedArcaneBolt1061).map(({incoming,afterDamage})=>({incoming,afterDamage})),start.commands);
    expect(wireDamage).toEqual([{incoming:base,afterDamage:base+Number(lensPlace==='source')}]);
   }
   await reload(room,1,{claimTurn:false});
   expect(await read(peer)).toMatchObject(expected);
  }
  expect(legacyDialogs).toEqual([]);
  await info.attach('paid-arcane-bolt-named-hex',{contentType:'application/json',
   body:JSON.stringify({before,waiting,settled:await read(observer)},null,2)});
 }finally{await room.close()}
});

test('EQ106 solo paid Arcane Bolt adds one damage from a temporary Arcane source with an ordinary weapon',async({browser},info)=>{
 const hero='Vaelis',primary='Arcane Bolt main target',secondary='Unhit Raider';
 const room=await setup(browser,{party:[hero],actor:hero,turnActions:{[hero]:2},cards:{[hero]:['H004-001']},
  equipped:{[hero]:{Weapon:'EQ045',Accessory:['EQ106']}},tiles:{'0,0':{arcaneUntilRound:3}},enemies:[
   {id:'E001',key:'1,0',patch:{name:primary,hp:30,max:30,armor:0}},
   {id:'E001',key:'1,0',patch:{name:secondary,hp:30,max:30,armor:0}},
  ]});
 const [owner]=room.pages,dialogs=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const state=()=>owner.evaluate(()=>{
  const body=runtimeHeroState('Vaelis');
  return {actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   health:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))};
 });
 try{
  await owner.evaluate(()=>{g.campaign.instanceId32537||='native-paid-solo-lens-bolt';ascStatus33627.syncSolo()});
  const before=await state(),[uid]=before.hand,base=await owner.evaluate(()=>extraAttack('Vaelis')+1);
  expect(before.actions).toBe(2);
  const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Bolt · 1',exact:true});
  const target=owner.getByRole('dialog',{name:'Arcane Bolt: choose an Enemy',exact:true});
  await card.click();await target.getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await state()).toEqual(before);
  await card.click();await target.getByRole('button',{name:primary,exact:true}).click();
  const settled={actions:1,hand:[],discard:[uid],health:{[primary]:30-base-1,[secondary]:30}};
  await expect.poll(state).toEqual(settled);
  const save=await owner.evaluate(()=>buildSaveFile('Arcane Lens paid Bolt'));
  expect(save.state.game.heroRuntimeStates.Vaelis).toMatchObject({actions:1,hand:[],discard:[expect.objectContaining({uid})]});
  await owner.evaluate(payload=>applyLoadedSave(payload),save);
  await expect.poll(state).toEqual(settled);
  expect(dialogs).toEqual([]);
  await info.attach('paid-solo-arcane-lens-bolt',{contentType:'application/json',body:JSON.stringify({before,settled})});
 }finally{await room.close()}
});

for(const {multi,hero,card} of [{multi:false,hero:'Aldric'},{multi:true,hero:'Aldric'},{multi:false,hero:'Mira',card:'H010-001'}])
test(`EQ011 named Cleave after a ${multi?'room':card?'solo Precision Bolt':'solo'} paid Attack`,async({browser},info)=>{
 const other=hero==='Aldric'?'Lyra':'Aldric',weapon='EQ011';
 const room=await setup(browser,{party:multi?[hero,other]:[hero],actor:hero,turnActions:{[hero]:3},
  equipped:{[hero]:{Weapon:weapon}},cards:card?{[hero]:[card]}:{},enemies:[
   {id:'E001',key:'0,0',patch:{name:'Cleave First Raider',hp:1,max:1,armor:0}},
   {id:'E001',key:'0,0',patch:{name:'Cleave Second Raider',hp:1,max:1,armor:0}},
   {id:'E001',key:'0,0',patch:{name:'Cleave Visible Raider',hp:30,max:30,armor:0}},
   {id:'E001',key:'0,0',patch:{name:'Cleave Hidden Raider',hp:30,max:30,armor:0,conditions:['Hidden']}},
   {id:'E001',key:'1,0',patch:{name:'Cleave Distant Raider',hp:30,max:30,armor:0}},
  ]},multi);
 const [owner,peer]=room.pages,legacyDialogs=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',async dialog=>{legacyDialogs.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(({hero,card})=>{
  const unit=ascStatusRules33627.body(g,hero);
  return {actions:heroActionCount(hero),round:g.round,weapon:g.equipped[hero].Weapon,
   hand:card?unit.hand.map(row=>row.uid):[],discard:card?unit.discard.map(row=>row.uid):[],
   paid:card?unit.miraAttack1069?.card.uid??null:null,
   foes:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))};
 },{hero,card});
 const cleave=owner.getByRole('dialog',{name:'Greatsword of the Vanguard — Cleave',exact:true});
 const attack=async (name,useCard=false)=>{
  if(useCard){
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Precision Bolt\b/}).first().click();
   await owner.getByRole('dialog',{name:'Precision Bolt: choose an Enemy',exact:true})
    .getByRole('button',{name:`${name} — Enemy rules road 0`,exact:true}).click();
  }else{
   await owner.locator('#attack').click();
   const target=owner.getByRole('dialog',{name:'Choose attack target',exact:true}).getByRole('button',{name,exact:true});
   if(peer&&name==='Cleave Second Raider'){
    await expect(target).toBeVisible();
    await owner.evaluate(()=>{window.cleaveTargetGameFixture=g;});
    await canonical(owner);
    await owner.waitForFunction(()=>g!==window.cleaveTargetGameFixture);
   }
   await target.click();
  }
  await expect(cleave.getByRole('button',{name:'Cleave Visible Raider',exact:true})).toBeEnabled();
  for(const illegal of [name,'Cleave Hidden Raider','Cleave Distant Raider'])
   await expect(cleave.getByRole('button',{name:illegal,exact:true})).toHaveCount(0);
 };
 try{
  const before=await read(owner);
  expect(before).toMatchObject({actions:3,weapon,foes:{'Cleave First Raider':1,'Cleave Second Raider':1,'Cleave Visible Raider':30}});
  await attack('Cleave First Raider');
  if(peer)expect(await read(peer)).toEqual(before);
  if(card)expect(await read(owner)).toMatchObject({actions:2,paid:null,hand:before.hand,discard:[]});
  await cleave.getByRole('button',{name:'Decline Cleave',exact:true}).click();
  const afterDecline={...before,actions:2,foes:{...before.foes}};
  delete afterDecline.foes['Cleave First Raider'];
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(afterDecline);
  await attack('Cleave Second Raider',!!card);
  if(card)expect(await read(owner)).toMatchObject({actions:1,paid:before.hand[0],hand:[],discard:[before.hand[0]]});
  await cleave.getByRole('button',{name:'Cleave Visible Raider',exact:true}).click();
  const observed=peer||owner;
  await expect.poll(async()=>(await read(observed)).foes['Cleave Visible Raider']).toBeLessThan(30);
  const afterAccept=await read(observed);
  expect(afterAccept).toMatchObject({actions:1,round:before.round,hand:[],discard:before.hand,paid:null,
   foes:{'Cleave Hidden Raider':30,'Cleave Distant Raider':30}});
  expect(afterAccept.foes['Cleave Second Raider']).toBeUndefined();
  expect(legacyDialogs).toEqual([]);
  await reload(room,peer?1:0,{claimTurn:false});
  expect(await read(observed)).toEqual(afterAccept);
  await info.attach('vanguard-cleave-paid-attack',{contentType:'application/json',
   body:JSON.stringify({before,afterDecline,afterAccept},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Stormcleaver chains once and Staggers only the defeated Enemy’s Location`,async({browser},info)=>{
 const hero='Garruk',weapon='EQ018';
 const room=await setup(browser,{quest:'Q003',party:multi?[hero,'Aldric']:[hero],
  turnActions:{[hero]:4},equipped:{[hero]:{Weapon:weapon}},activeEncounterToken:'native-stormcleaver-encounter',
  enemies:[
   {id:'E001',key:'0,0',patch:{name:'Stormcleaver First Raider',hp:1,max:25}},
   {id:'E001',key:'0,0',patch:{name:'Stormcleaver Second Raider',hp:25,max:25}},
   {id:'E001',key:'0,0',patch:{name:'Stormcleaver Warded Raider',hp:25,max:25,conditions:['Ward']}},
   {id:'E001',key:'1,0',patch:{name:'Stormcleaver Distant Raider',hp:25,max:25}},
  ],
 },multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const labels=['First','Second','Warded','Distant'];
  const enemies=ascEnemyWorld1074.all(g,true),receipts=g.enemyRules1074?.receipts||{};
  return {actions:runtimeHeroState('Garruk').actions,weapon:g.equipped.Garruk.Weapon,
   hp:labels.map(label=>enemies.find(({en})=>en.name===`Stormcleaver ${label} Raider`)?.en.hp||0),
   staggered:labels.map(label=>ascStatusRules33627.has(enemies.find(({en})=>en.name===`Stormcleaver ${label} Raider`)?.en,'Staggered')),
   ward:ascStatusRules33627.has(enemies.find(({en})=>en.name==='Stormcleaver Warded Raider')?.en,'Ward'),
   chain:receipts.stormcleaverChain1061??null,crash:receipts.stormcleaverCrash1061??[],
  };
 });
 const browserDialogs=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',async dialog=>{browserDialogs.push(dialog.message());await dialog.dismiss()});
 const attack=async name=>{
  await owner.locator('#attack').evaluate(button=>button.click());
  await owner.getByRole('dialog',{name:'Choose attack target',exact:true})
   .getByRole('button',{name:`Stormcleaver ${name} Raider`,exact:true}).click();
 };
 try{
  const initial=await read(owner);
  expect(initial).toMatchObject({actions:4,weapon,hp:[1,25,25,25],chain:null,crash:[],ward:true});
  const boundary=await owner.evaluate(()=>({commands:enemyAudit1074.commands.length,packets:enemyAudit1074.packets.length,
   secondaryId:ascEnemyWorld1074.arcLightningTargetId(g,ascEnemyWorld1074.all(g)
    .find(({en})=>en.name==='Stormcleaver Second Raider').en)}));
  await attack('First');
  const chain=owner.getByRole('dialog',{name:'Stormcleaver — Chain Lightning',exact:true});
  await expect(chain.getByRole('button')).toHaveCount(2);
  await expect(chain.getByRole('button',{name:'Stormcleaver Warded Raider',exact:true})).toBeVisible();
  if(peer){
   expect(await read(peer)).toEqual(initial);
   const unpaid=await owner.evaluate(({hero,start})=>({actions:ascRoomTurn33618.state()?.actions?.[hero],
    sent:enemyAudit1074.commands.slice(start).filter(row=>row.message.type==='COMBAT_COMMAND').length}),{hero,start:boundary.commands});
   expect(unpaid).toEqual({actions:4,sent:0});
  }
  await chain.getByRole('button',{name:'Stormcleaver Second Raider',exact:true}).click();
  await expect.poll(()=>read(owner)).toMatchObject({actions:3,hp:[0,24,25,25],
   staggered:[false,true,false,false],ward:false,chain:expect.any(String),crash:[expect.any(String)]});
  const first=await read(owner);
  if(peer){
   await expect.poll(()=>read(peer)).toMatchObject({...first,actions:3});
   const hits=()=>owner.evaluate(({commands,packets})=>enemyAudit1074.commands.slice(commands)
    .map(({message})=>message).filter(message=>message.type==='COMBAT_COMMAND')
    .flatMap(({data})=>(data.enemyEvents1074||[]).flatMap(event=>event.attack?.arcLightningTarget1061?[{
     target:event.attack.arcLightningTarget1061,acknowledged:enemyAudit1074.packets.slice(packets)
      .some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===data.id),
    }]:[])),boundary);
   await expect.poll(hits).toEqual([{target:boundary.secondaryId,acknowledged:true}]);
  }
  await reload(room);
  await expect.poll(()=>read(owner)).toEqual(first);
  await attack('Second');
  await expect.poll(async()=>{
   const next=await read(owner);
   return {actions:next.actions,damaged:next.hp[1]<24,hp:next.hp.slice(2),chain:next.chain,crash:next.crash};
  }).toEqual({actions:2,damaged:true,hp:[25,25],chain:first.chain,crash:first.crash});
  expect(browserDialogs).toEqual([]);
  await evidence(info,room,[{equipment:weapon,clauses:['one Action before the physical defeat','one Lightning damage to a different local Enemy','local Staggered and Ward protection','same-turn and encounter receipts survive reload or rejoin']}]);
 }finally{await room.close()}
});

for(const [multi,arcane] of [[true,true],[true,false],[false,false]])test(`${multi?'Room':'Solo'}: EQ116 Channel adds the printed Attack at the caster’s current Location${multi&&!arcane?' (printed trait only)':''}`,async({browser},info)=>{
 const hero='Vaelis',weapon='EQ116',channel=arcane?2:1;
 const tiles=multi?{'0,0':{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane'],
  ...(arcane?{arcaneUntilRound:3}:{})}}:undefined;
 const room=await setup(browser,{quest:multi?'Q014':'Q003',party:multi?[hero,'Aldric']:[hero],
  turnActions:{Vaelis:5},equipped:{Vaelis:{Weapon:weapon}},tiles,
  cards:{Vaelis:['H004-001','H004-001']},enemies:[{id:'E001',patch:{hp:45,max:45}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const hero='Vaelis',unit=runtimeHeroState(hero),tile=g.tiles[ascEnemyWorld1074.key(ascStatusRules33627.position(g,hero))];
  const enemy=ascEnemyWorld1074.all(g).find(q=>q.en.enemyUid1074==='fixture-E001-0')?.en;
  return {round:g.round,tile:tile.id,traits:tile.traits,arcane:extraArcaneHere(hero),actions:unit.actions,weapon:g.equipped[hero].Weapon,
   receipt:g.enemyRules1074?.receipts?.channelAttack1061?.[hero]??null,
   hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid),hp:enemy?.hp,
   base:enemy?Math.max(0,extraAttack(hero)+Number(extraArcaneHere(hero))-effArmor(enemy)):null};
 });
 const bolt=()=>owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Bolt/}).first();
 try{
  const start=await read(owner);
  expect(start).toMatchObject({weapon,hp:45,actions:5,receipt:null,arcane});
  if(multi)expect(start).toMatchObject({tile:'L068',traits:expect.arrayContaining(['Arcane'])});
  await owner.locator('#attack').click();
  await expect.poll(()=>read(owner)).toMatchObject({actions:4,receipt:null});
  const basic=await read(owner);
  expect(basic.hp).toBeLessThan(start.hp);
  await bolt().click();
  await expect.poll(()=>read(owner)).toMatchObject({actions:3,hp:basic.hp-basic.base-channel,
   discard:[start.hand[0]],receipt:{round:start.round,cardUid:start.hand[0]}});
  const first=await read(owner);
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({hp:first.hp,receipt:first.receipt});
  await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject({hp:first.hp,receipt:first.receipt,discard:[start.hand[0]]});
  await bolt().click();
  const final={actions:2,hp:first.hp-first.base,receipt:first.receipt,discard:start.hand};
  await expect.poll(()=>read(owner)).toMatchObject(final);
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({hp:final.hp,receipt:first.receipt,discard:start.hand});
  await info.attach('channeling-staff-native',{body:JSON.stringify({start,basic,first,final},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const [hero,cardId,title,multi,twoTargets] of [
 ['Lucien','H015-004','Flashing Blades',false,true],
 ['Lucien','H015-004','Flashing Blades',true,true],
 ['Garruk','H012-004','Sweeping Cleave',false,true],
 ['Garruk','H012-004','Sweeping Cleave',true,true],
 ['Garruk','H012-004','Sweeping Cleave',false,false],
])test(`${multi?'Room':'Solo'}: EQ143 ${title} adds Tempo to ${twoTargets?'both targets':'the one chosen target'} of one paid Attack`,async({browser},info)=>{
 const first='First Tempo Raider',second='Second Tempo Raider',spare='Untargeted Raider';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],keepStartingEquipment:hero,turnActions:{[hero]:5},
  stockedTempoOwner:hero==='Garruk'?hero:undefined,cards:{[hero]:[cardId]},enemies:[first,second,spare].map(name=>({
   id:'E001',key:'1,0',patch:{name,hp:30,max:30,armor:2},
  }))},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(hero=>{
  const world=ascEnemyWorld1074,unit=runtimeHeroState(hero);
  return {round:g.round,actions:unit.actions,token:g.equipped[hero].Accessory.includes('EQ143'),x:unit.x,
   hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid),
   hp:Object.fromEntries(world.all(g).map(({en})=>[en.name,en.hp])),
   receipt:g.enemyRules1074.receipts.starterAttackBonuses1061?.[hero]?.EQ143??null};
 },hero);
 const selected=twoTargets?[first,second]:[first];
 const planned=[...selected,spare],choices=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  const title=dialog.message();
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const option=title.split(/\r?\n|\\n/).find(line=>/^\s*\d+\./.test(line)&&line.includes(spare));
  if(!option)return dialog.dismiss();
  choices.push(spare);
  return dialog.accept(option.match(/^\s*(\d+)/)[1]);
 });
 try{
  if(hero==='Garruk'){
   expect((await read(owner)).token).toBe(false);
   const inventory=owner.locator('#inventoryOverlay');
   await owner.locator('#inventoryBtn').click();
   await inventory.locator('#inventoryList .invCard').filter({hasText:'EQ143'})
    .getByRole('button',{name:'Equip',exact:true}).click();
   await inventory.getByRole('button',{name:'Close',exact:true}).click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({token:true});
  }
  const opening=await read(owner);
  expect(opening).toMatchObject({actions:5,x:0,token:true,receipt:null,discard:[],
   hp:{[first]:30,[second]:30,[spare]:30}});
  await owner.evaluate(()=>runtimeHeroMove(1,0));
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:1,actions:4,receipt:null});
  await owner.evaluate(({hero,cardId})=>{
   const status=ascStatusRules33627,damage=status.damage;
   enemyAudit1074.tempoDamage=[];
   status.damage=function(enemy,incoming,options){
    const frame=ascEnemyRuntime1074.equipmentAttackSource();
    const receipt=damage.apply(this,arguments);
    if(frame?.attackerId===hero&&frame.equipmentCard1061===cardId)
     enemyAudit1074.tempoDamage.push({enemy:enemy.name,incoming,damage:receipt});
    return receipt;
   };
  },{hero,cardId});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(title)}).click();
  await chooseAttackTarget(owner,`${title}: choose the first Enemy`,first);
  choices.push(first);
  const next=owner.getByRole('dialog',{name:`${title}: choose a second Enemy`,exact:true});
  await expect(next).toBeVisible();
  await expect(next.getByRole('button',{name:/^First Tempo Raider\b/})).toHaveCount(0);
  expect((await read(owner)).hp).toEqual(opening.hp);
  expect((await read(owner)).actions).toBe(4);
  if(twoTargets){await chooseAttackTarget(owner,`${title}: choose a second Enemy`,second);choices.push(second)}
  else await next.getByRole('button',{name:'Attack first Enemy only',exact:true}).click();
  const capture=()=>owner.evaluate(()=>enemyAudit1074.tempoDamage);
  await expect.poll(capture).toHaveLength(selected.length);
  const hits=await capture();
  expect(hits.map(hit=>hit.enemy)).toEqual(selected);
  expect(hits.map(hit=>hit.damage-hit.incoming)).toEqual(selected.map(()=>1));
  const cast={x:1,actions:2,round:opening.round,hp:{...opening.hp,...Object.fromEntries(hits.map(hit=>[hit.enemy,30-hit.damage]))},
   discard:[opening.hand[0]],receipt:{round:opening.round,eventId:expect.any(String)}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(cast);
  expect((await read(owner)).hand).not.toContain(opening.hand[0]);
  if(peer){
   const castEvents=await owner.evaluate(()=>enemyAudit1074.commands.find(({message})=>
    message.type==='COMBAT_COMMAND'&&message.data.weaponAttack33621?.duelistTempoAttack1061)?.message.data.enemyEvents1074);
   expect(castEvents?.map(e=>[e.attack.duelistTempoAttack1061.cardUid,e.afterDamage-e.incoming]))
    .toEqual(selected.map(()=>[opening.hand[0],1]));
   expect((await canonical(peer)).enemyRules1074.receipts.starterAttackBonuses1061[hero].EQ143.eventId).toBe(castEvents[0].attack.eventId);
  }
  const receipt=(await read(owner)).receipt;
  const ordinary=await owner.evaluate(({name,hero})=>{
   const target=ascEnemyWorld1074.all(g).find(({en})=>en.name===name).en;
   return Math.max(1,extraAttack(hero)-effArmor(target));
  },{name:spare,hero});
  await owner.locator('#attack').click();
  if(await owner.getByRole('dialog',{name:'Choose attack target',exact:true}).isVisible()){
   await chooseAttackTarget(owner,'Choose attack target',spare);choices.push(spare);
  }
  const final={...cast,actions:1,receipt,hp:{...cast.hp,[spare]:30-ordinary}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(final);
  expect(choices).toEqual(planned);
  await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject(final);
  await info.attach('duelist-token-grouped-melee',{body:JSON.stringify({opening,hits,choices,final:await read(owner)}),
   contentType:'application/json'});
 }finally{await room.close()}
});

for(const [hero,id,title,multi,grouped] of [
 ['Malachar','H011-007','Arc Lightning',true,true],
 ['Lucien','H015-004','Flashing Blades',false,true],
 ['Malachar','H011-003','Scorching Ray',false,false],
])test(`${multi?'Room':'Solo'}: EQ116 Channel counts ${title} by its printed number of Attacks`,async({browser},info)=>{
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],
  equipped:{[hero]:{Weapon:'EQ116'}},turnActions:{[hero]:5},cards:{[hero]:[id]},
  enemies:['Channel First Raider','Channel Second Raider'].map(name=>({
   id:'E001',key:hero==='Lucien'?'0,0':'1,0',patch:{name,hp:45,max:45},
  })),
 },multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(hero=>{
  const body=runtimeHeroState(hero);
  return {actions:body.actions,round:g.round,weapon:g.equipped[hero].Weapon,
   hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   hp:ascEnemyWorld1074.all(g).filter(({en})=>en.name.startsWith('Channel ')).map(({en})=>en.hp),
   receipt:g.enemyRules1074?.receipts?.channelAttack1061?.[hero]??null,
  };
 },hero);
 const clicks=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  const message=dialog.message();
  if(dialog.type()==='confirm')return /Attack a second different Enemy/.test(message)?dialog.accept():dialog.dismiss();
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const name=clicks.length?'Channel Second Raider':'Channel First Raider';
  const line=message.split(/\n|\\n/).find(option=>option.includes(name));
  if(line)clicks.push(name);
  return dialog.accept(line?.split('.')[0]||'1');
 });
 try{
  const initial=await read(owner);
  expect(initial).toMatchObject({actions:5,weapon:'EQ116',hp:[45,45],receipt:null});
  await owner.evaluate(()=>{
   const world=ascEnemyWorld1074,damage=world.damageEnemy;
   enemyAudit1074.channelHits=[];
   world.damageEnemy=function(game,enemy,amount,attack){
    const result=damage.apply(this,arguments);
    if(attack.isAttack&&enemy.name.startsWith('Channel '))enemyAudit1074.channelHits.push({
     name:enemy.name,cardId:attack.equipmentCard1061,claim:attack.channelAttack1061,amount,damage:result.damage,
    });
    return result;
   };
  });
  const button=owner.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(title)});
  await expect(button).toBeEnabled();
  await button.evaluate(element=>element.click());
  if(id==='H015-004'){
   await chooseAttackTarget(owner,`${title}: choose the first Enemy`,'Channel First Raider');
   await chooseAttackTarget(owner,`${title}: choose a second Enemy`,'Channel Second Raider');
   clicks.push('Channel First Raider','Channel Second Raider');
  }else if(id==='H011-007'){
   await chooseAttackTarget(owner,`${title}: choose an Enemy`,'Channel First Raider');
   await chooseAttackTarget(owner,`${title}: choose another Enemy`,'Channel Second Raider');
   clicks.push('Channel First Raider','Channel Second Raider');
  }else if(id==='H011-003'){
   await chooseAttackTarget(owner,`${title}: choose the first Enemy`,'Channel First Raider');
   await chooseAttackTarget(owner,`${title}: choose the second Enemy`,'Channel Second Raider');
   await chooseAttackTarget(owner,'Arcane Overload','Cast without Overload');
   clicks.push('Channel First Raider','Channel Second Raider');
  }
  const captured=()=>owner.evaluate(()=>enemyAudit1074.channelHits);
  await expect.poll(captured).toHaveLength(2);
  const hits=await captured();
  expect(hits.map(hit=>hit.cardId)).toEqual([id,id]);
  expect(hits[0].claim).toMatchObject({cardUid:initial.hand[0],round:initial.round});
  const base=hits[0].claim.withoutBonus;
  expect(hits.map(hit=>hit.damage)).toEqual([base+1,base+Number(grouped)]);
  if(grouped)expect(hits[1].claim).toMatchObject({cardUid:initial.hand[0],round:initial.round});
  else expect(hits[1].claim).toBeUndefined();
  const result={actions:3,round:initial.round,discard:[initial.hand[0]],hp:hits.map(hit=>45-hit.damage),
   receipt:{round:initial.round,cardUid:initial.hand[0]}};
  await expect.poll(()=>read(owner)).toMatchObject(result);
  if(peer)await expect.poll(()=>read(peer)).toMatchObject(result);
  await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject(result);
  await info.attach('channel-card-attack-native',{body:JSON.stringify({initial,result,hits,clicks},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: H011-004 Chain Lightning reaches exactly three connections and resolves a single eligible Enemy`,async({browser},info)=>{
 const hero='Malachar',id='H011-004',third='Third Connection Raider',fourth='Fourth Connection Archer';
 const measurements=[];
 for(const inRange of [false,true]){
  const enemies=[{id:'E002',key:'4,0',patch:{name:fourth,hp:30,max:30,armor:0}}];
  if(inRange)enemies.unshift({id:'E001',key:'3,0',patch:{name:third,hp:30,max:30,armor:0}});
  const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:3},
   cards:{[hero]:[id]},tiles:{'3,0':{edges:{W:true,E:true}},'4,0':{edges:{W:true}}},enemies},multi);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(()=>{
   const body=runtimeHeroState('Malachar');
   return {actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
    enemies:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))};
  });
  try{
   const before=await read(owner),[uid]=before.hand;
   expect(before).toMatchObject({actions:3,hand:[expect.any(String)],discard:[],
    enemies:inRange?{[third]:30,[fourth]:30}:{[fourth]:30}});
   const distances=await owner.evaluate(()=>[graphDistance(0,0,3,0),graphDistance(0,0,4,0)]);
   expect(distances).toEqual([3,4]);
   const attackValue=await owner.evaluate(()=>extraAttack('Malachar'));
   const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Chain Lightning · 2',exact:true});
   await expect(card).toBeEnabled();
   await card.click();
   const overload=owner.getByRole('dialog',{name:'Arcane Overload'});
   if(inRange){
    await expect(overload).toBeVisible();
    await expect(owner.getByRole('dialog',{name:'Chain Lightning: choose the first Enemy'})).toHaveCount(0);
    await expect(owner.getByRole('dialog',{name:'Chain Lightning: choose the second Enemy'})).toHaveCount(0);
    await expect(overload.getByRole('button',{name:'Overload the first Attack',exact:true})).toBeVisible();
    await expect(overload.getByRole('button',{name:/Overload the second Attack/})).toHaveCount(0);
    for(const page of room.pages)expect(await read(page)).toEqual(before);
    await overload.getByRole('button',{name:'Cast without Overload',exact:true}).click();
   }else{
    await owner.waitForFunction(()=>g.adventureLog.includes('Chain Lightning: no legal Enemy.'));
    await expect(overload).toHaveCount(0);
   }
   const after=inRange?{actions:1,hand:[],discard:[uid],enemies:{[third]:30-attackValue-2,[fourth]:30}}:before;
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
   if(peer){
    const events=await owner.evaluate(id=>enemyAudit1074.commands
     .flatMap(({message})=>message.data.enemyEvents1074||[]).filter(event=>event.attack?.equipmentCard1061===id),id);
    expect(events).toHaveLength(Number(inRange));
    if(inRange){
     expect(events[0].afterDamage).toBe(attackValue+2);
     expect(events[0].attack).toMatchObject({attackerId:hero,equipmentCard1061:id,isAttack:true});
     const actual=await canonical(peer);
     expect(actual.tiles['3,0'].enemies[0].roomEnemyId3301).toBe(events[0].enemyId);
     expect(actual.tiles['4,0'].enemies[0].hp).toBe(30);
    }
   }
   if(inRange){
    await reload(room,0,{claimTurn:false});
    await expect.poll(()=>read(owner)).toEqual(after);
   }
   measurements.push({inRange,distances,before,after});
  }finally{await room.close();}
 }
 await info.attach('chain-lightning-three-connection-scope',{contentType:'application/json',body:JSON.stringify(measurements,null,2)});
});

for(const multi of [false,true])for(const variant of ['repeat','fallback','chain','starter-chain'])test(`${multi?'Room':'Solo'}: ${variant==='starter-chain'?'EQ136 and EQ139 add one each to both paid Chain Lightning hits':variant==='chain'?'Chain Lightning limits its second Attack to a different Enemy at the first site':
 variant==='repeat'?'Scorching Ray can attack the surviving first Enemy twice':'Scorching Ray uses the chosen alternate when its first hit defeats the Enemy'}`,async({browser})=>{
 const hero='Malachar',starter=variant==='starter-chain',chain=starter||variant==='chain',id=chain?'H011-004':'H011-003',title=chain?'Chain Lightning':'Scorching Ray';
 const first='First spell Raider',next='Same-site Archer',spare='Same-site Skirmisher',offsite='Offsite Raider',hidden='Hidden Raider';
 const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:3,Aldric:3},cards:{[hero]:starter?[id,'H011-001']:[id]},keepStartingEquipment:starter?hero:undefined,enemies:[
  {id:'E001',key:'1,0',patch:{name:first,hp:variant==='fallback'?1:25,max:25,armor:0}},
  {id:'E002',key:'1,0',patch:{name:next,hp:25,max:25,armor:0}},
  {id:'E001',key:'1,0',patch:{name:spare,hp:25,max:25,armor:0}},
  {id:'E001',key:'2,0',patch:{name:offsite,hp:25,max:25,armor:0}},
  {id:'E039',key:'1,0',patch:{name:hidden,hp:25,max:25,armor:0,conditions:['Hidden']}},
 ]},multi);
 const [owner,peer]=room.pages,prompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(starter=>{
  const body=runtimeHeroState('Malachar');
  return {hp:body.hp,actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   enemies:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp])),
   ...(starter?{gear:{Armor:g.equipped.Malachar.Armor,Accessory:g.equipped.Malachar.Accessory},
    uses:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.Malachar||{}}:{})};
 },starter);
 try{
  const before=await read(owner),[uid,later]=before.hand;
  if(starter)expect(before).toMatchObject({gear:{Armor:'EQ136',Accessory:['EQ139','EQ140']},uses:{},hand:[expect.any(String),expect.any(String)]});
  const value=await owner.evaluate(()=>extraAttack('Malachar'));
  const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:`${title} · 2`,exact:true});
  const secondChoice=owner.getByRole('dialog',{name:`${title}: choose the second Enemy`});
  await card.click();
  await chooseAttackTarget(owner,`${title}: choose the first Enemy`,first);
  await expect(secondChoice.getByRole('button',{name:new RegExp(`^${next}`)})).toBeVisible();
  await expect(secondChoice.getByRole('button',{name:new RegExp(`^${hidden}`)})).toHaveCount(0);
  if(chain)await expect(secondChoice.getByRole('button',{name:new RegExp(`^(${first}|${offsite})`)})).toHaveCount(0);
  await secondChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);

  await card.click();
  await chooseAttackTarget(owner,`${title}: choose the first Enemy`,first);
  await chooseAttackTarget(owner,`${title}: choose the second Enemy`,chain?next:first);
  if(!chain)await chooseAttackTarget(owner,`${title}: choose a target if the first Enemy falls`,next);
  const overload=owner.getByRole('dialog',{name:'Arcane Overload'});
  await expect(overload).toBeVisible();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await overload.getByRole('button',{name:'Cast without Overload',exact:true}).click();

  const after={...before,actions:1,hand:starter?[later]:[],discard:[uid],enemies:{...before.enemies}};
  const castBonus=starter?2:0;
  if(variant==='fallback')delete after.enemies[first];
  else after.enemies[first]-=variant==='repeat'?2*(value+1):value+2+castBonus;
  if(variant!=='repeat')after.enemies[next]-=value+1+castBonus;
  if(starter){
   const round=await owner.evaluate(()=>g.round);
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({uses:{
    EQ136:{round,eventId:expect.any(String)},EQ139:{round,eventId:expect.any(String)},
   }});
   after.uses=(await read(owner)).uses;
   expect(after.uses.EQ136).toEqual(after.uses.EQ139);
  }
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  expect(prompts).toEqual([]);
  if(peer){
   const paid=await owner.evaluate(({hero,id})=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'&&
    message.data.enemyEvents1074?.some(event=>event.attack?.attackerId===hero&&event.attack?.equipmentCard1061===id)),{hero,id});
   expect(paid).toHaveLength(1);
   const hits=paid[0].message.data.enemyEvents1074.filter(event=>event.attack?.equipmentCard1061===id);
   expect(hits).toHaveLength(2);
   if(starter)expect(hits.map(event=>event.attack.equipmentCardUid1061)).toEqual([uid,uid]);
  }
  if(starter){
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Fire Bolt · 1',exact:true}).click();
   await chooseAttackTarget(owner,'Fire Bolt: choose an Enemy',offsite);
   after.actions=0;
   after.hand=[];
   after.discard.push(later);
   // Kindled Focus is still ready after a Lightning card. Neither worn Attack bonus refreshes.
   after.enemies[offsite]-=value+3;
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  }
  await reload(room);
  for(const page of room.pages)expect(await read(page)).toEqual(after);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: H015-002 Lunging Strike chooses a named destination and exactly one Enemy`,async({browser},info)=>{
 const hero='Lucien',tiles={
  '0,0':{edges:{W:true,E:true,N:true}},
  '-1,0':{name:'West road',edges:{E:true}},
  '1,0':{name:'East road',edges:{W:true}},
  '0,-1':{name:'Empty north road',edges:{S:true}},
 };
 const enemy=(key,name)=>({id:'E001',key,patch:{name,hp:30,max:30,armor:0}});
 const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{Lucien:1,Aldric:3},keepStartingEquipment:hero,
  cards:{Lucien:['H015-002']},heroes:{Aldric:{key:'-2,0'}},tiles,enemies:[
   enemy('-1,0','West Raider'),enemy('1,0','East Vanguard'),enemy('1,0','East Rearguard'),
  ]},multi);
 const [owner,peer]=room.pages,native=[];
 owner.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Lucien');
  return {x:body.x,actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   enemies:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))};
 });
 const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Lunging Strike · 1',exact:true});
 const site=owner.getByRole('dialog',{name:'Lunging Strike: choose a destination',exact:true});
 const target=owner.getByRole('dialog',{name:'Lunging Strike: choose an Enemy',exact:true});
 try{
  const before=await read(owner),[uid]=before.hand;
  expect(before).toMatchObject({x:0,actions:1,discard:[],enemies:{'West Raider':30,'East Vanguard':30,'East Rearguard':30}});
  expect(uid).toEqual(expect.any(String));
  await card.click();
  await expect(site.getByRole('button',{name:'West road',exact:true})).toBeVisible();
  await expect(site.getByRole('button',{name:'East road',exact:true})).toBeVisible();
  await expect(site.getByRole('button',{name:'Empty north road',exact:true})).toHaveCount(0);
  if(peer)await expect(peer.getByRole('dialog',{name:'Lunging Strike: choose a destination',exact:true})).toHaveCount(0);
  await site.getByRole('button',{name:'Keep Card',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await card.click();
  await site.getByRole('button',{name:'East road',exact:true}).click();
  await expect(target.getByRole('button',{name:/^East Vanguard/})).toBeVisible();
  await expect(target.getByRole('button',{name:/^East Rearguard/})).toBeVisible();
  await expect(target.getByRole('button',{name:/^West Raider/})).toHaveCount(0);
  if(peer)await expect(peer.getByRole('dialog',{name:'Lunging Strike: choose an Enemy',exact:true})).toHaveCount(0);
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await target.getByRole('button',{name:'Keep Card',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await card.click();
  await site.getByRole('button',{name:'East road',exact:true}).click();
  await target.getByRole('button',{name:/^East Rearguard/}).click();
  const paid={x:1,actions:0,hand:[],discard:[uid],enemies:{'West Raider':30,'East Vanguard':30,'East Rearguard':expect.any(Number)}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  const after=await read(owner);
  expect(after.enemies['East Rearguard']).toBeLessThan(30);
  expect(native).toEqual([]);
  await reload(room,0,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await info.attach('named-lunging-strike',{contentType:'application/json',body:JSON.stringify({hosted:multi,cardUid:uid,before,settled:after})});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const smoke of [false,true])test(`${multi?'Room':'Solo'}: H015-002 Lunging Strike settles shared Cave-In ${smoke?'when the selected Assassin escapes':'before attacking the named Enemy'}`,async({browser},info)=>{
 const hero='Lucien',tiles={
  '0,0':{id:'L018',name:'Abandoned Mine',terrain:'Mine',edges:{W:true,E:true},
   traits:['Underground','Mine','Difficult Terrain'],rubbleSearch:true,rubble1058:1,rubbleIntroducedDifficultTerrain1058:true},
  '-1,0':{name:'West passage',edges:{E:true}},
  '1,0':{name:'East passage',edges:{W:true}},
 };
 const enemy=(key,name,id='E001')=>({id,key,patch:{name,hp:30,max:30,armor:0}});
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{Lucien:3},keepStartingEquipment:hero,
  cards:{Lucien:['H015-002']},heroes:{Aldric:{key:'-2,0'}},tiles,enemies:[
   enemy('-1,0','West Raider'),enemy('1,0','East lookout'),enemy('1,0','East rearguard',smoke?'E011':'E001'),
  ]},multi);
 const [owner,peer]=room.pages,native=[];
 owner.on('dialog',async dialog=>{native.push(dialog.message());await dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Lucien'),mine=g.tiles['0,0'];
  return {x:body.x,actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   rubble:[mine.rubbleSearch??null,mine.rubble1058??null],traits:mine.traits,
   enemies:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en,key})=>[en.name,{hp:en.hp,key}]))};
 });
 const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Lunging Strike · 1',exact:true});
 const site=owner.getByRole('dialog',{name:'Lunging Strike: choose a destination',exact:true});
 const target=owner.getByRole('dialog',{name:'Lunging Strike: choose an Enemy',exact:true});
 try{
  const before=await read(owner),[uid]=before.hand;
  expect(before).toMatchObject({x:0,actions:3,rubble:[true,1],traits:['Underground','Mine','Difficult Terrain'],
   discard:[],enemies:{'West Raider':{hp:30,key:'-1,0'},'East lookout':{hp:30,key:'1,0'},'East rearguard':{hp:30,key:'1,0'}}});
  await card.click();
  await expect(site.getByRole('button',{name:/^West passage/})).toBeVisible();
  await site.getByRole('button',{name:/^East passage/}).click();
  if(peer)await expect(peer.getByRole('dialog',{name:'Lunging Strike: choose an Enemy',exact:true})).toHaveCount(0);
  await target.getByRole('button',{name:'Keep Card',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await card.click();
  await site.getByRole('button',{name:/^East passage/}).click();
  await target.getByRole('button',{name:/^East rearguard/}).click();
  const expected={x:1,actions:1,hand:[],discard:[uid],rubble:[null,null],traits:['Underground','Mine'],
   enemies:{...before.enemies,'East rearguard':smoke?{hp:30,key:'0,0'}:{hp:expect.any(Number),key:'1,0'}}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  const settled=await read(owner);
  if(!smoke)expect(settled.enemies['East rearguard'].hp).toBeLessThan(30);
  if(peer){
   const packets=await owner.evaluate(()=>enemyAudit1074.commands.filter(({message})=>
    message.data?.weaponAttack33621?.lungingStrikeRubble1061).map(({message})=>message));
   expect(packets).toHaveLength(1);
   expect(packets[0].type).toBe('COMBAT_COMMAND');
   expect(packets[0].data.weaponAttack33621.lungingStrikeRubble1061.cardUid).toBe(uid);
   expect(packets[0].data.enemyEvents1074).toHaveLength(smoke?0:1);
  }
  await reload(room,0,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  expect(native).toEqual([]);
  await info.attach('lunging-strike-shared-rubble',{contentType:'application/json',body:JSON.stringify({hosted:multi,smoke,before,settled})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ133 and EQ143 qualify on the move within paid Lunging Strike`,async({browser},info)=>{
 const hero='Lucien',name='Lunge target Raider',results=[];
 for(const startingGear of [true,false]){
  const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{Lucien:3},
   ...(startingGear?{keepStartingEquipment:hero}:{equipped:{Lucien:{Weapon:'EQ003',Accessory:[]}}}),
   cards:{Lucien:['H015-002']},heroes:{Aldric:{key:'-2,0'}},
   tiles:{'0,0':{edges:{E:true}},'1,0':{edges:{W:true}}},
   enemies:[{id:'E001',key:'1,0',patch:{name,hp:30,max:30,armor:0}}]},multi);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(()=>{
   const body=runtimeHeroState('Lucien'),receipts=g.enemyRules1074?.receipts;
   return {round:g.round,x:body.x,actions:body.actions,hp:g.tiles['1,0'].enemies[0].hp,
    weapon:g.equipped.Lucien.Weapon,accessories:g.equipped.Lucien.Accessory,
    moveStamp:receipts?.duelistTempoMoves1061?.Lucien??null,
    used:receipts?.starterAttackBonuses1061?.Lucien||{},
    hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)};
  });
  try{
   const before=await read(owner),[uid]=before.hand;
   expect(before).toMatchObject({actions:3,x:0,hp:30,used:{},discard:[]});
   expect(uid).toEqual(expect.any(String));
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Lunging Strike · 1',exact:true}).click();
   const paid={actions:2,x:1,hand:[],discard:[uid]};
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(paid);
   const after=await read(owner);
   expect(after.hp).toBeLessThan(30);
   if(startingGear){
    expect(after.weapon).toBe('EQ133');
    expect(after.accessories).toContain('EQ143');
    expect(after.moveStamp).toEqual(expect.any(String));
    expect(Object.keys(after.used).sort()).toEqual(['EQ133','EQ143']);
    expect(after.used.EQ133).toMatchObject({round:before.round});
    expect(after.used.EQ133).toEqual(after.used.EQ143);
   }else expect(after.used).toEqual({});
   if(peer){
    const attacks=await owner.evaluate(()=>enemyAudit1074.commands
     .flatMap(({message})=>message.data.enemyEvents1074||[])
     .filter(event=>event.attack?.attackerId==='Lucien'&&event.attack.equipmentCard1061==='H015-002'));
    expect(attacks).toHaveLength(1);
    expect(attacks[0].afterDamage).toBe(before.hp-after.hp);
   }
   await reload(room,0,{claimTurn:false});
   await expect.poll(()=>read(owner)).toEqual(after);
   results.push({before,after});
  }finally{await room.close();}
 }
 expect(results[0].after.hp).toBe(results[1].after.hp-2);
 await info.attach('starter-lunging-strike',{contentType:'application/json',body:JSON.stringify(results,null,2)});
});

test('Room: H001-008 pays for Aldric’s Armor and preserves the Archer’s printed departure',async({browser},info)=>{
 const measurements=[];
 for(const played of [false,true]){
  const room=await setup(browser,{party:['Aldric','Lyra'],cards:{Aldric:['H001-008']},
   heroes:{Aldric:{hp:20,maxHp:20},Lyra:{key:'3,0'}},
   enemies:[{id:'E002',key:'0,0',patch:{name:'Stance audit Archer',hp:30,max:30}}]},true);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(()=>{
   const archer=ascEnemyWorld1074.all(g).find(({en})=>en.name==='Stance audit Archer');
   return {round:g.round,hp:g.hp,armor:aldricArmor(),actions:heroActionCount('Aldric'),archerTile:archer?.key,
    attempted:archer?.en.enemyState1074?.holdLineAttacked1061??null,receipt:g.aldricHoldLine1061??null,
    discarded:g.heroDiscard.filter(card=>card.id==='H001-008').map(card=>card.uid)};
  });
  try{
   const before=await read(owner);
   expect(before).toMatchObject({actions:3,archerTile:'0,0',receipt:null,discarded:[]});
   if(played){
    const card=await owner.evaluate(()=>g.heroHand.find(card=>card.id==='H001-008'));
    await owner.locator('#hand').getByRole('button',{name:/^Hold the Line/}).click();
    for(const page of [owner,peer])await expect.poll(()=>read(page)).toMatchObject({
     actions:2,armor:before.armor+1,receipt:{cardUid:card.uid,round:before.round},discarded:[card.uid],
    });
    await reload(room);
    await expect.poll(()=>read(owner)).toMatchObject({armor:before.armor+1,receipt:{cardUid:card.uid}});
   }
   const postPlay=await read(owner);
   const decline=async()=>{
    const button=await Promise.any([owner,peer].map(async page=>{
     const candidate=page.getByRole('button',{name:'Decline',exact:true}).and(page.locator('#declineReaction'));
     await candidate.waitFor({state:'visible',timeout:15000});
     return candidate;
    }));
    await button.click();
   };
   await Promise.all([finishRound(room),decline()]);
   const after=await read(peer);
   if(played){
    expect(after).toMatchObject({archerTile:measurements[0].after.archerTile,armor:before.armor+1,
     receipt:postPlay.receipt,discarded:postPlay.discarded});
    expect(after.attempted).toBeTruthy();
    await claim(room,'Aldric');
    for(const page of [owner,peer])await expect.poll(()=>read(page)).toMatchObject({receipt:null,armor:before.armor});
   }else{
    expect(after.archerTile).not.toBe('0,0');
    expect(after.receipt).toBeNull();
   }
   measurements.push({played,before,postPlay,after,expired:await read(owner)});
  }finally{await room.close()}
 }
 await info.attach('hold-line-authored-stance',{body:JSON.stringify(measurements,null,2),contentType:'application/json'});
});

for(const flow of ['decline','lethal','vanish'])test(`Room: H001-008 settles ${flow} before the Enemy’s actual departure`,async({browser},info)=>{
 const vanish=flow==='vanish',lethal=flow==='lethal',hp=lethal?4:40;
 const room=await setup(browser,{party:['Aldric','Lyra'],cards:{Aldric:['H001-008','H001-001']},
  equipped:{Aldric:{Weapon:vanish?'EQ116':'EQ003'}},enemies:[{
   id:vanish?'E036':'E001',key:'0,0',patch:{name:'Departing Enemy',hp,max:hp},
  }]},true);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const enemy=ascEnemyWorld1074.all(g).find(({en})=>en.name==='Departing Enemy');
  return {round:g.round,actions:heroActionCount('Aldric'),health:enemy?.en.hp??0,tile:enemy?.key??null,
   pending:ascEnemyWorld1074.pendingHoldLineDeparture(g),channel:g.enemyRules1074?.receipts?.channelAttack1061?.Aldric??null,
   used:g.heroDiscard.filter(card=>['H001-008','H001-001'].includes(card.id)).map(card=>({id:card.id,uid:card.uid})),
  };
 });
 const overlay=page=>page.getByRole('group',{name:'Hold the Line departure'});
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()==='confirm')return /Move Departing Enemy/.test(dialog.message())?dialog.accept():dialog.dismiss();
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const destination=dialog.message().split('\n').find(line=>line.includes('Enemy rules road 1'));
  return dialog.accept(destination?.match(/^\s*(\d+)/)?.[1]||'1');
 });
 try{
  const start=await read(owner);
  await owner.locator('#hand').getByRole('button',{name:/^Hold the Line/}).click();
  const afterStance={actions:2,used:[{id:'H001-008',uid:expect.any(String)}]};
  for(const page of [owner,peer])await expect.poll(()=>read(page)).toMatchObject(afterStance);
  const action=vanish?owner.locator('#attack'):owner.locator('#hand').getByRole('button',{name:/^Shield Bash/});
  await action.click();
  await expect(overlay(owner)).toBeVisible();await expect(overlay(peer)).toHaveCount(0);
  await expect.poll(()=>read(peer)).toMatchObject({actions:1,tile:'0,0',pending:{fromKey:'0,0'},channel:null,
   used:vanish?afterStance.used:[...afterStance.used,{id:'H001-001',uid:expect.any(String)}]});
  const waiting=await read(peer);
  expect(waiting.health).toBeGreaterThan(0);expect(waiting.health).toBeLessThan(hp);
  await reload(room);
  await expect(overlay(owner)).toBeVisible();await expect.poll(()=>read(owner)).toMatchObject(waiting);
  const base=vanish?await owner.evaluate(enemyId=>{
   const {target,attack}=ascAldricLegendaryBastion1061.basicAttackPlan(g,'Aldric',enemyId);
   const A=ascEnemyHeroAttack1074,W=ascEnemyWorld1074;
   const value=A.resolve(g,'Aldric',{key:target.key},{primaryWeaponOnly:true,enemy:target.en}).attackValue;
   return value-W.enemyAttackPenalty(g,target.en,attack)-effArmor(target.en);
  },waiting.pending.enemyId):null;
  await overlay(owner).getByRole('button',{name:flow==='decline'?'Decline':'Strike (1 Action)',exact:true}).click();
  const expected={pending:null,actions:flow==='decline'?1:0,tile:lethal?null:waiting.pending.toKey,used:waiting.used};
  for(const page of [owner,peer])await expect.poll(()=>read(page)).toMatchObject(expected);
  const settled=await read(peer);
  if(flow==='decline')expect(settled.health).toBe(waiting.health);
  if(lethal)expect(settled.health).toBe(0);
  if(vanish){
   expect(waiting.health-settled.health).toBe(base+1);
   expect(settled.channel).toEqual({round:start.round,eventId:waiting.pending.id,cardUid:waiting.used[0].uid});
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toMatchObject(settled);
  await info.attach('hold-line-departure-proof',{body:JSON.stringify({flow,start,waiting,base,settled},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const [multi,withStance] of [[false,false],[false,true],[true,false],[true,true]])test(`${multi?'Room':'Solo'}: Shield Charge stays at the Enemy’s origin ${withStance?'after Hold the Line and save restoration':'after the ordinary paid push'}`,async({browser},info)=>{
 const actions=withStance?(multi?4:5):multi?2:3;
 const paidActions=actions-2-Number(withStance);
 const room=await setup(browser,{party:multi?['Aldric','Lyra']:['Aldric'],turnActions:{Aldric:actions},
  cards:{Aldric:withStance?['H001-008','H001-006']:['H001-006']},equipped:{Aldric:{Weapon:'EQ116'}},
  enemies:[{id:'E001',key:'1,0',patch:{name:'Charge target',hp:36,max:36}}]},multi);
 const [owner,peer]=room.pages;
 const observer=peer||owner;
 const read=page=>page.evaluate(()=>{
  const enemy=ascEnemyWorld1074.all(g).find(({en})=>en.name==='Charge target');
  return {round:g.round,actions:heroActionCount('Aldric'),health:enemy?.en.hp??0,tile:enemy?.key??null,
   aldric:ascEnemyWorld1074.key(heroPos('Aldric')),pending:ascEnemyWorld1074.pendingHoldLineDeparture(g),
   channel:g.enemyRules1074?.receipts?.channelAttack1061?.Aldric??null,
   used:g.heroDiscard.filter(card=>['H001-008','H001-006'].includes(card.id)).map(({id,uid})=>({id,uid})),
  };
 });
 const departure=owner.getByRole('group',{name:'Hold the Line departure'}),dialogs=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 try{
  const start=await read(owner),used=[{id:'H001-006',uid:expect.any(String)}];
  if(withStance){
   const hold={id:'H001-008',uid:expect.any(String)};
   await owner.locator('#hand').getByRole('button',{name:/^Hold the Line/}).click();
   await expect.poll(()=>read(observer)).toMatchObject({actions:actions-1,used:[hold]});
   used.unshift(hold);
  }
  const button=owner.locator('#hand').getByRole('button',{name:/^Shield Charge/});
  await button.click();
  const destination=owner.getByRole('dialog',{name:'Shield Charge: Choose a connected Location',exact:true});
  await destination.getByRole('button',{name:'Keep Card',exact:true}).click();
  await expect.poll(()=>read(owner)).toMatchObject({actions:actions-Number(withStance),aldric:'0,0',tile:'1,0',health:start.health});
  await button.click();
  await destination.getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  const push=owner.getByRole('dialog',{name:'Shield Charge: Choose a Location to push the Enemy',exact:true});
  await expect(push).toContainText('Aldric stays in his current Location.');
  await expect(push.getByRole('button',{name:/Leave Enemy Here|Cancel/i})).toHaveCount(0);
  await owner.keyboard.press('Escape');
  await expect(push).toBeVisible();
  const beforePush=await read(owner);
  expect(beforePush).toMatchObject({actions:paidActions,aldric:'1,0',tile:'1,0'});
  expect(beforePush.health).toBeLessThan(start.health);
  if(multi){
   await expect.poll(()=>observer.evaluate(()=>ascRoomTurn33618.state()?.pendingByHero.Aldric)).toBe(true);
   await expect.poll(()=>read(observer)).toMatchObject({actions:paidActions,tile:'1,0',health:beforePush.health,used});
   const settlement=await owner.evaluate(()=>{
    const command=enemyAudit1074.commands.find(({message})=>message.type==='COMBAT_COMMAND'&&message.data.reason==='shield-charge-attack')?.message.data;
    const receipt=enemyAudit1074.packets.find(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===command?.id)?.data.shieldCharge1061;
    const attacks=command?.enemyEvents1074.filter(event=>event.attack?.shieldChargeCardUid1061);
    return {receipt,attacks:attacks?.map(({enemyId,attack})=>({enemyId,eventId:attack.eventId,cardUid:attack.shieldChargeCardUid1061})),
     moves:command?.enemyEvents1074.filter(event=>event.kind==='forcedMove')};
   });
   expect(settlement.attacks).toHaveLength(1);
   const [{enemyId,eventId,cardUid}]=settlement.attacks;
   expect(settlement.receipt).toEqual({enemyId,attackEventId:eventId,cardUid,fromKey:'1,0'});
   expect(settlement.moves).toEqual([]);
   if(!withStance){
    await owner.evaluate(()=>ascRoomTurn33618.end());
    await owner.waitForFunction(()=>enemyAudit1074.packets.some(packet=>packet.type==='TURN_COMMAND_REJECTED'&&
     /Shield Charge Push destination/.test(packet.data?.reason||'')));
    const stored=(await canonical(observer)).shieldChargePush1061;
    expect(stored).toMatchObject(settlement.receipt);
    await reload(room,0,{claimTurn:false});
    await expect(push).toBeVisible();
    expect(await read(owner)).toMatchObject({actions:paidActions,tile:'1,0',health:beforePush.health,used});
    await expect(observer.getByRole('dialog',{name:'Shield Charge: Choose a Location to push the Enemy',exact:true})).toHaveCount(0);
   }
  }
  await push.getByRole('button',{name:'Enemy rules road 2',exact:true}).click();
  await expect.poll(()=>read(observer)).toMatchObject({actions:paidActions,aldric:'1,0',tile:withStance?'1,0':'2,0',
   pending:withStance?{fromKey:'1,0',toKey:'2,0'}:null,used});
  const paid=await read(observer);
  expect(paid.health).toBeLessThan(start.health);
  expect(paid.channel.cardUid).toBe(paid.used.at(-1).uid);
  if(multi){
   const eventKinds=await owner.evaluate(()=>enemyAudit1074.commands.flatMap(({message})=>(message.data.enemyEvents1074||[])
    .filter(event=>event.shieldChargeCardUid1061||event.attack?.shieldChargeCardUid1061).map(event=>event.kind||'attack')));
   expect(eventKinds).toEqual(withStance?['attack','forcedMove']:['forcedMove']);
  }
  if(withStance){
   await expect(departure).toBeVisible();
   await reload(room);
   await expect.poll(()=>read(owner)).toMatchObject(paid);
   await departure.getByRole('button',{name:'Strike (1 Action)',exact:true}).click();
  }
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({round:start.round,actions:paidActions-Number(withStance),
   aldric:'1,0',tile:'2,0',pending:null,used:paid.used,channel:paid.channel});
  const settled=await read(observer);
  if(withStance)expect(settled.health).toBeLessThan(paid.health);
  else expect(settled.health).toBe(paid.health);
  await expect(departure).toHaveCount(0);
  expect(dialogs).toEqual([]);
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toMatchObject(settled);
  await info.attach('shield-charge-origin-proof',{body:JSON.stringify({withStance,start,beforePush,paid,settled,dialogs},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const blocked of [true,false])test(`${multi?'Room':'Solo'}: H001-006 ${blocked?
 'spends its physical Shield Charge without pushing when Protected prevents all damage':
 'spends its physical Shield Charge without moving a defeated Enemy'}`,async({browser},info)=>{
 const hero='Aldric',id='H001-006',target='Shield Charge chosen Raider',spare='Shield Charge unchosen Archer',
  hidden='Shield Charge hidden Stalker',remote='Shield Charge other road Raider';
 const room=await setup(browser,{party:multi?[hero,'Lyra']:[hero],actor:hero,turnActions:{[hero]:3},
  cards:{[hero]:[id]},equipped:{[hero]:{Weapon:'EQ003'}},enemies:[
   {id:'E001',key:'1,0',patch:{name:target,hp:blocked?25:1,max:25,armor:blocked?20:0,conditions:blocked?['Protected']:[]}},
   {id:'E002',key:'1,0',patch:{name:spare,hp:25,max:25}},
   {id:'E039',key:'1,0',patch:{name:hidden,hp:25,max:25,conditions:['Hidden']}},
   {id:'E001',key:'2,0',patch:{name:remote,hp:25,max:25}},
  ]},multi);
 const [owner,peer]=room.pages,prompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>({actions:heroActionCount('Aldric'),aldric:ascEnemyWorld1074.key(heroPos('Aldric')),
  hand:g.heroHand.map(({id,uid})=>({id,uid})),discard:g.heroDiscard.map(({id,uid})=>({id,uid})),
  enemies:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en,key})=>[en.name,
   {key,hp:en.hp,protected:ascStatusRules33627.has(en,'Protected')}]))}));
 try{
  const before=await read(owner),[card]=before.hand;
  expect(before).toMatchObject({actions:3,aldric:'0,0',hand:[{id,uid:expect.any(String)}],discard:[]});
  const authored=await owner.evaluate(uid=>{
   const {id,name,cost,speed}=g.heroHand.find(row=>row.uid===uid);
   return {id,name,cost,speed};
  },card.uid);
  expect(authored).toEqual({id,name:'Shield Charge',cost:2,speed:'Action'});
  await owner.locator('#hand').getByRole('button',{name:/^Shield Charge/}).click();
  await owner.getByRole('dialog',{name:'Shield Charge: Choose a connected Location',exact:true})
   .getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  const choose=owner.getByRole('dialog',{name:'Shield Charge: Choose an Enemy',exact:true});
  await expect(choose.getByRole('button',{name:spare,exact:true})).toBeVisible();
  await expect(choose.getByRole('button',{name:new RegExp(`^(${hidden}|${remote})`)})).toHaveCount(0);
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await choose.getByRole('button',{name:target,exact:true}).click();
  const after={...before,actions:1,aldric:'1,0',hand:[],discard:[card],enemies:{...before.enemies}};
  if(blocked)after.enemies[target]={key:'1,0',hp:25,protected:false};
  else delete after.enemies[target];
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await expect(owner.getByRole('dialog',{name:'Shield Charge: Choose a Location to push the Enemy',exact:true})).toHaveCount(0);
  expect(prompts).toEqual([]);
  let receipt;
  if(peer){
   const proof=await owner.evaluate(id=>{
    const events=enemyAudit1074.commands.flatMap(({message})=>message.data.enemyEvents1074||[]),
     attack=events.find(event=>event.attack?.shieldChargeCardUid1061===id);
    return {attack,pushes:events.filter(event=>event.shieldChargeCardUid1061===id),
     receipt:enemyAudit1074.packets.find(packet=>packet.data?.shieldCharge1061?.cardUid===id)?.data.shieldCharge1061};
   },card.uid);
   expect(proof.attack).toMatchObject({afterDamage:blocked?0:1,attack:{equipmentCard1061:id,shieldChargeCardUid1061:card.uid}});
   expect(proof.pushes).toEqual([]);
   receipt=proof.receipt;
   expect(receipt).toEqual({cardUid:card.uid,attackEventId:proof.attack.attack.eventId});
  }
  await reload(room,0,{claimTurn:false});
  for(const page of room.pages)expect(await read(page)).toEqual(after);
  await info.attach('shield-charge-no-push-proof',{contentType:'application/json',body:JSON.stringify({authored,before,after,receipt})});
 }finally{await room.close()}
});

test('Solo: H001-006 keeps its damage and physical payment when the surviving Enemy has no connected destination',async({browser},info)=>{
 const hero='Aldric',id='H001-006',room=await setup(browser,{party:[hero],turnActions:{[hero]:2},
  cards:{[hero]:[id]},equipped:{[hero]:{Weapon:'EQ003'}},
  enemies:[{id:'E001',key:'1,0',patch:{name:'Sealed-road Raider',hp:25,max:25,armor:0}}]},false);
 const [owner]=room.pages,prompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 const read=()=>owner.evaluate(()=>({aldric:ascEnemyWorld1074.key(heroPos('Aldric')),actions:heroActionCount('Aldric'),
  hand:g.heroHand.map(card=>card.uid),discard:g.heroDiscard.map(card=>card.uid),
  health:g.tiles['1,0'].enemies[0]?.hp??0,destinations:neighbors(1,0).map(({x,y})=>`${x},${y}`)}));
 try{
  const before=await read(),[uid]=before.hand;
  await owner.evaluate(()=>{
   const attack=aldricCardAttack;
   aldricCardAttack=function(target,label,source){
    const damage=attack.apply(this,arguments);
    // Set the board to its post-hit state with its exits closed.
    if(source?.card?.id==='H001-006')g.tiles['1,0'].edges={};
    return damage;
   };
  });
  await owner.locator('#hand').getByRole('button',{name:/^Shield Charge/}).click();
  await owner.getByRole('dialog',{name:'Shield Charge: Choose a connected Location',exact:true})
   .getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  await expect.poll(read).toMatchObject({aldric:'1,0',actions:0,hand:[],discard:[uid],destinations:[]});
  const after=await read();
  expect(after.health).toBeGreaterThan(0);
  expect(after.health).toBeLessThan(before.health);
  await expect(owner.getByRole('dialog',{name:'Shield Charge: Choose a Location to push the Enemy',exact:true})).toHaveCount(0);
  expect(prompts).toEqual([]);
  await reload(room,0,{claimTurn:false});
  expect(await read()).toEqual(after);
  await info.attach('shield-charge-no-connected-destination',{contentType:'application/json',body:JSON.stringify({before,after})});
 }finally{await room.close()}
});

test('Solo: H001-008 pays for the strike before a surviving Shield Bash target moves',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric'],cards:{Aldric:['H001-008','H001-001']},
  turnActions:{Aldric:4},
  equipped:{Aldric:{Weapon:'EQ003'}},enemies:[{id:'E001',key:'0,0',patch:{name:'Solo departing Enemy',hp:25,max:25}}]});
 const [owner]=room.pages;
 const read=()=>owner.evaluate(()=>{
  const enemy=ascEnemyWorld1074.all(g).find(({en})=>en.name==='Solo departing Enemy');
  return {round:g.round,actions:heroActionCount('Aldric'),health:enemy?.en.hp??0,tile:enemy?.key??null,
   pending:ascEnemyWorld1074.pendingHoldLineDeparture(g),
   discarded:g.heroDiscard.filter(card=>['H001-008','H001-001'].includes(card.id)).map(card=>({id:card.id,uid:card.uid})),
  };
 });
 const dialogs=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 try{
  const opening=await read();
  expect(opening).toMatchObject({actions:4,health:25,tile:'0,0',pending:null,discarded:[]});
  await owner.locator('#hand').getByRole('button',{name:/^Hold the Line/}).click();
  await owner.locator('#hand').getByRole('button',{name:/^Shield Bash/}).click();
  const push=owner.getByRole('dialog',{name:'Shield Bash: Choose a Location to push the Enemy',exact:true});
  await expect(push).toBeVisible();
  expect(await read()).toMatchObject({actions:2,health:23,tile:'0,0',pending:null});
  await push.getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  expect(dialogs).toEqual([]);
  const choice=owner.getByRole('group',{name:'Hold the Line departure'});
  await expect(choice).toBeVisible();
  const waiting=await read();
  expect(waiting).toMatchObject({round:opening.round,actions:2,health:23,tile:'0,0',pending:{fromKey:'0,0',toKey:'1,0'},
   discarded:[{id:'H001-008',uid:expect.any(String)},{id:'H001-001',uid:expect.any(String)}],
  });
  await reload(room);
  await expect(choice).toBeVisible();await expect.poll(read).toEqual(waiting);
  await choice.getByRole('button',{name:'Strike (1 Action)',exact:true}).click();
  const settled={round:opening.round,actions:1,health:21,tile:'1,0',pending:null,discarded:waiting.discarded};
  await expect.poll(read).toEqual(settled);
  await reload(room);await expect.poll(read).toEqual(settled);
  await info.attach('solo-hold-line-departure-proof',{body:JSON.stringify({opening,waiting,settled},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: last-Action Longsword Strike offers its free Move after the defeat`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],turnActions:{Aldric:1,Lyra:3},
  cards:{Aldric:['H001-002']},equipped:{Aldric:{Weapon:'EQ003'}},
  enemies:[{id:'E001',key:'0,0',patch:{name:'Longsword target',hp:1,max:1}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({
  round:g.round,actions:g.actions,position:key(g.hero.x,g.hero.y),
  alive:!!ascEnemyWorld1074.find(g,'fixture-E001-0',false),
  hand:g.heroHand.filter(card=>card.id==='H001-002').map(card=>card.uid),
  discard:g.heroDiscard.filter(card=>card.id==='H001-002').map(card=>card.uid),
 }));
 try{
  const before=await read(owner),[held]=before.hand;
  const attack=owner.locator('#hand').getByRole('button',{name:/^Longsword Strike/});
  await attack.click();
  const move=owner.getByRole('dialog',{name:'Longsword Strike: Choose a Location to move to',exact:true});
  await expect(move).toContainText('may take a free Move');
  const afterAttack=await read(owner);
  expect(afterAttack).toMatchObject({actions:0,position:'0,0',alive:false,hand:[held],discard:[]});
  if(peer){
   await expect.poll(()=>peer.evaluate(()=>ascRoomTurn33618.state()?.pendingByHero.Aldric)).toBe(true);
   expect((await read(owner)).actions).toBe(0);
  }
  await move.getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  const settled={round:before.round,actions:0,position:'1,0',alive:false,hand:[],discard:[held]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  await reload(room,0,{claimTurn:false});await expect.poll(()=>read(owner)).toEqual(settled);
  await info.attach('longsword-strike-free-move',{body:JSON.stringify({before,afterAttack,settled}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [true,false])test(`${multi?'Room':'Solo'}: EQ121 Kindled Focus follows Malachar’s first damaging Fire Hero card`,async({browser},info)=>{
 const hero='Malachar',cards=multi?['H011-001','H011-001']:['H011-003','H011-001'];
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],startingWeapon:hero,turnActions:{Malachar:5},
  cards:{Malachar:cards},enemies:[
   {id:multi?'E061':'E001',key:'1,0',patch:{name:multi?'Immune Magma Whelp':'First Fire Target',hp:25,max:25}},
   {id:'E001',key:'2,0',patch:{name:'Second Fire Target',hp:25,max:25}},
  ]},multi);
 const [owner,peer]=room.pages,targets=[];
 const read=page=>page.evaluate(()=>{
  const hero='Malachar',unit=runtimeHeroState(hero),W=ascEnemyWorld1074;
  return {round:g.round,actions:unit.actions,weapon:g.equipped[hero].Weapon,ready:W.kindledFocusReady(g,hero),
   receipt:W.kindledFocusReceipt(g,hero),hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid),
   hp:W.all(g).map(({en})=>en.hp)};
 });
 const captured=()=>owner.evaluate(()=>enemyAudit1074.fireDamage);
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const index=targets.length,target=multi&&index===0?'Immune Magma Whelp':!multi&&index===0?'First Fire Target':'Second Fire Target';
  const choice=dialog.message().split(/\n|\\n/).find(line=>line.includes(target));
  if(choice)targets.push(target);
  return dialog.accept(choice?.split('.')[0]||'1');
 });
 try{
  await owner.evaluate(()=>{
   const world=ascEnemyWorld1074,damage=world.damageEnemy;
   enemyAudit1074.fireDamage=[];
   world.damageEnemy=function(game,enemy,amount,attack){
    const result=damage.apply(this,arguments);
    if(attack.attackerId==='Malachar'&&attack.isAttack)
     enemyAudit1074.fireDamage.push({id:attack.equipmentCard1061,claim:attack.kindledFocus1061,amount,damage:result.damage});
    return result;
   };
  });
  const initial=await read(owner);
  expect(initial).toMatchObject({weapon:'EQ121',ready:true,receipt:null,hp:[25,25]});
  const first=owner.locator('#runtimeHeroHand').getByRole('button',{name:multi?/Fire Bolt/:/Scorching Ray/}).first();
  await expect(first).toBeEnabled();
  await first.evaluate(button=>button.click());
  if(multi){await chooseAttackTarget(owner,'Fire Bolt: choose an Enemy','Immune Magma Whelp');targets.push('Immune Magma Whelp')}
  else{
   await chooseAttackTarget(owner,'Scorching Ray: choose the first Enemy','First Fire Target');
   await chooseAttackTarget(owner,'Scorching Ray: choose the second Enemy','Second Fire Target');
   await chooseAttackTarget(owner,'Arcane Overload','Cast without Overload');
   targets.push('First Fire Target','Second Fire Target');
  }
  await expect.poll(captured).toHaveLength(multi?1:2);
  await expect.poll(()=>read(owner)).toMatchObject({actions:initial.actions-(multi?1:2),discard:[initial.hand[0]]});
  const firstHits=await captured();
  if(multi){
   expect(firstHits[0]).toMatchObject({id:'H011-001',damage:0,claim:{cardUid:initial.hand[0]}});
   expect(await read(owner)).toMatchObject({ready:true,receipt:null,hp:[25,25]});
  }else{
   for(const hit of firstHits){
    expect(hit.claim.cardUid).toBe(initial.hand[0]);
    expect(hit.claim.castId).toBe(firstHits[0].claim.castId);
    expect(hit.damage).toBe(hit.amount+1);
   }
   expect(await read(owner)).toMatchObject({ready:false,receipt:{cardUid:initial.hand[0]}});
  }
  const second=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).first();
  await expect(second).toBeEnabled();
  await second.evaluate(button=>button.click());
  await chooseAttackTarget(owner,'Fire Bolt: choose an Enemy','Second Fire Target');
  targets.push('Second Fire Target');
  await expect.poll(captured).toHaveLength(multi?2:3);
  const hits=await captured(),last=hits.at(-1);
  expect(last.damage).toBe(last.amount+Number(multi));
  await expect.poll(()=>read(owner)).toMatchObject({ready:false,round:initial.round,
   actions:initial.actions-(multi?2:3),discard:initial.hand,
   receipt:{cardUid:initial.hand[multi?1:0]}});
  expect(targets).toEqual(multi?['Immune Magma Whelp','Second Fire Target']:
   ['First Fire Target','Second Fire Target','Second Fire Target']);
  const game=await read(owner),receipt={cardUid:game.receipt.cardUid,round:game.round};
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({hp:game.hp,receipt});
  await reload(room);
  expect(await read(owner)).toMatchObject({hp:game.hp,receipt,discard:initial.hand,ready:false});
  await info.attach('ember-wand-native',{body:JSON.stringify({initial,game,hits,targets},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ121 Combustion adds one to its paid Fire hit and leaves the separate damage at two`,async({browser},info)=>{
 const hero='Malachar',primary='Kindled Raider',secondary='Follow-up Raider',decoy='Unselected Raider',other='Distant Raider';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],startingWeapon:hero,turnActions:{Malachar:5},
  cards:{Malachar:['H011-009','H011-001']},enemies:[
   {id:'E001',key:'1,0',patch:{name:primary,hp:7,max:7}},
   {id:'E001',key:'1,0',patch:{name:secondary,hp:20,max:20}},
   {id:'E001',key:'1,0',patch:{name:decoy,hp:20,max:20}},
   {id:'E001',key:'2,0',patch:{name:other,hp:20,max:20}},
  ]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const hero='Malachar',body=runtimeHeroState(hero),world=ascEnemyWorld1074;
  return {round:g.round,weapon:g.equipped[hero].Weapon,actions:body.actions,
   hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   hp:Object.fromEntries(world.all(g).map(({en})=>[en.name,en.hp])),receipt:world.kindledFocusReceipt(g,hero)};
 });
 const chosen=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const [title,...choices]=dialog.message().split(/\r?\n|\\n/);
  const name=title.includes('another Enemy')?secondary:title.startsWith('Fire Bolt')?other:primary;
  const entry=choices.find(line=>/^\s*\d+\./.test(line)&&line.includes(name));
  if(!entry)return dialog.dismiss();
  chosen.push(name);
  return dialog.accept(entry.match(/^\s*(\d+)/)[1]);
 });
 try{
  const opening=await read(owner);
  const baseline=await owner.evaluate(({primary,other})=>{
   const world=ascEnemyWorld1074,attack=extraAttack('Malachar');
   const foes=Object.fromEntries(world.all(g).map(({en})=>[en.name,en]));
   const damage=world.damageEnemy;
   enemyAudit1074.combustionHits=[];
   world.damageEnemy=function(game,enemy,amount,frame){
    const result=damage.apply(this,arguments);
    if(frame?.attackerId==='Malachar'&&frame.isAttack)
     enemyAudit1074.combustionHits.push({name:enemy.name,id:frame.equipmentCard1061,
      incoming:amount,damage:result.damage,claim:frame.kindledFocus1061});
    return result;
   };
   return {combustion:Math.max(1,attack+3-effArmor(foes[primary])),fireBolt:Math.max(1,attack+2-effArmor(foes[other]))};
  },{primary,other});
  expect(opening).toMatchObject({weapon:'EQ121',actions:5,receipt:null,discard:[],
   hp:{[primary]:baseline.combustion+1,[secondary]:20,[decoy]:20,[other]:20}});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Combustion/}).click();
  const cast={actions:3,round:opening.round,discard:[opening.hand[0]],
   hp:{[secondary]:18,[decoy]:20,[other]:20},receipt:{cardUid:opening.hand[0],round:opening.round}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(cast);
  expect((await read(owner)).hp[primary]).toBeUndefined();
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).click();
  await chooseAttackTarget(owner,'Fire Bolt: choose an Enemy',other);
  chosen.push(other);
  const final={...cast,actions:2,discard:opening.hand,hp:{[secondary]:18,[decoy]:20,[other]:20-baseline.fireBolt}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(final);
  const hits=await owner.evaluate(()=>enemyAudit1074.combustionHits);
  expect(hits).toEqual([
   {name:primary,id:'H011-009',incoming:baseline.combustion,damage:baseline.combustion+1,
    claim:{cardUid:opening.hand[0],castId:expect.any(String)}},
   {name:other,id:'H011-001',incoming:baseline.fireBolt,damage:baseline.fireBolt},
  ]);
  expect(chosen).toEqual([primary,secondary,other]);
  if(peer){
   const authoritative=await canonical(peer);
   expect(authoritative.heroRuntimeStates.Malachar.discard.map(card=>card.uid)).toEqual(opening.hand);
   expect(authoritative.tiles['1,0'].enemies.map(en=>[en.name,en.hp])).toEqual([[secondary,18],[decoy,20]]);
  }
  await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject(final);
  await info.attach('ember-wand-combustion-native',{body:JSON.stringify({opening,baseline,hits,chosen,final:await read(owner)}),
   contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Combustion’s separate two damage consumes the selected Enemy’s Barrier`,async({browser},info)=>{
 const hero='Malachar',primary='Barrier test primary',protectedEnemy='Barrier test secondary',control='Unselected secondary';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],startingWeapon:hero,turnActions:{Malachar:3},
  cards:{Malachar:['H011-009']},enemies:[
   {id:'E001',key:'1,0',patch:{name:primary,hp:7,max:7,armor:1}},
   {id:'E001',key:'1,0',patch:{name:protectedEnemy,hp:20,max:20,armor:1,conditions:[{name:'Barrier',remaining:2}]}},
   {id:'E001',key:'1,0',patch:{name:control,hp:20,max:20,armor:1}},
  ]},multi);
 const [owner,peer]=room.pages,selected=[];
 const read=page=>page.evaluate(()=>{
  const hero='Malachar',body=runtimeHeroState(hero),world=ascEnemyWorld1074;
  return {actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   targets:g.tiles['1,0'].enemies.map(en=>({name:en.name,hp:en.hp,conditions:en.conditions})),
   receipt:world.kindledFocusReceipt(g,hero)?.cardUid??null};
 });
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const message=dialog.message(),target=message.includes('another Enemy')?protectedEnemy:primary;
  const line=message.split(/\r?\n|\\n/).find(row=>/^\d+\./.test(row)&&row.includes(target));
  if(!line)return dialog.dismiss();
  selected.push(target);
  return dialog.accept(line.match(/^\d+/)[0]);
 });
 try{
  const opening=await read(owner),[card]=opening.hand;
  await owner.evaluate(()=>{
   const world=ascEnemyWorld1074,damage=world.damageEnemy;
   enemyAudit1074.combustionEvents=[];
   world.damageEnemy=function(game,enemy,incoming,attack){
    const result=damage.apply(this,arguments);
    if(attack?.attackerId==='Malachar'&&attack.equipmentCard1061==='H011-009')
     enemyAudit1074.combustionEvents.push({name:enemy.name,incoming,damage:result.damage,isAttack:attack.isAttack});
    return result;
   };
  });
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Combustion/}).click();
  const result={actions:1,hand:[],discard:[card],receipt:card,
   targets:[{name:protectedEnemy,hp:20,conditions:[]},{name:control,hp:20,conditions:[]}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(result);
  expect(selected).toEqual([primary,protectedEnemy]);
  const events=await owner.evaluate(()=>enemyAudit1074.combustionEvents);
  expect(events).toEqual([
   {name:primary,incoming:6,damage:7,isAttack:true},
   {name:protectedEnemy,incoming:2,damage:0,isAttack:false},
  ]);
  if(peer){
   const saved=await canonical(peer);
   expect(saved.tiles['1,0'].enemies.map(en=>({name:en.name,hp:en.hp,conditions:en.conditions}))).toEqual(result.targets);
  }
  await reload(room);
  await expect.poll(()=>read(owner)).toEqual(result);
  await info.attach('combustion-protected-follow-up-native',{body:JSON.stringify({opening,selected,events,result:await read(owner)}),
   contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Combustion pays once at three connections and skips the follow-up when its primary survives`,async({browser},info)=>{
 const hero='Malachar',primary='Surviving primary',alternate='Same-site alternate',distant='Fourth connection',closed='Closed connection';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],startingWeapon:hero,turnActions:{Malachar:3},
  cards:{Malachar:['H011-009']},tiles:{
   '0,0':{edges:{W:true,E:true,S:{open:false}}},
   '0,1':{edges:{N:{open:false}},revealed:true},
   '3,0':{edges:{W:true,E:true}},
   '4,0':{edges:{W:true},revealed:true},
  },enemies:[
   {id:'E001',key:'3,0',patch:{name:primary,hp:20,max:20,armor:1}},
   {id:'E001',key:'3,0',patch:{name:alternate,hp:20,max:20,armor:1}},
   {id:'E001',key:'4,0',patch:{name:distant,hp:20,max:20,armor:1}},
   {id:'E001',key:'0,1',patch:{name:closed,hp:20,max:20,armor:1}},
  ]},multi);
 const [owner,peer]=room.pages,prompts=[];
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Malachar'),world=ascEnemyWorld1074;
  return {actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   health:Object.fromEntries(world.all(g).map(({en})=>[en.name,en.hp])),
   receipt:world.kindledFocusReceipt(g,'Malachar')?.cardUid??null};
 });
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const message=dialog.message();prompts.push(message);
  const line=message.split(/\r?\n|\\n/).find(row=>/^\d+\./.test(row)&&row.includes(primary));
  return line?dialog.accept(line.match(/^\d+/)[0]):dialog.dismiss();
 });
 try{
  const opening=await read(owner),[card]=opening.hand;
  expect(opening).toEqual({actions:3,hand:[card],discard:[],receipt:null,
   health:{[primary]:20,[alternate]:20,[distant]:20,[closed]:20}});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Combustion/}).click();
  const result={actions:1,hand:[],discard:[card],receipt:card,health:{...opening.health,[primary]:13}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(result);
  expect(prompts).toHaveLength(1);
  expect(prompts[0]).toContain(alternate);
  expect(prompts[0]).not.toContain(distant);
  expect(prompts[0]).not.toContain(closed);
  const commands=await owner.evaluate(()=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'));
  if(peer){
   expect(commands).toHaveLength(1);
   const hits=commands[0].message.data.enemyEvents1074;
   expect(hits).toHaveLength(1);
   expect(hits[0]).toMatchObject({incoming:6,afterDamage:7,attack:{equipmentCard1061:'H011-009'}});
   const game=await canonical(peer);
   expect(game.tiles['3,0'].enemies.map(en=>[en.name,en.hp])).toEqual([[primary,13],[alternate,20]]);
  }
  await reload(room);
  await expect.poll(()=>read(owner)).toEqual(result);
  await info.attach('combustion-surviving-primary-native',{body:JSON.stringify({opening,prompts,commands,result:await read(owner)}),
   contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ121 paid Inferno keeps one Kindled Focus across an immune hit and a defeat`,async({browser},info)=>{
 const hero='Malachar',immune='Inferno-resistant Whelp',lethal='Inferno’s first Raider',adjacent='Connected Raider',distant='Distant Raider';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],startingWeapon:hero,turnActions:{Malachar:5},
  cards:{Malachar:['H011-006','H011-001']},enemies:[
   {id:'E061',key:'0,0',patch:{name:immune,hp:9,max:9}},
   {id:'E001',key:'0,0',patch:{name:lethal,hp:6,max:6,armor:1}},
   {id:'E001',key:'1,0',patch:{name:adjacent,hp:20,max:20,armor:1}},
   {id:'E001',key:'2,0',patch:{name:distant,hp:20,max:20,armor:1}},
  ]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const actor='Malachar',world=ascEnemyWorld1074,body=runtimeHeroState(actor);
  return {weapon:g.equipped[actor].Weapon,actions:body.actions,round:g.round,ready:world.kindledFocusReady(g,actor),
   receipt:world.kindledFocusReceipt(g,actor),hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   hp:Object.fromEntries(world.all(g).filter(({en})=>en.hp>0).map(({en})=>[en.name,en.hp]))};
 });
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const choice=dialog.message().split(/\r?\n|\\n/).find(line=>/^\s*\d+\./.test(line)&&line.includes(adjacent));
  return choice?dialog.accept(choice.match(/^\s*(\d+)/)[1]):dialog.dismiss();
 });
 try{
  const opening=await read(owner);
  expect(opening).toMatchObject({weapon:'EQ121',actions:5,ready:true,receipt:null,discard:[],
   hp:{[immune]:9,[lethal]:6,[adjacent]:20,[distant]:20}});
  await owner.evaluate(()=>{
   const world=ascEnemyWorld1074,damage=world.damageEnemy;
   enemyAudit1074.infernoHits=[];
   world.damageEnemy=function(game,enemy,amount,frame){
    const result=damage.apply(this,arguments);
    if(frame?.attackerId==='Malachar'&&frame.isAttack)
     enemyAudit1074.infernoHits.push({name:enemy.name,card:frame.equipmentCard1061,amount,damage:result.damage,
      readyAfter:world.kindledFocusReady(game,'Malachar'),claim:frame.kindledFocus1061});
    return result;
   };
  });
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Inferno/}).click();
  const cast={actions:2,round:opening.round,ready:false,discard:[opening.hand[0]],
   hp:{[immune]:9,[adjacent]:14,[distant]:20},receipt:{cardUid:opening.hand[0],round:opening.round}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(cast);
  expect((await read(owner)).hp[lethal]).toBeUndefined();
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).click();
  await chooseAttackTarget(owner,'Fire Bolt: choose an Enemy',adjacent);
  const final={...cast,actions:1,discard:opening.hand,hp:{[immune]:9,[adjacent]:9,[distant]:20}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(final);
  const hits=await owner.evaluate(()=>enemyAudit1074.infernoHits);
  expect(hits.map(({name,card,amount,damage,readyAfter})=>[name,card,amount,damage,readyAfter])).toEqual([
   [immune,'H011-006',6,0,true],[lethal,'H011-006',5,6,false],[adjacent,'H011-006',5,6,false],
   [adjacent,'H011-001',5,5,false],
  ]);
  expect(hits.slice(0,3).map(hit=>hit.claim)).toEqual(Array(3).fill({cardUid:opening.hand[0],castId:expect.any(String)}));
  expect(new Set(hits.slice(0,3).map(hit=>hit.claim.castId)).size).toBe(1);
  expect(hits[3].claim).toBeUndefined();
  if(peer){
   const commands=await owner.evaluate(()=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'&&
    message.data.enemyEvents1074?.some(event=>event.attack?.equipmentCard1061==='H011-006')));
   expect(commands).toHaveLength(1);
   expect(commands[0].message.data.enemyEvents1074.filter(event=>event.attack?.equipmentCard1061==='H011-006')).toHaveLength(3);
   const saved=await canonical(peer);
   expect(saved.heroRuntimeStates.Malachar.discard.map(card=>card.uid)).toEqual(opening.hand);
   expect(saved.tiles['1,0'].enemies.map(en=>[en.name,en.hp])).toEqual([[adjacent,9]]);
  }
  await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject(final);
  await info.attach('ember-wand-inferno-native',{body:JSON.stringify({opening,hits,final:await read(owner)}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ121 paid Cataclysm keeps Kindled Focus on one resolved cast and permits Overload again`,async({browser},info)=>{
 test.setTimeout(65000);
 const hero='Malachar',prevented='Protected Cataclysm target',first='First Cataclysm defeat',
  connected='One-connection target',second='Two-connection target',distant='Out-of-range target';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],startingWeapon:hero,
  heroes:{Malachar:{hp:7,maxHp:7,overloadRound:3}},turnActions:{Malachar:5},
  cards:{Malachar:['H011-020','H011-001']},enemies:[
   {id:'E001',key:'0,0',patch:{name:prevented,hp:20,max:20,armor:6,conditions:[{name:'Barrier',remaining:2},'Protected']}},
   {id:'E001',key:'0,0',patch:{name:first,hp:8,max:8,armor:1}},
   {id:'E001',key:'1,0',patch:{name:connected,hp:20,max:20,armor:1}},
   {id:'E001',key:'2,0',patch:{name:second,hp:20,max:20,armor:1}},
   {id:'E001',key:'3,0',patch:{name:distant,hp:20,max:20,armor:1}},
  ]},multi);
 const [owner,peer]=room.pages,dialogs=[];
 const read=page=>page.evaluate(()=>{
  const hero='Malachar',world=ascEnemyWorld1074,body=runtimeHeroState(hero);
  return {actions:body.actions,hp:body.hp,round:g.round,oldOverloadRound:body.overloadRound,
   questUse:!!g.asc329?.used?.[`${g.campaign.currentQuest}:H011-020`],
   ready:world.kindledFocusReady(g,hero),receipt:world.kindledFocusReceipt(g,hero),
   hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   enemies:Object.fromEntries(world.all(g).map(({en})=>[en.name,en.hp]))};
 });
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  const message=dialog.message();dialogs.push(message);
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const chosen=message.split(/\r?\n|\\n/).find(line=>/^\s*\d+\./.test(line)&&line.includes(second));
  return chosen?dialog.accept(chosen.match(/^\s*(\d+)/)[1]):dialog.dismiss();
 });
 try{
  const opening=await read(owner),[card,bolt]=opening.hand;
  expect(opening).toMatchObject({actions:5,hp:7,oldOverloadRound:opening.round,questUse:false,ready:true,discard:[]});
  await owner.evaluate(()=>{
   const W=ascEnemyWorld1074,damage=W.damageEnemy,heroDamage=window.damageHeroBy;
   enemyAudit1074.cataclysm=[];
   W.damageEnemy=function(game,enemy,amount,attack){
    const result=damage.apply(this,arguments);
    if(attack?.attackerId==='Malachar'&&attack.equipmentCard1061==='H011-020')
     enemyAudit1074.cataclysm.push({name:enemy.name,amount,damage:result.damage,ready:W.kindledFocusReady(game,'Malachar'),
      claim:attack.kindledFocus1061});
    return result;
   };
   window.damageHeroBy=function(hero,amount,label){
    if(hero==='Malachar'&&label==='Cataclysm — Arcane Overload')enemyAudit1074.cataclysm.push({overloadRecoil:amount});
    return heroDamage.apply(this,arguments);
   };
  });
  const cast=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Cataclysm/});
  const overload=owner.getByRole('dialog',{name:'Cataclysm: Arcane Overload'});
  await cast.click();
  await expect(overload).toContainText('even if Arcane Overload was already used this Round');
  await expect(overload.getByRole('button',{name:'Cast without Overload'})).toBeEnabled();
  expect(await read(owner)).toEqual(opening);
  await overload.getByRole('button',{name:'Keep Card'}).click();
  await expect(overload).toBeHidden();
  expect(await read(owner)).toEqual(opening);
  await cast.click();
  await overload.getByRole('button',{name:'Overload Cataclysm'}).click();
  const settled={actions:2,hp:6,oldOverloadRound:opening.round,questUse:true,ready:false,
   enemies:{[prevented]:20,[connected]:11,[second]:11,[distant]:20},discard:[card],receipt:{cardUid:card,round:opening.round}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(settled);
  expect((await read(owner)).enemies[first]).toBeUndefined();
  expect(dialogs.filter(message=>message.startsWith('Cataclysm: Overload'))).toEqual([]);
  const hits=await owner.evaluate(()=>enemyAudit1074.cataclysm);
  const claim=hits[0].claim;
  expect(claim).toEqual({cardUid:card,castId:expect.any(String)});
  expect(hits).toEqual([
   {name:prevented,amount:3,damage:0,ready:true,claim},
   {name:first,amount:8,damage:8,ready:false,claim},
   {name:connected,amount:8,damage:9,ready:false,claim},
   {name:second,amount:8,damage:9,ready:false,claim},
   {overloadRecoil:1},
  ]);
  let wire;
  if(peer){
   const commands=await owner.evaluate(()=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'&&
    message.data.enemyEvents1074?.some(event=>event.attack?.equipmentCard1061==='H011-020')));
   expect(commands).toHaveLength(1);wire=commands[0].message.data;
   expect(wire.enemyEvents1074.filter(event=>event.attack?.equipmentCard1061==='H011-020')).toHaveLength(4);
   const start=await owner.evaluate(command=>{const position=enemyAudit1074.packets.length;mpSend('COMBAT_COMMAND',command);return position},wire);
   await owner.waitForFunction(({start,id})=>enemyAudit1074.packets.slice(start).some(packet=>
    packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===id&&packet.data.duplicate),{start,id:wire.id});
   expect(await read(peer)).toMatchObject(settled);
  }
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).click();
  await chooseAttackTarget(owner,'Fire Bolt: choose an Enemy',second);
  const final={...settled,actions:1,discard:[card,bolt],enemies:{...settled.enemies,[second]:6}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(final);
  await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject(final);
  await info.attach('ember-wand-cataclysm-native',{body:JSON.stringify({opening,hits,wire,final:await read(owner)}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ121 paid Meteor Shard uses its connected target cap and one-shot Arcane Burning at Enemy activation start`,async({browser},info)=>{
 test.setTimeout(65000);
 const hero='Vaelis',immune='Meteor-resistant Whelp',first='Meteor’s first Raider',
  second='Meteor’s second Raider',unselected='Meteor’s unselected Raider',local='Ordinary Burning control',distant='Distant Raider';
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],turnActions:{Vaelis:4},equipped:{Vaelis:{Weapon:'EQ121'}},
  cards:{Vaelis:['H004-001','H004-006']},tiles:{'0,0':{traits:['Arcane'],arcaneUntilRound:3}},
  enemies:[
   {id:'E001',key:'0,0',patch:{name:local,hp:30,max:30,armor:1,conditions:['Burning']}},
   {id:'E061',key:'1,0',patch:{name:immune,hp:9,max:9}},
   {id:'E001',key:'1,0',patch:{name:first,hp:5,max:5,armor:1}},
   {id:'E001',key:'1,0',patch:{name:second,hp:20,max:20,armor:1}},
   {id:'E001',key:'1,0',patch:{name:unselected,hp:20,max:20,armor:1}},
   {id:'E001',key:'2,0',patch:{name:distant,hp:20,max:20,armor:1}},
  ]},multi);
 const [owner,peer]=room.pages,dialogs=[];
 const read=page=>page.evaluate(()=>{
  const actor='Vaelis',R=ascStatusRules33627,W=ascEnemyWorld1074,body=R.body(g,actor);
  return {round:g.round,actions:body.actions,ready:W.kindledFocusReady(g,actor),receipt:W.kindledFocusReceipt(g,actor),
   hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   enemies:Object.fromEntries(W.all(g).map(({en})=>[en.name,{hp:en.hp,burning:R.has(en,'Burning'),
    ...(en.statusDurations33628?.Burning?.source?{source:en.statusDurations33628.Burning.source}:{})}]))};
 });
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  const message=dialog.message();dialogs.push(message);
  if(dialog.type()!=='prompt')return dialog.dismiss();
  if(message.startsWith('Arcane Bolt: choose Enemy')){
   const line=message.split(/\r?\n|\\n/).find(row=>row.includes(local)&&/^\d+\./.test(row));
   return line?dialog.accept(line.match(/^\d+/)[0]):dialog.dismiss();
  }
  return dialog.dismiss();
 });
 try{
  const opening=await read(owner),[bolt,meteor]=opening.hand;
  expect(opening).toMatchObject({actions:4,ready:true,receipt:null});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Bolt/}).click();
  await owner.getByRole('dialog',{name:'Arcane Bolt: choose an Enemy'}).getByRole('button',{name:new RegExp(local)}).click();
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({actions:3,ready:true,discard:[bolt]});
  const before=await read(owner);
  await owner.evaluate(()=>{
   const W=ascEnemyWorld1074,damage=W.damageEnemy;
   enemyAudit1074.meteorHits=[];
   W.damageEnemy=function(game,enemy,amount,attack){
    const result=damage.apply(this,arguments);
    if(attack?.attackerId==='Vaelis'&&attack.equipmentCard1061==='H004-006')
     enemyAudit1074.meteorHits.push({name:enemy.name,amount,damage:result.damage,ready:W.kindledFocusReady(game,'Vaelis')});
    return result;
   };
  });
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Meteor Shard/}).click();
  await expect(owner.getByRole('dialog',{name:'Meteor Shard: choose a Location',exact:true})).toHaveCount(0);
  await chooseAttackTarget(owner,'Meteor Shard: choose an Enemy',immune);
  await chooseAttackTarget(owner,'Meteor Shard: choose another Enemy',first);
  await chooseAttackTarget(owner,'Meteor Shard: choose another Enemy',second);
  const result={round:before.round,actions:1,ready:false,receipt:{cardUid:meteor,round:before.round},discard:[bolt,meteor],
   enemies:{...before.enemies,[first]:{hp:1,burning:true,source:'H004-006'},
    [second]:{hp:16,burning:true,source:'H004-006'}}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(result);
  expect(dialogs.some(message=>message.startsWith('Meteor Shard'))).toBe(false);
  expect(await owner.evaluate(()=>enemyAudit1074.meteorHits)).toEqual([
   {name:immune,amount:expect.any(Number),damage:0,ready:true},
   {name:first,amount:3,damage:4,ready:false},
   {name:second,amount:3,damage:4,ready:false},
  ]);
  let wire;
  if(peer){
   const commands=await owner.evaluate(()=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'&&
    (message.data.enemyEvents1074?.some(event=>event.attack?.equipmentCard1061==='H004-006')||
    message.data.changes.some(change=>change.addConditions?.includes('Burning')))));
   expect(commands).toHaveLength(1);wire=commands[0].message.data;
   expect(wire.enemyEvents1074.filter(event=>event.attack?.equipmentCard1061==='H004-006')).toHaveLength(3);
   expect(wire.changes.filter(change=>change.addConditions?.includes('Burning'))).toHaveLength(2);
   expect((await canonical(peer)).tiles['1,0'].enemies.slice(1,3).map(en=>en.statusDurations33628?.Burning?.source))
    .toEqual(['H004-006','H004-006']);
  }
  await reload(room);
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(result);
  for(const page of room.pages)await page.evaluate(()=>{
   const rules=ascStatusRules33627;
   enemyAudit1074.burnEvents=[];
   for(const phase of ['start','end']){
    const resolve=rules[phase];
    rules[phase]=function(unit){
     const result=resolve.apply(this,arguments);
     for(const event of result.events.filter(event=>event.status==='Burning'))
      enemyAudit1074.burnEvents.push({name:unit.name,phase,kind:event.kind,amount:event.amount});
     return result;
    };
   }
  });
  await finishRound(room);
  const final=await read(owner);
  expect(final.enemies[first]).toBeUndefined();
  expect(final.enemies[second]).toEqual({hp:15,burning:false});
  expect(final.enemies[local]).toEqual({hp:before.enemies[local].hp-1,burning:true});
  expect(final.enemies[unselected].hp).toBe(20);
  const events=(await Promise.all(room.pages.map(page=>page.evaluate(()=>enemyAudit1074.burnEvents)))).flat();
  expect(events).toEqual(expect.arrayContaining([
   {name:first,phase:'start',kind:'damage',amount:1},
   {name:second,phase:'start',kind:'damage',amount:1},
   {name:local,phase:'end',kind:'damage',amount:1},
  ]));
  expect(events.some(event=>[first,second].includes(event.name)&&event.phase==='end')).toBe(false);
  await info.attach('ember-wand-meteor-native',{body:JSON.stringify({opening,before,result,wire,events,final}),contentType:'application/json'});
 }finally{await room.close()}
});

test('Solo: EQ122 buys the Storm Wand and spends two distinct Lightning Hero cards for one Static Focus',async({browser},info)=>{
 const hero='Mira',weapon='EQ122',room=await setup(browser,{party:[hero],turnActions:{Mira:5},
  gold:100,searchCard:'SD080',activeEncounterToken:'solo-storm-wand-stock',
  cards:{Mira:['H010-003','H010-003']},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest'],searchCount:0,searchLimit:1,revealed:true},
   '1,0':{id:'L007',name:'Abandoned Campsite',terrain:'Forest'}},
  enemies:[{id:'E001',key:'1,0',patch:{name:'Solo Focus Primary',hp:35,max:35}},
   {id:'E001',key:'1,0',patch:{name:'Solo Focus Secondary',hp:35,max:35}},
   {id:'E001',key:'1,0',patch:{name:'Solo Focus Alternate',hp:35,max:35}},
   {id:'E001',key:'2,0',patch:{name:'Solo Focus Distant',hp:35,max:35}}]});
 const [page]=room.pages,legacyDialogs=[];
 page.removeAllListeners('dialog');
 page.on('dialog',async dialog=>{legacyDialogs.push(dialog.message());await dialog.dismiss()});
 const read=()=>page.evaluate(()=>{
  const unit=runtimeHeroState('Mira');
  return {round:g.round,actions:heroActionCount('Mira'),stock:g.equipmentDecks.Common.filter(id=>id==='EQ122').length,
   gold:g.gold,held:g.inventory.Mira.filter(row=>row.id==='EQ122').length,equipped:g.equipped.Mira.Weapon,
   cards:unit.hand.filter(card=>card.id==='H010-003').map(card=>card.uid),
   discarded:unit.discard.filter(card=>card.id==='H010-003').map(card=>card.uid),
   used:ascEnemyWorld1074.staticFocusUsed(g,'Mira'),hp:Object.values(g.tiles).flatMap(tile=>tile.enemies).map(enemy=>enemy.hp)};
 });
 try{
  const initial=await read();
  expect(initial).toMatchObject({stock:1,gold:100,held:0,hp:[35,35,35,35]});
  expect(new Set(initial.cards).size).toBe(2);
  await page.locator('#search').click();await page.waitForFunction(()=>pSearch?.card?.id==='SD080');
  await page.locator('#resolveSearch').click();await page.waitForFunction(()=>!pSearch&&g.activeMerchant?.sourceCard==='SD080');
  await page.locator('#merchantSearch3351').fill(weapon);
  await page.locator('#merchantList .invCard').filter({hasText:weapon}).getByRole('button',{name:'Buy 40',exact:true}).click();
  await expect.poll(read).toMatchObject({stock:0,gold:60,held:1});
  await page.evaluate(()=>openInventoryScreen('inventory'));
  const inventory=page.locator('#inventoryOverlay');
  await inventory.locator('#inventoryList .invCard').filter({hasText:'Storm Wand'}).getByRole('button',{name:'Equip',exact:true}).click();
  await expect.poll(read).toMatchObject({equipped:weapon});
  await inventory.getByRole('button',{name:'Close',exact:true}).click();
  const ready=await read();
  const shock=page.locator('#runtimeHeroHand').getByRole('button',{name:/Shock Cartridge/}).first();
  const cast=async()=>{
   await expect(shock).toBeEnabled();
   await shock.evaluate(button=>button.click());
   await page.getByRole('dialog',{name:'Shock Cartridge: choose an Enemy',exact:true})
    .getByRole('button',{name:'Solo Focus Primary — Abandoned Campsite',exact:true}).click();
  };
  await cast();
  const chain=page.getByRole('dialog',{name:'Storm Wand — Static Focus',exact:true});
  await expect(chain.getByRole('button')).toHaveCount(2);
  await expect(chain.getByRole('button',{name:'Solo Focus Distant',exact:true})).toHaveCount(0);
  await chain.getByRole('button',{name:'Solo Focus Secondary',exact:true}).click();
  await expect.poll(read).toMatchObject({round:ready.round,actions:ready.actions-1,cards:[initial.cards[1]],
   discarded:[initial.cards[0]],used:true});
  const first=await read();
  expect(first.hp[0]).toBeLessThan(35);
  expect(first.hp.slice(1)).toEqual([34,35,35]);
  await reload(room);
  expect(await read()).toEqual(first);
  await cast();
  await expect.poll(read).toMatchObject({round:ready.round,actions:ready.actions-2,cards:[],
   discarded:initial.cards,used:true});
  const after=await read();
  expect(after.hp[0]).toBeLessThan(first.hp[0]);
  expect(after.hp.slice(1)).toEqual([34,35,35]);
  await expect(chain).toHaveCount(0);
  expect(legacyDialogs).toEqual([]);
  await info.attach('solo-storm-wand-native',{body:JSON.stringify({initial,ready,first,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: EQ122 buys the physical Storm Wand and saves Static Focus until the next Round',async({browser},info)=>{
 test.setTimeout(70000);
 const weapon='EQ122',hero='Mira',room=await setup(browser,{party:[hero,'Aldric'],turnActions:{Mira:5},
  heroes:{Aldric:{key:'3,0'}},gold:100,searchCard:'SD080',activeEncounterToken:'native-storm-wand-stock',
  cards:{Mira:['H010-003']},deckCards:{Mira:['H010-003']},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest'],searchCount:0,searchLimit:1,revealed:true},
   '1,0':{id:'L007',name:'Abandoned Campsite',terrain:'Forest'}},
  enemies:[{id:'E001',key:'1,0',patch:{name:'Focus Primary Raider',hp:35,max:35,conditions:['Rooted']}},
   {id:'E001',key:'1,0',patch:{name:'Focus First Raider',hp:35,max:35,conditions:['Rooted']}},
   {id:'E001',key:'1,0',patch:{name:'Focus Selected Raider',hp:35,max:35,conditions:['Rooted']}},
   {id:'E001',key:'2,0',patch:{name:'Focus Distant Raider',hp:35,max:35,conditions:['Rooted']}}]},true);
 const [owner,peer]=room.pages,choices=[];
 const health=async()=>Object.fromEntries(Object.values((await canonical(peer)).tiles).flatMap(tile=>tile.enemies||[])
  .map(enemy=>[enemy.enemyUid1074,enemy.hp]));
 const talk=()=>{
  owner.removeAllListeners('dialog');
  owner.on('dialog',d=>{
   if(d.type()!=='prompt')return d.dismiss();
   if(!d.message().startsWith('Storm Wand'))return d.accept('1');
   const choice=d.message().split('\n').find(line=>line.includes('Focus Selected Raider'));
   choices.push(choice||'');
   return d.accept(choice?.split('.')[0]||'1');
  });
 };
 try{
  const before=await canonical(owner);
  expect(before.equipmentDecks.Common.filter(id=>id===weapon)).toHaveLength(1);
  await owner.locator('#search').click();await owner.waitForFunction(()=>pSearch?.card?.id==='SD080');
  await owner.locator('#resolveSearch').click();await owner.waitForFunction(()=>!pSearch&&g.activeMerchant?.sourceCard==='SD080');
  await owner.locator('#merchantSearch3351').fill(weapon);
  await owner.locator('#merchantList .invCard').filter({hasText:weapon}).getByRole('button',{name:'Buy 40',exact:true}).click();
  await expect.poll(async()=>{
   const game=await canonical(peer);
   return {gold:game.gold,stock:game.equipmentDecks.Common.filter(id=>id===weapon).length,
    held:game.inventory.Mira.filter(item=>item.id===weapon).length};
  }).toEqual({gold:60,stock:0,held:1});
  await owner.evaluate(()=>openInventoryScreen('inventory'));
  const inventory=owner.locator('#inventoryOverlay');
  await inventory.locator('#inventoryList .invCard').filter({hasText:'Storm Wand'}).getByRole('button',{name:'Equip',exact:true}).click();
  await expect.poll(async()=>(await canonical(peer)).equipped.Mira.Weapon).toBe(weapon);
  await inventory.getByRole('button',{name:'Close',exact:true}).click();
  const primary='fixture-E001-0',first='fixture-E001-1',selected='fixture-E001-2',distant='fixture-E001-3';
  const shock=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Shock Cartridge/}).first(),basic=owner.locator('#attack');
  talk();
  await expect(shock).toBeEnabled();
  await shock.evaluate(button=>button.click());
  await expect.poll(async()=>(await health())[selected]).toBe(34);
  const firstCast=await health();
  expect(firstCast[primary]).toBeLessThan(35);
  expect([firstCast[first],firstCast[distant]]).toEqual([35,35]);
  expect(choices[0]).toContain('Focus Selected Raider');
  await reload(room,0);
  talk();
  await claim(room,hero);
  expect(await owner.evaluate(()=>ascEnemyWorld1074.staticFocusUsed(g,'Mira'))).toBe(true);
  await expect(basic).toBeEnabled();
  await basic.evaluate(button=>button.click());
  await expect.poll(async()=>(await health())[primary]).toBeLessThan(firstCast[primary]);
  const normal=await health();
  expect([normal[first],normal[selected],normal[distant]]).toEqual([35,34,35]);
  expect(choices).toHaveLength(1);
  await finishRound(room);
  await claim(room,hero);
  expect(await owner.evaluate(()=>ascEnemyWorld1074.staticFocusUsed(g,'Mira'))).toBe(false);
  await expect(shock).toBeEnabled();
  await shock.evaluate(button=>button.click());
  await expect.poll(async()=>(await health())[selected]).toBe(33);
  const final=await health();
  expect([final[first],final[distant]]).toEqual([35,35]);
  expect(choices[1]).toContain('Focus Selected Raider');
  await info.attach('storm-wand-native',{body:JSON.stringify({listedPrice:50,price:40,firstCast,normal,final,choices},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: EQ070 chooses a second Enemy after actual Stormwoven Mail retaliation and rejoin',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Lyra','Aldric'],turnActions:{Lyra:3},cards:{Lyra:['H002-002']},
  heroes:{Lyra:{conditions:['Inspired']}},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'}},equipped:{Lyra:{Weapon:'EQ070',Armor:'EQ090'}},
  enemies:[{id:'E116',key:'0,0',patch:{hp:16,max:16}},
   {id:'E001',key:'0,0',patch:{name:'First Nearby Raider',hp:10,max:10}},
   {id:'E001',key:'0,0',patch:{name:'Second Nearby Raider',hp:10,max:10}},
   {id:'E001',key:'1,0',patch:{name:'Distant Raider',hp:10,max:10}}]},true);
 const [owner,peer]=room.pages;
 const panel=page=>page.getByRole('group',{name:'Arc Lightning target'});
 try{
  const attack=owner.locator('#lyraHand').getByRole('button',{name:/Backstab/}).first();
  await expect(attack).toBeEnabled();
  await attack.evaluate(element=>element.click());
  await expect(panel(owner)).toBeVisible();
  await expect(panel(owner).getByRole('button')).toHaveCount(2);
  await expect(panel(peer)).toHaveCount(0);
  const afterAttack=await canonical(peer),[pending]=afterAttack.stormwovenArcLightning1061;
  expect(pending.hero).toBe('Lyra');
  expect(afterAttack.lyra.hp).toBe(79);
  await reload(room);
  await expect(panel(owner)).toBeVisible();
  await panel(owner).getByRole('button',{name:'Second Nearby Raider',exact:true}).click();
  await expect(panel(owner)).toHaveCount(0);
  const final=await canonical(peer);
  expect(final.stormwovenArcLightning1061).toBeUndefined();
  expect(final.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='fixture-E001-1').hp).toBe(10);
  expect(final.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074==='fixture-E001-2').hp).toBe(9);
  expect(final.tiles['1,0'].enemies.find(enemy=>enemy.enemyUid1074==='fixture-E001-3').hp).toBe(10);
  await info.attach('stormwoven-wand-native',{body:JSON.stringify({pending,selected:'fixture-E001-2',damage:1}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const [weapon,ability] of [['EQ070','Arc Lightning'],['EQ122','Static Focus']])
 test(`Room: ${weapon} pays Malachar’s Static Reprisal and gives him the ${ability} choice`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Malachar'],actor:'Malachar',turnActions:{Aldric:3,Malachar:1},
  heroes:{Aldric:{key:'3,0'},Malachar:{key:'0,0'}},equipped:{Malachar:{Weapon:weapon}},cards:{Malachar:['H011-018']},
  enemies:[{id:'E093',key:'-1,0',patch:{hp:20,max:20,move:0,attack:8}},
   {id:'E001',key:'-1,0',patch:{name:'First Reprisal Raider',hp:10,max:10,move:0,attack:0,conditions:['Rooted']}},
   {id:'E001',key:'-1,0',patch:{name:'Second Reprisal Raider',hp:8,max:8,move:0,attack:0,conditions:['Rooted']}},
   {id:'E001',key:'-2,0',patch:{name:'Distant Reprisal Raider',hp:10,max:10,move:0,attack:0,conditions:['Rooted']}}]},true);
 const [worker,owner]=room.pages;
 const enemyHealth=game=>Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies||[])
  .map(enemy=>[enemy.enemyUid1074,enemy.hp]));
 try{
  const initial=await canonical(owner),malachar=initial.heroRuntimeStates.Malachar;
  const card=malachar.hand.find(held=>held.id==='H011-018'),phase=finishRound(room);
  const reaction=owner.locator('#reactionOverlay');
  await expect(reaction).toContainText('Deal 2 Lightning damage');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await reaction.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  const targets=owner.getByRole('group',{name:ability+' targets'});
  await expect(targets.getByRole('button')).toHaveCount(2);
  await expect(worker.getByRole('group',{name:ability+' targets'})).toHaveCount(0);
  await targets.getByRole('button',{name:/Second Reprisal Raider/}).click();
  await phase;
  const final=await canonical(worker),remaining=enemyHealth(final),body=final.heroRuntimeStates.Malachar;
  expect(remaining).toEqual({...enemyHealth(initial),'fixture-E093-0':18,'fixture-E001-2':7});
  expect(body.hp).toBeLessThan(malachar.hp);
  expect(body.discard.filter(held=>held.uid===card.uid)).toHaveLength(1);
  expect(final.enemyRules1074.apprenticeWandCasts1061?.Malachar).toBeUndefined();
  if(weapon==='EQ122')expect(final.enemyRules1074.receipts.staticFocus1061).toEqual({round:initial.round,heroes:['Malachar']});
  const paid=await worker.evaluate(()=>enemyAudit1074.reactions.filter(entry=>entry.id==='H011-018'));
  expect(paid).toEqual([expect.objectContaining({hero:'Malachar',accepted:true,before:1,after:0})]);
  await reload(room,1);
  expect(enemyHealth(await canonical(owner))).toEqual(remaining);
  await info.attach('wand-static-reprisal',{body:JSON.stringify({before:enemyHealth(initial),remaining,card:card.uid,paid},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: Enemy phase EQ070 asks the Stormwoven wearer to choose the second Enemy',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Mira'],actor:'Mira',turnActions:{Aldric:3,Mira:1},
  heroes:{Aldric:{key:'3,0'},Mira:{key:'0,0'}},equipped:{Mira:{Weapon:'EQ070',Armor:'EQ090'}},
  enemies:[{id:'E093',key:'-1,0',patch:{hp:20,move:0,attack:8}},
   {id:'E001',key:'-1,0',patch:{name:'First Arc Raider',hp:10,max:10,move:0,attack:0,conditions:['Rooted']}},
   {id:'E001',key:'-1,0',patch:{name:'Second Arc Raider',hp:8,max:8,move:0,attack:0,conditions:['Rooted']}},
   {id:'E001',key:'-2,0',patch:{name:'Distant Arc Raider',hp:10,max:10,move:0,attack:0,conditions:['Rooted']}}]},true);
 const [worker,owner]=room.pages;
 const targets=owner.getByRole('group',{name:'Arc Lightning targets'});
 const enemyHealth=game=>Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies||[])
  .map(enemy=>[enemy.enemyUid1074,enemy.hp]));
 try{
  const initial=await canonical(owner),phase=finishRound(room);
  await expect(targets).toBeVisible();
  await expect(targets.getByRole('button')).toHaveCount(2);
  await expect(worker.getByRole('group',{name:'Arc Lightning targets'})).toHaveCount(0);
  await reload(room,1);
  await expect(targets).toBeVisible();
  await targets.getByRole('button',{name:/Second Arc Raider/}).click();
  await phase;
  const final=await canonical(worker),remaining=enemyHealth(final);
  expect(remaining).toEqual({...enemyHealth(initial),'fixture-E093-0':19,'fixture-E001-2':7});
  expect(final.heroRuntimeStates.Mira.hp).toBeLessThan(initial.heroRuntimeStates.Mira.hp);
  expect(final.arcLightningPhaseReceipts1061).toBeUndefined();
  const effects=await worker.evaluate(()=>enemyAudit1074.packets.filter(packet=>
   packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.phaseArcLightning1061).map(packet=>packet.data));
  expect(effects).toEqual([expect.objectContaining({answeredBy:'Mira',
   phaseArcLightning1061:expect.objectContaining({hpBefore:8,hpAfter:7,damage:1,tileKey:'-1,0'})})]);
  expect(enemyHealth(await canonical(owner))).toEqual(remaining);
  await info.attach('stormwoven-enemy-phase',{body:JSON.stringify({before:enemyHealth(initial),remaining,effects},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Solo: Enemy-phase secondary Lightning chooses the named target after lethal retaliation',async({browser},info)=>{
 test.setTimeout(90000);
 for(const [hero,weapon,title] of [
  ['Mira','EQ070','Wand of Sparks — Arc Lightning'],
  ['Malachar','EQ070','Wand of Sparks — Arc Lightning'],
  ['Malachar','EQ122','Storm Wand — Static Focus'],
 ])await test.step(`${hero} with ${weapon}`,async()=>{
  const reprisal=hero==='Malachar',cardId='H011-018';
  const room=await setup(browser,{party:[hero],turnActions:{[hero]:1},
   equipped:{[hero]:{Weapon:weapon,...(!reprisal?{Armor:'EQ090'}:{})}},
   ...(reprisal?{cards:{[hero]:[cardId]},deckCards:{[hero]:['H011-001','H011-002','H011-003']}}:{}),
   enemies:[{id:'E093',key:'-1,0',patch:{name:'Reprisal Gunner',hp:1,max:1,move:0,attack:8}},
    {id:'E001',key:'-1,0',patch:{name:'First Nearby Raider',hp:6,max:6,move:0,attack:0,conditions:['Rooted']}},
    {id:'E001',key:'-1,0',patch:{name:'Second Nearby Raider',hp:1,max:1,move:0,attack:0,conditions:['Rooted']}},
    {id:'E001',key:'-2,0',patch:{name:'Distant Raider',hp:6,max:6,move:0,attack:0,conditions:['Rooted']}}]},false);
  const [owner]=room.pages,legacyPrompts=[];
  owner.removeAllListeners('dialog');
  owner.on('dialog',async dialog=>{legacyPrompts.push(dialog.message());await dialog.dismiss()});
  const read=()=>owner.evaluate(({hero,cardId})=>{
   const W=ascEnemyWorld1074,body=W.S.body(g,hero);
   return {round:g.round,phase:g.phase,health:body.hp,actions:body.actions,kills:g.heroKills3259?.[hero]||0,
    foes:Object.fromEntries(W.all(g,true).map(({en})=>[en.name,en.hp])),
    hand:body.hand.filter(card=>card.id===cardId).map(card=>card.uid),discard:body.discard.filter(card=>card.id===cardId).map(card=>card.uid)};
  },{hero,cardId});
  let completion;
  try{
   const before=await read();
   expect(before).toMatchObject({actions:1,kills:0,foes:{'Reprisal Gunner':1,'First Nearby Raider':6,'Second Nearby Raider':1,'Distant Raider':6}});
   completion=finishRound(room);completion.catch(()=>{});
   if(reprisal)await owner.getByRole('dialog',{name:'Static Reprisal',exact:true})
    .getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
   const lightning=owner.getByRole('dialog',{name:title,exact:true});
   await expect(lightning).toBeVisible();
   await expect(lightning.getByRole('button')).toHaveCount(2);
   await expect(lightning.getByRole('button',{name:'First Nearby Raider',exact:true})).toBeVisible();
   await expect(lightning.getByRole('button',{name:'Distant Raider',exact:true})).toHaveCount(0);
   await expect(lightning.getByRole('button',{name:'Reprisal Gunner',exact:true})).toHaveCount(0);
   const during=await read();
   expect(during).toMatchObject({round:before.round,kills:0,foes:{...before.foes,'Reprisal Gunner':0}});
   expect(during.health).toBeLessThan(before.health);
   if(reprisal)expect(during).toMatchObject({actions:0,hand:[],discard:before.hand});
   await lightning.getByRole('button',{name:'Second Nearby Raider',exact:true}).click();
   await completion;
   const after=await read();
   expect(after).toMatchObject({round:before.round+1,phase:'Hero Phase',kills:2,foes:{'First Nearby Raider':6,'Distant Raider':6}});
   expect(after.foes).not.toHaveProperty('Reprisal Gunner');
   expect(after.foes).not.toHaveProperty('Second Nearby Raider');
   expect(legacyPrompts).toEqual([]);
   await reload(room);
   expect(await read()).toEqual(after);
   await info.attach(`solo-phase-lightning-${hero}-${weapon}`,{contentType:'application/json',body:JSON.stringify({before,during,after})});
  }finally{await room.close();await completion?.catch(()=>{});}
 });
});

for(const site of [
 {id:'L037',name:'Cliffside Trail',bonus:1,multi:false},
 {id:'L176',name:'Sunken Bell Tower',bonus:1,multi:true},
 {id:'L013',name:'Ancient Stone Bridge',bonus:0,multi:false},
])test(`${site.multi?'Room':'Solo'}: EQ113 Watchtower Longbow High Ground at ${site.name}`,async({browser},info)=>{
 const room=await setup(browser,{party:['Rowan','Aldric'],turnActions:{Rowan:3},
  searchLocation:site.id,equipped:{Rowan:{Weapon:'EQ113'}},
  enemies:[{id:'E018',key:'0,0',patch:{hp:40,max:40}}]},site.multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies[0].hp,actions:heroActionCount('Rowan')}));
 try{
  const origin=await owner.evaluate(()=>{const tile=g.tiles['0,0'],hero='Rowan';
   return {id:tile.id,name:tile.name,traits:tile.traits,base:heroAttackValueFor(hero),
    terrain:locationRangedAttackModifier(tile,tile,hero).mod,armor:effArmor(tile.enemies[0]),
    weapon:g.equipped.Rowan.Weapon,highGround:ascEnemyHeroAttack1074.watchtowerLongbowBonus(g,hero)};
  });
  expect(origin).toMatchObject({id:site.id,name:site.name,weapon:'EQ113',terrain:0,armor:3,highGround:site.bonus});
  await expect.poll(()=>read(owner)).toEqual({hp:40,actions:3});
  const button=owner.locator('#attack');
  await expect(button).toBeEnabled();
  await button.evaluate(element=>element.click());
  const damage=origin.base+site.bonus-origin.armor,after={hp:40-damage,actions:2};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  if(peer){
   await expect.poll(()=>owner.evaluate(()=>{
    const cmd=enemyAudit1074.commands.find(row=>row.message.type==='COMBAT_COMMAND'&&
     row.message.data?.enemyEvents1074?.some(event=>event.attack?.attackerId==='Rowan'))?.message;
    if(!cmd)return null;
    const event=cmd.data.enemyEvents1074.find(row=>row.attack.attackerId==='Rowan');
    return {damage:event.afterDamage,accepted:enemyAudit1074.packets.some(packet=>
     packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===cmd.data.id)};
   })).toEqual({damage,accepted:true});
   expect((await canonical(peer)).tiles['0,0'].enemies[0].hp).toBe(after.hp);
  }
  await info.attach('watchtower-longbow-native-attack',{body:JSON.stringify({origin,damage,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ114 Beast Bolt and Slow Reload govern real Basic Attacks`,async({browser},info)=>{
 test.setTimeout(75000);
 const room=await setup(browser,{party:['Rowan','Aldric'],turnActions:{Rowan:3,Aldric:3},
  tiles:{'0,0':{id:'L013'}},heroes:{Aldric:{key:'3,0'}},equipped:{Rowan:{Weapon:'EQ114'}},
  enemies:[{id:'E020',patch:{hp:40,max:40,armor:4,attack:0,move:0}},
   {id:'E001',patch:{name:'Goblin Beast Decoy',hp:40,max:40,armor:4,attack:0,move:0}}]},multi);
 const [owner,peer]=room.pages,button=owner.locator('#attack');
 const read=page=>page.evaluate(()=>({
  wolf:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E020')?.hp,
  goblin:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001')?.hp,
  actions:heroActionCount('Rowan'),blocked:ascEnemyWorld1074.wargHunterAttackBlocked(g,'Rowan'),
 }));
 let target='Wolf';
 const chooseTarget=()=>{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   if(dialog.type()!=='prompt')return dialog.dismiss();
   const line=dialog.message().split('\n').find(line=>line.includes(target));
   const index=line?.match(/^\s*(\d+)[.)]/)?.[1];
   return index?dialog.accept(index):dialog.dismiss();
  });
 };
 const attack=async()=>{
  await expect(button).toBeEnabled();
  await button.evaluate(element=>element.click());
 };
 try{
  chooseTarget();
  const before=await owner.evaluate(()=>({attack:heroAttackValueFor('Rowan'),weapon:g.equipped.Rowan.Weapon,
   stock:g.equipmentDecks.Rare.filter(id=>id==='EQ114').length,terrain:locationRangedAttackModifier(g.tiles['0,0'],g.tiles['0,0'],'Rowan').mod}));
  expect(before).toMatchObject({weapon:'EQ114',stock:0,terrain:0});
  const wolf=40-Math.max(1,before.attack-3),goblin=40-Math.max(1,before.attack-4);
  await attack();
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({wolf,goblin:40,actions:2,blocked:false});
  target='Goblin Beast Decoy';
  await attack();
  const cap={wolf,goblin,actions:1,blocked:true};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(cap);
  await reload(room,0);
  chooseTarget();
  await expect.poll(()=>read(owner)).toEqual(cap);
  await button.evaluate(element=>element.click());
  await expect(owner.locator('#log')).toContainText('Slow Reload prevents a third Attack this turn.');
  expect(await read(owner)).toEqual(cap);
  if(peer)expect((await canonical(peer)).heroRuntimeStates.Rowan.actions).toBe(1);

  await finishRound(room);
  if(multi){
   const active=await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
   if(active&&active!=='Rowan')await (await claim(room,active)).evaluate(()=>ascRoomTurn33618.end());
  }
  await claim(room,'Rowan');
  const fresh=await read(owner);
  expect(fresh).toMatchObject({wolf,goblin,blocked:false});
  expect(fresh.actions).toBeGreaterThan(0);
  target='Wolf';
  await attack();
  const final={wolf:wolf-Math.max(1,before.attack-3),goblin,actions:fresh.actions-1,blocked:false};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(final);
  await info.attach('warg-hunter-crossbow-native-attacks',{body:JSON.stringify({before,cap,fresh,final},null,2),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ054 Heavy Crossbow ignores two Armor and pays Reload between real Basic Attacks`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Rowan','Aldric'],turnActions:{Rowan:3},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'}},equipped:{Rowan:{Weapon:'EQ054'}},
  enemies:[{id:'E018',key:'1,0',patch:{hp:40,max:40}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({hp:g.tiles['1,0'].enemies[0].hp,actions:heroActionCount('Rowan'),
  unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Rowan')}));
 const attack=owner.locator('#attack'),reloadButton=owner.getByRole('button',{name:'Reload Heavy Crossbow · 1 Action',exact:true});
 try{
  const {value,terrain}=await owner.evaluate(()=>({value:heroAttackValueFor('Rowan'),
   terrain:locationRangedAttackModifier(g.tiles['0,0'],g.tiles['1,0'],'Rowan').mod}));
  expect(terrain).toBe(0);
  await expect(attack).toBeEnabled();
  await attack.evaluate(element=>element.click());
  const fired={hp:40-(value-1),actions:2,unloaded:true};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(fired);
  await expect(owner.locator('#log')).toContainText(`Enemy Armor 1 · Damage ${value-1}`);
  await expect(attack).toBeDisabled();
  await reload(room,0);
  await expect.poll(()=>read(owner)).toEqual(fired);
  await expect(attack).toBeDisabled();
  await expect(reloadButton).toBeEnabled();
  await reloadButton.click();
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({...fired,actions:1,unloaded:false});
  await expect(attack).toBeEnabled();
  await attack.evaluate(element=>element.click());
  const expected={hp:fired.hp-(value-1),actions:0,unloaded:true};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  if(peer){
   await expect.poll(()=>owner.evaluate(()=>{
    const request=enemyAudit1074.commands.find(row=>row.message.data?.op==='RELOAD_HEAVY_CROSSBOW_1061')?.message.data;
    return request&&enemyAudit1074.packets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.id===request.id&&packet.data.result?.cost===1);
   })).toBe(true);
   const saved=await canonical(owner);
   expect(saved.tiles['1,0'].enemies[0].hp).toBe(expected.hp);
  }
  await reload(room,multi?1:0);
  await expect.poll(()=>read(multi?peer:owner)).toEqual(expected);
  await info.attach('heavy-crossbow-attack-and-reload',{body:JSON.stringify({value,fired,expected},null,2),contentType:'application/json'});
  await evidence(info,room,[{equipment:'EQ054',clauses:['Powerful Shot ignores two Armor',
   'the physical crossbow stays unloaded after the Attack and through save or rejoin','the owner spends one Action to Reload before firing again']}]);
 }finally{await room.close()}
});

test('Solo Arcane Ballista fires a real Force Basic Attack through Armor and Barrier and saves the Exhausted copy',async({browser})=>{
 const room=await setup(browser,{party:['Rowan'],turnActions:{Rowan:3},equipped:{Rowan:{Weapon:'EQ058'}},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'},'2,0':{id:'L004'}},
  enemies:[{id:'E004',key:'2,0',patch:{hp:40,max:40,armor:8,conditions:[{name:'Barrier',remaining:2}]}}]});
 const [owner]=room.pages,attack=owner.locator('#attack');
 const read=()=>owner.evaluate(()=>{
  const enemy=g.tiles['2,0'].enemies[0];
  return {hp:enemy.hp,barrier:enemy.conditions.find(row=>row.name==='Barrier')?.remaining,
   actions:heroActionCount('Rowan'),exhausted:ascEnemyHeroAttack1074.arcaneBallistaExhausted(g,'Rowan')};
 });
 try{
  const value=await owner.evaluate(()=>heroAttackValueFor('Rowan')+locationRangedAttackModifier(g.tiles['0,0'],g.tiles['2,0'],'Rowan').mod);
  expect(await read()).toEqual({hp:40,barrier:2,actions:3,exhausted:false});
  await expect(attack).toBeEnabled();await attack.evaluate(element=>element.click());
  const saved={hp:40-value,barrier:2,actions:2,exhausted:true};
  await expect.poll(read).toEqual(saved);
  await expect(attack).toBeDisabled();
  await expect(owner.getByRole('button',{name:/Reload Arcane Ballista/})).toHaveCount(0);
  await reload(room);
  await expect.poll(read).toEqual(saved);
 }finally{await room.close()}
});

test('Room Arcane Ballista applies the paid Hunter’s Shot at its third connection and stays Exhausted through rejoin',async({browser})=>{
 const room=await setup(browser,{party:['Rowan','Aldric'],turnActions:{Rowan:3},equipped:{Rowan:{Weapon:'EQ058'}},
  cards:{Rowan:['H005-001','H005-001']},tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'},'2,0':{id:'L004'},'3,0':{id:'L005'}},
  enemies:[{id:'E004',key:'3,0',patch:{hp:40,max:40,armor:8,conditions:[{name:'Barrier',remaining:2}]}}]},true);
 const [owner,peer]=room.pages;
 const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Hunter.s Shot/}).first();
 const read=page=>page.evaluate(()=>{
  const enemy=g.tiles['3,0'].enemies[0];
  return {hp:enemy.hp,barrier:enemy.conditions.find(row=>row.name==='Barrier')?.remaining,
   actions:heroActionCount('Rowan'),exhausted:ascEnemyHeroAttack1074.arcaneBallistaExhausted(g,'Rowan')};
 });
 try{
  await expect(owner.locator('#attack')).toBeDisabled();
  await card.click();
  await expect.poll(()=>read(peer)).toMatchObject({barrier:2,actions:2,exhausted:true});
  const hit=await owner.evaluate(()=>enemyAudit1074.commands.flatMap(row=>row.message.data?.enemyEvents1074||[])
   .find(row=>row.attack?.arcaneBallista1061));
  expect(hit).toMatchObject({attack:{weaponId:'EQ058',damageType:'Force',equipmentCard1061:'H005-001',
   arcaneBallista1061:{copy:'EQ058',cardUid:expect.any(String)}}});
  expect(hit.afterDamage).toBe(hit.incoming);
  const saved={hp:40-hit.incoming,barrier:2,actions:2,exhausted:true};
  await expect.poll(()=>read(peer)).toEqual(saved);
  await reload(room);
  await expect.poll(()=>read(owner)).toEqual(saved);
  await card.evaluate(element=>element.click());
  await expect(owner.locator('#log')).toContainText('The Arcane Ballista is Exhausted');
  await expect.poll(()=>read(owner)).toEqual(saved);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ058 Ricochet Arrow fires only its one legal Ballista shot`,async({browser})=>{
 const room=await setup(browser,{party:multi?['Rowan','Aldric']:['Rowan'],turnActions:{Rowan:3},equipped:{Rowan:{Weapon:'EQ058'}},
  cards:{Rowan:['H005-006']},tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'},'2,0':{id:'L004'},'3,0':{id:'L005'}},
  enemies:[{id:'E004',key:'3,0',patch:{name:'Ricochet primary',hp:40,max:40,armor:8,conditions:[{name:'Barrier',remaining:2}]}},
   {id:'E002',key:'3,0',patch:{name:'Ricochet possible second Enemy',hp:40,max:40,armor:8}},
   {id:'E003',key:'3,0',patch:{name:'Ricochet untargeted Enemy',hp:40,max:40,armor:8}}]},multi);
 const [owner,peer=owner]=room.pages,prompts=[];
 owner.on('dialog',dialog=>{if(dialog.type()==='prompt')prompts.push(dialog.message())});
 const read=page=>page.evaluate(()=>({hp:g.tiles['3,0'].enemies.map(enemy=>enemy.hp),conditions:g.tiles['3,0'].enemies[0].conditions,
  actions:heroActionCount('Rowan'),exhausted:g.arcaneBallistaExhausted1061,
  discarded:runtimeHeroState('Rowan').discard.filter(card=>card.id==='H005-006').length}));
 try{
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Ricochet Arrow/}).click();
  await expect.poll(()=>read(peer)).toMatchObject({conditions:[{name:'Barrier',remaining:2}],actions:1,exhausted:{EQ058:true},discarded:1});
  const settled=await read(peer);
  expect(settled.hp[0]).toBeLessThan(40);
  expect(settled.hp.slice(1)).toEqual([40,40]);
  expect(prompts).toEqual([expect.stringMatching(/choose one Enemy/i)]);
  if(multi){
   const events=await owner.evaluate(()=>enemyAudit1074.commands.flatMap(row=>row.message.data?.enemyEvents1074||[]));
   expect(events).toHaveLength(1);
   expect(events[0].attack).toMatchObject({equipmentCard1061:'H005-006',damageType:'Force',weaponId:'EQ058',
    arcaneBallista1061:{copy:'EQ058',cardUid:expect.any(String)}});
  }
  await reload(room);
  await expect.poll(()=>read(owner)).toEqual(settled);
 }finally{await room.close()}
});

test('Solo Ricochet Arrow with a ready Hunter’s Shortbow uses the first target’s legal one-connection boundary',async({browser})=>{
 const room=await setup(browser,{party:['Rowan'],turnActions:{Rowan:3},equipped:{Rowan:{Weapon:'EQ126'}},cards:{Rowan:['H005-006']},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007',edges:{W:true,E:true,N:{blocked:true}}},'2,0':{id:'L004'},'3,0':{id:'L005'},
   '1,-1':{id:'L006',edges:{S:{blocked:true}}}},
  enemies:[{id:'E004',key:'1,0',patch:{name:'Ricochet original target',hp:40,max:40,armor:0}},
   {id:'E002',key:'1,0',patch:{name:'Ricochet same Location',hp:40,max:40,armor:0}},
   {id:'E002',key:'2,0',patch:{name:'Ricochet adjacent target',hp:40,max:40,armor:0}},
   {id:'E003',key:'3,0',patch:{name:'Ricochet two connections away',hp:40,max:40,armor:0}},
   {id:'E003',key:'1,-1',patch:{name:'Ricochet beyond blocked connection',hp:40,max:40,armor:0}}]});
 const [owner]=room.pages,prompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const message=dialog.message(),secondary=message.includes('choose second Enemy');prompts.push(message);
  return dialog.accept(secondary?'2':'1');
 });
 try{
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Ricochet Arrow/}).click();
  const settled=await owner.evaluate(()=>({hp:['1,0','2,0','3,0','1,-1'].flatMap(tile=>g.tiles[tile].enemies.map(enemy=>enemy.hp)),actions:heroActionCount('Rowan')}));
  expect(settled.actions).toBe(1);
  expect(settled.hp[0]).toBeLessThan(40);
  expect(settled.hp[1]).toBe(40);
  expect(settled.hp[2]).toBeLessThan(40);
  expect(settled.hp.slice(3)).toEqual([40,40]);
  expect(prompts).toHaveLength(2);
  expect(prompts[1]).toContain('Ricochet adjacent target');
  expect(prompts[1]).not.toContain('Ricochet two connections away');
  expect(prompts[1]).not.toContain('Ricochet beyond blocked connection');
 }finally{await room.close()}
});

for(const weapon of ['EQ126','EQ058'])test(`Solo ${weapon} Ricochet Arrow makes no second Attack when Ethereal Form prevents the primary damage`,async({browser})=>{
 const room=await setup(browser,{party:['Rowan'],turnActions:{Rowan:3},equipped:{Rowan:{Weapon:weapon}},cards:{Rowan:['H005-006']},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'},'2,0':{id:'L004'}},
  enemies:[{id:'E031',key:'1,0',patch:{name:'Ricochet protected primary',hp:40,max:40,armor:0}},
   {id:'E002',key:'1,0',patch:{name:'Ricochet unused same Location',hp:40,max:40,armor:0}},
   {id:'E003',key:'2,0',patch:{name:'Ricochet unused adjacent Enemy',hp:40,max:40,armor:0}}]});
 const [owner]=room.pages,prompts=[];
 owner.on('dialog',dialog=>{if(dialog.type()==='prompt')prompts.push(dialog.message())});
 try{
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Ricochet Arrow/}).click();
  await expect.poll(()=>owner.evaluate(()=>({hp:['1,0','2,0'].flatMap(tile=>g.tiles[tile].enemies.map(enemy=>enemy.hp)),
   actions:heroActionCount('Rowan'),proof:g.tiles['1,0'].enemies[0].enemyState1074?.receipts?.EtherealForm,
   discarded:runtimeHeroState('Rowan').discard.filter(card=>card.id==='H005-006').length,round:String(g.round),
   exhausted:ascEnemyHeroAttack1074.arcaneBallistaExhausted(g,'Rowan')}))).toEqual({hp:[40,40,40],actions:1,proof:'3',discarded:1,
    round:'3',exhausted:weapon==='EQ058'});
  expect(prompts).toEqual([expect.stringMatching(/choose one Enemy/i)]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Kael’s Perfect Sequence repeats a loaded Heavy Crossbow Basic Attack for free`,async({browser},info)=>{
 const round=3;
 const room=await setup(browser,{party:['Kael','Aldric'],round,turnActions:{Kael:1},heroLevels:{Kael:15},heroXp:{Kael:11900},
  kaelSequenceActions:['Attack','Move','Search'],
  questState:{levelRuntime3360:{quest:'Q003',round,hero:{Kael:{used:{},round:{actionTypes:['Attack','Move','Search']},buff:{}}}}},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'},'2,0':{id:'L001'}},equipped:{Kael:{Weapon:'EQ054'}},
  enemies:[{id:'E018',key:'2,0',patch:{hp:40,max:40}}]},multi);
 const [owner]=room.pages,sequence=owner.locator('#heroAbilities3360 [data-lv3360="15"]');
 const read=page=>page.evaluate(()=>({hp:g.tiles['2,0'].enemies[0].hp,actions:heroActionCount('Kael'),
  copy:ascEnemyHeroAttack1074.reloadableCrossbow(g,'Kael')?.copy,
  unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Kael')}));
 try{
  const before=await read(owner);
  const attack=await owner.evaluate(()=>ascEnemyHeroAttack1074.preview(g,'Kael',{key:'2,0'}).attackValue);
  expect(before.copy).toBe('EQ054:copy:native-kael-crossbow');
  expect(before.unloaded).toBe(false);
  await expect(sequence).toBeEnabled();
  const choice=owner.getByRole('dialog',{name:'Perfect Sequence',exact:true});
  await sequence.evaluate(button=>button.click());
  await expect(choice.getByRole('button',{name:'Repeat Move',exact:true})).toBeVisible();
  await expect(choice.getByRole('button',{name:'Repeat Search',exact:true})).toBeVisible();
  await choice.getByRole('button',{name:'Keep Ability',exact:true}).click();
  expect(await read(owner)).toEqual(before);
  await expect(sequence).toBeEnabled();
  await sequence.evaluate(button=>button.click());
  await choice.getByRole('button',{name:'Repeat Attack',exact:true}).click();
  const expected={...before,hp:40-attack,unloaded:true};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  await expect(sequence).toBeDisabled();
  await reload(room,0);
  await expect.poll(()=>read(owner)).toEqual(expected);
  await expect(sequence).toBeDisabled();
  await info.attach('perfect-sequence-heavy-crossbow',{
   body:JSON.stringify({before,expected},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const branch of ['Attack','Move'])test(`Solo: Kael’s Perfect Sequence names the legacy ${branch} choice before using it`,async({browser})=>{
 const round=3,attack=branch==='Attack';
 const room=await setup(browser,{party:['Kael','Aldric'],round,turnActions:{Kael:1},heroLevels:{Kael:15},heroXp:{Kael:11900},
  questState:{levelRuntime3360:{quest:'Q003',round,hero:{Kael:{used:{},round:{actionTypes:['Attack','Move','Search']},buff:{}}}}},
  equipped:{Kael:{Weapon:'EQ004'}},tiles:{'0,0':{id:'L001'},'1,0':{id:'L001',name:'Sequence East'},'2,0':{id:'L001'}},
  enemies:attack?[{id:'E001',key:'0,0',patch:{name:'Chosen Raider',hp:40,max:40,armor:0}},
   {id:'E001',key:'0,0',patch:{name:'Other Raider',hp:40,max:40,armor:0}}]:[]});
 const [owner]=room.pages,ability=owner.locator('#heroAbilities3360 [data-lv3360="15"]'),nativePrompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{nativePrompts.push(dialog.message());return dialog.dismiss()});
 const read=()=>owner.evaluate(()=>({used:ascKaelPerfectSequence1061.used(g),actions:heroActionCount('Kael'),
  key:ascEnemyWorld1074.key(heroPos('Kael')),health:g.tiles['0,0'].enemies.map(enemy=>enemy.hp)}));
 const choose=async()=>{
  await ability.evaluate(button=>button.click());
  await owner.getByRole('dialog',{name:'Perfect Sequence',exact:true})
   .getByRole('button',{name:`Repeat ${branch}`,exact:true}).click();
  return owner.getByRole('dialog',{name:attack?'Perfect Sequence — choose a Basic Attack target':
   'Perfect Sequence — choose a connected Location',exact:true});
 };
 try{
  const before=await read(),pending=await choose();
  await pending.getByRole('button',{name:'Keep Ability',exact:true}).click();
  expect(await read()).toEqual(before);
  const choice=await choose();
  await choice.getByRole('button',{name:attack?/^Chosen Raider/:/^Sequence East$/}).click();
  await expect.poll(read).toMatchObject({used:true,actions:before.actions,key:attack?'0,0':'1,0'});
  const settled=await read();
  if(attack){expect(settled.health[0]).toBeLessThan(40);expect(settled.health[1]).toBe(40)}
  await expect(ability).toBeDisabled();expect(nativePrompts).toEqual([]);
 }finally{await room.close()}
});

const kaelSequenceCases=[false,true].flatMap(multi=>['EQ054','EQ114'].flatMap(weapon=>[false,true].map(spent=>({multi,weapon,spent}))));
kaelSequenceCases.push({multi:false,weapon:'EQ114',spent:false,sole:true});
for(const {multi,weapon,spent,sole=false} of kaelSequenceCases)test(sole?
 'LT147 Sole Hero EQ114 Perfect Sequence remains available after the last Action':
 `LT147 ${multi?'Room':'Solo'} ${weapon} Perfect Sequence ${spent?'keeps the opener’s Ember receipt':'adds Ember after genuine Attack, Move and Search'}`,async({browser},info)=>{
 const heavy=weapon==='EQ054',round=3,actions=heavy?4:3,instanceId='native-kael-crossbow';
 const room=await setup(browser,{party:sole?['Kael']:['Kael','Aldric'],round,turnActions:{Kael:actions},heroLevels:{Kael:15},heroXp:{Kael:11900},
  heroes:{Aldric:{key:'-2,0'}},questState:{levelRuntime3360:{quest:'Q003',round,hero:{Kael:{used:{},round:{},buff:{}}}}},
  equipped:{Kael:{Weapon:weapon}},equippedInstances:{Kael:{Weapon:{id:weapon,instanceId}}},emberOwner:'Kael',searchCard:'SD002',
  tiles:{'0,0':{id:'L001',edges:{W:1,E:1,N:1}},'0,-1':{id:'L001',name:'Opening Road',edges:{S:1}},
   '1,0':{id:'L001',name:'Cleared Search Road',searchLimit:1,searchCount:0},'2,0':{id:'L001',name:'Repeat Road'}},
  enemies:[{id:'E001',key:'0,-1',patch:{name:'Opening Raider',hp:spent?30:1,max:30,armor:0}},
   {id:'E018',key:'2,0',patch:{name:'Repeat Bodyguard',hp:40,max:40,armor:3}}]},multi);
 const [owner]=room.pages,ability=owner.locator('#heroAbilities3360 [data-lv3360="15"]');
 const read=page=>page.evaluate(()=>({hp:g.tiles['2,0'].enemies[0]?.hp,opening:g.tiles['0,-1'].enemies[0]?.hp??0,
  actions:heroActionCount('Kael'),key:ascEnemyWorld1074.key(heroPos('Kael')),gold:g.gold,
  unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Kael'),mark:g.dragonfireEmber1061?.Kael??null,
  shots:g.enemyRules1074?.receipts?.wargHunter1061?.Kael?.attacks?.length??0,receipt:g.kaelPerfectSequence1061??null}));
 const history=()=>owner.evaluate(hosted=>hosted?ascRoomTurn33618.state()?.kaelSequenceActions1061||[]:
  ascKaelPerfectSequence1061.types(g),multi);
 const expectHistory=types=>expect.poll(history).toEqual(types);
 try{
  expect(await owner.evaluate(()=>ascRoomTurn33618.online())).toBe(multi);
  const nativePrompts=[];
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{nativePrompts.push(dialog.message());return dialog.dismiss()});
  expect(await history()).toEqual([]);
  expect(await read(owner)).toMatchObject({actions,opening:spent?30:1,hp:40,key:'0,0',unloaded:false,mark:null,shots:0,receipt:null});
  await expect(owner.locator('#attack')).toBeEnabled();
  const openingTargetCount=await owner.evaluate(()=>basicAttackTargetOptions('Kael').length);
  await owner.locator('#attack').evaluate(button=>button.click());
  if(openingTargetCount>1)await owner.getByRole('dialog',{name:'Choose attack target',exact:true})
   .getByRole('button',{name:/^Opening Raider/}).click();
  await expectHistory(['Attack']);
  await expect.poll(()=>read(owner)).toMatchObject({actions:actions-1,unloaded:heavy});
  const opened=await read(owner);
  if(spent){expect(opened.opening).toBeGreaterThan(0);expect(opened.opening).toBeLessThan(30);expect(opened.mark).toBeTruthy()}
  else expect(opened).toMatchObject({opening:0,mark:null});
  if(heavy){
   await owner.getByRole('button',{name:'Reload Heavy Crossbow · 1 Action',exact:true}).click();
   await expect.poll(()=>read(owner)).toMatchObject({actions:2,unloaded:false});
   await expectHistory(['Attack']);
  }
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await expectHistory(['Attack','Move']);
  await expect.poll(()=>read(owner)).toMatchObject({actions:1,key:'1,0'});
  const beforeSearch=await read(owner);
  await owner.locator('#search').click();
  await owner.locator('#resolveSearch').click();
  await expectHistory(['Attack','Move','Search']);
  await expect.poll(()=>read(owner)).toMatchObject({actions:0,key:'1,0',gold:beforeSearch.gold+15});
  if(sole){
   await owner.waitForTimeout(300);
   expect(await owner.evaluate(()=>({round:g.round,phase:g.phase,heroes:partyHeroes(),actions:heroActionCount('Kael')})))
    .toEqual({round,phase:'Hero Phase',heroes:['Kael'],actions:0});
  }
  const quote=await owner.evaluate(()=>{
   const trial=structuredClone(g),enemy=trial.tiles['2,0'].enemies[0];
   return ascEnemyHeroAttack1074.resolve(trial,'Kael',{key:'2,0'},{primaryWeaponOnly:true,enemy});
  });
  const armor=heavy?0:2,damage=Math.max(1,quote.attackValue-armor);
  const repeatTargetCount=await owner.evaluate(hosted=>{
   const rules=ascKaelPerfectSequence1061,turn=ascRoomTurn33618.state();
   return rules.offer(g,'Kael',{room:hosted,turnHero:hosted?turn.turnHero:g.activeHero,
    actions:hosted?turn.kaelSequenceActions1061:rules.types(g)}).targets?.length||0;
  },multi);
  expect(repeatTargetCount).toBeGreaterThan(0);
  await expect(ability).toBeEnabled();
  await ability.evaluate(button=>button.click());
  await owner.getByRole('dialog',{name:'Perfect Sequence',exact:true}).getByRole('button',{name:'Repeat Attack',exact:true}).click();
  if(repeatTargetCount>1)await owner.getByRole('dialog',{name:'Perfect Sequence — choose a Basic Attack target',exact:true})
   .getByRole('button',{name:/^Repeat Bodyguard/}).click();
  const hp=40-damage-Number(!spent),copy=weapon+':copy:'+instanceId;
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({hp,...(sole?{}:{actions:0}),opening:opened.opening,unloaded:heavy,
   shots:heavy?0:2,receipt:{weaponId:weapon,copy,armor,damage,hpBefore:40,hpAfter:hp}});
  const after=await read(owner);
  if(spent){expect(after.mark).toEqual(opened.mark);expect(after.receipt.dragonfire).toBeUndefined()}
  else{expect(after.mark.eventId).toBe(after.receipt.commandId);expect(after.receipt.dragonfire).toEqual(after.mark)}
  if(!sole){
   await reload(room,0,{claimTurn:false});
   expect(await read(owner)).toEqual(after);
  }
  expect(nativePrompts).toEqual([]);
  await info.attach('kael-sequence-ember',{body:JSON.stringify({opened,beforeSearch,quote,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ015 ${multi?'room':'solo'} native automatic Perfect Riposte sunders the original Enemy`,async({browser},info)=>{
 const hero='Lucien';
 const room=await setup(browser,{party:['Aldric',hero],heroes:{Aldric:{key:'2,0'}},heroLevels:{[hero]:14},heroXp:{[hero]:10400},
  tiles:{'0,0':{id:'L001'}},turnActions:{[hero]:0},equipped:{[hero]:{Weapon:'EQ015',Armor:'EQ092'}},
  activeEncounterToken:'eq015-native-perfect-riposte',enemies:[{id:'E018',key:'0,0',patch:{hp:40,max:40,attack:1,armor:3}}]},multi);
 const [worker]=room.pages,owner=room.pages[multi?1:0];
 const read=page=>page.evaluate(hero=>{
  const W=ascEnemyWorld1074,enemy=g.tiles['0,0'].enemies[0],unit=W.S.body(g,hero);
  const sheet=g[W.steelBattleAxeField];
  return {hp:unit.hp,armor:effArmor(enemy),enemyHp:enemy.hp,enemyId:enemy.roomEnemyId3301||enemy.enemyUid1074,
   riposte:g.perfectRiposte1061??null,uses:Object.values(sheet?.uses||{}),discard:unit.discard.map(card=>card.uid)};
 },hero);
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.01;});
  await worker.evaluate(hero=>{
   const rules=window.ascPerfectRiposte1061,prior=rules.resolve;
   rules.resolve=function(game){
    const before=ascStatusRules33627.body(game,hero).actions,result=prior.apply(this,arguments);
    const after=ascStatusRules33627.body(game,hero).actions;
    if(result)(enemyAudit1074.perfectSteelRipostes??=[]).push({before,after,result});
    return result;
   };
  },hero);
  const before=await read(owner);
  expect(before).toMatchObject({armor:3,enemyHp:40,riposte:null,uses:[]});
  await finishRound(room);
  const [play,...repeats]=await worker.evaluate(()=>enemyAudit1074.perfectSteelRipostes??[]);
  expect(repeats).toEqual([]);
  expect(play).toMatchObject({before:0,after:0,result:{weaponId:'EQ015',sourceEnemyId:before.enemyId,enemyId:before.enemyId,
   armor:3,beforeHp:40,sunderingBlow:{hero,enemyId:before.enemyId,applied:true}}});
  expect(play.result.damage).toBeGreaterThan(0);
  const expected={armor:2,enemyHp:40-play.result.damage,riposte:play.result,discard:before.discard,
   uses:[{hero,enemyId:before.enemyId,applied:true,eventId:play.result.eventId}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const after=await read(owner);
  expect(before.hp-after.hp).toBeGreaterThanOrEqual(0);expect(before.hp-after.hp).toBeLessThanOrEqual(2);
  if(multi){
   const saved=await canonical(owner);
   expect(saved.perfectRiposte1061).toEqual(play.result);
  }
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  await info.attach('steel-battle-axe-perfect-riposte',{body:JSON.stringify({before,play,after}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])for(const ember of [false,true])test(ember?
 `LT147 ${multi?'Room':'Solo'} Perfect Riposte adds a separate hit with the loaded Heavy Crossbow`:
 `${multi?'Room':'Solo'}: Lucien’s Perfect Riposte automatically fires and unloads his Heavy Crossbow`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Lucien'],heroes:{Aldric:{key:'2,0'}},heroLevels:{Lucien:14},heroXp:{Lucien:10400},
  tiles:{'0,0':{id:'L001'}},equipped:{Lucien:{Weapon:'EQ054',Armor:'EQ092'}},emberOwner:ember?'Lucien':null,
  // The authenticated phase rolls its own d6. Any roll here must qualify for Perfect Riposte.
  enemies:[{id:'E018',key:'0,0',patch:{hp:40,max:40,attack:1}}]},multi);
 const [owner]=room.pages;
 const read=page=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies[0]?.hp,Lucien:ascStatusRules33627.body(g,'Lucien').hp,
  unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Lucien'),riposte:g.perfectRiposte1061,ember:g.dragonfireEmber1061?.Lucien??null}));
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.01});
  const before=await read(owner);
  expect(before.unloaded).toBe(false);
  await finishRound(room);
  const after=await read(owner);
  expect(after.riposte).toMatchObject({armor:1,weaponId:'EQ054',beforeHp:40});
  expect(after.riposte.sourceEnemyId).toBe(after.riposte.enemyId);
  expect(before.Lucien-after.Lucien).toBeGreaterThanOrEqual(0);
  expect(before.Lucien-after.Lucien).toBeLessThanOrEqual(2);
  expect(after.hp).toBe(40-after.riposte.damage-Number(ember));
  if(ember){
   expect(after.ember).toEqual(after.riposte.dragonfire);
   expect(after.ember.eventId).toBe(after.riposte.eventId);
  }
  expect(after.unloaded).toBe(true);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  if(multi){
   const saved=await canonical(owner);
   expect(saved.perfectRiposte1061).toEqual(after.riposte);
  }
  await reload(room,multi?1:0);
  expect(await read(room.pages[multi?1:0])).toEqual(after);
  await info.attach('perfect-riposte-heavy-crossbow',{
   body:JSON.stringify({before,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const ember of [false,true])test(ember?
 `LT147 ${multi?'Room':'Solo'} Perfect Riposte fires the Ballista before Barrier absorbs the separate Ember`:
 `EQ058 ${multi?'Room':'Solo'} native Perfect Riposte fires Lucien’s Ballista`,async({browser},info)=>{
 const hero='Lucien',barrier={name:'Barrier',remaining:2};
 const room=await setup(browser,{party:['Aldric',hero],heroes:{Aldric:{key:'2,0'}},heroLevels:{[hero]:14},heroXp:{[hero]:10400},
  tiles:{'0,0':{id:'L001'}},turnActions:{[hero]:0},equipped:{[hero]:{Weapon:'EQ058',Armor:'EQ092'}},emberOwner:ember?hero:null,
  enemies:[{id:'E018',key:'0,0',patch:{hp:40,max:40,attack:1,armor:18,conditions:[barrier]}}]},multi);
 const [worker,guest]=room.pages;
 const read=page=>page.evaluate(hero=>{
  const target=g.tiles['0,0'].enemies[0],status=ascStatusRules33627;
  return {hp:target.hp,heroHp:status.body(g,hero).hp,heroActions:heroActionCount(hero),
   barrier:target.conditions.find(condition=>status.name(condition)==='Barrier'),
   copy:ascEnemyHeroAttack1074.arcaneBallistaCopy(g,hero),spent:g.arcaneBallistaExhausted1061??null,
   receipt:g.perfectRiposte1061??null,ember:g.dragonfireEmber1061?.[hero]??null};
 },hero);
 try{
  if(!multi)await worker.evaluate(hero=>{
   Math.random=()=>0.01;
   const riposte=ascPerfectRiposte1061,original=riposte.resolve;
   riposte.resolve=function(game,enemyId){
    const target=ascEnemyWorld1074.find(game,enemyId,false)?.en,status=ascStatusRules33627;
    const snapshot=()=>({actions:heroActionCount(hero),barrier:target?.conditions.find(condition=>status.name(condition)==='Barrier')??null});
    const before=snapshot(),receipt=original.apply(this,arguments);
    enemyAudit1074.perfectRiposte={before,after:snapshot(),receipt};
    return receipt;
   };
  },hero);
  const before=await read(worker);
  expect(before).toMatchObject({hp:40,heroActions:0,barrier,copy:'EQ058',spent:null,receipt:null});
  await finishRound(room);
  const after=await read(worker);
  expect(before.heroHp-after.heroHp).toBeGreaterThanOrEqual(0);
  expect(before.heroHp-after.heroHp).toBeLessThanOrEqual(2);
  expect(after).toMatchObject({heroActions:multi?0:3,copy:before.copy,spent:{EQ058:true},
   receipt:{weaponId:'EQ058',damageType:'Force',armor:0,beforeHp:40,arcaneBallistaCopy:before.copy}});
  expect(after.receipt.sourceEnemyId).toBe(after.receipt.enemyId);
  expect(after.receipt.damage).toBe(9);
  expect(after.hp).toBe(40-after.receipt.damage);
  const localShot=multi?null:await worker.evaluate(()=>enemyAudit1074.perfectRiposte);
  const afterBarrier={...barrier,remaining:barrier.remaining-Number(ember)};
  expect(after.barrier).toEqual(afterBarrier);
  if(ember){
   expect(after.ember).toEqual(after.receipt.dragonfire);
   expect(after.ember.eventId).toBe(after.receipt.eventId);
  }
  if(!multi){
   await info.attach('perfect-riposte-solo-resolver',{
    body:JSON.stringify(localShot,null,2),contentType:'application/json'});
   expect(localShot).toMatchObject({before:{actions:0,barrier},after:{actions:0,barrier:afterBarrier},receipt:after.receipt});
  }
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await reload(room,multi?1:0,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  if(multi){
   const saved=await canonical(guest);
   expect(saved.perfectRiposte1061).toEqual(after.receipt);
   expect(saved.arcaneBallistaExhausted1061).toEqual({EQ058:true});
   await claim(room,'Aldric');
   expect((await read(guest)).spent).toEqual({EQ058:true});
   await worker.evaluate(()=>ascRoomTurn33618.end());
   await claim(room,hero);
   await expect.poll(()=>read(guest)).toMatchObject({hp:after.hp,spent:null,receipt:after.receipt});
  }
  await info.attach('perfect-riposte-ballista',{
   body:JSON.stringify({before,after,saved:await read(guest||worker)},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const ember of [false,true])test(ember?
 `LT147 ${multi?'Room':'Solo'} Legendary Bastion adds the damaged owner’s separate Ember hit`:
 `${multi?'Room':'Solo'}: paid Legendary Bastion lets the damaged Hero fire their Heavy Crossbow`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',
  heroes:{Aldric:{key:'3,0'}},heroLevels:{Aldric:16},heroXp:{Aldric:13500},turnActions:{Aldric:3},
  tiles:{'0,0':{id:'L001'}},equipped:{Lyra:{Weapon:'EQ054'}},emberOwner:ember?'Lyra':null,
  enemies:[{id:'E018',key:'0,0',patch:{hp:40,max:40}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({
  hp:g.tiles['0,0'].enemies[0]?.hp,Aldric:g.hp,Lyra:g.lyra.hp,
  actions:heroActionCount('Aldric'),protection:ascAldricLegendaryBastion1061.armor(g,'Lyra'),
  state:g.aldricLegendaryBastion1061,unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Lyra'),ember:g.dragonfireEmber1061?.Lyra??null,
 }));
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.01});
  const before=await read(owner);
  const ability=owner.locator('#heroAbilities3360 [data-lv3360="16"]');
  await expect(ability).toBeEnabled();
  await ability.evaluate(button=>button.click());
  await expect.poll(()=>read(owner)).toMatchObject({actions:before.actions-1,protection:2,unloaded:false});
  await expect(ability).toBeDisabled();
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({actions:before.actions-1,protection:2});
  const round=finishRound(room);
  const retaliation=peer??owner.getByRole('dialog',{name:'Legendary Bastion',exact:true});
  await retaliation.getByRole('button',{name:'Retaliate · Free Basic Attack',exact:true}).click();
  await round;
  const result=await read(owner),hit=result.state?.hits.Lyra?.attack;
  expect(result.Lyra).toBeLessThan(before.Lyra);
  expect(result.Aldric).toBe(before.Aldric);
  expect(hit).toMatchObject({armor:1,weaponId:'EQ054',before:40});
  expect(result.hp).toBe(40-hit.damage-Number(ember));
  if(ember)expect(result.ember).toEqual(hit.dragonfire);
  expect(hit.damage).toBe(hit.attackValue-1);
  expect(result.unloaded).toBe(true);
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(result);
   expect((await canonical(owner)).aldricLegendaryBastion1061).toEqual(result.state);
  }
  await reload(room,multi?1:0);
  await expect.poll(()=>read(peer||owner)).toEqual(result);
  await info.attach('paid-legendary-bastion-heavy-crossbow',{body:JSON.stringify({before,result},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const ember of [false,true])test(ember?
 `LT147 ${multi?'Room':'Solo'} Last Citadel applies the ally’s Ember to the selected different target`:
 `${multi?'Room':'Solo'}: Last Citadel gives a damaged ally a paid Basic Attack against a different Enemy`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',heroLevels:{Aldric:12},heroXp:{Aldric:7700},
  heroes:{Aldric:{conditions:['Hidden']},Lyra:{hp:50}},turnActions:{Aldric:3,Lyra:2},equipped:{Lyra:{Weapon:'EQ054'}},emberOwner:ember?'Lyra':null,
  enemies:[{id:'E018',patch:{hp:40,max:40}},{id:'E018',patch:{name:'Second Bodyguard',hp:35,max:35}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({health:[g.hp,g.lyra.hp],actions:heroActionCount('Aldric'),lyraActions:heroActionCount('Lyra'),
  armor:['Aldric','Lyra'].map(hero=>ascAldricLegendaryBastion1061.lastCitadel.armor(g,hero)),
  enemies:g.tiles['0,0'].enemies.map(row=>({name:row.name,id:row.roomEnemyId3301||row.enemyUid1074,hp:row.hp})),
  state:g.aldricLastCitadel1061,unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Lyra'),ember:g.dragonfireEmber1061?.Lyra??null}));
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.01});
  const before=await read(owner);
  const ability=owner.locator('#heroAbilities3360 [data-ability3362="Last Citadel"]');
  await expect(ability).toBeEnabled();
  await ability.evaluate(button=>button.click());
  await expect.poll(()=>read(owner)).toMatchObject({actions:before.actions-1,armor:[0,3],unloaded:false});
  await expect(ability).toBeDisabled();
  if(peer)await expect.poll(()=>read(peer)).toMatchObject({actions:before.actions-1,armor:[0,3]});
  await Promise.all([finishRound(room),(peer||owner).getByRole('button',{name:'Attack Second Bodyguard · 1 Action',exact:true}).click()]);
  const result=await read(owner),hit=result.state?.hits.Lyra;
  expect(result.health[1]).toBeLessThan(before.health[1]);
  expect(hit).toMatchObject({cost:1,actionsBefore:2,actionsAfter:1,targetId:before.enemies[1].id,
   attack:{armor:1,weaponId:'EQ054',before:35}});
  expect(hit.sourceId).toBe(before.enemies[0].id);
  expect(result.enemies.map(row=>row.hp)).toEqual([40,35-hit.attack.damage-Number(ember)]);
  if(ember)expect(result.ember).toEqual(hit.attack.dragonfire);
  expect(result.unloaded).toBe(true);
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(result);
   expect((await canonical(owner)).aldricLastCitadel1061).toEqual(result.state);
  }
  await reload(room,multi?1:0);
  await expect.poll(()=>read(peer||owner)).toEqual(result);
  await info.attach('paid-last-citadel-heavy-crossbow',{body:JSON.stringify({before,result},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const ember of [false,true])test(ember?'LT147 Room Last Citadel saves the ally’s Ember after the actual Broken Bridge hazard and reconnect':
 'Room: Last Citadel keeps the damaged ally’s Broken Bridge choice after reconnect',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',heroLevels:{Aldric:12},heroXp:{Aldric:7700},
  turnActions:{Aldric:3,Lyra:2},equipped:{Lyra:{Weapon:'EQ054'}},emberOwner:ember?'Lyra':null,encounterCard:'EN010',encounterFixedSeverity:5,
  enemies:[{id:'E018',patch:{hp:40,max:40}}]},true);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({health:[g.hp,g.lyra.hp],actions:[heroActionCount('Aldric'),heroActionCount('Lyra')],
  enemyHp:g.tiles['0,0'].enemies[0]?.hp,unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Lyra'),
  state:g.aldricLastCitadel1061,turn:ascRoomTurn33618.state()?.turnHero,ember:g.dragonfireEmber1061?.Lyra??null}));
 const attack=page=>page.getByRole('button',{name:/^Attack .*Bodyguard · 1 Action$/i});
 try{
  const before=await read(owner);
  await owner.locator('#heroAbilities3360 [data-ability3362="Last Citadel"]').evaluate(button=>button.click());
  await expect.poll(()=>read(owner)).toMatchObject({actions:[before.actions[0]-1,2],unloaded:false});
  await owner.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN010'&&pEnc.severity===5);
  await owner.locator('#resolveEnc').click();
  await expect(attack(peer)).toBeVisible();
  await expect(attack(owner)).toHaveCount(0);
  const pending=await read(peer);
  expect(pending).toMatchObject({health:before.health.map(hp=>hp-1),actions:[before.actions[0]-1,2],enemyHp:40,unloaded:false,turn:'Aldric',
   state:{pending:{Lyra:{sourceId:expect.stringMatching(/^ENC1070-/)}}}});
  expect((await canonical(owner)).aldricLastCitadel1061).toEqual(pending.state);
  await reload(room,1);
  await expect(attack(peer)).toBeVisible();
  expect(await read(peer)).toEqual(pending);
  await attack(peer).click();
  await expect.poll(()=>read(owner)).toMatchObject({health:pending.health,actions:[pending.actions[0],1],unloaded:true,turn:'Aldric',
   state:{hits:{Lyra:{sourceId:pending.state.pending.Lyra.sourceId,cost:1,actionsBefore:2,actionsAfter:1,attack:{armor:1,weaponId:'EQ054'}}}}});
  const after=await read(owner);
  expect(after.state.pending).toBeUndefined();
  expect(after.enemyHp).toBe(40-after.state.hits.Lyra.attack.damage-Number(ember));
  if(ember)expect(after.ember).toEqual(after.state.hits.Lyra.attack.dragonfire);
  await expect.poll(()=>read(peer)).toEqual(after);
  await reload(room,1);
  await expect(attack(peer)).toHaveCount(0);
  expect(await read(peer)).toEqual(after);
  await info.attach('last-citadel-broken-bridge-reconnect',{body:JSON.stringify({before,pending,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Room: Q021 Ritual Pulse damages the protected group before Last Citadel’s paid Attack',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{quest:'Q021',party:['Aldric','Lyra'],actor:'Aldric',heroLevels:{Aldric:12},heroXp:{Aldric:7700},
  heroes:{Aldric:{conditions:['Protected']},Lyra:{conditions:['Guarded','Barrier']}},turnActions:{Aldric:3,Lyra:2},
  questState:{c2Quest:{id:'Q021',counters:{focus:3},flags:{setup:true,cathedralSetup:true}}},
  tiles:{'0,0':{id:'L086',name:'Black Cathedral'}},equipped:{Lyra:{Weapon:'EQ054'}},enemies:[{id:'E048'}]},true);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const rules=ascStatusRules33627,enemy=g.tiles['0,0'].enemies.find(unit=>enemyId322(unit)==='E048');
  return {health:[g.hp,g.lyra.hp],actions:[heroActionCount('Aldric'),heroActionCount('Lyra')],
   protected:rules.has(g,'Protected'),guarded:rules.has(g.lyra,'Guarded'),barrier:rules.has(g.lyra,'Barrier'),
   focus:g.campaign.c2Quest.counters.focus,enemyHp:enemy?.hp,enemyId:enemy?.roomEnemyId3301,
   receipt:g.aldricLastCitadel1061,unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Lyra')};
 });
 try{
  const before=await read(owner);
  expect(before).toMatchObject({focus:3,protected:true,guarded:true,barrier:true,actions:[3,2],unloaded:false});
  const ability=owner.locator('#heroAbilities3360 [data-ability3362="Last Citadel"]');
  await expect(ability).toBeEnabled();
  await ability.evaluate(button=>button.click());
  await expect.poll(()=>read(owner)).toMatchObject({actions:[2,2],receipt:{active:true}});
  const select=peer.getByRole('button',{name:'Attack Ysara Keld, First Mask · 1 Action',exact:true});
  let afterPulse;
  await Promise.all([finishRound(room),(async()=>{
   await expect(select).toBeVisible();
   await expect(owner.getByRole('button',{name:'Attack Ysara Keld, First Mask · 1 Action',exact:true})).toHaveCount(0);
   afterPulse=await read(owner);
   expect(afterPulse).toMatchObject({health:before.health.map(hp=>hp-1),actions:[2,2],focus:3,
    protected:true,guarded:true,barrier:true,enemyHp:before.enemyHp,unloaded:false});
   await select.click();
  })()]);
  const saved=await canonical(peer),hit=saved.aldricLastCitadel1061.hits.Lyra;
  expect(hit).toMatchObject({sourceId:before.enemyId,before:before.health[1],after:before.health[1]-1,
   cost:1,actionsBefore:2,actionsAfter:1,attack:{enemyId:before.enemyId,armor:1,before:before.enemyHp,weaponId:'EQ054'}});
  expect(JSON.parse(hit.hitId)[0]).toBe('E048.RitualPulse');
  const final=await read(peer);
  expect(final).toMatchObject({focus:3,enemyHp:before.enemyHp-hit.attack.damage,unloaded:true,receipt:saved.aldricLastCitadel1061});
  await reload(room,1);
  await expect.poll(()=>read(peer)).toEqual(final);
  await info.attach('last-citadel-q021-ritual-pulse',{body:JSON.stringify({before,afterPulse,final},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Knight’s Plate protects another Hero once per round at the same Location`,async({browser},info)=>{
 for(const sameLocation of [true,false]){
  const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',
   heroes:{Lyra:{hp:30},Aldric:{key:sameLocation?'0,0':'1,0'}},equipped:{Aldric:{Armor:'EQ092'}},
   enemies:[{id:'E001',patch:{attack:5}},{id:'E001',patch:{attack:6}}]},multi);
  try{
   for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.25;});
   const owner=room.pages[0],before=await owner.evaluate(()=>g.lyra.hp);
   await finishRound(room);
   const actual=await owner.evaluate(()=>({hp:g.lyra.hp,use:g.armorDefense1061?.rounds?.EQ092??null,
    attacks:g.adventureLog.filter(line=>/ENEMY ATTACK.*Lyra.*Pre-Reaction Damage/.test(line)).slice(0,2)}));
   expect(actual.attacks).toHaveLength(2);
   const nominal=actual.attacks.map(line=>Number(line.match(/Pre-Reaction Damage (\d+)/)[1]));
   expect(nominal.every(value=>value>0)).toBe(true);
   const expected={hp:before-nominal.reduce((total,current)=>total+current,0)+(sameLocation?1:0),use:sameLocation?3:null};
   expect(actual).toMatchObject(expected);
   if(multi){
    const read=(game)=>({hp:game.lyra.hp,use:game.armorDefense1061?.rounds?.EQ092??null});
    expect(read(await canonical(room.pages[1]))).toEqual(expected);
    expect(read(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
   }
   const rejoined=multi?1:0;
   await reload(room,rejoined);
   expect(await room.pages[rejoined].evaluate(()=>({hp:g.lyra.hp,use:g.armorDefense1061?.rounds?.EQ092??null}))).toEqual(expected);
   await evidence(info,room,{sameLocation,before,nominal,expected});
  }finally{await room.close()}
 }
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ137 Weathered reduces the first printed Beast Attack without counting a misnamed Goblin`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',
  heroes:{Aldric:{hp:30,maxHp:30},Lyra:{key:'3,0'}},equipped:{Aldric:{Armor:'EQ137'}},
  enemies:[{id:'E001',patch:{name:'Wolf-painted Goblin',attack:5}},{id:'E024',patch:{attack:5}},{id:'E024',patch:{attack:6}}]},multi);
 const [owner,peer=owner]=room.pages;
 const read=game=>({hp:game.hp,use:game.armorDefense1061?.rounds?.EQ137??null});
 const fromBrowser=page=>page.evaluate(source=>(0,eval)('('+source+')')(g),read.toString());
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.25});
  const before=await fromBrowser(owner);
  expect(before).toEqual({hp:30,use:null});
  const declineDefenses=async()=>{
   for(let attack=0;attack<3;attack++)await owner.locator('#reactionOverlay #declineReaction').click({timeout:10000});
  };
  await Promise.all([finishRound(room),declineDefenses()]);
  const observed=await owner.evaluate(()=>({log:g.adventureLog,attackers:enemyAudit1074.attacks.filter(attack=>attack.hero==='Aldric')}));
  expect(observed.attackers.map(attack=>attack.enemy)).toEqual(['E001','E024','E024']);
  const timeline=observed.log.toReversed();
  const declared=timeline.flatMap((line,index)=>/ENEMY ATTACK.*Aldric.*Pre-Reaction Damage/.test(line)?[{line,index}]:[]);
  const beforeDamage=declared.map(({line})=>Number(line.match(/Pre-Reaction Damage (\d+)/)[1]));
  expect(beforeDamage).toHaveLength(3);
  expect(beforeDamage.every(amount=>amount>0)).toBe(true);
  const prevention=timeline.flatMap((line,index)=>line.includes('Hardened Hide — Weathered')?[index]:[]);
  expect(prevention).toHaveLength(1);
  expect(prevention[0]).toBeGreaterThan(declared[1].index);
  expect(prevention[0]).toBeLessThan(declared[2].index);
  const expected={hp:before.hp-beforeDamage.reduce((sum,amount)=>sum+amount,0)+1,use:3};
  for(const page of room.pages)await expect.poll(()=>fromBrowser(page)).toEqual(expected);
  if(multi){
   expect(read(await canonical(peer))).toEqual(expected);
   expect(read(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
  }
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>fromBrowser(room.pages[multi?1:0])).toEqual(expected);
  await evidence(info,room,{before,beforeDamage,expected,observed});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ137 Weathered reduces Falling Scree only for the equipped Hero and persists`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q025',party:['Aldric','Lyra'],actor:'Aldric',questState:{c3Instability:2},
  heroes:{Aldric:{hp:8},Lyra:{hp:8}},equipped:{Aldric:{Armor:'EQ137'}},encounterCard:'EN046',encounterFixedSeverity:7,
  tiles:{'0,0':{name:'Falling Scree Mountain',terrain:'Mountain',traits:['Mountain'],revealed:true}}},multi);
 const [owner,peer=owner]=room.pages;
 const read=game=>({aldric:game.hp,lyra:game.lyra.hp,use:game.armorDefense1061?.rounds?.EQ137??null,
  discarded:game.encDiscard.filter(card=>card.id==='EN046').length});
 const fromBrowser=page=>page.evaluate(source=>(0,eval)('('+source+')')(g),read.toString());
 try{
  expect(await fromBrowser(owner)).toEqual({aldric:8,lyra:8,use:null,discarded:0});
  await owner.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(owner.locator('#encName')).toHaveText('Falling Scree');
  await owner.locator('#resolveEnc').click();
  const expected={aldric:7,lyra:6,use:3,discarded:1};
  for(const page of room.pages)await expect.poll(()=>fromBrowser(page)).toEqual(expected);
  if(multi){
   expect(read(await canonical(peer))).toEqual(expected);
   expect(read(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expected);
  }
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>fromBrowser(room.pages[multi?1:0])).toEqual(expected);
  await evidence(info,room,{expected});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E013 flanking chooses the isolated lower-Armor Hero instead of the nearest Hero`,async({browser},info)=>{
 const room=await setup(browser,{heroes:{Mira:{key:'-1,0'},Lyra:{key:'2,0'}},enemies:[{id:'E013',key:'0,0'}]},multi);
 try{
  await finishRound(room);
  const attacks=await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E013'));
  expect(attacks).toHaveLength(1);expect(attacks[0]).toMatchObject({hero:'Lyra',key:'2,0'});
  for(const page of room.pages)expect(await page.evaluate(()=>({mira:runtimeHeroState('Mira').hp,lyra:g.lyra.hp}))).toMatchObject({mira:80});
  expect(await room.pages[0].evaluate(()=>g.lyra.hp)).toBeLessThan(80);
  await evidence(info,room,[{enemy:'E013',clauses:['isolated/low-Armor target preference','movement before actual Attack']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ138 Close Guard notices a Wolf Rider’s Hit and Run`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],round:3,
  heroes:{Lyra:{key:'1,0'}},tiles:{'1,0':{edges:{W:1}}},
  equipped:{Aldric:{Armor:'EQ138'}},cards:{Aldric:[],Lyra:[]},enemies:[{id:'E013',key:'1,0'}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const rider=ascEnemyWorld1074.all(g).find(({en})=>enemyId322(en)==='E013');
  return {round:g.round,lyraHealth:g.lyra.hp,aldricHealth:g.hp,key:rider?.key,uid:rider?.uid,
   guard:g.brigandineCloseGuard1061??null};
 });
 try{
  const before=await read(owner);
  expect(before).toMatchObject({round:3,key:'1,0',guard:null});
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.99});
  await finishRound(room);
  const after=await read(owner);
  expect(after).toMatchObject({round:4,key:'0,0',uid:before.uid,aldricHealth:before.aldricHealth});
  expect(after.lyraHealth).toBeLessThan(before.lyraHealth);
  expect(Object.values(after.guard.byHero.Aldric)).toEqual([{enemy:before.uid,round:3,spent:false}]);
  if(peer)expect((await canonical(peer)).brigandineCloseGuard1061).toEqual(after.guard);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(peer||owner)).toEqual(after);
  await info.attach('wolf-rider-close-guard',{contentType:'application/json',body:JSON.stringify({before,after})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Forgotten Shrine reduces an Undead Enemy's actual Attack by one`,async({browser},info)=>{
 const room=await setup(browser,{
  party:['Mira','Rowan'],heroes:{Rowan:{key:'2,0'}},
  tiles:{'0,0':{id:'L011',name:'Forgotten Shrine',terrain:'Ruins'},'2,0':{id:'L001',name:'Forest Path',terrain:'Forest'}},
  enemies:[{id:'E040',key:'0,0'},{id:'E040',key:'2,0'}],
 },multi);
 try{
  await finishRound(room);
  const attacks=await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E040'));
  expect(attacks).toHaveLength(2);
  expect(attacks).toEqual(expect.arrayContaining([
   expect.objectContaining({hero:'Mira',key:'0,0',attackValue:3}),
   expect.objectContaining({hero:'Rowan',key:'2,0',attackValue:4}),
  ]));
  const health=await room.pages[0].evaluate(()=>Object.fromEntries(['Mira','Rowan'].map(hero=>[hero,runtimeHeroState(hero).hp])));
  for(const hero of ['Mira','Rowan'])expect(health[hero]).toBeLessThan(80);
  if(multi){
   const saved=await canonical(room.pages[0]);
   for(const hero of ['Mira','Rowan'])expect(saved.heroRuntimeStates[hero].hp).toBe(health[hero]);
   await expect.poll(()=>room.pages[1].evaluate(()=>Object.fromEntries(['Mira','Rowan'].map(hero=>[hero,runtimeHeroState(hero).hp])))).toEqual(health);
  }
  await evidence(info,room,[{location:'L011',clauses:['Ancient Ward reduces Attack only for an Undead Enemy at Forgotten Shrine']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ126 native stock, prior-turn Skirmish Shot, and reload`,async({browser},info)=>{
 test.setTimeout(65000);
 const hero='Lyra',weapon='EQ126',price=35;
 const room=await setup(browser,{quest:'Q003',party:multi?[hero,'Aldric']:[hero],actor:hero,orbOwner:hero,
  turnActions:{Lyra:5},gold:100,heroes:{Aldric:{key:'3,0'}},searchCard:'SD080',
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest'],searchCount:0,searchLimit:1,revealed:true},
   '1,0':{id:'L007',name:'Abandoned Campsite',terrain:'Forest',traits:['Forest'],revealed:true}},
  enemies:[{id:'E025',key:'1,0',patch:{hp:35,max:35,move:0}}]},multi);
 const [owner,peer]=room.pages;
 const read=async()=>{
  const game=multi?await canonical(peer):await owner.evaluate(()=>serializableGameState().game);
  return {round:game.round,actions:game.lyra.actions,x:game.lyra.x,
   gold:game.gold,stock:game.equipmentDecks.Common.filter(id=>id===weapon).length,equipped:game.equipped.Lyra.Weapon,
   held:game.inventory.Lyra.filter(row=>row.id===weapon).length,hp:game.tiles['1,0'].enemies[0].hp,
   receipt:game.enemyRules1074?.receipts?.skirmishShot1061?.Lyra??null};
 };
 try{
  expect(await read()).toMatchObject({round:3,gold:100,stock:1,held:0,receipt:null,hp:35});
  await owner.locator('#search').click();await owner.waitForFunction(()=>pSearch?.card?.id==='SD080');
  await owner.locator('#resolveSearch').click();await owner.waitForFunction(()=>g.activeMerchant?.sourceCard==='SD080');
  await owner.locator('#merchantSearch3351').fill(weapon);
  await owner.locator('#merchantList .invCard').filter({hasText:weapon}).getByRole('button',{name:`Buy ${price}`,exact:true}).click();
  await expect.poll(read).toMatchObject({gold:65,stock:0,held:1});
  await owner.evaluate(()=>openInventoryScreen('inventory'));
  const inventory=owner.locator('#inventoryOverlay'),name=await owner.evaluate(id=>equipmentById(id).name,weapon);
  await inventory.locator('#inventoryList .invCard').filter({hasText:name}).getByRole('button',{name:'Equip',exact:true}).click();
  await expect.poll(read).toMatchObject({equipped:weapon});
  await inventory.getByRole('button',{name:'Close',exact:true}).click();
  const ready=await read(),attack=owner.locator('#attack'),expectedDamage=4;
  await expect(attack).toBeEnabled();
  await attack.click();
  await expect.poll(read).toMatchObject({hp:ready.hp-expectedDamage,actions:ready.actions-1,receipt:null});
  const beforeMove=await read();
  await owner.evaluate(()=>moveLyra(1,0));
  await expect.poll(read).toMatchObject({x:1,actions:beforeMove.actions-1,receipt:null});
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await owner.waitForFunction(()=>g.extraTurns33621?.active?.Lyra==='LT150');
  await expect.poll(read).toMatchObject({round:ready.round,x:1,actions:3,receipt:null});
  if(multi)await owner.evaluate(()=>{
   enemyAudit1074.skirmishPayments=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(text){
    const packet=JSON.parse(text);
    if(packet.type==='TURN_COMMAND'&&packet.data?.reason==='skirmish-shot-attack-payment')
     enemyAudit1074.skirmishPayments.push(packet.data.delta);
    return send.apply(this,arguments);
   };
  });
  await attack.click();
  await expect.poll(read).toMatchObject({hp:beforeMove.hp-expectedDamage-1,actions:2,receipt:{round:ready.round,eventId:expect.any(String)}});
  const first=await read();
  if(multi){
   expect(await owner.evaluate(()=>enemyAudit1074.skirmishPayments)).toEqual([-1]);
   const events=await owner.evaluate(()=>enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND')
    .flatMap(row=>row.message.data.enemyEvents1074||[]).filter(event=>event.attack?.isAttack));
   expect(events).toHaveLength(2);
   expect(events[0].attack.skirmishShot1061).toBeUndefined();
   expect(events[1]).toMatchObject({incoming:expectedDamage,afterDamage:expectedDamage+1,attack:{
    eventId:first.receipt.eventId,skirmishShot1061:{round:ready.round,minimum:1,withoutBonus:expectedDamage}}});
   await reload(room,0);
  }else{
   const file=await owner.evaluate(()=>buildSaveFile('Skirmish Shot spent'));
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
   await observe(owner);
   await owner.evaluate(saved=>{lobbyClose();applyLoadedSave(saved)},file);
  }
  expect(await read()).toEqual(first);
  expect(await owner.evaluate(()=>g.enemyRules1074.receipts.skirmishShot1061.Lyra)).toEqual(first.receipt);
  await attack.click();
  await expect.poll(read).toEqual({...first,hp:first.hp-expectedDamage,actions:first.actions-1});
  await info.attach('skirmish-shot-purchase-move-save',{body:JSON.stringify({ready,beforeMove,first,last:await read()},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ123 native starter Wand, Grasping Dead and reload`,async({browser},info)=>{
 test.setTimeout(60000);
 const hero='Mordren',weapon='EQ123',room=await setup(browser,{quest:'Q003',party:multi?[hero,'Aldric']:[hero],actor:hero,
  keepStartingEquipment:hero,turnActions:{[hero]:5},cards:{[hero]:['H014-017']},heroes:{Aldric:{key:'3,0'}},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest'},'1,0':{id:'L007',name:'Campsite',terrain:'Forest'}},
  enemies:[{id:'E025',key:'1,0',patch:{hp:35,max:35,move:0}}]},multi);
 const [owner,peer]=room.pages;
 const read=async()=>{
  const game=multi?await canonical(peer):await owner.evaluate(()=>serializableGameState().game);
  const body=game.heroRuntimeStates[hero],target=game.tiles['1,0'].enemies[0];
  return {equip:game.equipped[hero].Weapon,stock:game.equipmentDecks.Common.filter(id=>id===weapon).length,
   actions:body.actions,hp:target.hp,rooted:target.conditions.includes('Rooted'),round:game.round,
   spent:game.enemyRules1074?.receipts?.hexFocus1061?.[hero]??null};
 };
 try{
  const first=await read(),attack=owner.locator('#attack');
  expect(first).toMatchObject({equip:weapon,actions:5,hp:35,rooted:false,spent:null});
  expect(await owner.evaluate(()=>startingEquipmentFor('Veyra').Weapon)).toBe(weapon);
  await expect(attack).toBeEnabled();await attack.click();
  await expect.poll(read).toEqual({...first,hp:33,actions:4});
  const grasp=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Grasping Dead/});
  await grasp.click();
  await expect.poll(read).toEqual({...first,hp:33,actions:3,rooted:true});
  await attack.click();
  await expect.poll(read).toMatchObject({hp:30,actions:2,rooted:true,spent:{round:first.round,eventId:expect.any(String)}});
  const used=await read();
  if(multi){
   const events=await owner.evaluate(()=>enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND')
    .flatMap(row=>row.message.data.enemyEvents1074||[]).filter(event=>event.attack?.isAttack));
   expect(events).toHaveLength(2);
   expect(events[0]).toMatchObject({incoming:2,afterDamage:2,attack:{weaponId:weapon,damageType:'Shadow'}});
   expect(events[0].attack.hexFocus1061).toBeUndefined();
   expect(events[1]).toMatchObject({incoming:2,afterDamage:3,attack:{weaponId:weapon,damageType:'Shadow',
    eventId:used.spent.eventId,hexFocus1061:{round:first.round,minimum:1,withoutBonus:2}}});
   await reload(room,0);
  }else{
   const file=await owner.evaluate(()=>buildSaveFile('Hex Focus spent'));
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
   await observe(owner);
   await owner.evaluate(saved=>{lobbyClose();applyLoadedSave(saved)},file);
  }
  expect(await read()).toEqual(used);
  await attack.click();
  await expect.poll(read).toEqual({...used,actions:1,hp:28});
  await info.attach('hexwood-starter-and-live-rooted-target',{body:JSON.stringify({first,used,last:await read()},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Solo: Cave Entrance blocks a one-connection Ranged Attack in either direction, until True Sight',async({browser})=>{
 const room=await setup(browser,{party:['Rowan'],tiles:{'1,0':{id:'L012',name:'Cave Entrance',terrain:'Cave'}},enemies:[{id:'E001',key:'1,0'}]});
 try{
  const [page]=room.pages;
  const original=await page.evaluate(()=>{g.equipped.Rowan.Weapon='EQ126';render();return {hp:g.tiles['1,0'].enemies[0].hp,actions:heroActionCount('Rowan')}});
  await expect(page.locator('#attack')).toBeDisabled();
  await page.evaluate(()=>{const hero=runtimeHeroState('Rowan');hero.x=1;g.tiles['0,0'].enemies.push(g.tiles['1,0'].enemies.pop());render()});
  await expect(page.locator('#attack')).toBeDisabled();
  await page.evaluate(()=>{addHeroCondition('Rowan','True Sight');render()});
  await expect(page.locator('#attack')).toBeEnabled();
  await page.locator('#attack').click();
  expect(await page.evaluate(()=>heroActionCount('Rowan'))).toBe(original.actions-1);
  expect(await page.evaluate(()=>g.tiles['0,0'].enemies[0]?.hp||0)).toBeLessThan(original.hp);
 }finally{await room.close()}
});

test('Solo: Cave Entrance checks printed Ranged card targets before spending the card or Action',async({browser})=>{
 const room=await setup(browser,{party:['Rowan'],cards:{Rowan:['H005-001']},tiles:{'3,0':{id:'L012',name:'Cave Entrance',terrain:'Cave'}},enemies:[{id:'E001',key:'3,0',patch:{hp:40,max:40}}]});
 try{
  const [page]=room.pages;
  const state=()=>page.evaluate(()=>({actions:heroActionCount('Rowan'),card:runtimeHeroState('Rowan').hand.some(card=>card.id==='H005-001'),health:g.tiles['3,0'].enemies[0]?.hp}));
  const use=()=>page.locator('#runtimeHeroHand').getByRole('button',{name:/Hunter.s Shot/}).click();
  expect(await state()).toMatchObject({actions:3,card:true,health:40});
  await use();
  expect(await state()).toMatchObject({actions:3,card:true,health:40});
  await page.evaluate(()=>addHeroCondition('Rowan','True Sight'));
  await use();
  const after=await state();
  expect(after).toMatchObject({actions:2,card:false});
  expect(after.health).toBeLessThan(40);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Hunter’s Shot offers exact ranged hand Attack choices and pays only for the clicked Enemy`,async({browser})=>{
 const hero='Rowan',id='H005-001';
 const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:3,Aldric:3},cards:{[hero]:[id]},
  tiles:{'3,0':{id:'L012',name:'Cave Entrance',terrain:'Cave'}},enemies:[
   {id:'E001',key:'1,0',patch:{name:'Spare open Raider',hp:40,max:40}},
   {id:'E001',key:'2,0',patch:{name:'Chosen open Raider',hp:40,max:40}},
   {id:'E001',key:'3,0',patch:{name:'Cave Raider',hp:40,max:40}},
   {id:'E001',key:'2,0',patch:{name:'Concealed Raider',hp:40,max:40,conditions:['Hidden']}},
  ]},multi);
 const [owner,peer]=room.pages,prompts=[];
 owner.removeAllListeners('dialog');
 owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Rowan');
  return {actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
   health:Object.fromEntries(ascEnemyWorld1074.all(g).map(({en})=>[en.name,en.hp]))};
 });
 try{
  const before=await read(owner),[chosenCard]=before.hand;
  const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Hunter.s Shot/});
  const choice=owner.getByRole('dialog',{name:/Hunter.s Shot: choose an Enemy/});
  await card.click();
  await expect(choice.getByRole('button',{name:/^Spare open Raider/})).toBeVisible();
  await expect(choice.getByRole('button',{name:/^Chosen open Raider/})).toBeVisible();
  await expect(choice.getByRole('button',{name:/Cave Raider|Concealed Raider/})).toHaveCount(0);
  if(peer)await expect(peer.getByRole('dialog',{name:/Hunter.s Shot: choose an Enemy/})).toHaveCount(0);
  await choice.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await card.click();
  await choice.getByRole('button',{name:/^Chosen open Raider/}).click();
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({actions:2,hand:[],discard:[chosenCard]});
  const after=await read(owner),{'Chosen open Raider':selected,...other}=after.health;
  expect(selected).toBeLessThan(before.health['Chosen open Raider']);
  for(const [name,hp] of Object.entries(other))expect(hp).toBe(before.health[name]);
  expect(prompts).toEqual([]);
  if(peer)await expect.poll(()=>read(peer)).toEqual(after);
  await reload(room);
  for(const page of room.pages)expect(await read(page)).toEqual(after);
 }finally{await room.close()}
});

test('Two clients: Cave Entrance grants Echoing Sounds to only the first revealed Enemy through its Round',async({browser},info)=>{
 test.setTimeout(120000);
 const room=await setup(browser,{
  party:['Mira','Rowan'],heroes:{Rowan:{key:'2,0'}},encounterCard:'EN001',
  tiles:{'0,0':{id:'L012',name:'Cave Entrance',terrain:'Cave'}},
 },true);
 try{
  const [actor,peer]=room.pages;
  await actor.evaluate(()=>startEncounter('Search Card',{x:0,y:0,hero:'Mira',fixedSeverity:3}));
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN001'&&pEnc.severity===3);
  await actor.locator('#resolveEnc').click();
  for(const page of room.pages)await page.waitForFunction(()=>g.tiles['0,0'].enemies.length===2&&g.tiles['0,0'].enemies.every(enemy=>enemy.roomEnemyId3301));
  const revealed=await canonical(actor),[first,second]=revealed.tiles['0,0'].enemies;
  expect(revealed.enemyRules1074.caveEcho1061).toEqual({uid:first.enemyUid1074||first.roomEnemyId3301,round:3});
  const attacks=round=>actor.evaluate(round=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E001'&&attack.round===round),round);
  await finishRound(room);
  expect(await attacks(3)).toEqual(expect.arrayContaining([
   expect.objectContaining({uid:first.roomEnemyId3301,hero:'Mira',attackValue:3}),
   expect.objectContaining({uid:second.roomEnemyId3301,hero:'Mira',attackValue:2}),
  ]));
  expect(await attacks(3)).toHaveLength(2);
  await finishRound(room);
  expect(await attacks(4)).toEqual(expect.arrayContaining([
   expect.objectContaining({uid:first.roomEnemyId3301,hero:'Mira',attackValue:2}),
   expect.objectContaining({uid:second.roomEnemyId3301,hero:'Mira',attackValue:2}),
  ]));
  expect(await attacks(4)).toHaveLength(2);
  const finished=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  const health=finished.heroRuntimeStates.Mira.hp;
  expect(health).toBeLessThan(80);
  expect(finished.enemyRules1074.caveEcho1061).toEqual(revealed.enemyRules1074.caveEcho1061);
  await expect.poll(()=>peer.evaluate(()=>runtimeHeroState('Mira').hp)).toBe(health);
  await evidence(info,room,[{location:'L012',clauses:['Echoing Sounds adds +1 Attack to the first Enemy revealed there until Round end','the second Enemy receives no Echoing Sounds bonus']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E019 creates an attackable 5 HP Totem, heals allies, and loses that healing after its destruction`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],heroes:{Lyra:{hp:70}},enemies:[{id:'E019'},{id:'E001',patch:{hp:2,conditions:['Rooted','Stunned']}}]},multi);
 try{
  await finishRound(room);
  const totems=page=>page.evaluate(()=>g.enemyRules1074.pieces.filter(piece=>piece.kind==='TribalTotem').map(({id,key,hp,armor})=>({id,key,hp,armor})));
  for(const page of room.pages)expect(await totems(page)).toEqual([{id:expect.any(String),key:'0,0',hp:5,armor:0}]);
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001').hp)).toBe(3);
  const actor=await claim(room,'Lyra'),piece=(await totems(actor))[0],before=await actor.evaluate(()=>({xp:structuredClone(g.xp),gold:g.gold}));
  const attackPiece=actor.locator('[data-enemy-action1074="attackPiece"]').filter({hasText:'Totem'});
  await expect(attackPiece).toHaveCount(1);await attackPiece.click();
  for(const page of room.pages){await expect.poll(async()=> (await totems(page))[0]?.hp).toBeLessThan(5);expect((await totems(page))[0].id).toBe(piece.id);expect(await page.evaluate(()=>heroActionCount('Lyra'))).toBe(2)}
  await attackPiece.click();
  for(const page of room.pages){await expect.poll(()=>totems(page)).toEqual([]);expect(await page.evaluate(()=>heroActionCount('Lyra'))).toBe(1);expect(await page.evaluate(()=>({xp:structuredClone(g.xp),gold:g.gold}))).toEqual(before)}
  await reload(room,room.multi?1:0);await finishRound(room);
  for(const page of room.pages){expect(await totems(page)).toEqual([]);expect(await page.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001').hp)).toBe(3)}
  await evidence(info,room,[{enemy:'E019',clauses:['Totem of the Tribe creates one stationary 5 Health / 0 Armor hostile piece','existing Totem heals Goblins 1 at World Phase start','actual attack-piece UI spends Actions and removes destroyed piece','destroyed Totem does not return or heal after save/rejoin']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ058 ${multi?'Room':'Solo'} native attacks the real E019 Totem only with a ready Ballista`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{party:['Lyra','Mira'],heroes:{Lyra:{hp:70}},equipped:{Lyra:{Weapon:'EQ058'}},enemies:[{id:'E019'}]},multi);
 const [owner]=room.pages,object=owner.locator('[data-enemy-action1074="attackPiece"]').filter({hasText:'Totem'});
 const read=page=>page.evaluate(()=>{
  const source=ascEnemyWorld1074.all(g).find(row=>ascEnemyWorld1074.enemyId(row.en)==='E019');
  const totem=ascEnemyWorld1074.state(g).pieces.find(piece=>piece.kind==='TribalTotem');
  return {round:g.round,actions:heroActionCount('Lyra'),hp:source?.en.hp,copy:ascEnemyHeroAttack1074.arcaneBallistaCopy(g,'Lyra'),
   spent:g.arcaneBallistaExhausted1061??null,totem:totem?{id:totem.id,key:totem.key,hp:totem.hp,armor:totem.armor}:null,
   xp:g.xp,gold:g.gold};
 });
 try{
  await finishRound(room);
  await claim(room,'Lyra');
  const before=await read(owner);
  expect(before).toMatchObject({actions:3,hp:18,copy:'EQ058',spent:null,totem:{id:expect.any(String),key:'0,0',hp:5,armor:0}});
  await expect(object).toBeVisible();
  await owner.locator('#attack').click();
  await expect.poll(()=>read(owner)).toMatchObject({actions:2,hp:expect.any(Number),spent:{EQ058:true},totem:before.totem});
  const afterBasic=await read(owner);
  expect(afterBasic.hp).toBeLessThan(before.hp);
  await object.click();
  await expect(owner.locator('#log')).toContainText('Arcane Ballista is Exhausted');
  expect(await read(owner)).toEqual(afterBasic);
  await reload(room);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(afterBasic);
  await expect(object).toBeVisible();
  await object.click();
  await expect(owner.locator('#log')).toContainText('Arcane Ballista is Exhausted');
  expect(await read(owner)).toEqual(afterBasic);

  await finishRound(room);
  await claim(room,'Lyra');
  const ready=await read(owner);
  expect(ready).toMatchObject({actions:3,copy:'EQ058',spent:null,totem:before.totem});
  await object.click();
  const paid={...ready,actions:2,spent:{EQ058:true},totem:null};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  await expect(object).toHaveCount(0);
  await expect(owner.locator('#attack')).toBeDisabled();
  if(multi){
   const saved=await canonical(owner);
   expect(saved.arcaneBallistaExhausted1061).toEqual({EQ058:true});
   expect(saved.enemyRules1074.pieces.some(piece=>piece.id===before.totem.id)).toBe(false);
  }
  await reload(room);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  await info.attach('paid-tribal-totem-ballista',{body:JSON.stringify({before,afterBasic,ready,paid}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E032 crossing 14 Health activates immediately once, then twice per phase, with one recurring summon per round`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],tiles:{'0,0':{id:'L021',name:'Goblin Throne Room'}},enemies:[{id:'E032',patch:{hp:15,armor:0}}]},multi);
 try{
  const actor=room.pages[0],count=()=>actor.evaluate(()=>enemyAudit1074.activations.filter(item=>item.enemy==='E032').length);
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{if(dialog.type()!=='prompt')return dialog.dismiss();const line=dialog.message().split('\n').find(line=>line.includes('Goblin King')),index=line?.match(/^\s*(\d+)[.)]/)?.[1]||'1';return dialog.accept(index)});
  if(multi)await actor.evaluate(()=>{enemyAudit1074.pauseKing=true});
  await actor.locator('#attack').click();
  await expect.poll(count).toBe(1);
  if(multi){
   await actor.waitForFunction(()=>enemyAudit1074.kingGate?.paused);
   // The worker intentionally suppresses ordinary client sends. Raw read-only
   // requests model replies already in flight when the job obtained its lock.
   const staged=await actor.evaluate(state),at=await actor.evaluate(()=>{const at=enemyAudit1074.packets.length;for(const type of ['REQUEST_STATE','REQUEST_HERO_STATE','REQUEST_COMBAT_STATE'])mpSocket.send(JSON.stringify({type,room:mpRoom,from:mpRole,data:{}}));return at});
   await actor.waitForFunction(at=>['ROOM_STATE','HERO_STATE','COMBAT_STATE'].every(type=>enemyAudit1074.packets.slice(at).some(message=>message.type===type)),at);
   expect(await actor.evaluate(state)).toEqual(staged);
   await actor.evaluate(()=>enemyAudit1074.kingGate.release());
   await actor.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_ACTIVATION_ACK1074'),null,{timeout:10000});
  }
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>{const enemy=g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E032');return {hp:enemy.hp,lastStand:enemy.enemyState1074.lastStand}})).toEqual({hp:11,lastStand:true});
  if(multi){
   const committed=await actor.evaluate(state),at=await actor.evaluate(()=>{const message=enemyAudit1074.sent.find(m=>m.type==='ENEMY_ACTIVATION_RESULT1074');if(!message)throw Error('Missing actual immediate activation result');const at=enemyAudit1074.packets.length;mpSend(message.type,message.data);return at});
   await actor.waitForFunction(at=>enemyAudit1074.packets.slice(at).some(m=>m.type==='ENEMY_ACTIVATION_ACK1074'&&m.data?.duplicate),at);
   await canonical(actor);expect(await actor.evaluate(state)).toEqual(committed);expect(await count()).toBe(1);
  }
  // Crushing Command may move the attacking Hero. Return through the actual
  // Move consumer before the next Attack, preserving the earned Last Stand.
  if(await actor.evaluate(()=>g.lyra.x!==0||g.lyra.y!==0))await actor.evaluate(()=>moveLyra(0,0));
  await actor.locator('#attack').click();
  await expect.poll(()=>actor.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E032').hp)).toBe(7);
  expect(await count()).toBe(1);
  const goblins=page=>page.evaluate(()=>Object.values(g.tiles).flatMap(tile=>tile.enemies).filter(enemy=>['E001','E002'].includes(enemyId322(enemy))).length);
  for(const page of room.pages)expect(await goblins(page)).toBe(1);
  await finishRound(room);
  expect(await count()).toBe(3);
  for(const page of room.pages){expect(await goblins(page)).toBe(1);expect(await page.evaluate(()=>Object.entries(g.tiles).find(([,tile])=>tile.enemies.some(enemy=>enemyId322(enemy)==='E032'))[0])).toBe('0,0')}
  await finishRound(room);
  expect(await count()).toBe(5);
  for(const page of room.pages)expect(await goblins(page)).toBe(2);
  await evidence(info,room,[{enemy:'E032',clauses:['crossing 14 Health triggers one immediate real activation','further Hero damage does not retrigger threshold','Last Stand grants two later activations per phase','King stays in Throne Room','Call the Horde triggers once per round across multiple activations and recurs next round',...(multi?['concurrent real room/Hero/Enemy read replies cannot replace an in-progress immediate activation','replayed completed immediate-activation result is acknowledged without repeated damage or summons']:[])]}]);
 }finally{await room.close()}
});

for (const scenario of [
 { card: 'H002-009', name: 'Feint exposes after zero damage', prevented: true, choice: '2', stage: 'feint' },
 { card: 'H002-009', name: 'Feint draws two and discards the chosen card', prevented: true, choice: '1', stage: 'feint', draw: true },
 { card: 'H002-009', name: 'Feint cancellation preserves its Action and card zones', prevented: true, choice: '1', stage: 'feint', draw: true, cancelDiscard: true },
 { card: 'H002-009', name: 'Feint is unavailable after damage', prevented: false, choice: '2' },
 { card: 'H002-010', name: 'Uncanny Reflexes declares Stealth before damage', prevented: false, choice: '1', stage: 'declare', stealth: true },
 { card: 'H002-010', name: 'Uncanny Reflexes counters after damage', prevented: false, choice: '2', stage: 'declare', counter: true },
 { card: 'H002-010', name: 'Uncanny Reflexes counters with LT147 Dragonfire Ember', prevented: false, choice: '2', stage: 'declare', counter: true, ember: true },
 { card: 'H002-010', name: 'Uncanny Reflexes owner chooses EQ073 Hex after actual positive damage', prevented: false, choice: '2', stage: 'declare', counter: true, wandCurse: true },
 { card: 'H002-010', name: 'Uncanny Reflexes settles EQ073 Hex and LT147 Dragonfire Ember from the same counterattack', prevented: false, choice: '2', stage: 'declare', counter: true, wandCurse: true, ember: true },
]) test(`${scenario.card} ${scenario.name} in an immediate Last Stand activation`, async ({ browser }, info) => {
 test.setTimeout(90000);
 // Crushing Command moves Lyra one link before the follow-up checks its range.
 const weapon = scenario.wandCurse ? 'EQ073' : scenario.counter ? 'EQ069' : null;
 const room = await setup(browser, {
  party: ['Aldric', 'Lyra'], turnActions: { Aldric: 3, Lyra: 1 }, emberOwner: scenario.ember ? 'Lyra' : null,
  tiles: { '0,0': { id: 'L021', name: 'Goblin Throne Room' } },
  heroes: { Aldric: { key: '1,0' }, Lyra: { conditions: scenario.prevented ? ['Protected'] : [] } },
  equipped: { Aldric: { Weapon: 'EQ045' }, Lyra: { Weapon: weapon, Armor: 'EQ086', Shield: 'EQ078' } },
  cards: { Lyra: [scenario.card, ...(scenario.draw ? ['H002-001'] : [])] },
  deckCards: scenario.draw ? { Lyra: ['H002-002', 'H002-003', 'H002-004'] } : {},
  enemies: [{ id: 'E032', patch: { hp: 15, armor: 0, attack: 0, range: 0 } }],
 }, true);
 const [worker, owner] = room.pages;
 try {
  const workerPrompts = [], ownerPrompts = [];
  for (const [page, prompts, choice] of [[worker, workerPrompts, '1'], [owner, ownerPrompts, scenario.choice]]) {
   page.removeAllListeners('dialog');
   page.on('dialog', dialog => {
    prompts.push(dialog.message());
    if (dialog.type() !== 'prompt') return dialog.dismiss();
    return dialog.accept(choice);
   });
  }
  await worker.evaluate(() => {
   enemyAudit1074.lyraAtDamage = [];
   enemyAudit1074.lyraCounters = [];
   enemyAudit1074.lyraCounterRange = [];
   const followUp = window.lyraUncannyAfter1061;
   window.lyraUncannyAfter1061 = function (enemy, reaction) {
    if (reaction?.counter) {
     const location = findE(enemy);
     const { x, y } = g.lyra;
     enemyAudit1074.lyraCounterRange.push({ heroKey: key(x, y), enemyKey: location && key(location.x, location.y),
      distance: location && distance(x, y, location.x, location.y), weapon: g.equipped.Lyra.Weapon,
      range: equipmentRange('Lyra'), eligible: enemiesInWeaponRange('Lyra').some(target => target.en === enemy) });
    }
    return followUp.apply(this, arguments);
   };
   const damage = window.damageHero, attack = window.lyraAttackEnemy;
   window.damageHero = function (target) {
    if (target?.id !== 'Lyra') return damage.apply(this, arguments);
    const before = g.lyra.hp, stealth = g.lyra.stealth;
    const result = damage.apply(this, arguments);
    enemyAudit1074.lyraAtDamage.push({ before, after: g.lyra.hp, stealth });
    return result;
   };
   window.lyraAttackEnemy = function (enemy, label) {
    if (label !== 'Uncanny Reflexes counterattack') return attack.apply(this, arguments);
    const enemyId = enemy.roomEnemyId3301, hp = g.lyra.hp, before = enemy.hp;
    const result = attack.apply(this, arguments);
    enemyAudit1074.lyraCounters.push({ enemyId, hp, before, after: enemy.hp });
    return result;
   };
   const receive = mpHandleMessage;
   mpHandleMessage = function (message) {
    const original = enemyAudit1074.sent.find(sent => sent.data.lyraStage === 'settle-counter');
    if (message.type === 'ENEMY_CHOICE_RESULT1074' && original && message.data.id === original.data.id) {
     const { data } = original;
     enemyAudit1074.uncannyReplays = { duplicate: crypto.randomUUID(), altered: crypto.randomUUID() };
     mpSend(original.type, { ...data, id: enemyAudit1074.uncannyReplays.duplicate });
     mpSend(original.type, { ...data, id: enemyAudit1074.uncannyReplays.altered, strike: { ...data.strike, incoming: data.strike.incoming + 1 } });
    }
    return receive.apply(this, arguments);
   };
  });
  const read = () => {
   const king = g.tiles['0,0'].enemies.find(enemy => enemyId322(enemy) === 'E032');
   return { enemyId: king?.roomEnemyId3301, enemyUid: king?.enemyUid1074 || king?.roomEnemyId3301, enemyHp: king?.hp, enemyConditions: king?.conditions,
    hp: g.lyra.hp, actions: g.lyra.actions, stealth: g.lyra.stealth,
    hand: g.lyraHand.map(card => card.uid), deck: g.lyraDeck.map(card => card.uid),
    discard: g.lyraDiscard.map(card => card.uid), round: g.round, phase: g.phase,
    curse: ascEnemyWorld1074.state(g).effects.find(effect => effect.sourceId === 'EQ073'),
    curseRound: ascEnemyWorld1074.state(g).receipts.wandCurseHex1061?.Lyra,
    ember: g.dragonfireEmber1061?.Lyra, emberCopies: g.inventory.Lyra.find(row=>row.id==='LT147')?.qty||0 };
  };
  const before = await worker.evaluate(read);
  expect(before).toMatchObject({ enemyHp: 15, hp: 80, actions: 1, discard: [], round: 3 });
  expect(before.hand).toHaveLength(scenario.draw ? 2 : 1);
  if (scenario.draw) expect(before.deck).toHaveLength(3);
  let priorLyraOffers;
  await worker.locator('#attack').click();
  if(scenario.stage==='feint'){
   const feint=owner.getByRole('dialog',{name:'Feint',exact:true});
   await expect(worker.getByRole('dialog',{name:'Feint',exact:true})).toHaveCount(0);
   await feint.getByRole('button',{name:scenario.draw?'Draw 2 cards, then discard 1':'The attacking Enemy gains Exposed',exact:true}).click();
   if(scenario.draw){
    await expect(feint).toContainText('Choose one card to discard.');
    expect(await worker.evaluate(read)).toMatchObject({actions:before.actions,hand:before.hand,deck:before.deck,discard:before.discard});
    if(scenario.cancelDiscard)await feint.getByRole('button',{name:'Cancel Feint',exact:true}).click();
    else{
     const drawn=await owner.evaluate(uid=>enemyAudit1074.packets.filter(message=>
      message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.lyraStage==='feint-discard').at(-1)?.data.hand.find(card=>card.uid===uid),before.deck[1]);
     expect(drawn?.uid).toBe(before.deck[1]);
     const discard=feint.getByRole('button',{name:drawn.name,exact:true})
      .filter({has:owner.getByText(drawn.id,{exact:true})});
     await expect(discard).toHaveAccessibleDescription(drawn.id);
     await discard.click();
    }
   }
  }
  if(scenario.stage==='declare'){
   const chooser=uncannyReflexesPicker(owner);
   await expect(chooser).toContainText('declares an Attack against Lyra');
   await expect(uncannyReflexesPicker(worker)).toHaveCount(0);
   expect(await worker.evaluate(read)).toMatchObject({actions:before.actions,hp:before.hp,hand:before.hand,deck:before.deck,discard:before.discard});
   await answerUncannyReflexes(owner,scenario.stealth?'stealth':'counter');
  }
  if(scenario.wandCurse){
   const chooser=owner.locator('#reactionOverlay');
   await expect(chooser.getByText(/Wand of Curses/)).toBeVisible();
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   const curseOffer=await owner.evaluate(()=>enemyAudit1074.packets.find(message=>
    message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.ability==='EQ073.Hex').data);
   expect(curseOffer).toMatchObject({hero:'Lyra',responderRole:'Lyra',resolverRole:'Aldric'});
   await worker.evaluate(id=>mpSend('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'attack'}),curseOffer.id);
   await worker.waitForFunction(id=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_CHOICE_REJECTED1074'&&message.data.id===id),curseOffer.id);
   priorLyraOffers=await owner.evaluate(()=>enemyAudit1074.packets.filter(message=>
    message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.lyraStage).map(message=>message.data));
   await reload(room,1);
   await owner.waitForFunction(id=>enemyAudit1074.packets.some(message=>
    message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===id),curseOffer.id);
   await chooser.getByRole('button',{name:'−2 armor',exact:true}).click({timeout:10000});
  }
  await worker.waitForFunction(() => enemyAudit1074.packets.some(message =>
   message.type === 'ENEMY_ACTIVATION_ACK1074' && !message.data?.duplicate), null, { timeout: 15000 });
  const { lyraCounters, lyraCounterRange, lyraAtDamage, jobEnemyHP } = await worker.evaluate(enemyId => {
   const job = enemyAudit1074.packets.find(message => message.type === 'ENEMY_ACTIVATION_RESOLVE1074');
   const king = job?.data.state.game.tiles['0,0'].enemies.find(enemy => enemy.roomEnemyId3301 === enemyId);
   return { lyraCounters: enemyAudit1074.lyraCounters, lyraCounterRange: enemyAudit1074.lyraCounterRange, lyraAtDamage: enemyAudit1074.lyraAtDamage, jobEnemyHP: king?.hp };
  }, before.enemyId);
  expect(jobEnemyHP).toBeGreaterThan(0);
  expect(jobEnemyHP).toBeLessThanOrEqual(14);
  const hp = scenario.prevented ? before.hp : lyraAtDamage[0]?.after;
  if (!scenario.prevented) {
   expect(lyraAtDamage).toEqual([{ before: before.hp, after: hp, stealth: Boolean(scenario.stealth) }]);
   expect(hp).toBeLessThan(before.hp);
  }
  const spent = Boolean(scenario.stage && !scenario.cancelDiscard);
  const drew = spent && scenario.draw;
  const expected = { enemyId: before.enemyId, hp, actions: spent ? 0 : 1, stealth: Boolean(scenario.stealth),
   hand: drew ? [before.hand[1], before.deck[0]] : spent ? [] : before.hand,
   deck: drew ? before.deck.slice(2) : before.deck,
   discard: drew ? [before.deck[1], before.hand[0]] : spent ? before.hand : [],
   round: 3, phase: 'Hero Phase' };
  for (const page of room.pages) await expect.poll(() => page.evaluate(read)).toMatchObject(expected);
  const committed = await worker.evaluate(read);
  expect(await owner.evaluate(read)).toEqual(committed);
  const offers = await Promise.all(room.pages.map(page => page.evaluate(() => enemyAudit1074.packets
   .filter(message => message.type === 'ENEMY_CHOICE_OFFER1074' && message.data?.lyraStage).map(message => message.data))));
  expect(offers[0]).toEqual([]);
  if(priorLyraOffers)offers[1]=priorLyraOffers;
  const stages = scenario.draw ? ['feint', 'feint-discard'] : scenario.stage ? [scenario.stage] : [];
  expect(offers[1]).toEqual(stages.map(stage => expect.objectContaining({
   hero: 'Lyra', responderRole: 'Lyra', resolverRole: 'Aldric', lyraStage: stage, jobToken: expect.any(String),
  })));
  expect(ownerPrompts).toEqual([]);
  expect(workerPrompts.every(prompt => !/Feint|Uncanny Reflexes/.test(prompt))).toBe(true);
  expect(committed.enemyConditions?.includes('Exposed') || false).toBe(scenario.prevented && !scenario.draw);
  if (scenario.counter) {
   await info.attach('last-stand-counter-range', { body: JSON.stringify({ lyraCounterRange, lyraAtDamage, lyraCounters, jobEnemyHP, committed }), contentType: 'application/json' });
   expect(lyraCounterRange).toEqual([expect.objectContaining({ enemyKey: '0,0', distance: 1, weapon, range: 1, eligible: true })]);
   const afterBasic=committed.enemyHp+Number(!!scenario.ember);
   expect(lyraCounters).toEqual([{ enemyId: before.enemyId, hp: expected.hp, before: jobEnemyHP, after: afterBasic }]);
   expect(committed.enemyHp).toBeLessThan(jobEnemyHP);
   const proof=await worker.evaluate(() => {
    const request=enemyAudit1074.sent.find(message=>message.data.lyraStage==='settle-counter')?.data;
    const receive=(type,id)=>enemyAudit1074.packets.find(message=>message.type===type&&message.data.id===id)?.data;
    const replays=enemyAudit1074.uncannyReplays||{};
    return {request,accepted:receive('ENEMY_CHOICE_RESULT1074',request?.id),
     duplicate:receive('ENEMY_CHOICE_RESULT1074',replays.duplicate),altered:receive('ENEMY_CHOICE_REJECTED1074',replays.altered)};
   });
   expect(proof.request).toMatchObject({priorId:offers[1][0].id, sourceUid:before.enemyId, cardUid:before.hand[0],
    strike:{payment:{cardUid:before.hand[0],before:1,after:0,attackOnly:0,discarded:true},heroHp:expected.hp}});
   expect(proof.accepted?.strike).toEqual({hero:'Lyra',cardUid:before.hand[0],eventId:proof.request.strike.attack.eventId,
    sourceEnemyId:before.enemyId,targetId:before.enemyId,beforeHp:jobEnemyHP,afterHp:afterBasic,
    damage:jobEnemyHP-afterBasic});
   if(scenario.ember){
    expect(committed.emberCopies).toBe(1);
    expect(proof.accepted.dragonfire).toMatchObject({hero:'Lyra',targetId:before.enemyId,baseHp:afterBasic,
     afterHp:committed.enemyHp,damage:1,receipt:{round:3,eventId:proof.accepted.strike.eventId}});
    expect(proof.duplicate.dragonfire).toEqual(proof.accepted.dragonfire);
    expect(committed.ember).toEqual(proof.accepted.dragonfire.receipt);
   }else expect(proof.accepted.dragonfire).toBeUndefined();
   expect(proof.duplicate?.strike).toEqual(proof.accepted.strike);
   if(scenario.wandCurse){
    expect(proof.accepted.wandCurseHex1061).toMatchObject({hero:'Lyra',round:3,targetId:before.enemyId,stat:'armor'});
    expect(proof.duplicate.wandCurseHex1061).toEqual(proof.accepted.wandCurseHex1061);
    expect(committed.curse).toMatchObject({sourceId:'EQ073',sourceHero:'Lyra',targetUid:before.enemyUid,stat:'armor',amount:-2,endActivation:2});
    expect(committed.curseRound).toBe(3);
   }
   expect(proof.altered?.reason).toMatch(/already settled/);
  } else {
   expect(await worker.evaluate(() => enemyAudit1074.sent.filter(message=>message.data.lyraStage==='settle-counter'))).toEqual([]);
   expect(lyraCounters).toEqual([]);
   expect(committed.enemyHp).toBe(jobEnemyHP);
  }
  const activation = await worker.evaluate(() => enemyAudit1074.sent.find(message => message.type === 'ENEMY_ACTIVATION_RESULT1074'));
  expect(activation?.data.token).toEqual(expect.any(String));
  for (const offer of offers[1]) expect(offer.jobToken).toBe(activation.data.token);
  await worker.evaluate(message => mpSend(message.type, message.data), activation);
  await worker.waitForFunction(() => enemyAudit1074.packets.some(message =>
   message.type === 'ENEMY_ACTIVATION_ACK1074' && message.data?.duplicate));
  for (const page of room.pages) expect(await page.evaluate(read)).toEqual(committed);
  const ordinary = await worker.evaluate(enemyId => {
   const commands = enemyAudit1074.commands.map(entry => entry.message);
   return {
    lyra: commands.filter(command => command.type === 'HERO_COMMAND').flatMap(command => command.data.changes)
     .filter(change => change.hero === 'Lyra' && (change.hpDelta || change.to)),
    king: commands.filter(command => command.type === 'COMBAT_COMMAND').flatMap(command => command.data.changes)
     .filter(change => change.enemyId === enemyId && change.hpDelta),
   };
  }, before.enemyId);
  expect(ordinary).toEqual({ lyra: [], king: [{ enemyId: before.enemyId, hpDelta: jobEnemyHP - before.enemyHp }] });
 } finally { await room.close(); }
});

for (const scenario of [
 { label: 'reapplies the exact Staggered it consumed two real connections away', status: 'Staggered', distance: 2, accepted: true, offered: true },
 { label: 'does not cross a fractured connection', status: 'Staggered', distance: 2, fractured: true },
 { label: 'does not cross three connections', status: 'Staggered', distance: 3 },
 { label: 'reapplies the exact Knocked Down the Enemy removed when standing', status: 'Knocked Down', distance: 1, accepted: true, offered: true },
 { label: 'offers the exact removed status only to its connected owner', status: 'Staggered', distance: 2, accepted: true, offered: true, multi: true },
 { label: 'preserves the room Action and physical card after the owner declines', status: 'Staggered', distance: 2, offered: true, multi: true },
]) test(`H013-017 Malefic Echo ${scenario.label}`, async ({ browser }) => {
 test.setTimeout(90000);
 const room = await setup(browser, {
  party: ['Lyra', 'Veyra'], actor: scenario.multi ? 'Veyra' : 'Lyra', turnActions: { Lyra: 3, Veyra: 1 },
  heroes: { Veyra: { key: scenario.distance + ',0' } },
  tiles: scenario.fractured ? { '1,0': { edges: { W: true, E: { fractured: true } } } } : {},
  cards: { Veyra: ['H013-017'] },
  enemies: [{ id: 'E001', patch: { conditions: [scenario.status, 'Marked'], hp: 20, attack: 0, move: 0 } }],
 }, Boolean(scenario.multi));
 const worker = room.pages[0], owner = room.pages[scenario.multi ? 1 : 0];
 try {
  const offered=[];
  await worker.evaluate(status => {
   enemyAudit1074.echoEnds = [];
   const end = ascStatus33627.enemyEnd;
   ascStatus33627.enemyEnd = function (enemy) {
    const veyra = ascStatusRules33627.body(g, 'Veyra');
    const before = ascStatusRules33627.has(enemy, status);
    const marker = structuredClone(enemy.statusDurations33628?.[status] || null);
    const token = enemy.statusEnemyToken33627;
    const result = end.apply(this, arguments);
    enemyAudit1074.echoEnds.push({ status, token, before, marker, after: ascStatusRules33627.has(enemy, status),
     actions: veyra.actions, hand: veyra.hand.map(card => card.uid), discard: veyra.discard.map(card => card.uid) });
    return result;
   };
  }, scenario.status);
  const before = await worker.evaluate(() => ({
   actions: heroActionCount('Veyra'), uid: runtimeHeroState('Veyra').hand.find(card => card.id === 'H013-017').uid,
  }));
  const phase=scenario.multi?finishRound(room):worker.evaluate(async()=>{
   g.phase='World Phase';
   await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
  });
  if(scenario.offered){
   const reaction=owner.getByRole('dialog',{name:'Malefic Echo',exact:true});
   await expect(reaction).toContainText(`removed ${scenario.status}`);
   if(scenario.multi)await expect(worker.getByRole('dialog',{name:'Malefic Echo',exact:true})).toHaveCount(0);
   offered.push(await reaction.innerText());
   const reapply=scenario.multi?`Reapply ${scenario.status}`:`Reapply ${scenario.status} (1 Action)`;
   await reaction.getByRole('button',{name:scenario.accepted?reapply:'Decline Reaction',exact:true}).click();
  }
  await phase;
  for(const page of room.pages)await expect(page.getByRole('dialog',{name:'Malefic Echo',exact:true})).toHaveCount(0);
  const ends = await worker.evaluate(() => enemyAudit1074.echoEnds);
  expect(ends).toHaveLength(1);
  expect(ends[0]).toMatchObject({
   status: scenario.status, token: expect.any(String), before: Boolean(scenario.accepted), after: false,
   actions: before.actions - Number(Boolean(scenario.accepted)),
   hand: scenario.accepted ? [] : [before.uid], discard: scenario.accepted ? [before.uid] : [],
  });
  if (scenario.accepted) {
   expect(JSON.stringify(ends[0].marker)).toContain('H013-017');
   expect(JSON.stringify(ends[0].marker)).toContain(ends[0].token);
  }
  expect(offered).toHaveLength(scenario.offered?1:0);
  for (const page of room.pages) {
   expect(await page.evaluate(({ status, uid }) => ({
    exactRemoved: !ascStatusRules33627.has(g.tiles['0,0'].enemies[0], status),
    unrelated: ascStatusRules33627.has(g.tiles['0,0'].enemies[0], 'Marked'),
    discarded: runtimeHeroState('Veyra').discard.filter(card => card.uid === uid).length,
   }), { status: scenario.status, uid: before.uid })).toEqual({ exactRemoved: true, unrelated: true, discarded: scenario.accepted ? 1 : 0 });
  }
  if (scenario.multi) {
   const result = await worker.evaluate(() => enemyAudit1074.sent.find(message => message.type === 'ROUND_RESOLVE_RESULT'));
   expect(result?.data.token).toEqual(expect.any(String));
   await worker.evaluate(message => mpSend(message.type, message.data), result);
   await worker.waitForFunction(() => enemyAudit1074.packets.some(message =>
    message.type === 'ROUND_RESOLVE_REJECTED' && message.data?.reason === 'Resolution token is no longer valid.'));
   for (const page of room.pages) expect(await page.evaluate(uid => runtimeHeroState('Veyra').discard
    .filter(card => card.uid === uid).length, before.uid)).toBe(scenario.accepted ? 1 : 0);
  }
 } finally { await room.close(); }
});

test('H013-017 Malefic Echo does not trigger when a Hero Attack consumes Exposed', async ({ browser }) => {
 const room = await setup(browser, { party: ['Veyra', 'Lyra'], actor: 'Veyra',
  cards: { Veyra: ['H013-017'] }, enemies: [{ id: 'E001', patch: { hp: 20, armor: 0, conditions: ['Exposed'] } }],
 });
 const [page] = room.pages;
 try {
  const prompts = [];
  page.removeAllListeners('dialog');
  page.on('dialog', dialog => { prompts.push(dialog.message()); return dialog.accept('1'); });
  const read = () => {
   const hero = runtimeHeroState('Veyra'), enemy = g.tiles['0,0'].enemies[0];
   return { actions: hero.actions, hand: hero.hand.map(card => card.uid), discard: hero.discard.map(card => card.uid),
    exposed: ascStatusRules33627.has(enemy, 'Exposed'), hp: enemy.hp };
  };
  const before = await page.evaluate(read);
  expect(before).toMatchObject({ exposed: true, hand: [expect.any(String)], discard: [] });
  await page.locator('#attack').click();
  const after = await page.evaluate(read);
  expect(after).toMatchObject({ actions: before.actions - 1, hand: before.hand, discard: [], exposed: false });
  expect(after.hp).toBeLessThan(before.hp);
  expect(prompts.some(prompt => /Reapply it|Malefic Echo/i.test(prompt))).toBe(false);
 } finally { await room.close(); }
});

function chainFixture(prior,core=false){return {quest:'Q030',party:['Lyra','Mira'],partyQuestItems:core?['LT168']:[],tiles:{'0,0':{id:'L109',name:'Chain Relay Chamber'}},q030History:{destroyed:Array.from({length:prior},(_,i)=>'L109#'+i),swings:Object.fromEntries(Array.from({length:prior},(_,i)=>[i+1,{status:'resolved'}])),coreUsed:false,historyOrigin:'explicit-fixture-history'},questState:{c34Quest:{id:'Q030',resolved:false,counters:{},flags:{},objectives:Object.fromEntries([0,1,2].map(i=>['L109#'+i,{loc:'L109',hp:i<prior?0:1,max:2}]))}},enemies:[{id:'E060',patch:{hp:15,armor:0}}]}}
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E060 Health floor follows actual Chain Lock interaction and remains released after save/rejoin`,async({browser},info)=>{
 const room=await setup(browser,chainFixture(2),multi);
 try{
  const actor=room.pages[0];
  await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E060').hp)).toBe(14);
  await actor.evaluate(()=>genericQuestAction('primary'));
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.campaign.c34Quest.objectives['L109#2'].hp)).toBe(0);
  await expect.poll(()=>actor.evaluate(()=>enemyAudit1074.activations.filter(e=>e.enemy==='E060').length)).toBe(1);
  if(multi)await actor.waitForFunction(()=>enemyAudit1074.packets.some(m=>m.type==='ENEMY_ACTIVATION_ACK1074'));
  expect(await actor.evaluate(()=>enemyAudit1074.attacks.filter(e=>e.enemy==='E060').length)).toBe(1);
  await reload(room,room.multi?1:0);
  await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E060').hp)).toBe(10);
  await evidence(info,room,[{enemy:'E060',clauses:['a live Q030 Chain Lock prevents damage below 14 Health','real Quest interaction atomically pays1Action and destroys final Lock','third destruction grants exactlyone immediate activation and normal Attack','objective state persists across save/rejoin','next normal Hero Attack damages below former floor']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Q030 first relay swing offers each Hero its destination and second destruction spawns one E059`,async({browser},info)=>{
 const room=await setup(browser,chainFixture(0),multi),prompts=room.pages.map(()=>[]);
 try{
  for(const [i,page]of room.pages.entries()){page.removeAllListeners('dialog');page.on('dialog',dialog=>{if(dialog.type()==='prompt'){prompts[i].push(dialog.message());return dialog.accept('1')}return dialog.dismiss()})}
  const actor=room.pages[0];await actor.evaluate(()=>genericQuestAction('primary'));
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>[heroPos('Lyra').x,heroPos('Mira').x])).toEqual([1,1]);
  expect(prompts[0].some(s=>s.includes('Lyra')&&s.includes('first Chain Lock'))).toBe(true);expect(prompts[multi?1:0].some(s=>s.includes('Mira')&&s.includes('first Chain Lock'))).toBe(true);
  for(const page of room.pages)expect(await page.evaluate(()=>heroActionCount('Lyra'))).toBe(2);
  await actor.evaluate(()=>moveLyra(0,0));for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>heroPos('Lyra').x)).toBe(0);
  await actor.evaluate(()=>genericQuestAction('primary'));
  for(const page of room.pages){await expect.poll(()=>page.evaluate(()=>g.tiles['0,0'].enemies.filter(e=>enemyId322(e)==='E059').length)).toBe(1);expect(await page.evaluate(()=>g.campaign.c34Quest.objectives['L109#1'].hp)).toBe(0)}
  await reload(room,multi?1:0);for(const page of room.pages)expect(await page.evaluate(()=>g.tiles['0,0'].enemies.filter(e=>enemyId322(e)==='E059').length)).toBe(1);
  await info.attach('relay-destination-owner-prompts',{body:JSON.stringify(prompts,null,2),contentType:'application/json'});await evidence(info,room,[{enemy:'E060',clauses:['Quests!J31 first destruction moves each Hero to their own chosen legal connected destination','forced movement costs no extra Action','second destruction spawns exactlyone E059 at L109','real source interactions and spawned Enemy persist through save/rejoin']}]);
 }finally{await room.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Q030 Ember Relay Core can be saved for a later consequence and cancels it once without being discarded`,async({browser},info)=>{
 const room=await setup(browser,chainFixture(1,true),multi);let offers=0;
 try{
  const actor=room.pages[0];actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{if(dialog.type()!=='prompt')return dialog.dismiss();if(dialog.message().includes('Use Ember Relay Core'))return dialog.accept(String(++offers===1?1:2));return dialog.accept('1')});
  await actor.evaluate(()=>genericQuestAction('primary'));for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.tiles['0,0'].enemies.filter(e=>enemyId322(e)==='E059').length)).toBe(1);
  await expect.poll(()=>actor.evaluate(()=>ascEnemyRuntime1074.pending())).toBe(false);
  await actor.evaluate(()=>genericQuestAction('primary'));for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.enemyRules1074.q030.coreUsed)).toBe(true);
  expect(offers).toBe(2);await expect.poll(()=>actor.evaluate(()=>ascEnemyRuntime1074.pending())).toBe(false);
  for(const page of room.pages){expect(await page.evaluate(()=>g.campaign.c34Quest.objectives['L109#2'].hp)).toBe(0);expect(await page.evaluate(()=>g.partyQuestItems.includes('LT168'))).toBe(true);expect(await page.evaluate(()=>g.enemyRules1074.pending.filter(e=>e.type==='immediateActivation').length)).toBe(0)}
  expect(await actor.evaluate(()=>enemyAudit1074.activations.filter(e=>e.enemy==='E060').length)).toBe(0);await reload(room,multi?1:0);for(const page of room.pages)expect(await page.evaluate(()=>g.enemyRules1074.q030.coreUsed)).toBe(true);
  await evidence(info,room,[{enemy:'E060',clauses:['declining LT168 preserves its once-per-Quest use','later use cancels the exact third relay-swing activation','the Lock stays destroyed and the Core remains held','cancel receipt persists through save/rejoin']}]);
 }finally{await room.close()}
});
test('Two clients: Q030 remaining destination choice resolves after lethal forced entry without giving the defeated actor a turn',async({browser},info)=>{
 const room=await setup(browser,{...chainFixture(0),heroes:{Lyra:{hp:1}},enemyPieces:[{kind:'BurningTrail',key:'1,0',entryDamage:1,consumeOnEntry:true,sourceId:'E061',sourceUid:'quest-entry-trail',ability:'E061.BurningTrail'}]},true);
 try{await room.pages[0].evaluate(()=>genericQuestAction('primary'));for(const page of room.pages){await expect.poll(()=>page.evaluate(()=>heroCurrentHp('Lyra'))).toBe(0);await expect.poll(()=>page.evaluate(()=>heroPos('Mira').x)).toBe(1);expect(await page.evaluate(()=>ascEnemyWorld1074.q030Pending(g).length)).toBe(0);expect(await page.evaluate(()=>ascRoomTurn33618.state().turnHero)).not.toBe('Lyra')}
  await claim(room,'Mira');for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>ascRoomTurn33618.state().turnHero)).toBe('Mira');await evidence(info,room,[{enemy:'E060',clauses:['relay actor defeats from an actual source entry effect','remaining Hero still chooses and completes their forced destination','only the living next Hero can claim normal turn authority']}]);
 }finally{await room.close()}
});
test('Two clients: Q030 same-page reconnect clears a superseded relay wait and restores usable Hero controls',async({browser},info)=>{
 const room=await setup(browser,chainFixture(0),true);let heldDialog=null;
 try{
  const [actor,owner]=room.pages;owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{if(dialog.type()==='prompt'&&dialog.message().includes('first Chain Lock')&&!heldDialog){heldDialog=dialog;return}return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss()});
  await actor.evaluate(()=>genericQuestAction('primary'));await expect.poll(()=>!!heldDialog).toBe(true);await expect.poll(()=>actor.evaluate(()=>heroPos('Lyra').x)).toBe(1);expect(await actor.evaluate(()=>ascEnemyRuntime1074.pending())).toBeTruthy();
  await actor.evaluate(()=>{window.q030SamePage1074='retained-page';mpSocket.close()});await actor.waitForFunction(()=>mpJoinReady&&mpConnected(),null,{timeout:15000});expect(await actor.evaluate(()=>window.q030SamePage1074)).toBe('retained-page');
  await heldDialog.accept('1');for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>ascEnemyWorld1074.q030Pending(g).length)).toBe(0);await expect.poll(()=>actor.evaluate(()=>ascEnemyRuntime1074.pending())).toBe(false);
  await claim(room,'Lyra');const actionAt=await actor.evaluate(()=>enemyAudit1074.packets.length);await actor.evaluate(()=>moveLyra(0,0));await actor.waitForFunction(at=>enemyAudit1074.packets.slice(at).some(m=>m.type==='TURN_COMMAND_ACK'&&m.data?.op==='ADJUST_ACTIONS'&&m.data?.turn?.actions?.Lyra===1),actionAt);for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>[heroPos('Lyra').x,heroActionCount('Lyra')])).toEqual([0,1]);
  await evidence(info,room,[{enemy:'E060',clauses:['actual socket close preserves the same browser JavaScript page','pending owner choice completes after resolver handoff','canonical pending state clears the old local choice Promise','reconnected Hero can claim and pay for a real Move without reload']}]);
 }finally{if(heldDialog)await heldDialog.dismiss().catch(()=>{});await room.close()}
});

for(const cfg of [{name:'one Hero',party:['Lyra'],key:false,locks:2,enemies:{E060:1,E055:1}},{name:'four Heroes with LT169',party:['Lyra','Mira','Aldric','Elara'],key:true,locks:2,enemies:{E060:1,E055:2,E059:2}}])test(`Q030 fresh ${cfg.name} setup uses exact Lock and reveal counts`,async({browser},info)=>{
 const context=await browser.newContext(),page=await context.newPage();try{await open(page);const result=await page.evaluate(async cfg=>{lobbySetMultiplayerControls('local','LOCALQ030SETUP','Lyra');if(cfg.key){init('Q029',cfg.party);g.partyQuestItems=['LT169'];g.campaign.questStatus.Q029='Completed';g.campaign.questStatus.Q030='Available';g.campaign.downtime=true;await startCampaignQuest('Q030')}else init('Q030',cfg.party);lobbyClose();const objectives=structuredClone(g.campaign.c34Quest.objectives),setup=structuredClone(g.enemyRules1074.q030.setup),t=structuredClone(LOCS.find(l=>l.id==='L109'));t.enemies=[];t.visited=true;g.tiles['1,0']=t;genericQuestReveal(t,1,0);return {objectives,setup,party:partyHeroes(),items:g.partyQuestItems,enemies:t.enemies.reduce((a,e)=>{a[enemyId322(e)]=(a[enemyId322(e)]||0)+1;return a},{})}},cfg);expect(Object.keys(result.objectives)).toHaveLength(cfg.locks);expect(Object.values(result.objectives).every(o=>o.hp===2&&o.max===2)).toBe(true);expect(result.enemies).toEqual(cfg.enemies);expect(result.setup.partySize).toBe(cfg.party.length);expect(result.setup.clanKey).toBe(cfg.key);if(cfg.key)expect(result.items).toContain('LT169');await info.attach('fresh-source-setup',{body:JSON.stringify({sourceCells:['Quests!I31','Quests!R31'],...result},null,2),contentType:'application/json'})}finally{await context.close()}
});

for(const multi of [false,true])for(const distance of [1,2])test(`${multi?'Two clients':'Solo'}: E002 ${distance===1?'retains ranged distance with a valid target':'moves only far enough to gain a valid ranged target'}`,async({browser},info)=>{
 const room=await setup(browser,{heroes:{Mira:{key:distance+',0'},Lyra:{key:'3,0'}},enemies:[{id:'E002',key:'0,0'}]},multi);
 try{
  await finishRound(room);
  const attacks=await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E002'));
  expect(attacks).toHaveLength(1);expect(attacks[0]).toMatchObject({hero:'Mira',key:(distance-1)+',0'});
  for(const page of room.pages){expect(await page.evaluate(()=>{const enemy=Object.values(g.tiles).flatMap(tile=>tile.enemies).find(enemy=>enemyId322(enemy)==='E002'),p=findE(enemy);return {key:p.x+','+p.y,lyra:g.lyra.hp,mira:runtimeHeroState('Mira').hp}})).toMatchObject({key:(distance-1)+',0',lyra:80});expect(await page.evaluate(()=>runtimeHeroState('Mira').hp)).toBeLessThan(80)}
  await evidence(info,room,[{enemy:'E002',clauses:['nearest valid ranged target','maintains range','moves only to gain target']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Q024 Sovereign crossing half Health performs one real ranged activation and preserves the Crown Ward floor after rejoin`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q024',party:['Lyra','Mira'],heroes:{Mira:{key:'2,0'}},tiles:{'0,0':{id:'L087',name:'Veiled Sanctum'}},questState:{genericQuest:{id:'Q024',resolved:false,counters:{wardHp:6,wards:3,haleStrain:1},flags:{haleStrainRound:3,sovereignSurge:false}}},enemies:[{id:'E050',patch:{hp:16,armor:0}}]},multi);
 try{
  const actor=room.pages[0];
  await actor.locator('#attack').click();
  await expect.poll(()=>actor.evaluate(()=>enemyAudit1074.activations.filter(e=>e.enemy==='E050').length)).toBe(1);
  await expect.poll(()=>actor.evaluate(()=>enemyAudit1074.attacks.filter(e=>e.enemy==='E050').map(e=>e.hero).sort())).toEqual(['Lyra','Mira']);
  if(multi)await actor.waitForFunction(()=>enemyAudit1074.packets.some(m=>m.type==='ENEMY_ACTIVATION_ACK1074'));
  for(const page of room.pages){
   await expect.poll(()=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E050')?.hp,wardHp:g.campaign.genericQuest.counters.wardHp,surge:g.campaign.genericQuest.flags.sovereignSurge}))).toEqual({hp:15,wardHp:6,surge:true});
   expect(await page.evaluate(()=>['Lyra','Mira'].every(h=>ascStatusRules33627.body(g,h).hp<80))).toBe(true);
   expect(await page.evaluate(()=>g.enemyRules1074.effects.filter(e=>e.sourceId==='E050'&&e.type==='buff'&&e.stat==='attack'&&e.amount===-1).map(e=>e.targetId).sort())).toEqual(['Lyra','Mira']);
  }
  // Reconnect the observer so the original resolver still records whether a
  // second attack or a saved threshold accidentally schedules another surge.
  await reload(room,multi?1:0);
  await actor.locator('#attack').click();
  if(multi)await canonical(actor);
  for(const page of room.pages)expect(await page.evaluate(()=>({hp:g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E050')?.hp,wardHp:g.campaign.genericQuest.counters.wardHp,pending:g.enemyRules1074.pending.filter(e=>e.type==='immediateActivation').length}))).toEqual({hp:15,wardHp:6,pending:0});
  expect(await actor.evaluate(()=>enemyAudit1074.activations.filter(e=>e.enemy==='E050').length)).toBe(1);
  expect(await actor.evaluate(()=>enemyAudit1074.attacks.filter(e=>e.enemy==='E050').length)).toBe(2);
  await evidence(info,room,[{enemy:'E050',clauses:['Q024 crossing 15 Health triggers one actual immediate activation','Crownstorm attacks two different legal Heroes including a Hero two Connections away','Sovereign Decree applies its real Attack penalty','live Crown Wards retain the 15 Health Quest floor','save/rejoin and further damage cannot repeat the threshold activation']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Q024 Hale transforms into a full Health Sovereign after actual Hero damage without awarding defeat XP`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q024',party:['Lyra','Mira'],tiles:{'0,0':{id:'L087',name:'Veiled Sanctum'}},questState:{genericQuest:{id:'Q024',resolved:false,counters:{wardHp:6,wards:3,haleStrain:1},flags:{haleStrainRound:3,sovereignSurge:false}}},enemies:[{id:'E049',patch:{hp:14,armor:0}}]},multi);
 try{
  const actor=room.pages[0],before=await actor.evaluate(()=>({xp:structuredClone(g.xp),gold:g.gold}));
  await actor.locator('#attack').click();
  const read=page=>page.evaluate(()=>({enemies:g.tiles['0,0'].enemies.map(e=>({id:enemyId322(e),hp:e.hp})),wardHp:g.campaign.genericQuest.counters.wardHp,xp:structuredClone(g.xp),gold:g.gold}));
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({enemies:[{id:'E050',hp:30}],wardHp:6,...before});
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await read(page)).toEqual({enemies:[{id:'E050',hp:30}],wardHp:6,...before});
  await evidence(info,room,[{enemy:'E049',clauses:['actual Hero damage resolves the Q024 half-Health transition after damage','one full Health E050 replaces Hale','transformation retains Crown Wards and awards no Enemy defeat XP or gold','replacement persists after save/rejoin']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E005 heals its ally and applies temporary Hex instead of a damaging Attack`,async({browser},info)=>{
 const room=await setup(browser,{heroes:{Mira:{key:'1,0'},Lyra:{key:'3,0'}},enemies:[{id:'E005',key:'0,0'},{id:'E001',key:'0,0',patch:{hp:2,conditions:['Rooted','Stunned']}}]},multi);
 try{
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>({ally:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001').hp,hp:runtimeHeroState('Mira').hp,hex:heroHasCondition('Mira','Weakened')}))).toEqual({ally:3,hp:80,hex:true});
  expect(await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E005'))).toHaveLength(0);
  const actor=await claim(room,'Mira');await actor.evaluate(()=>runtimeHeroMove(2,0));await actor.evaluate(()=>runtimeHeroMove(3,0));
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>heroHasCondition('Mira','Weakened'))).toBe(false);
  await evidence(info,room,[{enemy:'E005',clauses:['Tribal Blessing heals another Goblin 1 at activation start','Crude Hex replaces basic Attack','Weakened ends after next activation']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const id of ['E020','E029'])test(`${multi?'Two clients':'Solo'}: ${id} on-damage movement penalty reaches a paid Move and expires`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],heroes:{Lyra:{hp:70}},enemies:[{id,patch:{hp:1}}]},multi);
 try{
  const paidRound=await finishRound(room);
  const actor=await claim(room,'Lyra');
  if(id==='E029')for(const page of room.pages)expect(await page.evaluate(()=>({vulnerable:heroHasCondition('Lyra','Vulnerable'),weakened:heroHasCondition('Lyra','Weakened')}))).toEqual({vulnerable:true,weakened:false});
  await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({enemies:g.tiles['0,0'].enemies.length,actions:heroActionCount('Lyra')}))).toEqual({enemies:0,actions:2});
  await actor.evaluate(()=>moveLyra(1,0));
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({x:g.lyra.x,actions:heroActionCount('Lyra')}))).toEqual({x:1,actions:0});
  // The movement snapshot can reach both clients before the room's automatic turn completion.
  if(multi)for(const page of room.pages)await page.waitForFunction(round=>{
   const turn=ascRoomTurn33618.state();
   return turn?.round===round&&turn.phase==='Hero Phase'&&turn.passed?.Lyra===true&&turn.turnHero!=='Lyra';
  },paidRound);
  await finishRound(room);await claim(room,'Lyra');await actor.evaluate(()=>moveLyra(2,0));
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({x:g.lyra.x,actions:heroActionCount('Lyra'),vulnerable:heroHasCondition('Lyra','Vulnerable')}))).toEqual({x:2,actions:2,vulnerable:false});
  await evidence(info,room,[{enemy:id,clauses:['on actual damage applies movement penalty','normal Road Move pays two Actions once','next activation restores normal one-Action Move',...(id==='E029'?['Crippling Bite reduces Armor via Vulnerable without inventing Weakened']:[])]}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E030 makes two actual Attacks and Fire from Burning suppresses the next regeneration`,async({browser},info)=>{
 const room=await setup(browser,{enemies:[{id:'E030',patch:{hp:20,conditions:['Burning']}}]},multi);
 try{
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E030').hp)).toBe(22);
  expect(await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E030'&&attack.round===3))).toHaveLength(2);
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E030').hp)).toBe(21);
  expect(await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.enemy==='E030'&&attack.round===4))).toHaveLength(2);
  await evidence(info,room,[{enemy:'E030',clauses:['Many Heads executes two basic Attacks through reactions','Regenerate heals 3 at activation start','actual Fire damage prevents regeneration at next activation']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const [id,health,secondDamage]of [['E015',14,2],['E117',23,1]])test(`${multi?'Two clients':'Solo'}: ${id} first-hit defense is spent even at zero damage and survives save/rejoin`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],enemies:[{id}]},multi);
 try{
  const actor=room.pages[0],before=await actor.evaluate(id=>structuredClone(g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)===id).enemyState1074||{}),id);
  await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(id=>({hp:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)===id).hp,actions:heroActionCount('Lyra')}),id)).toEqual({hp:health,actions:2});
  if(multi)await expect.poll(async()=>Object.values((await canonical(actor)).tiles).flatMap(tile=>tile.enemies).find(enemy=>(enemy.workbookId||enemy.id)===id)?.enemyState1074||{}).not.toEqual(before);
  await reload(room);
  await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(id=>({hp:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)===id).hp,actions:heroActionCount('Lyra')}),id)).toEqual({hp:health-secondDamage,actions:1});
  await evidence(info,room,[{enemy:id,clauses:[id==='E015'?'Veteran Warrior reduces first Attack damage 2':'Sunforged Plate reduces first damage 2','zero-damage prevention consumes once-round receipt','canonical refresh/save/rejoin preserves spent defense','second Attack applies full normal damage']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E023 summons persist once per encounter and their real defeat awards no XP`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],heroes:{Lyra:{key:'1,0'},Mira:{key:'3,0'}},enemies:[{id:'E023',key:'0,0'}]},multi);
 try{
  await finishRound(room);
  const summons=page=>page.evaluate(()=>Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.filter(enemy=>enemyId322(enemy)==='E023_SPIDERLING'||enemy.name==='Spiderling').map(enemy=>({key,hp:enemy.hp,armor:enemy.armor,attack:enemy.attack,noXp:enemy.noXp,summoned:enemy.summoned}))));
  for(const page of room.pages){const children=await summons(page);expect(children).toHaveLength(2);for(const child of children)expect(child).toMatchObject({hp:2,armor:0,attack:1})}
  const phaseState=await room.pages[0].evaluate(state);
  if(multi){
   const actor=room.pages[0],at=await actor.evaluate(()=>{const at=enemyAudit1074.packets.length,message=enemyAudit1074.sent.at(-1);if(!message)throw Error('Missing actual phase result');mpSend(message.type,message.data);return at});
   await actor.waitForFunction(at=>enemyAudit1074.packets.slice(at).some(message=>message.type==='ROUND_RESOLVE_REJECTED'),at);
   await canonical(actor);expect(await actor.evaluate(state)).toEqual(phaseState);
  }
  await reload(room,room.multi?1:0);
  for(const page of room.pages)expect(await summons(page)).toHaveLength(2);
  const actor=await claim(room,'Lyra'),before=await actor.evaluate(()=>({xp:structuredClone(g.xp),gold:g.gold}));
  expect((await summons(actor)).some(child=>child.key==='1,0')).toBe(true);
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{if(dialog.type()!=='prompt')return dialog.dismiss();const line=dialog.message().split('\n').find(line=>line.includes('Spiderling')),index=line?.match(/^\s*(\d+)[.)]/)?.[1]||'1';return dialog.accept(index)});
  await actor.locator('#attack').click();
  for(const page of room.pages){await expect.poll(async()=> (await summons(page)).length).toBe(1);expect(await page.evaluate(()=>({xp:structuredClone(g.xp),gold:g.gold}))).toEqual(before)}
  await finishRound(room);
  for(const page of room.pages)expect(await summons(page)).toHaveLength(1);
  await evidence(info,room,[{enemy:'E023',clauses:['Brood Call spawns two 2 HP / 0 Armor / 1 Attack Spiderlings','once-per-encounter summon receipt persists through serialization/rejoin','a normal Hero Attack can defeat a summoned unit without XP or Gold','later phase does not resummon',...(multi?['duplicate completed server phase result is rejected without repeated effects']:[])]}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E027 cannot tether through Unstoppable and its defeat releases only Restrained`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],heroes:{Lyra:{hp:70,conditions:['Unstoppable']}},enemies:[{id:'E027',patch:{hp:1}}]},multi);
 try{
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>({restrained:heroHasCondition('Lyra','Restrained'),poisoned:heroHasCondition('Lyra','Poisoned'),unstoppable:heroHasCondition('Lyra','Unstoppable')}))).toEqual({restrained:false,poisoned:true,unstoppable:false});
  await finishRound(room);
  for(const page of room.pages)expect(await page.evaluate(()=>({restrained:heroHasCondition('Lyra','Restrained'),poisoned:heroHasCondition('Lyra','Poisoned')}))).toEqual({restrained:true,poisoned:true});
  const actor=await claim(room,'Lyra');await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({snake:g.tiles['0,0'].enemies.some(enemy=>enemyId322(enemy)==='E027'),restrained:heroHasCondition('Lyra','Restrained'),poisoned:heroHasCondition('Lyra','Poisoned')}))).toEqual({snake:false,restrained:false,poisoned:true});
  await reload(room,room.multi?1:0);
  for(const page of room.pages)expect(await page.evaluate(()=>({restrained:heroHasCondition('Lyra','Restrained'),poisoned:heroHasCondition('Lyra','Poisoned')}))).toEqual({restrained:false,poisoned:true});
  await evidence(info,room,[{enemy:'E027',clauses:['Constrict respects normal Unstoppable prevention','Venomous Fangs still applies Poisoned','later unprevented damage creates Restrained tether','source defeat releases Restrained while preserving independent Poisoned','release persists through save/rejoin']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const redirect of [true,false])test(
 `H001-011 ${multi?'hosted':'solo'} Q010 Fortress Ballista ${redirect?'redirects to Aldric':'keeps the original target'}`,
 async({browser},info)=>{
 const room=await setup(browser,{quest:'Q010',party:['Mira','Aldric'],actor:'Aldric',cards:{Aldric:['H001-011']},
  tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate',revealed:true}},
  questState:{activeEvent:'WE004',genericQuest:{id:'Q010',flags:{q010Setup:true},
   counters:{ballistas:[0,8],gateHp:12,ballistaRepairPending:-1}}}},multi);
 const [worker,owner=worker]=room.pages;
 const view=page=>page.evaluate(()=>({Aldric:heroCurrentHp('Aldric'),Mira:heroCurrentHp('Mira'),
  armor:{Aldric:heroArmorValue('Aldric'),Mira:heroArmorValue('Mira')},actions:heroActionCount('Aldric'),
  discard:g.heroDiscard.filter(card=>card.id==='H001-011').map(card=>card.uid),
  copies:[...g.heroHand,...g.heroDeck,...g.heroDiscard].filter(card=>card.id==='H001-011').map(card=>card.uid),
  recorded:g.adventureLog.find(line=>line.startsWith('Q010 Ballista 2'))??null}));
 try{
  const opening=await view(owner);
  const uid=await owner.evaluate(()=>g.heroHand.find(card=>card.id==='H001-011')?.uid);
  expect(uid).toEqual(expect.any(String));
  await owner.locator('#hand').getByRole('button',{name:/^Unyielding Stand/}).click();
  await expect.poll(()=>view(owner)).toMatchObject({actions:opening.actions-2,discard:[uid],copies:[uid],
   armor:{Aldric:opening.armor.Aldric+2,Mira:opening.armor.Mira+1}});
  const before=await view(owner),advanced=finishRound(room);
  const pick=owner.getByRole('dialog',{name:'Unyielding Stand',exact:true});
  await Promise.all([advanced,(async()=>{
   await expect(pick).toContainText('Fortress Gate Ballista 2');
   await expect(pick).toContainText('Mira');
   if(multi)await expect(worker.getByRole('dialog',{name:'Unyielding Stand',exact:true})).toHaveCount(0);
   await pick.getByRole('button',{name:redirect?'Redirect to Aldric':'Keep original target',exact:true}).click();
  })()]);
  const recipient=redirect?'Aldric':'Mira',untouched=redirect?'Mira':'Aldric',after=await view(worker);
  const roll=after.recorded?.match(/^Q010 Ballista 2 \((\d+)\+4 vs Armor (\d+)\)/);
  expect(roll).toBeTruthy();expect(Number(roll[2])).toBe(before.armor[recipient]);
  const health={[recipient]:before[recipient]-Math.max(1,Number(roll[1])+4-before.armor[recipient]),[untouched]:before[untouched]};
  for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject({...health,copies:[uid]});
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>view(owner)).toMatchObject({...health,copies:[uid]});
  await info.attach('unyielding-ballista-recipient',{contentType:'application/json',body:JSON.stringify({opening,before,after,redirect},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const redirect of [true,false])test(
 `${multi?'Two clients':'Solo'}: Unyielding Stand ${redirect?'redirects the declared E011 Attack to Aldric':'keeps the declared E011 Attack on Mira'}`,
 async({browser},info)=>{
 const room=await setup(browser,{party:multi?['Mira','Aldric']:['Aldric','Mira'],cards:{Aldric:['H001-011']},
  deckCards:{Aldric:['H001-001','H001-002','H001-003']},enemies:[{id:'E011',patch:{attack:6}}]},multi);
 const [worker,owner=worker]=room.pages,nativePrompts=[];
 try{
  if(multi){await worker.evaluate(()=>ascRoomTurn33618.end());await claim(room,'Aldric');}
  const played=await owner.evaluate(async()=>{
   const card=g.heroHand.find(row=>row.id==='H001-011'),actions=heroActionCount('Aldric');
   await playHandCard(card);
   return {uid:card.uid,actions,after:heroActionCount('Aldric'),discarded:g.heroDiscard.some(row=>row.uid===card.uid)};
  });
  expect(played).toMatchObject({actions:3,after:1,discarded:true});
  for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{
   if(dialog.message().includes('Unyielding Stand'))nativePrompts.push(dialog.message());
   return dialog.dismiss();
  });}
  const health=page=>page.evaluate(()=>({Aldric:heroCurrentHp('Aldric'),Mira:heroCurrentHp('Mira')}));
  const before=await health(owner),choice=owner.getByRole('dialog',{name:'Unyielding Stand',exact:true});
  const advancing=finishRound(room);
  await Promise.all([advancing,(async()=>{
   await expect(choice).toContainText('Goblin Saboteur');
   await expect(choice).toContainText('Mira');
   if(multi)await expect(worker.getByRole('dialog',{name:'Unyielding Stand',exact:true})).toHaveCount(0);
   await choice.getByRole('button',{name:redirect?'Redirect to Aldric':'Keep original target',exact:true}).click();
   if(redirect){
    // Aldric's ordinary defense window follows the redirect, even with an empty Reaction hand.
    const defense=Promise.any(room.pages.map(async page=>{
     const decline=page.locator('#reactionOverlay #declineReaction');
     await decline.waitFor({state:'visible',timeout:12000});
     return decline;
    })).catch(()=>null);
    const decline=await Promise.race([advancing.then(()=>null),defense]);
    if(decline)await decline.click();
   }
  })()]).catch(async error=>{
   const state=await Promise.all(room.pages.map(page=>page.evaluate(()=>({
    sends:enemyAudit1074.sent.slice(-6).map(packet=>({type:packet.type,id:packet.data?.id})),
    receives:enemyAudit1074.packets.slice(-20).map(packet=>({type:packet.type,reason:packet.data?.reason,ability:packet.data?.ability})),
    round:g.round,phase:g.phase,log:g.adventureLog.slice(0,7),
   })).catch(()=>null)));
   await info.attach('unyielding-phase-diagnostic',{body:JSON.stringify(state,null,2),contentType:'application/json'});
   throw error;
  });
  const harmed=redirect?'Aldric':'Mira',safe=redirect?'Mira':'Aldric';
  for(const page of room.pages){
   const after=await health(page);
   expect(after[harmed]).toBeLessThan(before[harmed]);
   expect(after[safe]).toBe(before[safe]);
   expect(await page.evaluate(uid=>g.heroDiscard.filter(card=>card.uid===uid).length,played.uid)).toBe(1);
  }
  const receives=page=>page.evaluate(()=>enemyAudit1074.packets.filter(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&
   message.data.ability==='H001-011.UnyieldingStand').map(message=>message.data));
  const offers=await receives(owner);
  if(multi){
   expect(offers).toHaveLength(1);
   expect(offers[0]).toMatchObject({resolverRole:'Mira',responderRole:'Aldric',options:[
    {id:'redirect',label:'Redirect to Aldric'},{id:'decline',label:'Keep original target'},
   ]});
   expect(await receives(worker)).toEqual([]);
  }
  expect(nativePrompts).toEqual([]);
  await info.attach('unyielding-declared-target-and-incoming-damage',{body:JSON.stringify({played,offers,redirect,before,after:await health(owner)},null,2),contentType:'application/json'});
  await evidence(info,room,[{enemy:'E011',clauses:['paid physical Unyielding Stand opens its named decision on the declared Attack',
   redirect?'the Attack is resolved against Aldric':'the Attack is resolved against Mira after declining']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: E011 actual damage suppresses later defensive Reactions until the Hero next activates`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],heroes:{Lyra:{hp:70}},cards:{Lyra:['Evasive Maneuver']},enemies:[{id:'E011'},{id:'E001'}]},multi),prompts=[];
 try{
  const [lyra]=room.pages;
  const declineEvasive=async()=>{
   const choice=multi?lyra.locator('#reactionOverlay'):lyra.getByRole('dialog',{name:'Evasive Maneuver',exact:true});
   await expect(choice).toContainText('Goblin Saboteur');
   prompts.push(await choice.innerText());
   const decline=multi?choice.locator('#declineReaction'):choice.getByRole('button',{name:'Decline Reaction',exact:true});
   await decline.click();
  };
  await Promise.all([finishRound(room),declineEvasive()]);
  for(const page of room.pages){expect(await page.evaluate(()=>g.lyra.hp)).toBeLessThan(70);expect(await page.evaluate(()=>g.lyraHand.some(card=>card.name==='Evasive Maneuver'))).toBe(true)}
  // Declining the first offered reaction leaves the exact same card available;
  // the later Raider attack has no offer because Dirty Tricks is now active.
  await Promise.all([finishRound(room),declineEvasive()]);
  expect(prompts).toHaveLength(2);
  expect(prompts.every(offer=>offer.includes('Evasive Maneuver'))).toBe(true);
  await info.attach('actual-reaction-offers',{body:JSON.stringify(prompts,null,2),contentType:'application/json'});
  await evidence(info,room,[{enemy:'E011',clauses:['a real defensive Reaction is offered before Dirty Tricks','actual Attack damage suppresses subsequent defensive Reaction offer','declined card remains in hand','start of next Hero activation expires suppression and permits next phase first reaction']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const play of [true,false])test(
 `${multi?'Two clients':'Solo'}: Cassian can ${play?'cancel E005 Crude Hex with the actual Counter Melody Reaction':'keep Counter Melody when E005 uses Crude Hex'}`,
 async({browser},info)=>{
 // Keep the next Hero Phase's two-card draw from recycling the paid Reaction.
 const room=await setup(browser,{party:multi?['Mira','Cassian']:['Cassian','Mira'],
  cards:{Cassian:['H008-017']},deckCards:{Cassian:['H008-002','H008-003','H008-011']},
  enemies:[{id:'E005'}]},multi),browserDialogs=[];
 const [worker,owner=worker]=room.pages;
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');page.on('dialog',dialog=>{
    if(dialog.message().includes('Counter Melody'))browserDialogs.push(dialog.message());
    return dialog.dismiss();
   });
  }
  const before=await owner.evaluate(()=>{
   const unit=runtimeHeroState('Cassian');
   return {hp:unit.hp,copy:unit.hand.find(card=>card.id==='H008-017')?.uid};
  });
  expect(before.copy).toBeTruthy();
  const dialog=owner.getByRole('dialog',{name:'Counter Melody',exact:true});
  await Promise.all([finishRound(room),(async()=>{
   await expect(dialog).toContainText('Crude Hex');
   await expect(dialog).toContainText('1 saved Action');
   if(multi)await expect(worker.getByRole('dialog',{name:'Counter Melody',exact:true})).toHaveCount(0);
   await dialog.getByRole('button',{name:play?'Play Counter Melody':'Keep card',exact:true}).click();
  })()]);
  const offers=await owner.evaluate(()=>enemyAudit1074.packets.filter(m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.ability==='H008-017.CounterMelody').map(m=>m.data));
  if(multi){
   expect(offers).toHaveLength(1);
   expect(offers[0]).toMatchObject({responderRole:'Cassian',resolverRole:'Mira',options:[
    {id:'counter',label:'Play Counter Melody'},{id:'decline',label:'Keep card'},
   ]});
   expect(await worker.evaluate(()=>enemyAudit1074.packets.some(m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.ability==='H008-017.CounterMelody'))).toBe(false);
  }
  expect(browserDialogs).toEqual([]);
  const reactions=await worker.evaluate(()=>enemyAudit1074.reactions.filter(r=>r.id==='H008-017'));
  await info.attach('non-attack-ability-reaction-offer',{body:JSON.stringify({before,offers,play,reactions},null,2),contentType:'application/json'});
  expect(reactions).toEqual(
   play?[{hero:'Cassian',id:'H008-017',accepted:true,before:3,after:2,inHand:false,inDiscard:true}]:[]);
  for(const page of room.pages)expect(await page.evaluate(({copy,play,hp})=>{
   const unit=runtimeHeroState('Cassian');
   return {copyInExpectedZone:(play?unit.discard:unit.hand).filter(card=>card.uid===copy).length,
    weakened:partyHeroes().filter(hero=>heroHasCondition(hero,'Weakened')).length,hpUnchanged:unit.hp===hp};
  },{...before,play})).toEqual({copyInExpectedZone:1,weakened:play?0:1,hpUnchanged:true});
  await evidence(info,room,[{enemy:'E005',clauses:['Crude Hex uses the normal non-Attack Enemy ability reaction gate',
   play?'Counter Melody is offered and spends the exact card, preventing the status':'Keeping the card lets Crude Hex apply normally']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const id of ['E001','E084'])test(`${multi?'Two clients':'Solo'}: Hammer of Judgment ${id==='E084'?'damages E084 but respects Immovable':'damages and pushes a movable E001'} through the normal card consumer`,async({browser},info)=>{
 // Extra fixture Health keeps both targets alive so the post-hit Move is tested.
 const room=await setup(browser,{party:['Seraphine','Mira'],cards:{Seraphine:['Hammer of Judgment']},enemies:[{id,patch:{hp:40,max:40,maxHp:40}}]},multi);
 try{
  const actor=room.pages[0],before=await actor.evaluate(()=>({hp:g.tiles['0,0'].enemies[0].hp,cost:g.seraphineHand.find(card=>card.name==='Hammer of Judgment').cost}));
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{if(dialog.type()!=='prompt')return dialog.dismiss();const line=dialog.message().split('\n').find(line=>line.includes('Enemy rules road 1')),index=line?.match(/^\s*(\d+)[.)]/)?.[1]||'1';return dialog.accept(index)});
  await actor.evaluate(()=>playSeraphineCard(g.seraphineHand.find(card=>card.name==='Hammer of Judgment')));
  const read=page=>page.evaluate(id=>{const [key,tile]=Object.entries(g.tiles).find(([,tile])=>tile.enemies.some(enemy=>enemyId322(enemy)===id));return {key,hp:tile.enemies.find(enemy=>enemyId322(enemy)===id).hp,actions:heroActionCount('Seraphine'),discarded:g.seraphineDiscard.some(card=>card.name==='Hammer of Judgment')}},id);
  const expectedKey=id==='E084'?'0,0':'1,0';
  for(const page of room.pages){await expect.poll(()=>read(page)).toMatchObject({key:expectedKey,actions:3-before.cost,discarded:true});expect((await read(page)).hp).toBeGreaterThan(0);expect((await read(page)).hp).toBeLessThan(before.hp)}
  const committed=await read(actor);await reload(room,multi?1:0);
  for(const page of room.pages)expect(await read(page)).toEqual(committed);
  await evidence(info,room,[{enemy:id,clauses:['actual Hammer of Judgment resolves damage and spends/discards its printed card',id==='E084'?'Immovable prevents the forced Move while retaining Attack damage':'a permitted forced Move reaches the selected connected Location','damage and movement agree on all clients and survive save/rejoin']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Hidden E004 is excluded from normal Attack choices and cannot be attacked when it is the only Enemy`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Mira'],enemies:[{id:'E004',patch:{conditions:['Hidden']}},{id:'E001',patch:{hp:1}}]},multi);
 try{
  const actor=room.pages[0],before=await actor.evaluate(()=>g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E004').hp);
  await actor.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({enemies:g.tiles['0,0'].enemies.map(enemy=>enemyId322(enemy)),hp:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E004').hp,actions:heroActionCount('Lyra')}))).toEqual({enemies:['E004'],hp:before,actions:2});
  if(await actor.locator('#attack').isEnabled())await actor.locator('#attack').click();
  for(const page of room.pages)expect(await page.evaluate(()=>({hp:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E004').hp,hidden:ascStatusRules33627.has(g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E004'),'Hidden'),actions:heroActionCount('Lyra')}))).toEqual({hp:before,hidden:true,actions:2});
  await evidence(info,room,[{enemy:'E004',clauses:['Hidden Enemy is removed from actual basic-Attack choice list','visible Enemy remains a legal target','no Action or damage is spent on an unavailable Hidden target']}]);
 }finally{await room.close()}
});

test('Two clients: E028 Terrifying Roar asks the affected Hero owner, preserves their different choices, and never repeats after rejoin',async({browser},info)=>{
 const room=await setup(browser,{party:['Mira','Lyra'],heroes:{Mira:{key:'1,0'},Lyra:{key:'1,0'}},enemies:[{id:'E028'}]},true),decisions=[];
 try{
  const end=finishRound(room);
  await Promise.all(room.pages.map(async(page,index)=>{
   const owner=room.party[index],choice=index===0?'action':'damage';
   const dialog=page.getByRole('dialog',{name:new RegExp(owner)});
   const button=dialog.getByRole('button',{name:index===0?'Discard 1 Action Token':'Suffer 2 damage',exact:true});
   await expect(button).toBeVisible();
   decisions.push({owner,choice,text:await dialog.innerText()});
   await button.click();
  }));
  await end;
  expect(decisions.map(decision=>decision.owner).sort()).toEqual(['Lyra','Mira']);
  for(const page of room.pages)expect(await page.evaluate(()=>g.lyra.hp)).toBe(78);
  expect(await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(a=>a.enemy==='E028').map(a=>a.hero))).toEqual(['Mira']);
  await reload(room,1);await finishRound(room);
  for(const page of room.pages)await expect(page.getByRole('button',{name:'Suffer 2 damage',exact:true})).toHaveCount(0);
  await info.attach('affected-owners-choice-responses',{body:JSON.stringify(decisions,null,2),contentType:'application/json'});
  await evidence(info,room,[{enemy:'E028',clauses:['Terrifying Roar choice is delivered to each affected Hero owner','resolver and peer can choose different legal options','peer-selected 2 damage reaches canonical Hero Health','once-encounter receipt survives peer rejoin and prevents repeated Roar']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const distance of [0,1])test(`${multi?'Two clients':'Solo'}: E004 printed 1/2 Attack resolves as ${distance===0?'1 in melee':'2 at ranged distance'} through the actual damage pipeline`,async({browser},info)=>{
 const room=await setup(browser,{heroes:{Mira:{key:distance+',0'},Lyra:{key:'3,0'}},enemies:[{id:'E004',patch:{move:0}}]},multi);
 try{
  const actor=room.pages[0];await actor.locator('#board .tile .enemy').filter({hasText:'Goblin Scout'}).click();
  await expect(actor.locator('#enemyStats')).toContainText('Melee 1 · Ranged 2');
  await expect(actor.locator('#enemyStats')).toContainText('One normal Attack per activation. Extra Attacks or activations require an explicit ability, card, or Quest rule.');
  await actor.keyboard.press('Escape');
  // Exercise the minimum-Damage branch deliberately: die 1 + melee Attack 1
  // against Mira's Armor 2 still deals 1 without an explicit prevention effect.
  if(!multi&&distance===0)await actor.evaluate(()=>{Math.random=()=>0});
  await finishRound(room);
  const attacks=await room.pages[0].evaluate(()=>enemyAudit1074.attacks.filter(a=>a.enemy==='E004'));
  expect(attacks).toHaveLength(1);expect(attacks[0]).toMatchObject({hero:'Mira',key:'0,0',attackValue:distance===0?1:2});expect(Number.isFinite(attacks[0].die)).toBe(true);
  if(!multi&&distance===0)expect(attacks[0].die).toBe(1);
  expect(await actor.evaluate(()=>enemyAudit1074.activations.filter(a=>a.enemy==='E004').length)).toBe(1);
  const damage=Math.max(1,attacks[0].die+attacks[0].attackValue-2),expected=80-damage;expect(attacks[0].rawDamage).toBe(damage);
  for(const page of room.pages){expect(await page.evaluate(()=>runtimeHeroState('Mira').hp)).toBe(expected);expect(await page.evaluate(()=>g.lyra.hp)).toBe(80);expect(await page.evaluate(()=>ascStatusRules33627.has(g.tiles['0,0'].enemies[0],'Hidden'))).toBe(false)}
  await evidence(info,room,[{enemy:'E004',clauses:[distance===0?'printed 1/2 Attack uses 1 at the same Location':'printed 1/2 Attack uses 2 at a connected Location','inspector distinguishes the combat stat from the one-Attack activation limit','exactly one actual Attack and activation occur','actual reaction receives numeric Attack and dice values','canonical damage matches the selected printed Attack','Scout Ahead Hidden ends when the Scout attacks']}]);
 }finally{await room.close()}
});

test('Two clients: an ordinary E001 gets exactly one activation and one Attack with multiple legal Heroes despite in-flight reads and a peer rejoin',async({browser},info)=>{
 const room=await setup(browser,{enemies:[{id:'E001'}]},true);
 let completion;
 try{
  const actor=room.pages[0];await actor.evaluate(()=>{enemyAudit1074.pauseEnemy='E001'});
  completion=finishRound(room);await actor.waitForFunction(()=>enemyAudit1074.enemyGate?.paused);
  await canonical(room.pages[1]);await reload(room,1);
  await actor.evaluate(()=>enemyAudit1074.enemyGate.release());await completion;
  const attacks=await actor.evaluate(()=>enemyAudit1074.attacks.filter(e=>e.enemy==='E001'));
  expect(attacks).toHaveLength(1);expect(await actor.evaluate(()=>enemyAudit1074.activations.filter(e=>e.enemy==='E001').length)).toBe(1);
  expect(await actor.evaluate(()=>enemyAudit1074.packets.filter(m=>m.type==='ROUND_RESOLVE').length)).toBe(1);
  const committed=await actor.evaluate(state);
  for(const page of room.pages)expect(await page.evaluate(state)).toEqual(committed);
  await reload(room,1);await canonical(actor);
  expect(await actor.evaluate(state)).toEqual(committed);
  expect(await actor.evaluate(()=>enemyAudit1074.attacks.filter(e=>e.enemy==='E001').length)).toBe(1);
  await evidence(info,room,[{enemy:'E001',clauses:['multiple legal Heroes do not grant extra basic Attacks','exactly one normal activation and Attack per phase','concurrent state reads and peer rejoin do not restart the active Enemy or repeat its Attack']}]);
 }finally{await room.pages[0].evaluate(()=>enemyAudit1074.enemyGate?.release()).catch(()=>{});await completion?.catch(()=>{});await room.close()}
});

async function selectHeroicCharge(page,allies){
 const destination=page.getByRole('dialog',{name:'Heroic Charge: Choose a destination',exact:true});
 await destination.getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
 const choices=page.getByRole('dialog',{name:'Heroic Charge: Choose allies',exact:true});
 const names=await page.evaluate(allies=>allies.map(hero=>heroDisplayName(hero)),allies);
 for(const name of names)await choices.getByRole('button',{name,exact:true}).click();
 if(!allies.length)await choices.getByRole('button',{name:'Charge without allies',exact:true}).click();
}
function coordinatedOverlay(page){return page.locator('#reactionOverlay')}
async function acceptCoordinatedAttack(page){
 await coordinatedOverlay(page).getByRole('button',{name:/^Attack /}).click();
}
async function declineCoordinatedChoice(page){
 await coordinatedOverlay(page).getByRole('button',{name:'Decline',exact:true}).click();
}

for(const multi of [false,true])for(const accepts of [false,true])test(
 `${multi?'Two clients':'Solo'}: Coordinated Strike ${accepts?'moves the damaged survivor on Aldric’s choice':'spends its exact card when the allied owner declines'}`,
 async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],cards:{Aldric:['H001-013']},
  enemies:[{id:'E001',patch:{hp:12,max:12}}]},multi);
 const [sponsor,guest]=room.pages,ally=guest||sponsor;
 const read=page=>page.evaluate(()=>({
  actions:heroActionCount('Aldric'),allyActions:heroActionCount('Lyra'),
  held:g.heroHand.filter(x=>x.id==='H001-013').map(x=>x.uid),discard:g.heroDiscard.filter(x=>x.id==='H001-013').map(x=>x.uid),
  enemies:Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.filter(e=>enemyId322(e)==='E001').map(enemy=>({key,hp:enemy.hp}))),
  stage:ascCoordinatedStrike1061.current(g)?.stage??null,
 }));
 try{
  const before=await read(sponsor),uid=before.held[0],allyActions=multi?0:3;
  expect(before).toMatchObject({actions:3,allyActions,discard:[],enemies:[{key:'0,0',hp:12}],stage:null});
  await sponsor.evaluate(()=>playHandCard(g.heroHand.find(card=>card.id==='H001-013')));
  await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toBeVisible();
  if(multi){
   await expect(coordinatedOverlay(sponsor)).toBeHidden();
   await reload(room,1);
   await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toBeVisible();
  }else{
   await reload(room);
   await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toBeVisible();
  }
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({actions:1,allyActions,held:[],discard:[uid],stage:'ally'});
  if(accepts){
   await acceptCoordinatedAttack(ally);
   await expect(coordinatedOverlay(sponsor).getByRole('button',{name:/^Move .*Enemy rules road 1$/})).toBeVisible();
   if(multi){
    await expect(coordinatedOverlay(ally)).toBeHidden();
    await reload(room,0,{claimTurn:false});
   }
   await coordinatedOverlay(sponsor).getByRole('button',{name:/^Move .*Enemy rules road 1$/}).click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({actions:1,allyActions,held:[],discard:[uid],stage:null,enemies:[{key:'1,0',hp:9}]});
  }else{
   await declineCoordinatedChoice(ally);
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({actions:1,allyActions,held:[],discard:[uid],stage:null,enemies:[{key:'0,0',hp:12}]});
   await expect(coordinatedOverlay(sponsor)).toBeHidden();
  }
  const result=await read(sponsor);
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await read(page)).toEqual(result);
  await evidence(info,room,[{card:'H001-013',clauses:['the exact paid card remains in Aldric’s discard through rejoin',
   accepts?'the allied owner accepts one Basic Attack, then only Aldric chooses a legal Move after positive damage':
    'the allied owner may decline with no Attack, damage, or forced movement']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ058 ${multi?'Room':'Solo'} native Coordinated Strike fires the allied Ballista`,async({browser},info)=>{
 const hero=multi?'Lyra':'Rowan',enemyId=multi?'E031':'E001',barrier={name:'Barrier',remaining:2};
 const room=await setup(browser,{party:['Aldric',hero],cards:{Aldric:['H001-013']},heroes:{[hero]:{key:'2,0'}},
  turnActions:{[hero]:0},equipped:{[hero]:{Weapon:'EQ058'}},enemies:[
   {id:enemyId,key:'2,0',patch:{hp:24,max:24,armor:18,conditions:[barrier]}},
   {id:'E002',key:'1,0',patch:{hp:17,max:17}},
  ]},multi);
 const [sponsor,guest]=room.pages,ally=guest||sponsor;
 const read=page=>page.evaluate(({hero,enemyId})=>{
  const target=g.tiles['2,0'].enemies.find(enemy=>enemyId322(enemy)===enemyId);
  return {actions:heroActionCount('Aldric'),allyActions:heroActionCount(hero),
   card:g.heroHand.find(card=>card.id==='H001-013')?.uid??null,
   discarded:g.heroDiscard.find(card=>card.id==='H001-013')?.uid??null,
   health:target.hp,barrier:target.conditions.find(condition=>ascStatusRules33627.name(condition)==='Barrier'),
   nonlocal:g.tiles['1,0'].enemies[0].hp,stage:ascCoordinatedStrike1061.current(g)?.stage??null,
   copy:ascEnemyHeroAttack1074.arcaneBallistaCopy(g,hero),spent:g.arcaneBallistaExhausted1061??null};
 },{hero,enemyId});
 try{
  const before=await read(sponsor);
  expect(before).toMatchObject({actions:3,allyActions:0,card:expect.any(String),discarded:null,health:24,barrier,nonlocal:17,
   stage:null,copy:'EQ058',spent:null});
  const damage=await ally.evaluate(hero=>heroAttackValueFor(hero),hero);
  await sponsor.locator('#hand').getByRole('button',{name:/^Coordinated Strike/}).click();
  await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toHaveCount(1);
  if(multi){
   await expect(coordinatedOverlay(sponsor)).toBeHidden();
   await reload(room,1,{claimTurn:false});
   await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toHaveCount(1);
  }
  await acceptCoordinatedAttack(ally);
  const paid={...before,actions:1,card:null,discarded:before.card,spent:{EQ058:true},
   health:multi?24:24-damage,stage:multi?null:'move'};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  if(multi){
   await expect(coordinatedOverlay(sponsor)).toBeHidden();
   const wire=await sponsor.evaluate(()=>enemyAudit1074.commands.flatMap(row=>row.message.data.enemyEvents1074||[])
    .find(event=>event.attack?.grant?.cardId==='H001-013'));
   expect(wire).toMatchObject({afterDamage:0,attack:{attackerId:hero,weaponId:'EQ058',damageType:'Force',ranged:false,
    weaponAttack:true,arcaneBallista1061:{copy:'EQ058'},grant:{cardUid:before.card,byHero:'Aldric'}}});
   expect((await canonical(ally)).arcaneBallistaExhausted1061).toEqual({EQ058:true});
  }else await declineCoordinatedChoice(sponsor);
  await reload(room,multi?1:0,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({...paid,stage:null});
  await info.attach('coordinated-strike-ballista',{body:JSON.stringify({before,paid,after:await read(ally)}),contentType:'application/json'});
 }finally{await room.close();}
});

test('Two clients: actual Coordinated Strike grants Lyra one Attack through E015 defense and preserves its spent defense for her later turn',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],cards:{Aldric:['H001-013']},enemies:[{id:'E015'}]},true);
 try{
  const actor=room.pages[0],cost=await actor.evaluate(()=>g.heroHand.find(c=>c.id==='H001-013').cost);
  await actor.evaluate(()=>playHandCard(g.heroHand.find(c=>c.id==='H001-013')));
  await acceptCoordinatedAttack(room.pages[1]);
  const read=page=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E015').hp,receipt:g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E015').enemyState1074?.receipts?.VeteranWarrior,aldric:heroActionCount('Aldric'),lyra:heroActionCount('Lyra'),discarded:g.heroDiscard.some(c=>c.id==='H001-013')}));
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({hp:14,receipt:'3',aldric:3-cost,lyra:0,discarded:true});
  const proofs=await actor.evaluate(()=>enemyAudit1074.commands.flatMap(c=>c.message.data.enemyEvents1074||[]).filter(e=>e.attack?.grant?.cardId==='H001-013'));
  expect(proofs).toHaveLength(1);expect(proofs[0].attack.attackerId).toBe('Lyra');expect(proofs[0].afterDamage).toBe(0);
  await reload(room,1);await actor.evaluate(()=>ascRoomTurn33618.end());const ally=await claim(room,'Lyra');await ally.locator('#attack').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E015').hp,actions:heroActionCount('Lyra')}))).toEqual({hp:12,actions:2});
  await evidence(info,room,[{enemy:'E015',clauses:['actual Coordinated Strike grants exactly one allied basic Attack during Aldric’s turn','the canonical card grant carries the real card UID and spends Aldric’s printed cost','zero-damage allied Attack consumes Veteran Warrior','Lyra’s later ordinary Attack after rejoin is not reduced again']}]);
 }finally{await room.close()}
});

test('Two clients: actual Heroic Charge commits both Heroes movement before its two explicitly granted Attacks against E015',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],cards:{Aldric:['H001-020']},enemies:[{id:'E015',key:'1,0'}]},true);
 try{
  const actor=room.pages[0],cost=await actor.evaluate(()=>g.heroHand.find(c=>c.id==='H001-020').cost);
  await actor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
  await selectHeroicCharge(actor,['Lyra']);
  const ally=room.pages[1];
  await expect(coordinatedOverlay(ally)).toBeHidden();
  await acceptCoordinatedAttack(actor);
  await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toBeVisible();
  await expect(coordinatedOverlay(actor)).toBeHidden();
  await acceptCoordinatedAttack(ally);
  const read=page=>page.evaluate(()=>({aldric:{...heroPos('Aldric'),actions:heroActionCount('Aldric')},lyra:{...heroPos('Lyra'),actions:heroActionCount('Lyra')},hp:g.tiles['1,0'].enemies.find(e=>enemyId322(e)==='E015')?.hp,discarded:g.heroDiscard.some(c=>c.id==='H001-020')}));
  for(const page of room.pages){await expect.poll(()=>read(page)).toMatchObject({aldric:{x:1,y:0,actions:3-cost},lyra:{x:1,y:0,actions:0},discarded:true});await expect.poll(async()=>(await read(page)).hp).toBeLessThan(14)}
  const proofs=await actor.evaluate(()=>enemyAudit1074.commands.flatMap(c=>c.message.data.enemyEvents1074||[]).filter(e=>e.attack?.grant?.cardId==='H001-020'));
  expect(proofs).toHaveLength(2);expect(proofs.map(e=>e.attack.attackerId).sort()).toEqual(['Aldric','Lyra']);expect(new Set(proofs.map(e=>e.attack.grant.resolutionId)).size).toBe(1);
  const committed=await read(actor);await reload(room,1);await canonical(actor);for(const page of room.pages)expect(await read(page)).toEqual(committed);
  expect(await actor.evaluate(()=>enemyAudit1074.packets.filter(m=>m.type==='COMBAT_COMMAND_REJECTED'||m.type==='HERO_COMMAND_REJECTED'))).toEqual([]);
  await evidence(info,room,[{enemy:'E015',clauses:['Heroic Charge commits both chosen Heroes to the selected connected Location','one explicit card play grants Aldric and exactly one ally an Attack','each owner accepts their Attack and both canonical proofs use the real same card resolution','Enemy damage and Hero movement survive rejoin without rejected gameplay commands']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ058 ${multi?'Room':'Solo'} native Heroic Charge fires ${multi?'Lyra’s':'Aldric’s'} Ballista`,async({browser},info)=>{
 const shooter=multi?'Lyra':'Aldric',enemyId=multi?'E031':'E001',cardId='H001-020';
 const barrier={name:'Barrier',remaining:2},heroes=['Aldric','Lyra'];
 const room=await setup(browser,{party:heroes,cards:{Aldric:[cardId]},turnActions:{Lyra:0},
  equipped:{[shooter]:{Weapon:'EQ058'}},enemies:[
   {id:enemyId,key:'1,0',patch:{hp:24,max:24,armor:18,conditions:[barrier]}},
   {id:'E002',key:'2,0',patch:{hp:17,max:17}},
  ]},multi);
 const [sponsor,guest]=room.pages,ally=guest||sponsor;
 const read=page=>page.evaluate(({shooter,enemyId,cardId,heroes})=>{
  const status=ascStatusRules33627,target=g.tiles['1,0'].enemies.find(enemy=>enemyId322(enemy)===enemyId);
  return {heroes:Object.fromEntries(heroes.map(hero=>[hero,{position:heroPos(hero),actions:heroActionCount(hero),
   inspired:status.has(status.body(g,hero),'Inspired')}])),
   card:g.heroHand.find(row=>row.id===cardId)?.uid??null,discarded:g.heroDiscard.find(row=>row.id===cardId)?.uid??null,
   health:target.hp,barrier:target.conditions.find(condition=>status.name(condition)==='Barrier'),nonlocal:g.tiles['2,0'].enemies[0].hp,
   stage:ascHeroicCharge1061.current(g)?.stage??null,
   copy:ascEnemyHeroAttack1074.arcaneBallistaCopy(g,shooter),spent:g.arcaneBallistaExhausted1061??null};
 },{shooter,enemyId,cardId,heroes});
 try{
  const before=await read(sponsor);
  expect(before).toMatchObject({heroes:{Aldric:{actions:3},Lyra:{actions:0}},card:expect.any(String),discarded:null,
   health:24,barrier,nonlocal:17,stage:null,copy:'EQ058',spent:null});
  await sponsor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
  await selectHeroicCharge(sponsor,['Lyra']);
  const paid={...before,heroes:{Aldric:{position:{x:1,y:0},actions:1,inspired:true},Lyra:{position:{x:1,y:0},actions:0,inspired:true}},
   card:null,discarded:before.card,stage:'self-choice'};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  await expect(coordinatedOverlay(sponsor).getByRole('button',{name:/^Attack /})).toHaveCount(1);
  if(multi){
   await expect(coordinatedOverlay(ally)).toBeHidden();
   await declineCoordinatedChoice(sponsor);
   await expect(coordinatedOverlay(sponsor)).toBeHidden();
   await reload(room,1,{claimTurn:false});
   await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toHaveCount(1);
  }
  const damage=await sponsor.evaluate(hero=>heroAttackValueFor(hero),shooter);
  await acceptCoordinatedAttack(multi?ally:sponsor);
  const shot={...paid,health:multi?24:24-damage,spent:{EQ058:true},stage:multi?null:'ally-choice'};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(shot);
  if(multi){
   const wire=await sponsor.evaluate(cardId=>enemyAudit1074.commands.flatMap(row=>row.message.data.enemyEvents1074||[])
    .filter(event=>event.attack?.grant?.cardId===cardId),cardId);
   expect(wire).toHaveLength(1);
   expect(wire[0]).toMatchObject({afterDamage:0,attack:{attackerId:shooter,weaponId:'EQ058',damageType:'Force',ranged:false,
    weaponAttack:true,arcaneBallista1061:{copy:'EQ058'},grant:{cardUid:before.card,byHero:'Aldric'}}});
   expect((await canonical(ally)).arcaneBallistaExhausted1061).toEqual({EQ058:true});
  }else await declineCoordinatedChoice(sponsor);
  await reload(room,multi?1:0,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({...shot,stage:null});
  await info.attach('heroic-charge-ballista',{body:JSON.stringify({before,paid,shot,after:await read(ally)}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Three clients':'Solo'}: Heroic Charge moves two selected allies, lets the selected owner decline, and expires its own Inspired`,async({browser},info)=>{
 test.setTimeout(120000);
 const room=await setup(browser,{party:['Aldric','Lyra','Mira'],threeClients:true,cards:{Aldric:['H001-020']},
  heroes:{Lyra:{conditions:['Inspired']}},enemies:[{id:'E001',key:'1,0',patch:{hp:20,max:20,attack:0,move:0,conditions:['Rooted','Stunned']}}]},multi);
 const [actor,lyra,mira]=room.pages,miraOwner=mira||actor;
 const read=page=>page.evaluate(()=>{
  const S=ascStatusRules33627;
  return {heroes:Object.fromEntries(['Aldric','Lyra','Mira'].map(hero=>{
    const unit=S.body(g,hero);
    const sources=unit.statusDurations33628?.Inspired?.sources||[];
    return [hero,{position:heroPos(hero),inspired:S.has(unit,'Inspired'),charge:sources.some(source=>source.source==='H001-020')}];
   })),
   actions:heroActionCount('Aldric'),card:g.heroDiscard.find(c=>c.id==='H001-020')?.uid,
   stage:ascHeroicCharge1061.current(g)?.stage??null,
   enemy:g.tiles['1,0'].enemies[0]?.hp};
 });
 try{
  const uid=await actor.evaluate(()=>g.heroHand.find(card=>card.id==='H001-020').uid);
  await actor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
  await selectHeroicCharge(actor,['Lyra','Mira']);
  const moved=Object.fromEntries(['Aldric','Lyra','Mira'].map(hero=>[hero,{position:{x:1,y:0},inspired:true,charge:true}]));
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({heroes:moved,actions:1,card:uid,stage:'self-choice',enemy:20});
  if(multi){
   await expect(coordinatedOverlay(lyra)).toBeHidden();
   await expect(coordinatedOverlay(mira)).toBeHidden();
   await reload(room,0,{claimTurn:false});
  }else await reload(room);
  await declineCoordinatedChoice(actor);
  await coordinatedOverlay(actor).getByRole('button',{name:'Offer Attack to Mira',exact:true}).click();
  await expect(coordinatedOverlay(miraOwner).getByRole('button',{name:/^Attack /})).toBeVisible();
  if(multi){
   await expect(coordinatedOverlay(lyra)).toBeHidden();
   await expect(coordinatedOverlay(actor)).toBeHidden();
   await reload(room,2);
  }
  await declineCoordinatedChoice(miraOwner);
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({heroes:moved,actions:1,card:uid,stage:null,enemy:20});
  const closed=await read(actor);
  await finishRound(room);
  if(multi){
   await claim(room,'Lyra');
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({heroes:moved});
   await lyra.evaluate(()=>ascRoomTurn33618.end());
   await claim(room,'Aldric');
  }
  const expired={Aldric:{inspired:false,charge:false},Lyra:{inspired:true,charge:false},Mira:{inspired:false,charge:false}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({heroes:expired});
  await info.attach('heroic-charge-three-hero-ownership-and-expiry',{body:JSON.stringify({multi,uid,closed,expired:await read(actor)},null,2),
   contentType:'application/json'});
 }finally{await room.close()}
});

test('Two clients: Heroic Charge gives the Hexwood Wand owner a Basic Shadow Attack and spends Hex Focus once in the Round',async({browser},info)=>{
 const hero='Mordren',weapon='EQ123',cardId='H001-020';
 const room=await setup(browser,{party:['Aldric',hero],keepStartingEquipment:hero,
  cards:{Aldric:[cardId]},enemies:[{id:'E001',key:'1,0',patch:{hp:35,max:35,armor:0,conditions:['Rooted']}}]},true);
 const [sponsor,owner]=room.pages;
 const read=async()=>{
  const game=await canonical(sponsor),enemy=game.tiles['1,0'].enemies[0],body=game.heroRuntimeStates[hero];
  return {round:game.round,hp:enemy.hp,rooted:enemy.conditions.includes('Rooted'),weapon:game.equipped[hero].Weapon,
   aldricActions:game.actions,allyActions:body.actions,hex:game.enemyRules1074?.receipts?.hexFocus1061?.[hero]??null,
   aldricKey:game.hero.x+','+game.hero.y,allyKey:body.x+','+body.y,discard:game.heroDiscard.map(card=>card.uid),
   charge:game.enemyRules1074?.heroicCharge1061?.stage??null};
 };
 const attackEvents=(page,card)=>page.evaluate(({hero,card})=>enemyAudit1074.commands
  .filter(({message})=>message.type==='COMBAT_COMMAND')
  .flatMap(({message})=>message.data.enemyEvents1074||[])
  .filter(event=>event.attack?.isAttack&&event.attack.attackerId===hero&&
   (card===null?!event.attack.grant:event.attack.grant?.cardId===card)),{hero,card});
 try{
  const before=await read();
  const cardUid=await sponsor.evaluate(cardId=>g.heroHand.find(card=>card.id===cardId).uid,cardId);
  expect(before).toMatchObject({hp:35,rooted:true,weapon,aldricActions:3,allyActions:0,
   hex:null,aldricKey:'0,0',allyKey:'0,0',charge:null});
  await sponsor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
  await selectHeroicCharge(sponsor,['Mordren']);
  await expect(coordinatedOverlay(owner)).toBeHidden();
  await declineCoordinatedChoice(sponsor);
  await expect(coordinatedOverlay(owner).getByRole('button',{name:/^Attack /})).toBeVisible();
  await expect(coordinatedOverlay(sponsor)).toBeHidden();
  await expect.poll(read).toMatchObject({hp:35,hex:null,aldricActions:1,allyActions:0,
   aldricKey:'1,0',allyKey:'1,0',discard:[cardUid],charge:'ally-choice'});
  expect(await attackEvents(sponsor,cardId)).toEqual([]);
  await acceptCoordinatedAttack(owner);
  await expect.poll(read).toMatchObject({round:before.round,aldricActions:1,allyActions:0,charge:null,
   hex:{round:before.round,eventId:expect.any(String)}});
  const first=await read(),[granted]=await attackEvents(sponsor,cardId);
  expect(await attackEvents(sponsor,cardId)).toHaveLength(1);
  expect(granted).toMatchObject({attack:{equipmentCard1061:'BASIC',weaponId:weapon,weaponAttack:true,
   damageType:'Shadow',eventId:first.hex.eventId,hexFocus1061:{round:before.round},
   grant:{cardId,cardUid,byHero:'Aldric',resolutionId:expect.any(String)}}});
  expect(granted.afterDamage).toBe(granted.incoming+1);
  expect(first.hp).toBe(before.hp-granted.afterDamage);
  await sponsor.evaluate(()=>ascRoomTurn33618.end());
  await claim(room,hero);
  const ownTurn=await read();
  expect(ownTurn).toMatchObject({round:before.round,allyActions:3,hex:first.hex,rooted:true});
  const basic=owner.locator('#attack');
  await expect(basic).toBeEnabled();await basic.click();
  await expect.poll(read).toMatchObject({round:before.round,allyActions:2,hex:first.hex});
  const final=await read(),[ordinary]=await attackEvents(owner,null);
  expect(await attackEvents(owner,null)).toHaveLength(1);
  expect(ordinary).toMatchObject({attack:{equipmentCard1061:'BASIC',weaponId:weapon,weaponAttack:true,damageType:'Shadow'}});
  expect(ordinary.attack.hexFocus1061).toBeUndefined();
  expect(ordinary.afterDamage).toBe(ordinary.incoming);
  expect(final.hp).toBe(first.hp-ordinary.afterDamage);
  await info.attach('heroic-charge-hexwood-wand-receipts',{body:JSON.stringify({before,first,granted,ownTurn,final,ordinary},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const firstCardId of ['H001-013','H001-020']){
 const coordinated='H001-013',charge='H001-020',holder='Lyra';
 const cardName=firstCardId===coordinated?'Coordinated Strike':'Heroic Charge';
 test(`Two clients: LT147 ${cardName} spends one Dragonfire Ember shared with the later allied grant in the same Round`,async({browser},info)=>{
  const firstLocation=firstCardId===coordinated?'0,0':'1,0';
  const order=[firstCardId,firstCardId===coordinated?charge:coordinated];
  const room=await setup(browser,{party:['Aldric',holder],emberOwner:holder,turnActions:{Aldric:5},
   cards:{Aldric:order},enemies:[{id:'E001',key:firstLocation,patch:{hp:40,max:40,armor:0}}]},true);
  const [sponsor,ally]=room.pages;
  const read=async(page=sponsor)=>{
   const game=await canonical(page);
   const [enemy]=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]);
   const key=Object.entries(game.tiles).find(([,tile])=>(tile.enemies||[]).includes(enemy))?.[0];
   const copies=hero=>(game.inventory[hero]||[]).filter(row=>row.id==='LT147').reduce((total,row)=>total+row.qty,0);
   return {round:game.round,hp:enemy.hp,enemyKey:key,enemyUid:enemy.enemyUid1074||enemy.roomEnemyId3301,
    enemyRoomId:enemy.roomEnemyId3301,aldricActions:game.actions,lyraActions:game.lyra.actions,
    ember:game.dragonfireEmber1061||{},lyraCopies:copies(holder),aldricCopies:copies('Aldric'),
    stock:game.lootDeck.filter(id=>id==='LT147').length,
    cast:game.heroDiscard.filter(row=>order.includes(row.id)).map(({id,uid})=>({id,uid})),
    coordination:game.enemyRules1074?.coordinatedStrike1061?.stage??null,
    charge:game.enemyRules1074?.heroicCharge1061?.stage??null};
  };
  const sent=(page,cardId)=>page.evaluate(({holder,cardId})=>enemyAudit1074.commands
   .filter(({message})=>message.type==='COMBAT_COMMAND')
   .flatMap(({message})=>message.data.enemyEvents1074||[])
   .filter(event=>event.attack?.isAttack&&event.attack.attackerId===holder&&event.attack.grant?.cardId===cardId),
  {holder,cardId});
  try{
   const cards=await sponsor.evaluate(ids=>Object.fromEntries(g.heroHand.filter(card=>ids.includes(card.id))
    .map(card=>[card.id,{id:card.id,uid:card.uid}])),order);
   const before=await read();
   expect(before).toMatchObject({hp:40,enemyKey:firstLocation,aldricActions:5,lyraActions:0,
    ember:{},lyraCopies:1,aldricCopies:0,stock:0,cast:[]});
   const grant=async(cardId,first)=>{
    if(cardId===charge){
     await sponsor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
     await selectHeroicCharge(sponsor,['Lyra']);
     await expect(coordinatedOverlay(ally)).toBeHidden();
     await declineCoordinatedChoice(sponsor);
    }else await sponsor.evaluate(id=>playHandCard(g.heroHand.find(card=>card.id===id)),cardId);
    await expect(coordinatedOverlay(ally).getByRole('button',{name:/^Attack /})).toBeVisible();
    await expect(coordinatedOverlay(sponsor)).toBeHidden();
    await acceptCoordinatedAttack(ally);
    if(cardId===coordinated){
     if(first)await coordinatedOverlay(sponsor).getByRole('button',{name:/^Move .*Enemy rules road 1$/}).click();
     else await declineCoordinatedChoice(sponsor);
    }
    await expect.poll(read).toMatchObject({round:before.round,enemyKey:'1,0',aldricActions:first?3:1,
     lyraActions:0,coordination:null,charge:null});
    const events=await sent(sponsor,cardId);
    expect(events).toHaveLength(1);
    expect(await sent(ally,cardId)).toEqual([]);
    expect(events[0]).toMatchObject({enemyId:before.enemyRoomId,attack:{attackerId:holder,
     grant:{cardId,cardUid:cards[cardId].uid,byHero:'Aldric',resolutionId:expect.any(String)}}});
    return events[0];
   };
   const opening=await grant(order[0],true),firstState=await read();
   expect(opening.incoming).toBeGreaterThan(0);
   expect(opening.attack.dragonfireEmber1061).toBe(true);
   expect(opening.afterDamage).toBe(opening.incoming+1);
   expect(firstState).toMatchObject({hp:before.hp-opening.incoming-1,cast:[cards[order[0]]],
    ember:{[holder]:{round:before.round,enemyUid:before.enemyUid,eventId:opening.attack.eventId}},
    lyraCopies:1,aldricCopies:0,stock:0});
   expect(firstState.hp).toBeGreaterThan(0);
   expect(Object.keys(firstState.ember)).toEqual([holder]);
   await reload(room,1);
   expect(await read(ally)).toEqual(firstState);
   const repeat=await grant(order[1],false),final=await read();
   expect(repeat.incoming).toBeGreaterThan(0);
   expect(repeat.attack.grant.resolutionId).not.toBe(opening.attack.grant.resolutionId);
   expect(repeat.attack.dragonfireEmber1061).toBeUndefined();
   expect(repeat.afterDamage).toBe(repeat.incoming);
   expect(final).toEqual({...firstState,hp:firstState.hp-repeat.incoming,aldricActions:1,cast:order.map(id=>cards[id])});
   expect(await read(ally)).toEqual(final);
   for(const page of room.pages)expect(await page.evaluate(()=>enemyAudit1074.packets
    .filter(message=>message.type==='COMBAT_COMMAND_REJECTED'))).toEqual([]);
   await info.attach('lt147-shared-round-allied-grant-receipts',{
    body:JSON.stringify({before,opening,firstState,repeat,final},null,2),contentType:'application/json',
   });
  }finally{await room.close()}
 });
}

test('Two clients: EQ114 caps allied Coordinated Strike and preserves Heroic Charge movement after rejoin',async({browser},info)=>{
 test.setTimeout(75000);
 const room=await setup(browser,{party:['Aldric','Lyra'],turnActions:{Aldric:6},aldricLeylineDiscount:true,
  cards:{Aldric:['H001-013','H001-018','H001-020']},equipped:{Lyra:{Weapon:'EQ114'}},
  enemies:[{id:'E001',patch:{hp:10,max:10}},{id:'E020',key:'1,0',patch:{hp:40,max:40}}]},true);
 const [actor,ally]=room.pages,coordinated='H001-013',recovery='H001-018',charge='H001-020';
 const read=page=>page.evaluate(()=>{
  const ledger=g.enemyRules1074?.receipts?.wargHunter1061?.Lyra;
  return {owner:ascRoomTurn33618.state()?.turnHero,shots:ledger?.attacks.length??0,turn:ledger?.turn??null,
   blocked:ascEnemyWorld1074.wargHunterAttackBlocked(g,'Lyra'),aldric:heroActionCount('Aldric'),lyra:heroActionCount('Lyra'),
   aldricLocation:{...heroPos('Aldric')},lyraLocation:{...heroPos('Lyra')},lyraInspired:!!g.lyra.inspired||heroHasCondition('Lyra','Inspired'),
   goblin:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001')?.hp??0,
   wolf:g.tiles['1,0'].enemies.find(enemy=>enemyId322(enemy)==='E020')?.hp,
   held:g.heroHand.filter(card=>card.id==='H001-013').map(card=>card.uid),
   discarded:g.heroDiscard.filter(card=>['H001-013','H001-018','H001-020'].includes(card.id)).map(card=>card.uid)};
 });
 const play=id=>actor.evaluate(cardId=>playHandCard(g.heroHand.find(card=>card.id===cardId)),id);
 try{
  const cards=await actor.evaluate(()=>g.heroHand.map(({id,uid,cost})=>({id,uid,cost})));
  expect(cards.map(card=>[card.id,card.cost])).toEqual([[coordinated,2],[recovery,1],[charge,2]]);
  expect(new Set(cards.map(card=>card.uid)).size).toBe(3);
  const [physicalStrike,veteransResolve,heroicCharge]=cards.map(card=>card.uid);
  const before=await read(actor);
  expect(before).toMatchObject({owner:'Aldric',shots:0,aldric:6,lyra:0,goblin:10,wolf:40,held:[physicalStrike],discarded:[]});
  await play(coordinated);
  await acceptCoordinatedAttack(ally);
  await declineCoordinatedChoice(actor);
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>ascCoordinatedStrike1061.current(g))).toBeNull();
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({owner:'Aldric',shots:1,
   blocked:false,aldric:5,lyra:0,held:[],discarded:[physicalStrike]});
  await play(recovery);
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({owner:'Aldric',shots:1,
   blocked:false,aldric:4,lyra:0,held:[physicalStrike],discarded:[veteransResolve]});
  await play(coordinated);
  await acceptCoordinatedAttack(ally);
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>ascCoordinatedStrike1061.current(g))).toBeNull();
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({owner:'Aldric',shots:2,
   blocked:true,aldric:2,lyra:0,held:[],discarded:[veteransResolve,physicalStrike]});
  const cap=await read(actor);
  expect(cap.goblin).toBeLessThan(before.goblin);
  expect(cap.turn).toBeTruthy();
  await reload(room,1);
  expect(await read(ally)).toEqual(cap);

  const prompts=[];
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  await actor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
  await selectHeroicCharge(actor,['Lyra']);
  await declineCoordinatedChoice(actor);
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>ascHeroicCharge1061.current(g))).toBeNull();
  await expect(coordinatedOverlay(ally)).toBeHidden();
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({shots:2,turn:cap.turn,
   aldric:0,lyra:0,aldricLocation:{x:1,y:0},lyraLocation:{x:1,y:0},lyraInspired:true,
   goblin:cap.goblin,wolf:40,discarded:[veteransResolve,physicalStrike,heroicCharge]});
  expect(prompts).toEqual([]);
  const proofs=await actor.evaluate(()=>enemyAudit1074.commands.flatMap(({message})=>message.data.enemyEvents1074||[])
   .filter(event=>['H001-013','H001-020'].includes(event.attack?.grant?.cardId))
   .map(({attack})=>({hero:attack.attackerId,id:attack.grant.cardId,uid:attack.grant.cardUid,resolution:attack.grant.resolutionId})));
  expect(proofs.map(({resolution,...proof})=>proof)).toEqual(Array.from({length:2},()=>({hero:'Lyra',id:coordinated,uid:physicalStrike})));
  expect(new Set(proofs.map(proof=>proof.resolution)).size).toBe(2);
  await info.attach('warg-allied-turn-native',{
   body:JSON.stringify({cards,before,cap,after:await read(actor),prompts,proofs},null,2),contentType:'application/json',
  });
 }finally{await room.close()}
});

for(const multi of [false,true])for(const allyActions of [0,1])test(`${multi?'Two clients':'Solo'}: Shepherd the Faithful ${allyActions?'pays the affected ally Move surcharge exactly once':'refuses all movement and payment when the affected ally lacks the surcharge Action'}`,async({browser},info)=>{
 const room=await setup(browser,{party:['Elara','Lyra'],turnActions:{Lyra:allyActions},cards:{Elara:['H003-016']},enemies:[{id:'E020'}],priorEnemyDamage:[{id:'E020',hero:'Lyra',amount:1,sourceDefeated:true}]},multi);
 try{
  const actor=room.pages[0];await actor.waitForFunction(()=>window.ascHealingSummons33627);
  const read=page=>page.evaluate(()=>({elara:{...heroPos('Elara'),actions:heroActionCount('Elara')},lyra:{...heroPos('Lyra'),actions:heroActionCount('Lyra')},held:runtimeHeroState('Elara').hand.filter(c=>c.id==='H003-016').length,discarded:runtimeHeroState('Elara').discard.filter(c=>c.id==='H003-016').length,penalties:g.enemyRules1074.effects.filter(e=>e.type==='movePenalty'&&e.targetId==='Lyra').length}));
  const before=await read(actor);expect(before.penalties).toBe(1);expect(before.lyra.actions).toBe(allyActions);
  const result=await actor.evaluate(()=>playExtraCard(runtimeHeroState('Elara').hand.find(c=>c.id==='H003-016')));
  if(!allyActions){expect(result.error).toContain('Lyra needs 1 additional Action');for(const page of room.pages)expect(await read(page)).toEqual(before)}
  else{
   const expected={elara:{x:-1,y:0,actions:2},lyra:{x:-1,y:0,actions:0},held:0,discarded:1,penalties:0};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
   await reload(room,multi?1:0);for(const page of room.pages)expect(await read(page)).toEqual(expected);
  }
  await evidence(info,room,[{enemy:'E020',clauses:[allyActions?'a real ally movement card charges the affected ally surcharge and consumes Hamstring once':'insufficient ally Actions refuses the entire card before either Hero moves or pays','card-granted ally movement uses the same Enemy rules as ordinary movement',...(multi?['inactive ally Actions and moved positions remain canonical across both owners']:[])]}]);
 }finally{await room.close()}
});

test('H012-014 Too Angry to Fall waits for Attack mitigation and pays its physical card only once', async ({ browser }) => {
 const room = await setup(browser, {
  party: ['Lyra', 'Garruk'], turnActions: { Lyra: 3, Garruk: 2 },
  heroes: { Lyra: { key: '2,0' }, Garruk: { hp: 1, conditions: ['Protected'] } },
  cards: { Garruk: ['H012-014'] }, equipped: { Garruk: { Armor: 'EQ082' } },
  enemies: Array.from({length: 3}, () => ({ id: 'E001', patch: { attack: 0, move: 0, range: 0 } })),
 });
 const page = room.pages[0], prompts = [];
 try {
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>{
   if (dialog.message().includes('Too Angry to Fall')) {
    prompts.push(dialog.message());
    return dialog.accept();
   }
   return dialog.dismiss();
  });
  const result = await page.evaluate(async () => {
   const garruk=runtimeHeroState('Garruk'), card=garruk.hand.find(card=>card.id==='H012-014');
   const read=()=>({hp:garruk.hp,actions:garruk.actions,conditions:garruk.conditions.slice(),
    hand:garruk.hand.map(card=>card.uid),discard:garruk.discard.map(card=>card.uid),
    receipt:structuredClone(g.tooAngryToFall1061||null)});
   g.phase='World Phase';
   Math.random=()=>0;
   await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
   const mitigated=read();
   await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[1]);
   const saved=read();
   // Put the same physical copy back on top and draw it through the real Hero Deck.
   garruk.deck.unshift(garruk.discard.splice(garruk.discard.indexOf(card),1)[0]);
   drawCardsForHero('Garruk',1);
   await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[2]);
   return {uid:card.uid,mitigated,saved,spent:read()};
  });
  expect(result.mitigated).toEqual({hp:1,actions:2,conditions:[],hand:[result.uid],discard:[],receipt:null});
  expect(result.saved).toMatchObject({hp:1,actions:1,hand:[],discard:[result.uid],
   receipt:{cardId:'H012-014',cardUid:result.uid,before:1,damage:1,health:1,cost:1}});
  expect(result.spent).toMatchObject({hp:0,discard:[],hand:[result.uid],receipt:result.saved.receipt});
  expect(prompts).toHaveLength(1);
 } finally {await room.close()}
});

for (const condition of ['Bleeding','Poisoned','Burning']) {
 test(`H012-014 Too Angry to Fall settles a lethal ${condition} tick and keeps its Action payment`, async ({ browser }) => {
  const room=await setup(browser,{
   party:['Lyra','Garruk'],turnActions:{Lyra:3,Garruk:3},
   heroes:{Garruk:{hp:1,conditions:[condition]}},cards:{Garruk:['H012-014']},
  });
  const page=room.pages[0],prompts=[];
  try {
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    if (dialog.message().includes('Too Angry to Fall')) {
     prompts.push(dialog.message());return dialog.accept();
    }
    return dialog.dismiss();
   });
   const result=await page.evaluate(condition=>{
    const body=runtimeHeroState('Garruk'),uid=body.hand[0].uid;
    const start=ascStatus33627.heroStart('Garruk');
    const end=condition==='Burning'?ascStatus33627.heroEnd('Garruk'):null;
    return {uid,hp:body.hp,actions:body.actions,discard:body.discard.map(card=>card.uid),
     receipt:g.tooAngryToFall1061,tick:(end||start)?.events.find(event=>event.status===condition)};
   },condition);
   expect(result).toMatchObject({hp:1,actions:2,discard:[result.uid],
    receipt:{cardId:'H012-014',cardUid:result.uid,sourceId:condition,before:1,damage:1,health:1,cost:1},
    tick:{status:condition,kind:'damage',amount:0}});
   expect(prompts).toHaveLength(1);
  } finally {await room.close()}
 });
}

async function answerGarrukEnemySurvival(worker,owner,uid,accept=true){
 const choice=owner.getByRole('dialog',{name:'Too Angry to Fall',exact:true});
 await expect(choice).toContainText('would reduce Garruk to 0 Health.');
 await expect(worker.getByRole('dialog',{name:'Too Angry to Fall',exact:true})).toHaveCount(0);
 const held=await owner.evaluate(()=>{
  const body=runtimeHeroState('Garruk');
  return {hp:body.hp,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)};
 });
 expect(held.hp).toBe(1);
 expect(held.hand.filter(cardUid=>cardUid===uid)).toHaveLength(1);
 expect(held.discard).not.toContain(uid);
 const id=await owner.evaluate(()=>enemyAudit1074.packets.find(message=>
  message.type==='ENEMY_CHOICE_OFFER1074'&&message.data?.tooAngryToFall1061)?.data.id);
 expect(id).toBeTruthy();
 await choice.getByRole('button',{name:accept?'Play Too Angry to Fall':'Decline Reaction',exact:true}).click();
 await expect(choice).toHaveCount(0);
 await owner.waitForFunction(id=>enemyAudit1074.packets.some(message=>
  message.type==='ENEMY_CHOICE_RESPONSE_ACK1074'&&message.data?.id===id),id);
}

test('H012-014 Too Angry to Fall offers post-mitigation lethal damage only to Garruk’s connected owner', async ({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Garruk'],actor:'Garruk',turnActions:{Lyra:3,Garruk:2},
  heroes:{Lyra:{key:'2,0'},Garruk:{hp:1,conditions:['Protected']}},
  cards:{Garruk:['H012-014']},equipped:{Garruk:{Armor:'EQ093'}},
  enemies:Array.from({length:2},()=>({id:'E001',patch:{attack:0,move:0,range:0}})),
 },true);
 const [worker,owner]=room.pages,browserPrompts=[];
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    if(dialog.message().includes('Too Angry to Fall'))browserPrompts.push(dialog.message());
    return dialog.dismiss();
   });
   await page.evaluate(()=>{Math.random=()=>0});
  }
  const uid=await owner.evaluate(()=>runtimeHeroState('Garruk').hand.find(card=>card.id==='H012-014').uid);
  const resolving=finishRound(room);
  await answerGarrukEnemySurvival(worker,owner,uid);
  await resolving;
  const attacks=await worker.evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.hero==='Garruk'));
  expect(attacks.map(attack=>attack.rawDamage)).toEqual([1,1]);
  expect(browserPrompts).toEqual([]);
  const committed=await canonical(worker),body=committed.heroRuntimeStates.Garruk;
  expect(body.hp).toBe(1);
  expect(body.hand.map(card=>card.uid)).not.toContain(uid);
  expect(body.discard.filter(card=>card.uid===uid)).toHaveLength(1);
  expect(committed.tooAngryToFall1061).toMatchObject({cardId:'H012-014',cardUid:uid,before:1,damage:1,health:1,cost:1});
  const exchanges=await worker.evaluate(()=>enemyAudit1074.sent.filter(message=>message.type==='ROUND_RESOLVE_RESULT'));
  expect(exchanges).toHaveLength(1);
  await worker.evaluate(packet=>mpSend(packet.type,packet.data),exchanges[0]);
  await worker.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ROUND_RESOLVE_REJECTED'&&message.data?.reason==='Resolution token is no longer valid.'));
  expect((await canonical(owner)).tooAngryToFall1061).toEqual(committed.tooAngryToFall1061);
 }finally{await room.close()}
});

for(const accept of [true,false]){
 test(`H012-014 Too Angry to Fall ${accept?'pays':'declines'} only its owner’s immediate Last Stand damage`,async({browser})=>{
  test.setTimeout(90000);
  const room=await setup(browser,{
   party:['Aldric','Garruk'],turnActions:{Aldric:3,Garruk:1},
   tiles:{'0,0':{id:'L021',name:'Goblin Throne Room'}},
   heroes:{Aldric:{key:'1,0'},Garruk:{hp:1}},
   equipped:{Aldric:{Weapon:'EQ045'},Garruk:{Armor:'EQ082'}},
   cards:{Garruk:['H012-014']},
   enemies:[{id:'E032',patch:{hp:15,armor:0,attack:0,range:0}}],
  },true);
  const [worker,owner]=room.pages,browserPrompts=[];
  try{
   for(const page of room.pages){
    page.removeAllListeners('dialog');
    page.on('dialog',dialog=>{
     if(dialog.message().includes('Too Angry to Fall')){
      browserPrompts.push(dialog.message());
      return dialog.dismiss();
     }
     return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
    });
    await page.evaluate(()=>{Math.random=()=>0});
   }
   const uid=await owner.evaluate(()=>runtimeHeroState('Garruk').hand.find(card=>card.id==='H012-014').uid);
   await worker.locator('#attack').click();
   await answerGarrukEnemySurvival(worker,owner,uid,accept);
   await worker.waitForFunction(()=>enemyAudit1074.packets.some(message=>
    message.type==='ENEMY_ACTIVATION_ACK1074'&&!message.data?.duplicate),null,{timeout:15000});
   expect(browserPrompts).toEqual([]);
   const committed=await canonical(worker),body=committed.heroRuntimeStates.Garruk;
   expect(body.hp).toBe(accept?1:0);
   expect(body.hand.some(card=>card.uid===uid)).toBe(!accept);
   expect(body.discard.filter(card=>card.uid===uid)).toHaveLength(accept?1:0);
   if(accept){
    expect(body.actions).toBe(0);
    expect(committed.tooAngryToFall1061).toMatchObject({cardId:'H012-014',cardUid:uid,before:1,health:1,cost:1});
   }else expect(committed.tooAngryToFall1061).toBeUndefined();
   const activation=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.type==='ENEMY_ACTIVATION_RESULT1074'));
   await worker.evaluate(packet=>mpSend(packet.type,packet.data),activation);
   await worker.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ENEMY_ACTIVATION_ACK1074'&&message.data?.duplicate));
   expect((await canonical(owner)).tooAngryToFall1061).toEqual(committed.tooAngryToFall1061);
  }finally{await room.close()}
 });
}

for(const spareAction of [0,1]){
 test(`H012-014 Too Angry to Fall sees only the ${spareAction} saved Action after Feed the Rage payment`,async({browser})=>{
  const room=await setup(browser,{
   party:['Garruk','Lyra'],turnActions:{Garruk:1+spareAction,Lyra:3},
   heroes:{Garruk:{hp:1}},equipped:{Garruk:{Armor:'EQ082'}},
   cards:{Garruk:['H012-012','H012-014']},deckCards:{Garruk:['H012-001','H012-002']},
  });
  const page=room.pages[0],prompts=[];
  try{
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    if(dialog.type()==='confirm'&&dialog.message().includes('Too Angry to Fall')){
     prompts.push(dialog.message());return dialog.accept();
    }
    if(dialog.type()==='prompt')return dialog.accept(String(dialog.message().match(/\d+\./g)?.length||1));
    return dialog.dismiss();
   });
   const cards=await page.evaluate(()=>Object.fromEntries(runtimeHeroState('Garruk').hand.map(card=>[card.id,card.uid])));
   const uid=cards['H012-014'],feed=cards['H012-012'];
   await page.locator('#runtimeHeroHand').getByRole('button',{name:/Feed the Rage/}).click();
   const result=await page.evaluate(()=>{
    const body=runtimeHeroState('Garruk');
    return {hp:body.hp,actions:body.actions,hand:body.hand.map(card=>card.uid),
     discard:body.discard.map(card=>card.uid),receipt:g.tooAngryToFall1061||null};
   });
   expect(prompts).toHaveLength(spareAction);
   expect(result.hp).toBe(spareAction);
   expect(result.actions).toBe(0);
   expect(result.discard).toContain(feed);
   if(spareAction){
    expect(result.discard.filter(cardUid=>cardUid===uid)).toHaveLength(1);
    expect(result.receipt).toMatchObject({cardId:'H012-014',cardUid:uid,sourceId:'Feed the Rage',before:1,damage:1,health:1,cost:1});
   }else{
    expect(result.hand).toContain(uid);
    expect(result.receipt).toBeNull();
   }
  }finally{await room.close()}
 });
}

async function answerGarrukStatusChoice(owner,peer,source,accept=true){
 const choice=owner.getByRole('dialog',{name:'Too Angry to Fall'});
 await expect(choice).toBeVisible();
 await expect(choice).toContainText(`${source} would reduce Garruk to 0 Health`);
 if(peer)await expect(peer.getByRole('dialog',{name:'Too Angry to Fall'})).toHaveCount(0);
 await choice.getByRole('button',{name:accept?'Play Too Angry to Fall':'Decline Too Angry to Fall',exact:true}).click();
 await expect(choice).toHaveCount(0);
}

for(const scenario of [
 {status:'Bleeding',operation:'CLAIM_TURN',accept:true},
 {status:'Poisoned',operation:'CLAIM_TURN',accept:true},
 {status:'Burning',operation:'PASS',accept:true},
 {status:'Burning',operation:'PASS',accept:false},
 {status:'Burning',operation:'PASS',accept:false,protected:true},
]) test(`H012-014 room status ${scenario.status} ${scenario.protected?'prevents without offering':scenario.accept?'accepts':'declines'} the exact pending ${scenario.operation}`,async({browser})=>{
 test.setTimeout(90000);
 const starting=scenario.operation==='CLAIM_TURN';
 const room=await setup(browser,{
  party:['Lyra','Garruk'],actor:starting?'Lyra':'Garruk',
  turnActions:starting?{Lyra:3}:{Garruk:2},
  heroes:{Garruk:{hp:1,conditions:[scenario.status,...(scenario.protected?['Protected']:[])]}},cards:{Garruk:['H012-014']},
  deckCards:{Garruk:['H012-001','H012-002']},
 },true);
 const [other,owner]=room.pages;
 try{
  const uid=await owner.evaluate(()=>runtimeHeroState('Garruk').hand.find(card=>card.id==='H012-014').uid);
  if(starting){
   await other.evaluate(()=>ascRoomTurn33618.end());
   await owner.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
   await owner.evaluate(()=>ascRoomTurn33618.claim());
  }else await owner.evaluate(()=>ascRoomTurn33618.end());
  if(!scenario.protected)await answerGarrukStatusChoice(owner,other,scenario.status,scenario.accept);
  await owner.waitForFunction(operation=>enemyAudit1074.packets.some(packet=>packet.type==='TURN_COMMAND_ACK'&&packet.data?.op===operation),scenario.operation);
  const game=await canonical(other),body=game.heroRuntimeStates.Garruk;
  await expect(owner.getByRole('dialog',{name:'Too Angry to Fall'})).toHaveCount(0);
  expect(body.hp).toBe(scenario.accept||scenario.protected?1:0);
  expect(body.actions).toBe(scenario.protected?2:scenario.accept?(starting?2:1):0);
  expect(body.hand.some(card=>card.uid===uid)).toBe(!scenario.accept);
  expect(body.discard.filter(card=>card.uid===uid)).toHaveLength(scenario.accept?1:0);
  expect(game.garrukStatusOffer1061).toBeUndefined();
  if(scenario.accept)expect(game.tooAngryToFall1061).toMatchObject({cardUid:uid,sourceId:scenario.status,before:1,damage:1,health:1,cost:1});
  else expect(game.tooAngryToFall1061).toBeUndefined();
  if(scenario.protected){
   expect(body.conditions).not.toContain('Protected');
   expect(await owner.evaluate(()=>enemyAudit1074.packets.some(packet=>packet.type==='GARRUK_STATUS_OFFER1061'))).toBe(false);
   return;
  }
  const offer=await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='GARRUK_STATUS_OFFER1061').data);
  await owner.evaluate(offer=>mpSend('TURN_COMMAND',{...offer.command,garrukStatusChoice1061:{requestId:offer.requestId,accept:true}}),offer);
  await owner.waitForFunction(id=>enemyAudit1074.packets.some(packet=>packet.type==='TURN_COMMAND_ACK'&&packet.data?.id===id&&packet.data?.duplicate),offer.command.id);
  const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  expect(disk.tooAngryToFall1061).toEqual(game.tooAngryToFall1061);
  expect(disk.heroRuntimeStates.Garruk.discard.filter(card=>card.uid===uid)).toHaveLength(scenario.accept?1:0);
 }finally{await room.close()}
});

const searchReferences=[
 {card:'SD044',site:'L005',name:'Lucky Break on the final Action',start:1,remaining:1,hp:9,peerHp:7},
 {card:'SD047',site:'L009',name:'Loose Stones on the final Action',start:1,remaining:0,hp:8,peerHp:7},
 {card:'SD049',site:'L005',name:'Rotten Floorboards',start:3,remaining:1,hp:8,peerHp:7},
 {card:'SD049',site:'L005',name:'Rotten Floorboards on the final Action',start:1,remaining:0,hp:8,peerHp:7},
 {card:'SD051',site:'L005',name:'Falling Debris on the final Action',start:1,remaining:0,hp:8,peerHp:6},
];
for(const multi of [false,true])for(const accept of [false,true])test(
 `SD046 ${multi?'room':'solo'} Hidden Snare ${accept?'accepts one physical Stand Firm on the final Action':'blocks voluntary Move until this turn ends when Stand Firm is declined'}`,
 async({browser},info)=>{
 const room=await setup(browser,{quest:'Q004',party:['Seraphine','Aldric'],searchCard:'SD046',searchLocation:'L001',
  cards:{Seraphine:['H006-018','H006-018']},turnActions:{Seraphine:accept?1:3},encounterCard:'EN001'},multi);
 const [owner]=room.pages,dialogs=[];
 const observe=dialog=>{
  dialogs.push(dialog.message());
  return dialog.dismiss();
 };
 owner.removeAllListeners('dialog');
 owner.on('dialog',observe);
 const snapshot=page=>page.evaluate(()=>({round:g.round,actions:heroActionCount('Seraphine'),position:heroPos('Seraphine'),
  rooted:partyHeroes().filter(hero=>heroHasCondition(hero,'Rooted')),searches:g.tiles['0,0'].searchCount,
  hand:g.seraphineHand.filter(card=>card.id==='H006-018').map(card=>card.uid),discard:g.seraphineDiscard.map(card=>card.uid),
  searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.id),encounters:g.encDeck.map(card=>card.id)}));
 try{
  const before=await snapshot(owner);
  expect(before).toMatchObject({round:3,actions:accept?1:3,position:{x:0,y:0},rooted:[],searches:0,discard:[],searchDiscard:[],encounters:['EN001']});
  expect(before.hand).toHaveLength(2);
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD046');
  await owner.locator('#resolveSearch').click();
  await owner.getByRole('dialog',{name:'Stand Firm',exact:true})
   .getByRole('button',{name:accept?'Play Stand Firm':'Keep the card',exact:true}).click();
  const settled={...before,actions:before.actions-1,rooted:accept?[]:['Seraphine'],searches:1,
   hand:accept?before.hand.slice(1):before.hand,discard:accept?before.hand.slice(0,1):[],searchDiscard:['SD046']};
  for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(settled);
  expect(dialogs).toEqual([]);
  if(multi&&accept){
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Seraphine===true);
   await reload(room,0,{claimTurn:false});
  }else await reload(room);
  await expect.poll(()=>snapshot(owner)).toEqual(settled);
  let afterPass=null;
  if(!accept){
   await owner.evaluate(()=>moveSeraphine(1,0));
   await expect.poll(()=>snapshot(owner)).toEqual(settled);
   expect(await owner.locator('#log').innerText()).toContain('Rooted or Knocked Down figures cannot voluntarily Move.');
   await owner.evaluate(()=>passHero32521());
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toMatchObject({round:3,rooted:[],searches:1,hand:before.hand});
   afterPass=await snapshot(owner);
  }
  await info.attach('hidden-snare-physical-stand-firm-and-current-turn',{body:JSON.stringify({before,settled,dialogs,afterPass},null,2),contentType:'application/json'});
 }finally{owner.off('dialog',observe);await room.close();}
});

for(const multi of [false,true])for(const clear of [true,false])test(
 `SD053 ${multi?'room':'solo'} Webbed Passage ${clear?'cuts its webs for one Action':'keeps Rooted after declining'}`,
 async({browser},info)=>{
 const room=await setup(browser,{quest:'Q004',party:['Aldric','Lyra'],searchCard:'SD053',searchLocation:'L012',encounterCard:'EN001'},multi);
 const [owner]=room.pages,dialogs=[];
 const answer=dialog=>{dialogs.push(dialog.message());return dialog.dismiss()};
 owner.removeAllListeners('dialog');owner.on('dialog',answer);
 const snapshot=page=>page.evaluate(()=>({round:g.round,actions:heroActionCount('Aldric'),position:heroPos('Aldric'),
  rooted:partyHeroes().filter(hero=>heroHasCondition(hero,'Rooted')),searches:g.tiles['0,0'].searchCount,
  webSource:g.statusDurations33628?.Rooted?.sources?.some(source=>source.source==='SD053')??false,
  searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.id),encounters:g.encDeck.map(card=>card.id)}));
 try{
  const before=await snapshot(owner);
  expect(before).toMatchObject({round:3,actions:3,rooted:[],searches:0,webSource:false,searchDiscard:[],encounters:['EN001']});
  await owner.locator('#search').click();await owner.waitForFunction(()=>pSearch?.card?.id==='SD053');
  await owner.locator('#resolveSearch').click();
  await owner.getByRole('dialog',{name:'Webbed Passage',exact:true})
   .getByRole('button',{name:clear?'Cut free (1 Action)':'Stay Rooted',exact:true}).click();
  const settled={...before,actions:clear?1:2,rooted:clear?[]:['Aldric'],searches:1,webSource:!clear,searchDiscard:['SD053']};
  for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(settled);
  expect(dialogs).toEqual([]);
  await reload(room);await expect.poll(()=>snapshot(owner)).toEqual(settled);
  let afterPass=null;
  if(!clear){
   await owner.evaluate(()=>passHero32521());
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toMatchObject({round:3,rooted:['Aldric'],webSource:true});
   afterPass=await snapshot(owner);
  }
  await info.attach('webbed-passage-exact-clear-action',{body:JSON.stringify({before,settled,dialogs,afterPass},null,2),contentType:'application/json'});
 }finally{owner.off('dialog',answer);await room.close();}
});

for(const multi of [false,true])test(`SD043 Prepared Position protects only the first damaging Attack after a paid ${multi?'room':'solo'} Search`,async({browser},info)=>{
 const uid='prepared-position-physical-search-copy';
 const room=await setup(browser,{quest:'Q003',party:multi?['Rowan','Aldric']:['Rowan'],actor:'Rowan',
  searchLocation:'L005',searchCard:'SD043',searchCardUid:uid,keepStartingEquipment:'Rowan',turnActions:{Rowan:3,Aldric:3},
  heroes:{Rowan:{hp:25,maxHp:25},Aldric:{key:'-2,0'}},
  enemies:[{id:'E001',key:'1,0',patch:{name:'First Approaching Raider'}},{id:'E001',key:'1,0',patch:{name:'Second Approaching Raider'}}]},multi);
 const [owner,peer]=room.pages;
 const view=(game=g)=>({
  round:game.round,hp:game.heroRuntimeStates.Rowan.hp,actions:game.heroRuntimeStates.Rowan.actions,
  count:game.tiles['0,0'].searchCount,receipt:ascStatusRules33627.preparedPositionReceipt(game,'0,0'),
  stock:game.searchDeck.map(card=>card.uid),discard:(game.partySearchDiscard1058||[]).map(card=>card.uid),
 });
 try{
  const before=await owner.evaluate(view),armor=await owner.evaluate(()=>heroArmorValue('Rowan'));
  expect(before).toMatchObject({hp:25,actions:3,count:0,receipt:null,stock:[uid],discard:[]});
  await owner.locator('#search').click();
  await owner.waitForFunction(uid=>pSearch?.card?.uid===uid,uid);
  expect(await owner.evaluate(view)).toMatchObject({actions:2,count:0,receipt:null,stock:[]});
  await owner.locator('#resolveSearch').click();
  const armed={round:before.round,hp:25,actions:2,count:1,receipt:{round:before.round,used:[]},stock:[],discard:[uid]};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(view)).toMatchObject(armed);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>(peer||owner).evaluate(view)).toMatchObject(armed);
  await finishRound(room);
  const attacks=await owner.evaluate(()=>[...g.adventureLog].reverse().filter(line=>
   /^ENEMY ATTACK — (First|Second) Approaching Raider → Rowan/.test(line)));
  expect(attacks).toHaveLength(2);
  const entries=attacks.map(line=>{
   const event=line.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/);
   expect(event).toBeTruthy();
   return event.slice(1).map(Number);
  });
  expect(entries.map(entry=>entry[2])).toEqual([armor+1,armor]);
  for(const [die,attack,defense,damage] of entries)expect(damage).toBe(Math.max(1,die+attack-defense));
  const after={round:before.round+1,hp:25-entries[0][3]-entries[1][3],count:1,receipt:null,stock:[],discard:[uid]};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(view)).toMatchObject(after);
  if(multi){
   const persisted=await canonical(owner);
   expect(persisted.tiles['0,0'].preparedPosition1061).toBeUndefined();
   expect(persisted.heroRuntimeStates.Rowan.hp).toBe(after.hp);
  }
  await info.attach('prepared-position-search-and-attacks',{contentType:'application/json',
   body:JSON.stringify({before,armed,after,attacks},null,2)});
 }finally{await room.close();}
});

for(const multi of [false,true])for(const guarded of [false,true])test(
 `SD038 ${multi?'room':'solo'} Favorable Ground ${guarded?'preserves an existing Guarded grant':'guards only the searching Hero'}`,async({browser},info)=>{
 const uid='favorable-ground-search-copy';
 const existing={round:3,appliedToken:null,duration:'Until removed.',source:'fixture-guard'};
 const room=await setup(browser,{party:['Rowan','Aldric'],searchCard:'SD038',searchCardUid:uid,searchLocation:'L001',
  turnActions:{Rowan:1},heroes:{Rowan:{conditions:guarded?['Guarded']:[],statusDurations33628:guarded?{Guarded:existing}:{}}},
  cards:{Rowan:['H005-001']},deckCards:{Rowan:['H005-009','H005-010']}},multi);
 const [owner]=room.pages,dialogs=[];
 for(const page of room.pages){
  page.removeAllListeners('dialog');
  page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.dismiss();});
 }
 const read=(game=g)=>{
  const rowan=game.heroRuntimeStates.Rowan;
  return {actions:rowan.actions,conditions:rowan.conditions,allyConditions:game.conditions,guard:rowan.statusDurations33628?.Guarded??null,
   hand:rowan.hand.map(card=>card.uid),deck:rowan.deck.map(card=>card.uid),searches:game.tiles['0,0'].searchCount,
   stock:game.searchDeck.map(card=>card.uid),discard:(game.partySearchDiscard1058||[]).map(card=>card.uid)};
 };
 try{
  const before=await owner.evaluate(read);
  expect(before).toMatchObject({actions:1,conditions:guarded?['Guarded']:[],allyConditions:[],searches:0,stock:[uid],discard:[]});
  expect(await owner.evaluate(()=>g.tiles['0,0'].traits)).toContain('Outdoor');
  await owner.locator('#search').click();
  await owner.waitForFunction(uid=>pSearch?.card?.uid===uid,uid);
  expect(await owner.evaluate(read)).toEqual({...before,actions:0,stock:[]});
  await owner.locator('#resolveSearch').click();
  const settled={...before,actions:0,conditions:['Guarded'],searches:1,stock:[],discard:[uid],
   guard:guarded?before.guard:expect.objectContaining({source:'SD038',duration:'Until removed.'})};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(read)).toEqual(settled);
  if(multi)expect(read(await canonical(owner))).toEqual(settled);
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>owner.evaluate(read)).toEqual(settled);
  expect(dialogs).toEqual([]);
  await info.attach('favorable-ground-owned-search',{body:JSON.stringify({before,after:await owner.evaluate(read)}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])for(const guarded of [false,true])test(
 `SD040 ${multi?'room':'solo'} Hidden Cover ${guarded?'draws exactly one Hero card on the final Action':'grants Guarded only to the searching Hero'}`,async({browser},info)=>{
 const uid='hidden-cover-search-copy';
 const room=await setup(browser,{party:['Rowan','Aldric'],searchCard:'SD040',searchCardUid:uid,
  searchLocation:guarded?'L005':'L001',turnActions:{Rowan:guarded?1:3},heroes:{Rowan:{conditions:guarded?['Guarded']:[]}},
  cards:{Rowan:['H005-001']},deckCards:{Rowan:['H005-009','H005-010']}},multi);
 const [owner]=room.pages,dialogs=[];
 for(const page of room.pages){
  page.removeAllListeners('dialog');
  page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.dismiss();});
 }
 const read=(game=g)=>{
  const rowan=game.heroRuntimeStates.Rowan;
  const hasGuard=conditions=>(conditions||[]).some(status=>(typeof status==='string'?status:status.name)==='Guarded');
  return {actions:rowan.actions,guarded:hasGuard(rowan.conditions),allyGuarded:hasGuard(game.conditions),
   hand:rowan.hand.map(card=>card.uid),deck:rowan.deck.map(card=>card.uid),searches:game.tiles['0,0'].searchCount,
   stock:game.searchDeck.map(card=>card.uid),discard:(game.partySearchDiscard1058||[]).map(card=>card.uid)};
 };
 try{
  const before=await owner.evaluate(read);
  expect(before).toMatchObject({actions:guarded?1:3,guarded,allyGuarded:false,searches:0,stock:[uid],discard:[]});
  expect(before.hand).toHaveLength(1);expect(before.deck).toHaveLength(2);
  await owner.locator('#search').click();
  await owner.waitForFunction(uid=>pSearch?.card?.uid===uid,uid);
  expect(await owner.evaluate(read)).toEqual({...before,actions:before.actions-1,stock:[]});
  await owner.locator('#resolveSearch').click();
  const settled={...before,actions:before.actions-1,guarded:true,searches:1,stock:[],discard:[uid],
   ...(guarded?{hand:[...before.hand,before.deck[0]],deck:before.deck.slice(1)}:{})};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(read)).toEqual(settled);
  if(multi)expect(read(await canonical(owner))).toEqual(settled);
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>owner.evaluate(read)).toEqual(settled);
  expect(dialogs).toEqual([]);
  await info.attach('hidden-cover-owned-search',{body:JSON.stringify({before,settled}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`SD052 ${multi?'room':'solo'} native paid Search follows its printed Condition expiry`,async({browser},info)=>{
 const scenario={id:'SD052',site:'L012',status:'Slowed'};
 const room=await setup(browser,{party:['Aldric','Lyra','Rowan'],threeClients:true,searchCard:scenario.id,searchLocation:scenario.site,
  encounterCard:'EN001',heroes:{Rowan:{key:'1,0'}}},multi);
 const [owner]=room.pages;
 const snapshot=page=>page.evaluate(({status})=>({round:g.round,actions:heroActionCount('Aldric'),searches:g.tiles['0,0'].searchCount,
  affected:partyHeroes().filter(hero=>ascStatusRules33627.has(ascStatusRules33627.body(g,hero),status)),
  discard:(g.partySearchDiscard1058||[]).map(card=>card.id),encounters:g.encDeck.map(card=>card.id)}),scenario);
 const finishPlayedRound=async()=>{
  if(multi)return finishRound(room);
  const round=await owner.evaluate(()=>g.round);
  for(const hero of room.party){
   await owner.evaluate(({hero,round})=>{
    if(g.round!==round)return;
    if(controlledHero()!==hero)switchHero(hero);
    passHero32521();
   },{hero,round});
  }
  await owner.waitForFunction(previous=>g.round===previous+1&&g.phase==='Hero Phase',round);
 };
 try{
  const before=await snapshot(owner);
  expect(before).toEqual({round:3,actions:3,searches:0,affected:[],discard:[],encounters:['EN001']});
  await owner.locator('#search').click();
  await owner.waitForFunction(id=>pSearch?.card?.id===id,scenario.id);
  await owner.locator('#resolveSearch').click();
  const after={...before,actions:2,searches:1,affected:['Aldric','Lyra'],discard:[scenario.id]};
  for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(after);
  if(multi){
   const canonicalGame=await canonical(owner);
   expect(canonicalGame.conditions).toContain(scenario.status);
   expect(canonicalGame.partySearchDiscard1058.map(card=>card.id)).toEqual([scenario.id]);
  }
  await reload(room);
  await expect.poll(()=>snapshot(owner)).toEqual(after);
  await finishPlayedRound();
  const next=await snapshot(owner);
  expect(next).toMatchObject({round:4,affected:['Aldric'],discard:[scenario.id],encounters:['EN001']});
  if(multi)await claim(room,'Aldric');
  await finishPlayedRound();
  for(const page of room.pages)await expect.poll(()=>snapshot(page)).toMatchObject({round:5,affected:[]});
  await info.attach('paid-search-conditions-and-turn-expiry',{body:JSON.stringify({before,after,next},null,2),contentType:'application/json'});
 }finally{await room.close();}
});
for(const multi of [false,true])test(`SD055 ${multi?'room':'solo'} native paid Burning Embers damages only the searching Hero at turn end`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q004',party:['Aldric','Lyra'],searchCard:'SD055',searchLocation:'L010',encounterCard:'EN001'},multi);
 const [owner]=room.pages;
 const view=page=>page.evaluate(()=>{
  const S=ascStatusRules33627;
  return {round:g.round,actions:heroActionCount('Aldric'),searches:g.tiles['0,0'].searchCount,
   actors:partyHeroes().map(hero=>[hero,S.body(g,hero).hp,S.has(S.body(g,hero),'Burning')]),
   searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.id),encounters:g.encDeck.map(card=>card.id)};
 });
 try{
  const before=await view(owner);
  expect(before).toEqual({round:3,actions:3,searches:0,actors:[['Aldric',80,false],['Lyra',80,false]],
   searchDiscard:[],encounters:['EN001']});
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD055');
  await owner.locator('#resolveSearch').click();
  const charged={...before,actions:2,searches:1,actors:[['Aldric',80,true],['Lyra',80,false]],searchDiscard:['SD055']};
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(charged);
  await reload(room);
  await expect.poll(()=>view(owner)).toEqual(charged);
  if(multi)await owner.evaluate(()=>ascRoomTurn33618.end());
  else await owner.evaluate(()=>passHero32521());
  const settled={round:3,actors:[['Aldric',79,true],['Lyra',80,false]],searches:1,searchDiscard:['SD055'],encounters:['EN001']};
  for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject(settled);
  await info.attach('burning-embers-paid-search-and-end-tick',{body:JSON.stringify({multi,before,charged,settled},null,2),contentType:'application/json'});
 }finally{await room.close();}
});
function inspectSearchReference(game=g){
 return {location:game.tiles['0,0'].id,searches:game.tiles['0,0'].searchCount,
  actions:game.roomAuthority3300?.actions?.Garruk??game.heroRuntimeStates.Garruk.actions,armor:game.equipped.Garruk.Armor,
  hp:game.heroRuntimeStates.Garruk.hp,peerHp:game.lyra.hp,outsideHp:game.heroRuntimeStates.Rowan.hp};
}
for(const multi of [false,true])test(`Printed Search references: ${multi?'two clients':'solo'} verify SD044, SD047, SD049 and SD051 through paid Search`,async({browser},info)=>{
 test.setTimeout(160000);
 const receipts=[];
 for(const card of searchReferences)await test.step(card.name,async()=>{
  const room=await setup(browser,{party:['Garruk','Lyra','Rowan'],actor:'Garruk',searchCard:card.card,searchLocation:card.site,
   turnActions:{Garruk:card.start},equipped:{Garruk:{Armor:'EQ086'}},
   heroes:{Garruk:{hp:9},Lyra:{hp:7},Rowan:{hp:8,key:'1,0'}}},multi);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(inspectSearchReference);
  try{
   const before={location:card.site,searches:0,actions:card.start,armor:'EQ086',hp:9,peerHp:7,outsideHp:8};
   expect(await read(owner)).toEqual(before);
   await owner.locator('#search').click();
   await owner.waitForFunction(id=>pSearch?.card?.id===id,card.card);
   await expect.poll(()=>read(owner)).toEqual({...before,actions:card.start-1});
   await owner.locator('#resolveSearch').click();
   const after={...before,searches:1,actions:card.remaining,hp:card.hp,peerHp:card.peerHp};
   await expect.poll(()=>read(owner)).toEqual(after);
   if(multi){
    await expect.poll(()=>read(peer)).toEqual(after);
    const saved=await canonical(owner);
    expect(inspectSearchReference(saved)).toEqual(after);
    const onDisk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
    expect(inspectSearchReference(onDisk)).toEqual(after);
   }
   receipts.push({card,before,after});
  }finally{await room.close()}
 });
 await info.attach('printed-search-references',{body:JSON.stringify(receipts),contentType:'application/json'});
});

test('H012-014 room status keeps its exact pending Burning choice when Garruk reconnects',async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Garruk'],actor:'Garruk',turnActions:{Garruk:2},
  heroes:{Garruk:{hp:1,conditions:['Burning']}},cards:{Garruk:['H012-014']},
 },true);
 const [other,owner]=room.pages;
 try{
  await owner.evaluate(()=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){if(message.type==='GARRUK_STATUS_OFFER1061'){window.heldGarrukStatus=message.data;return}return receive.apply(this,arguments)};
   ascRoomTurn33618.end();
  });
  await owner.waitForFunction(()=>window.heldGarrukStatus);
  const offer=await owner.evaluate(()=>window.heldGarrukStatus);
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  const held=disk();
  expect(held.garrukStatusOffer1061).toMatchObject({requestId:offer.requestId,commandId:offer.command.id,sourceId:'Burning',before:1,damage:1});
  expect(held.heroRuntimeStates.Garruk).toMatchObject({hp:1,actions:2});
  expect(held.roomAuthority3300.turnHero).toBe('Garruk');
  expect(held.tooAngryToFall1061).toBeUndefined();
  await owner.reload({waitUntil:'domcontentloaded'});
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
  await observe(owner);
  await owner.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Garruk');if(!mpConnected())mpConnect()},room.code);
  await owner.waitForFunction(()=>mpJoinReady&&mpConnected());
  await owner.evaluate(()=>mpSend('REQUEST_STATE',{}));
  await answerGarrukStatusChoice(owner,other,'Burning');
  await expect.poll(()=>disk().tooAngryToFall1061?.lossId).toBe(held.garrukStatusOffer1061.lossId);
  const saved=await canonical(other);
  expect(saved.garrukStatusOffer1061).toBeUndefined();
  expect(saved.heroRuntimeStates.Garruk).toMatchObject({hp:1,actions:1});
  expect(saved.heroRuntimeStates.Garruk.discard.filter(card=>card.uid===held.garrukStatusOffer1061.cardUid)).toHaveLength(1);
 }finally{await room.close()}
});

for(const status of ['Burning','Bleeding'])test(`H012-014 Orb of Ages pauses the exact ${status} hit and grants its extra turn once`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Garruk','Lyra'],orbOwner:'Garruk',turnActions:{Garruk:2},savedGarrukStatus:status,
  heroes:{Garruk:{hp:1}},cards:{Garruk:['H012-014']},
  deckCards:{Garruk:['H012-001','H012-002']},
 },true);
 const [owner,other]=room.pages;
 try{
  const baseline=await canonical(other),uid=baseline.heroRuntimeStates.Garruk.hand.find(card=>card.id==='H012-014').uid;
  await owner.evaluate(()=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(packet){if(packet.type==='GARRUK_STATUS_OFFER1061'){window.heldExtraOffer=packet.data;window.releaseExtraOffer=()=>receive(packet);return}return receive.apply(this,arguments)};
  });
  await owner.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await owner.waitForFunction(()=>window.heldExtraOffer);
  const offered=await owner.evaluate(()=>window.heldExtraOffer);
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  const paused=disk();
  expect(offered).toMatchObject({source:status,extraTurnSource:'LT150',command:{op:'EXTRA_TURN',hero:'Garruk'}});
  expect(paused.garrukStatusOffer1061).toMatchObject({requestId:offered.requestId,cardUid:uid,side:status==='Burning'?'end':'start'});
  expect(paused.roomAuthority3300.startSeqByHero.Garruk).toBe(1);
  expect(paused.heroRuntimeStates.Garruk).toMatchObject({hp:1,actions:2});
  expect(paused.tooAngryToFall1061).toBeUndefined();
  expect(paused.extraTurns33621?.active?.Garruk).toBeUndefined();
  await owner.evaluate(()=>window.releaseExtraOffer());
  await answerGarrukStatusChoice(owner,other,status);
  await owner.waitForFunction(id=>enemyAudit1074.packets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.id===id),offered.command.id);
  const after=disk();
  expect(after.garrukStatusOffer1061).toBeUndefined();
  expect(after.extraTurns33621.active.Garruk).toBe('LT150');
  expect(Object.keys(after.extraTurns33621.used)).toHaveLength(1);
  expect(after.heroRuntimeStates.Garruk).toMatchObject({hp:1,actions:status==='Burning'?3:2});
  expect(after.heroRuntimeStates.Garruk.discard.filter(card=>card.uid===uid)).toHaveLength(1);
  expect(after.tooAngryToFall1061).toMatchObject({sourceId:status,cardUid:uid,cost:1,health:1});
  expect(after.roomAuthority3300.startSeqByHero.Garruk).toBe(2);
  await owner.evaluate(offer=>mpSend('MECHANICS_COMMAND',{...offer.command,garrukStatusChoice1061:{requestId:offer.requestId,accept:true}}),offered);
  await owner.waitForFunction(id=>enemyAudit1074.packets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.id===id&&packet.data?.duplicate),offered.command.id);
  expect(disk().roomAuthority3300.startSeqByHero.Garruk).toBe(2);
  expect(disk().tooAngryToFall1061).toEqual(after.tooAngryToFall1061);
 }finally{await room.close()}
});

for(const status of ['Burning','Bleeding'])test(`H012-014 Nightstalker saves the lethal Attack and original Encounter key before asking about ${status} damage`,async({browser})=>{
 test.setTimeout(90000);
 const encounter='nightstalker-garruk-encounter',starting=status==='Bleeding';
 const room=await setup(browser,{
  party:['Garruk','Lyra'],turnActions:{Garruk:starting?1:2},activeEncounterToken:encounter,savedGarrukStatus:status,
  heroes:{Garruk:{hp:1}},cards:{Garruk:['H012-014']},
  deckCards:{Garruk:['H012-001','H012-002']},
  equipped:{Garruk:{Weapon:'EQ044'}},enemies:[{id:'E001',patch:{hp:1,armor:0}}],
 },true);
 const [owner,other]=room.pages;
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
  }
  const baseline=await canonical(other),uid=baseline.heroRuntimeStates.Garruk.hand.find(card=>card.id==='H012-014').uid;
  const key='Garruk:EQ044:'+encounter;
  await owner.evaluate(()=>{
   const receive=mpHandleMessage;
   mpHandleMessage=function(packet){if(packet.type==='GARRUK_STATUS_OFFER1061'){window.heldExtraOffer=packet.data;window.releaseExtraOffer=()=>receive(packet);return}return receive.apply(this,arguments)};
  });
  await owner.locator('#attack').click();
  await owner.waitForFunction(()=>window.heldExtraOffer);
  const offered=await owner.evaluate(()=>window.heldExtraOffer);
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  const paused=disk();
  expect(offered).toMatchObject({source:status,extraTurnSource:'EQ044',command:{op:'NIGHTSTALKER_EXTRA_TURN_1061',hero:'Garruk'}});
  expect(paused.garrukStatusOffer1061).toMatchObject({requestId:offered.requestId,cardUid:uid,extraTurnKey:key,side:starting?'start':'end'});
  expect(paused.tiles['0,0'].enemies).toHaveLength(0);
  expect(paused.encounterCompletionAuthority33627.closed[encounter].actor).toBe('Garruk');
  expect(paused.activeEncounter320).toBeNull();
  expect(paused.roomAuthority3300.startSeqByHero.Garruk).toBe(1);
  expect(paused.heroRuntimeStates.Garruk).toMatchObject({hp:1,actions:starting?0:1});
  expect(paused.tooAngryToFall1061).toBeUndefined();
  expect(paused.extraTurns33621?.active?.Garruk).toBeUndefined();
  const attack=await owner.evaluate(()=>enemyAudit1074.commands.find(entry=>entry.message.type==='COMBAT_COMMAND')?.message.data);
  expect(attack?.id).toBe(paused.encounterCompletionAuthority33627.closed[encounter].commandId);
  await owner.evaluate(command=>mpSend('COMBAT_COMMAND',command),attack);
  await owner.waitForFunction(id=>enemyAudit1074.packets.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===id&&packet.data?.duplicate),attack.id);
  expect(disk().garrukStatusOffer1061).toEqual(paused.garrukStatusOffer1061);
  if(starting){
   await owner.reload({waitUntil:'domcontentloaded'});
   await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascPhaseSync33625?.ready());
   await observe(owner);
   await owner.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Garruk');if(!mpConnected())mpConnect()},room.code);
   await owner.waitForFunction(()=>mpJoinReady&&mpConnected());
   await owner.evaluate(()=>mpSend('REQUEST_STATE',{}));
  }else await owner.evaluate(()=>window.releaseExtraOffer());
  await answerGarrukStatusChoice(owner,other,status);
  await expect.poll(()=>disk().tooAngryToFall1061?.lossId).toBe(paused.garrukStatusOffer1061.lossId);
  const after=disk();
  expect(after.garrukStatusOffer1061).toBeUndefined();
  expect(after.extraTurns33621.active.Garruk).toBe('EQ044');
  expect(Object.keys(after.extraTurns33621.used)).toEqual([key]);
  expect(after.heroRuntimeStates.Garruk).toMatchObject({hp:1,actions:starting?2:3});
  expect(after.heroRuntimeStates.Garruk.discard.filter(card=>card.uid===uid)).toHaveLength(1);
  expect(after.tooAngryToFall1061).toMatchObject({sourceId:status,cardUid:uid,cost:1,health:1});
  expect(after.roomAuthority3300.startSeqByHero.Garruk).toBe(2);
  expect(after.encounterCompletionAuthority33627.closed).toEqual(paused.encounterCompletionAuthority33627.closed);
  await owner.evaluate(offer=>mpSend('MECHANICS_COMMAND',{...offer.command,garrukStatusChoice1061:{requestId:offer.requestId,accept:true}}),offered);
  await owner.waitForFunction(id=>enemyAudit1074.packets.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data?.id===id&&packet.data?.duplicate),offered.command.id);
  expect(disk().roomAuthority3300.startSeqByHero.Garruk).toBe(2);
  expect(disk().tooAngryToFall1061).toEqual(after.tooAngryToFall1061);
 }finally{await room.close()}
});

test('Wand of Shadows follows room-owned Malefic Echo and settles one owner-selected Shadow Step',async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Veyra'],actor:'Veyra',turnActions:{Lyra:3,Veyra:1},
  heroes:{Veyra:{key:'2,0'}},equipped:{Veyra:{Weapon:'EQ072'}},cards:{Veyra:['H013-017']},
  enemies:[{id:'E001',patch:{conditions:['Staggered'],hp:20,attack:0,move:0}}],
 },true);
 const [worker,owner]=room.pages;
 try{
  const original=await owner.evaluate(()=>runtimeHeroState('Veyra').hand.find(c=>c.id==='H013-017').uid);
  const phase=finishRound(room);
  const echo=owner.getByRole('dialog',{name:'Malefic Echo',exact:true});
  await expect(worker.getByRole('dialog',{name:'Malefic Echo',exact:true})).toHaveCount(0);
  await echo.getByRole('button',{name:'Reapply Staggered',exact:true}).click();
  const shadow=owner.getByRole('dialog',{name:/Veyra/}).filter({hasText:'Shadow Step'});
  await expect(worker.getByRole('dialog',{name:/Veyra/}).filter({hasText:'Shadow Step'})).toHaveCount(0);
  await shadow.getByRole('button',{name:'Enemy rules road 3',exact:true}).click();
  await phase;
  const result=await canonical(worker),veyra=result.heroRuntimeStates.Veyra;
  expect([veyra.x,veyra.y]).toEqual([3,0]);
  expect(veyra.discard.filter(card=>card.uid===original)).toHaveLength(1);
  const submitted=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.type==='ROUND_RESOLVE_RESULT'));
  expect(Object.values(submitted.data.state.game.wandReactionReceipts1061)).toEqual([
   expect.objectContaining({hero:'Veyra',cardId:'H013-017',cardUid:original,from:'2,0',tileKey:'3,0'}),
  ]);
  await worker.evaluate(message=>mpSend(message.type,message.data),submitted);
  await worker.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='ROUND_RESOLVE_REJECTED'));
  await reload(room,1);
  expect(await owner.evaluate(uid=>({x:heroPos('Veyra').x,quantity:runtimeHeroState('Veyra').discard.filter(card=>card.uid===uid).length}),original))
   .toEqual({x:3,quantity:1});
 }finally{await room.close();}
});

for(const [start,blinkTo,shadowTo] of [[0,1,2],[1,2,1]])test(`Wand of Shadows follows an owner-approved Blink from Road ${start} and preserves Attack cancellation`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Vaelis'],actor:'Vaelis',turnActions:{Lyra:3,Vaelis:1},
  heroes:{Lyra:{key:'3,0'},Vaelis:{key:`${start},0`}},equipped:{Vaelis:{Weapon:'EQ072'}},cards:{Vaelis:['H004-008']},
  enemies:[{id:'E034',key:'-1,0',patch:{hp:20,move:0}}],
 },true);
 const [worker,owner]=room.pages;
 try{
  const before=await owner.evaluate(()=>({hp:heroCurrentHp('Vaelis'),uid:runtimeHeroState('Vaelis').hand.find(c=>c.id==='H004-008').uid}));
  const phase=finishRound(room);
  const picker=owner.locator('#reactionOverlay');
  await expect(picker).toContainText('targets Vaelis');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await picker.getByRole('button',{name:`Blink to Enemy rules road ${blinkTo} (1 Action)`}).click();
  const shadow=owner.getByRole('dialog',{name:/Vaelis/}).filter({hasText:'Shadow Step'});
  await expect(worker.getByRole('dialog',{name:/Vaelis/}).filter({hasText:'Shadow Step'})).toHaveCount(0);
  await shadow.getByRole('button',{name:`Enemy rules road ${shadowTo}`,exact:true}).click();
  await phase;
  const game=await canonical(worker),vaelis=game.heroRuntimeStates.Vaelis;
  expect([vaelis.x,vaelis.y,vaelis.hp]).toEqual([shadowTo,0,before.hp]);
  expect(vaelis.discard.filter(card=>card.uid===before.uid)).toHaveLength(1);
  const submitted=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.type==='ROUND_RESOLVE_RESULT'));
  const [[blinkId,blink]]=Object.entries(submitted.data.state.game.blinkProof1061);
  expect(blink).toMatchObject({from:`${start},0`,tileKey:`${blinkTo},0`,cardUid:before.uid,cost:1,endsAttack:start===1});
  expect(Object.values(submitted.data.state.game.wandReactionReceipts1061)).toEqual([
   expect.objectContaining({castId:blinkId,hero:'Vaelis',cardId:'H004-008',cardUid:before.uid,from:`${blinkTo},0`,tileKey:`${shadowTo},0`}),
  ]);
  expect(game.adventureLog).toEqual(expect.arrayContaining([expect.stringMatching(/Crossbow Thug.*Attack against.*Vaelis.*ends before damage/)]));
 }finally{await room.close();}
});

for(const {weapon,origin,destination,cost,endsAttack} of [
 {weapon:'EQ061',origin:1,destination:2,cost:0,endsAttack:true},
 {weapon:'EQ069',origin:0,destination:1,cost:1,endsAttack:false},
])test(`${weapon} Phase Shift uses Vaelis’s native owner choice and persists the connected Arcane Move`,async({browser},info)=>{
 test.setTimeout(65000);
 const encounter=`native-phase-shift-${weapon}`;
 const room=await setup(browser,{
  party:['Aldric','Vaelis'],actor:'Aldric',turnActions:{Aldric:2,Vaelis:cost},
  heroes:{Aldric:{key:'3,0'},Vaelis:{key:`${origin},0`,hp:5,maxHp:7}},
  equipped:{Vaelis:{Weapon:weapon}},cards:{Vaelis:['H004-010']},activeEncounterToken:encounter,
  tiles:{[`${destination},0`]:{id:'L068',name:'Scholar’s Row',traits:['Arcane'],arcaneUntilRound:3}},
  enemies:[{id:'E034',key:'-1,0',patch:{hp:20,move:0}}],
 },true);
 const [worker,owner]=room.pages;
 try{
  await Promise.all(room.pages.map(page=>page.evaluate(()=>{Math.random=()=>0.1;})));
  const uid=await owner.evaluate(()=>runtimeHeroState('Vaelis').hand.find(card=>card.id==='H004-010').uid);
  const phase=finishRound(room),picker=owner.locator('#reactionOverlay');
  await expect(picker).toContainText('Crossbow Thug would damage Vaelis');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  const actionLabel=`${cost} Action${cost===1?'':'s'}`;
  await expect(picker.getByRole('button',{name:`Play and stay (${actionLabel})`})).toBeVisible();
  await picker.getByRole('button',{name:`Move to Scholar’s Row (${actionLabel})`}).click();
  await phase;
  const transmitted=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>
   message.type==='ROUND_RESOLVE_RESULT'&&message.data.state.game.phaseShiftProof1061));
  const [proof]=Object.values(transmitted.data.state.game.phaseShiftProof1061);
  expect(proof).toMatchObject({cardUid:uid,from:`${origin},0`,tileKey:`${destination},0`,cost,moveCost:0,
   arcane:true,recovered:1,endsAttack});
  expect(proof.damage-proof.reduced).toBe(2);
  const verify=game=>{
   const unit=game.heroRuntimeStates.Vaelis;
   const remainingHealth=endsAttack?6:Math.max(0,6-proof.reduced);
   expect([unit.x,unit.y,unit.hp]).toEqual([destination,0,remainingHealth]);
   expect(unit.discard.filter(card=>card.uid===uid)).toHaveLength(1);
   expect(unit.apprenticeStaffUsedEncounter32611).toBe(weapon==='EQ061'?encounter:undefined);
   expect(game.enemyRules1074.apprenticeWandCasts1061?.Vaelis).toEqual(weapon==='EQ069'?{cardId:'H004-010',cardUid:uid,round:3}:undefined);
   expect(game.phaseShiftProof1061).toBeUndefined();
  };
  verify(await canonical(worker));
  await reload(room,1);
  verify(await canonical(owner));
  await info.attach('phase-shift-approved-attack',{body:JSON.stringify(proof,null,2),contentType:'application/json'});
 }finally{await room.close();}
});

for(const {enemyId,enemyName,ability,weapon,cost} of [
 {enemyId:'E096',enemyName:'Bell Thrall',ability:'E096.ResonantToll',weapon:'EQ061',cost:0},
 {enemyId:'E097',enemyName:'Bell-Keeper',ability:'E097.DrowningToll',weapon:'EQ069',cost:1},
])test(`${enemyId} native Phase Shift prevents the chosen Toll damage before Health loss`,async({browser},info)=>{
 test.setTimeout(65000);
 const encounter=`native-shift-toll-${enemyId}`;
 const room=await setup(browser,{quest:'Q051',party:['Aldric','Vaelis'],actor:'Aldric',turnActions:{Aldric:2,Vaelis:cost},
  heroes:{Aldric:{key:'3,0'},Vaelis:{key:'0,0',hp:5,maxHp:7}},equipped:{Vaelis:{Weapon:weapon}},
  cards:{Vaelis:['H004-010']},activeEncounterToken:encounter,tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},
  enemies:[{id:enemyId,patch:{attack:0,move:0,range:0}}],questState:{c56Quest:{id:'Q051',resolved:false,
   flags:{revealed:{L176:true},optional:{}},counters:{},objectives:{'L176#0':{loc:'L176',kind:'Bell Lock',hp:1,max:2}}}}},true);
 const [worker,owner]=room.pages,dialogs=[];
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    dialogs.push(dialog.message());
    return dialog.dismiss();
   });
   await page.evaluate(()=>{Math.random=()=>0.05;});
  }
  await worker.evaluate(ability=>{
   const apply=ascEnemyWorld1074.apply;
   const play=ascPhaseShift1061.play;
   enemyAudit1074.toll={settled:[],played:[]};
   ascEnemyWorld1074.apply=function(game,effect){
    if(effect?.ability===ability&&effect.type==='damage')enemyAudit1074.toll.settled.push(effect.amount);
    return apply.apply(this,arguments);
   };
   ascPhaseShift1061.play=function(game,offer){
    const before=heroCurrentHp('Vaelis'),result=play.apply(this,arguments);
    enemyAudit1074.toll.played.push({before,after:heroCurrentHp('Vaelis'),actions:heroActionCount('Vaelis'),result});
    return result;
   };
  },ability);
  const uid=await owner.evaluate(()=>runtimeHeroState('Vaelis').hand.find(card=>card.id==='H004-010').uid);
  const phase=finishRound(room),picker=owner.locator('#reactionOverlay');
  if(enemyId==='E096')await owner.getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
  await expect(picker).toContainText(enemyName+' would damage Vaelis');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await picker.getByRole('button',{name:`Play and stay (${cost} Action${cost===1?'':'s'})`}).click();
  await phase;
  expect(dialogs).toEqual([]);
  const measured=await worker.evaluate(()=>enemyAudit1074.toll);
  expect(measured).toEqual({settled:[],played:[{before:5,after:5,actions:0,result:expect.objectContaining({cardUid:uid,cost,damage:1,reduced:0})}]});
  const submitted=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.type==='ROUND_RESOLVE_RESULT'&&message.data.state.game.phaseShiftProof1061));
  const [receipt]=Object.values(submitted.data.state.game.phaseShiftProof1061);
  expect(receipt).toMatchObject({cardUid:uid,directAbility:ability,cost,damage:1,reduced:0,tileKey:null});
  expect(receipt.endsAttack).toBeUndefined();
  await reload(room,1);
  const game=await canonical(owner),unit=game.heroRuntimeStates.Vaelis;
  expect(unit.discard.filter(card=>card.uid===uid)).toHaveLength(1);
  expect(unit.apprenticeStaffUsedEncounter32611).toBe(weapon==='EQ061'?encounter:undefined);
  expect(game.enemyRules1074.apprenticeWandCasts1061?.Vaelis).toEqual(weapon==='EQ069'?{cardId:'H004-010',cardUid:uid,round:3}:undefined);
  await info.attach('phase-shift-approved-toll',{body:JSON.stringify({receipt,measured,dialogs},null,2),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: E096 Resonant Toll uses decision and exact discard buttons`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Aldric','Vaelis'],actor:'Aldric',turnActions:{Aldric:2,Vaelis:1},
  heroes:{Aldric:{key:'3,0'},Vaelis:{key:'0,0',hp:30,maxHp:30}},cards:{Vaelis:['H004-001','H004-012']},
  activeEncounterToken:'native-resonant-toll-choice',tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},
  enemies:[{id:'E096',patch:{attack:0,move:0,range:0}}],questState:{c56Quest:{id:'Q051',resolved:false,
   flags:{revealed:{L176:true},optional:{}},counters:{},objectives:{'L176#0':{loc:'L176',kind:'Bell Lock',hp:1,max:2}}}}},multi);
 const [worker,owner=worker]=room.pages,dialogs=[];
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss();});
  }
  const initial=await owner.evaluate(()=>runtimeHeroState('Vaelis').hand.map(({id,uid})=>({id,uid})));
  const bolt=initial.find(card=>card.id==='H004-001'),intellect=initial.find(card=>card.id==='H004-012');
  expect(bolt.uid).not.toBe(intellect.uid);
  const end=multi?finishRound(room):worker.evaluate(()=>{
   g.phase='Enemy Phase';return ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
  });
  const discard=owner.getByRole('button',{name:'Discard 1 card',exact:true});
  await expect(discard).toBeVisible();
  if(multi)await expect(worker.getByRole('button',{name:'Discard 1 card',exact:true})).toHaveCount(0);
  await discard.click();
  await owner.getByRole('dialog',{name:'Choose a card to discard',exact:true})
   .getByRole('button',{name:/^Arcane Intellect/}).click();
  await end;
  expect(dialogs).toEqual([]);
  const receipt=page=>page.evaluate(()=>{
   const body=runtimeHeroState('Vaelis');
   return {hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)};
  });
  for(const page of room.pages)await expect.poll(()=>receipt(page)).toEqual({hand:[bolt.uid],discard:[intellect.uid]});
  await reload(room,multi?1:0);
  expect(await receipt(owner)).toEqual({hand:[bolt.uid],discard:[intellect.uid]});
  await info.attach('resonant-toll-exact-physical-discard',{
   body:JSON.stringify({initial,after:await receipt(owner)},null,2),contentType:'application/json',
  });
 }finally{await room.close();}
});

for(const ally of [false,true])test(`EQ069 solo Warding Hex weakens ${ally?'an Attack against an ally two links away':'the immediate Last Stand Attack'} and records Quick Cast`,async({browser},info)=>{
 const room=await setup(browser,{party:ally?['Aldric','Veyra']:['Veyra'],turnActions:{Veyra:4,Aldric:3},
  heroes:{Veyra:{key:ally?'2,0':'0,0'}},equipped:{Veyra:{Weapon:'EQ069'}},cards:{Veyra:['H013-014']},
  deckCards:{Veyra:['H013-001','H013-002','H013-003','H013-004']},
  tiles:{'0,0':{id:'L021',traits:[]}},enemies:[{id:ally?'E001':'E032',patch:{hp:16,armor:0,attack:5,move:0}}]},false);
 const [page]=room.pages,target=ally?'Aldric':'Veyra';
 const read=()=>page.evaluate(()=>{
  const unit=runtimeHeroState('Veyra'),enemy=g.tiles['0,0'].enemies[0];
  return {round:g.round,actions:unit.actions,hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid),
   weakened:ascStatusRules33627.has(enemy,'Weakened'),receipt:g.enemyRules1074.apprenticeWandCasts1061?.Veyra??null};
 });
 let phase;
 try{
  await page.evaluate(()=>{
   Math.random=()=>0.5;
   const value=enemyAttackValue322;enemyAudit1074.wardingHex=[];
   enemyAttackValue322=function(enemy,site,target){
    const attack=value.apply(this,arguments);
    enemyAudit1074.wardingHex.push({target:target.id,attack,weakened:ascStatusRules33627.has(enemy,'Weakened'),
     sources:enemy.statusDurations33628?.Weakened?.sources??[]});
    return attack;
   };
  });
  const before=await read(),[uid]=before.hand;
  expect(before).toMatchObject({round:3,actions:4,hand:[expect.stringContaining('H013-014')],discard:[],weakened:false,receipt:null});
  if(ally)phase=finishRound(room);
  else await page.locator('#attack').click();
  const choice=page.getByRole('dialog',{name:'Warding Hex',exact:true});
  const targetName=await page.evaluate(hero=>heroDisplayName(hero),target);
  await expect(choice).toContainText(`declares an Attack against ${targetName}`);
  expect(await page.evaluate(()=>enemyAudit1074.wardingHex)).toEqual([]);
  await choice.getByRole('button',{name:'Play Warding Hex (1 Action)',exact:true}).click();
  if(phase){
   await page.locator('#reactionOverlay').getByRole('button',{name:'Decline',exact:true}).click();
   await phase;
  }
  const receipt={cardId:'H013-014',cardUid:uid,round:3};
  await expect.poll(read).toMatchObject({hand:expect.not.arrayContaining([uid]),discard:[uid],weakened:false,receipt});
  const measured=await page.evaluate(()=>({hits:enemyAudit1074.wardingHex,
   payments:enemyAudit1074.reactions.filter(row=>row.id==='H013-014')}));
  expect(measured.hits).toEqual([expect.objectContaining({target,weakened:true,
   sources:[expect.objectContaining({source:expect.stringMatching(/^H013-014:/)})]})]);
  if(ally)expect(measured.hits[0].attack).toBe(5);
  expect(measured.payments).toEqual([expect.objectContaining({hero:'Veyra',id:'H013-014',accepted:true,inHand:false,inDiscard:true})]);
  expect(measured.payments[0].before-measured.payments[0].after).toBe(1);
  const settled=await read();
  await reload(room);await expect.poll(read).toEqual(settled);
  await info.attach('eq069-solo-warding-hex',{contentType:'application/json',body:JSON.stringify({before,settled,measured})});
 }finally{await room.close();await phase?.catch(()=>{})}
});

test('E097 native Soul Shield prevents Drowning Toll before Health loss and preserves the exact first Spell',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{quest:'Q051',party:['Aldric','Veyra'],actor:'Aldric',turnActions:{Aldric:2,Veyra:1},
  heroes:{Aldric:{key:'3,0'},Veyra:{key:'0,0',hp:5,maxHp:7}},equipped:{Veyra:{Weapon:'EQ069'}},
  cards:{Veyra:['H013-015']},activeEncounterToken:'native-soul-shield-toll',
  tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},
  enemies:[{id:'E097',patch:{attack:0,move:0,range:0}}],questState:{c56Quest:{id:'Q051',resolved:false,
   flags:{revealed:{L176:true},optional:{}},counters:{},objectives:{'L176#0':{loc:'L176',kind:'Bell Lock',hp:1,max:2}}}}},true);
 const [worker,owner]=room.pages,ability='E097.DrowningToll';
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0.05;});
  await worker.evaluate(ability=>{
   const world=ascEnemyWorld1074,apply=world.apply,rule=ascSoulShield1061,play=rule.play;
   enemyAudit1074.soulShieldToll={applied:[],played:[]};
   world.apply=function(game,effect){
    if(effect?.ability===ability&&effect.type==='damage')enemyAudit1074.soulShieldToll.applied.push(effect.amount);
    return apply.apply(this,arguments);
   };
   rule.play=function(game,source,receipt){
    const before=heroCurrentHp('Veyra'),result=play.apply(this,arguments);
    enemyAudit1074.soulShieldToll.played.push({before,after:heroCurrentHp('Veyra'),actions:heroActionCount('Veyra'),result,
     ability:receipt.directAbility});
    return result;
   };
  },ability);
  const uid=await owner.evaluate(()=>runtimeHeroState('Veyra').hand.find(card=>card.id==='H013-015').uid);
  const phase=finishRound(room),picker=owner.locator('#reactionOverlay');
  await expect(picker).toContainText('Bell-Keeper would damage Veyra. Play Soul Shield?');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await picker.getByRole('button',{name:'Prevent up to 2 damage (1 Action)'}).click();
  await phase;
  const measured=await worker.evaluate(()=>enemyAudit1074.soulShieldToll);
  expect(measured).toEqual({applied:[],played:[{before:5,after:5,actions:0,ability,
   result:{cardUid:uid,cost:1,damage:1,reduction:2,remaining:0}}]});
  const sent=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>
   message.type==='ROUND_RESOLVE_RESULT'&&message.data.state.game.soulShieldProof1061));
  const [proof]=Object.values(sent.data.state.game.soulShieldProof1061);
  expect(proof).toMatchObject({cardUid:uid,directAbility:ability,cost:1,damage:1,remaining:0});
  await reload(room,1);
  const game=await canonical(owner);
  expect(game.heroRuntimeStates.Veyra.discard.filter(card=>card.uid===uid)).toHaveLength(1);
  expect(game.enemyRules1074.apprenticeWandCasts1061?.Veyra).toEqual({cardId:'H013-015',cardUid:uid,round:3});
  expect(game.soulShieldProof1061).toBeUndefined();
  await info.attach('soul-shield-approved-toll',{body:JSON.stringify({proof,measured},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('Wand of Shadows follows Static Reprisal and credits Dark Hex to the defending spellcaster',async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Malachar'],actor:'Malachar',turnActions:{Lyra:3,Malachar:1},
  heroes:{Lyra:{key:'3,0'},Malachar:{key:'0,0'}},equipped:{Malachar:{Weapon:'EQ072'}},cards:{Malachar:['H011-018']},
  enemies:[{id:'E093',key:'-1,0',patch:{hp:20,move:0,attack:8}}],
 },true);
 const [worker,owner]=room.pages;
 try{
  const before=await owner.evaluate(()=>({
   hp:heroCurrentHp('Malachar'),uid:runtimeHeroState('Malachar').hand.find(c=>c.id==='H011-018').uid,
   armor:ascEnemyWorld1074.enemyArmor(g,g.tiles['-1,0'].enemies.find(enemy=>enemyId322(enemy)==='E093')),
  }));
  const phase=finishRound(room);
  const reprise=owner.locator('#reactionOverlay').getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true});
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await reprise.click();
  const shadow=owner.getByRole('dialog',{name:/Malachar/}).filter({hasText:'Shadow Step'});
  await expect(worker.getByRole('dialog',{name:/Malachar/}).filter({hasText:'Shadow Step'})).toHaveCount(0);
  await shadow.getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  await phase;
  const game=await canonical(worker),malachar=game.heroRuntimeStates.Malachar;
  const enemy=game.tiles['-1,0'].enemies.find(enemy=>(enemy.workbookId||enemy.id)==='E093');
  expect([malachar.x,malachar.y]).toEqual([1,0]);
  expect(malachar.hp).toBeLessThan(before.hp);
  expect(malachar.discard.filter(card=>card.uid===before.uid)).toHaveLength(1);
  expect(enemy.hp).toBe(18);
  expect(await owner.evaluate(()=>{
   const enemy=g.tiles['-1,0'].enemies.find(candidate=>enemyId322(candidate)==='E093');
   return ascEnemyWorld1074.enemyArmor(g,enemy);
  })).toBe(before.armor-1);
  const submitted=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.type==='ROUND_RESOLVE_RESULT'));
  expect(Object.values(submitted.data.state.game.wandReactionReceipts1061)).toEqual([
   expect.objectContaining({hero:'Malachar',cardId:'H011-018',cardUid:before.uid,from:'0,0',tileKey:'1,0'}),
  ]);
 }finally{await room.close();}
});

test('EQ019 room pays Malachar’s Static Reprisal for two direct Lightning damage and one Bleeding',async({browser})=>{
 const room=await setup(browser,{
  party:['Lyra','Malachar'],actor:'Malachar',turnActions:{Lyra:3,Malachar:1},
  heroes:{Lyra:{key:'3,0'},Malachar:{key:'0,0'}},equipped:{Malachar:{Weapon:'EQ019'}},cards:{Malachar:['H011-018']},
  enemies:[{id:'E093',key:'-1,0',patch:{hp:20,move:0,attack:8}}],
 },true);
 const [worker,owner]=room.pages;
 try{
  const initial=await canonical(owner),malachar=initial.heroRuntimeStates.Malachar;
  const attacker=initial.tiles['-1,0'].enemies[0],card=malachar.hand.find(card=>card.id==='H011-018');
  const phase=finishRound(room);
  const choice=owner.locator('#reactionOverlay');
  await expect(choice).toContainText('damaged Malachar');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)'}).click();
  await phase;
  const game=await canonical(worker),remaining=game.tiles['-1,0'].enemies[0];
  expect(remaining.roomEnemyId3301).toBe(attacker.roomEnemyId3301);
  expect(remaining.hp).toBe(18);
  expect(remaining.conditions).toEqual(['Bleeding']);
  expect(remaining.statusDurations33628.Bleeding.duration).toBe('Until removed.');
  expect(game.heroRuntimeStates.Malachar.hp).toBeLessThan(malachar.hp);
  expect(game.heroRuntimeStates.Malachar.discard.filter(held=>held.uid===card.uid)).toHaveLength(1);
  await reload(room,1);
  expect((await canonical(owner)).tiles['-1,0'].enemies[0]).toMatchObject({hp:18,conditions:['Bleeding']});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ115 normal Attacks use the equipped Sunhammer’s first positive damage and Consecrated bonus`,async({browser},info)=>{
 const first='Sunhammer first foe',guard='Sunhammer guarded foe';
 const room=await setup(browser,{party:['Elara','Lyra'],actor:'Elara',turnActions:{Elara:3,Lyra:3},
  heroes:{Lyra:{key:'3,0'}},equipped:{Elara:{Weapon:'EQ115'}},cards:{Elara:['H003-004']},
  deckCards:{Elara:['H003-001','H003-002','H003-003']},enemies:[
   {id:'E001',key:'1,0',patch:{name:first,hp:40,max:40,armor:1,move:0}},
   {id:'E001',key:'0,0',patch:{name:guard,hp:40,max:40,armor:2,move:0,conditions:['Guarded'],
    statusDurations33628:{Guarded:{source:'sunhammer-guard-control',duration:'Until removed.'}}}},
  ]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(({first,guard})=>{
  const foes=Object.values(g.tiles).flatMap(tile=>tile.enemies);
  const unguarded=foes.find(enemy=>enemy.name===first),guarded=foes.find(enemy=>enemy.name===guard);
  const actor=runtimeHeroState('Elara');
  return {round:g.round,actions:actor.actions,weapon:g.equipped.Elara.Weapon,
   ground:ascHealingSummonsRules33627.consecrated(g,'0,0'),hp:unguarded.hp,guardHp:guarded.hp,
   ordinary:Math.max(1,heroAttackValueFor('Elara')-effArmor(guarded)),guarded:hasCond(guarded,'Guarded'),
   hand:actor.hand.find(card=>card.id==='H003-004')?.uid??null,
   discard:actor.discard.filter(card=>card.id==='H003-004').map(card=>card.uid),
   receipt:g.enemyRules1074?.receipts?.radiantImpact1061?.Elara??null};
 },{first,guard});
 const assertState=async expected=>{
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
 };
 try{
  const before=await read(owner);
  expect(before).toMatchObject({actions:3,weapon:'EQ115',ground:false,hp:40,guardHp:40,guarded:true,discard:[],receipt:null});
  expect(before.hand).toBeTruthy();
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Consecrated Blow · 1',exact:true}).click();
  await owner.getByRole('dialog',{name:'Consecrated Blow: choose an Enemy',exact:true}).getByRole('button',{name:first,exact:true}).click();
  await expect.poll(()=>read(owner)).toMatchObject({actions:2,ground:true,guardHp:40,guarded:true,hand:null,
   discard:[before.hand],receipt:{round:before.round,eventId:expect.any(String)}});
  const firstHit=await read(owner);
  expect(firstHit.hp).toBeLessThan(before.hp);
  await assertState({hp:firstHit.hp,receipt:firstHit.receipt,discard:[before.hand]});
  await owner.locator('#attack').click();
  await assertState({actions:1,ground:true,guardHp:before.guardHp-firstHit.ordinary-1,guarded:true,receipt:firstHit.receipt});
  if(peer)await reload(room,1,{claimTurn:false});
  else await reload(room);
  await assertState({ground:true,guarded:true,receipt:firstHit.receipt,discard:[before.hand]});
  await finishRound(room);
  await claim(room,'Elara');
  const next=await read(owner);
  expect(next).toMatchObject({round:before.round+1,actions:3,ground:false,guarded:true});
  await owner.locator('#attack').click();
  await assertState({actions:2,ground:false,guardHp:next.guardHp-next.ordinary,guarded:false,
   receipt:{round:next.round,eventId:expect.any(String)}});
  const after=await read(owner);
  expect(after.receipt.eventId).not.toBe(firstHit.receipt.eventId);
  await info.attach('sunhammer-first-hit-and-authored-ground',{body:JSON.stringify({before,firstHit,next,after},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

test('EQ115 room pays Malachar’s Static Reprisal from Elara’s Consecrated Location and saves Radiant Impact',async({browser},info)=>{
 const room=await setup(browser,{
  party:['Elara','Malachar'],actor:'Elara',turnActions:{Elara:3,Malachar:1},
  heroes:{Elara:{key:'0,0'},Malachar:{key:'0,0'}},keepStartingEquipment:'Elara',equipped:{Malachar:{Weapon:'EQ115'}},
  cards:{Elara:['H003-004'],Malachar:['H011-018']},
  enemies:[{id:'E093',key:'-1,0',patch:{hp:20,move:0,attack:8,conditions:['Guarded']}}],
 },true);
 const [worker,owner]=room.pages;
 try{
  await worker.locator('#runtimeHeroHand').getByRole('button',{name:'Consecrated Blow · 1',exact:true}).click();
  await expect.poll(async()=>(await canonical(worker)).tiles['0,0'].consecratedAuthority33627).toMatchObject({owner:'Elara',cardId:'H003-004',active:true});
  for(const x of [1,2]){
   await worker.locator(`.tile[data-key="${x},0"] .tname`).click();
   await expect.poll(async()=>(await canonical(owner)).heroRuntimeStates.Elara.x).toBe(x);
  }
  const before=await canonical(owner),malachar=before.heroRuntimeStates.Malachar;
  const enemy=before.tiles['-1,0'].enemies[0],card=malachar.hand.find(card=>card.id==='H011-018');
  expect(enemy.hp).toBeLessThan(20);
  expect(enemy.conditions).toContain('Guarded');
  const phase=finishRound(room),choice=owner.locator('#reactionOverlay');
  await expect(choice).toContainText('damaged Malachar');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  await phase;
  const proof=await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>
   packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.radiantImpact1061)?.data);
  expect(proof).toMatchObject({hero:'Malachar',enemyId:enemy.roomEnemyId3301,damage:3,afterHp:enemy.hp-3,
   radiantImpact1061:{round:before.round,eventId:expect.any(String)}});
  const paid=await worker.evaluate(()=>enemyAudit1074.reactions.filter(reaction=>reaction.id==='H011-018'));
  expect(paid).toEqual([{hero:'Malachar',id:'H011-018',accepted:true,before:1,after:0,inHand:false,inDiscard:true}]);
  const after=await canonical(owner);
  expect(after.tiles['-1,0'].enemies[0]).toMatchObject({roomEnemyId3301:enemy.roomEnemyId3301,hp:enemy.hp-3,conditions:[]});
  expect(after.heroRuntimeStates.Malachar.hp).toBeLessThan(malachar.hp);
  expect(after.heroRuntimeStates.Malachar.discard.filter(held=>held.uid===card.uid)).toHaveLength(1);
  await reload(room,1);
  const resumed=await canonical(owner);
  const impact={round:before.round,eventId:proof.radiantImpact1061.eventId};
  expect(resumed.enemyRules1074.receipts.radiantImpact1061.Malachar).toEqual(impact);
  expect(resumed.tiles['-1,0'].enemies[0]).toMatchObject({hp:enemy.hp-3,conditions:[]});
  await info.attach('sunhammer-static-reprisal',{body:JSON.stringify({proof,paid,impact,rejoinedHealth:resumed.heroRuntimeStates.Malachar.hp},null,2),contentType:'application/json'});
 }finally{await room.close();}
});

async function trackIncomingArmor(room,hero){
 for(const page of room.pages)await page.evaluate(hero=>{
  Math.random=()=>0;
  enemyAudit1074.armorHits=[];
  if(enemyAudit1074.tracksArmorDamage)return;
  enemyAudit1074.tracksArmorDamage=true;
  const reaction=document.querySelector('#reactionOverlay');
  new MutationObserver(()=>{
   if(!reaction.classList.contains('hidden'))reaction.querySelector('#declineReaction').click();
  }).observe(reaction,{attributes:true,attributeFilter:['class']});
  const status=ascStatusRules33627,damage=status.heroDamage;
  status.heroDamage=function(game,target,amount){
   const before=heroCurrentHp(target),result=damage.apply(this,arguments);
   if(target===hero)enemyAudit1074.armorHits.push({incoming:amount,dealt:before-heroCurrentHp(hero)});
   return result;
  };
 },hero);
}

for(const multi of [false,true]){
 const mode=multi?'room':'solo';
 test(`EQ089 ${mode} native Blessed Links removes one chosen Condition in addition to normal Rest`,async({browser})=>{
  const room=await setup(browser,{party:multi?['Mira','Lyra']:['Mira'],actor:'Mira',equipped:{Mira:{Armor:'EQ089'}},
   heroes:{Mira:{hp:3,maxHp:9,conditions:['Bleeding','Poisoned','Burning']}}},multi);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(()=>({armor:g.equipped.Mira.Armor,hp:heroCurrentHp('Mira'),actions:heroActionCount('Mira'),
   conditions:ascStatusRules33627.conditions(runtimeHeroState('Mira')).map(ascStatusRules33627.name)}));
  try{
   const before=await read(owner);
   expect(before).toMatchObject({armor:'EQ089',conditions:['Bleeding','Poisoned','Burning']});
   const rest=owner.getByRole('button',{name:'Rest · 2 Actions',exact:true});
   const choice=owner.getByRole('dialog',{name:'Blessed Chain — Blessed Links',exact:true});
   await rest.click();
   await expect(choice.getByRole('button',{name:'Bleeding',exact:true})).toHaveCount(0);
   if(peer)await expect(peer.getByRole('dialog',{name:'Blessed Chain — Blessed Links'})).toHaveCount(0);
   await choice.getByRole('button',{name:'Cancel Rest',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await rest.click();
   await choice.getByRole('button',{name:'Poisoned',exact:true}).click();
   const expected={armor:'EQ089',hp:before.hp+3,actions:before.actions-2,conditions:['Burning']};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
   await reload(room,peer?1:0,{claimTurn:false});
   await expect.poll(()=>read(peer||owner)).toEqual(expected);
  }finally{await room.close()}
 });

 test(`EQ089 ${mode} native Consecrated Guard adds one Armor on Elara’s live ground`,async({browser})=>{
  const room=await setup(browser,{party:multi?['Elara','Lyra']:['Elara'],actor:'Elara',startingWeapon:'Elara',equipped:{Elara:{Armor:'EQ089'}},
   heroes:{Lyra:{key:'3,0',stealth:true,vanishUntargetable:true}},cards:{Elara:['H003-004']},
   enemies:[{id:'E093',key:'-1,0',patch:{hp:20,armor:0,move:0,attack:9}}]},multi);
  const [owner,peer]=room.pages;
  const read=page=>page.evaluate(()=>({armor:heroArmorValue('Elara'),hp:heroCurrentHp('Elara'),
   ground:g.tiles['0,0'].consecratedAuthority33627?.active===true}));
  try{
   const before=await read(owner);
   expect(before.ground).toBe(false);
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Consecrated Blow · 1',exact:true}).click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({...before,armor:before.armor+1,ground:true});
   if(peer)await reload(room,1,{claimTurn:false});
   if(peer)await expect.poll(()=>read(peer)).toEqual({...before,armor:before.armor+1,ground:true});
   await trackIncomingArmor(room,'Elara');
   await finishRound(room);
   const attack=await owner.evaluate(()=>enemyAudit1074.attacks.find(hit=>hit.hero==='Elara'&&hit.enemy==='E093'));
   expect(attack).toBeDefined();
   expect(attack.rawDamage).toBe(Math.max(1,attack.die+attack.attackValue-before.armor-1));
   await claim(room,'Elara');
   if(peer)await expect.poll(async()=>(await canonical(peer)).tiles['0,0'].consecratedAuthority33627)
    .toMatchObject({active:false,expiredToken:expect.any(String)});
   await expect.poll(()=>read(owner)).toMatchObject({armor:before.armor,ground:false});
   const after=await read(owner);
   expect(after.hp).toBeLessThan(before.hp);
   if(peer)await expect.poll(()=>read(peer)).toEqual(after);
  }finally{await room.close()}
 });
}

const printedAttackCards=[
 {hero:'Malachar',range:3,cards:[
  {id:'H011-001',name:'Fire Bolt',cost:1,bonus:2,rules:'Make an Attack against one Enemy within 3 connections. This Attack gains +2 Attack.'},
  {id:'H011-002',name:'Lightning Lance',cost:2,bonus:4,rules:'Make an Attack against one Enemy within 3 connections. This Attack gains +4 Attack.'},
  {id:'H011-010',name:'Focused Destruction',cost:2,bonus:5,rules:'Make an Attack with +5 Attack against one Enemy within 3 connections.'},
 ]},
 {hero:'Garruk',range:0,cards:[
  {id:'H012-001',name:'Savage Chop',cost:1,bonus:2,rules:'Make an Attack with +2 Attack against one Enemy in your Location.'},
 ]},
 {hero:'Veyra',range:2,cards:[
  {id:'H013-001',name:'Shadow Bolt',cost:1,bonus:1,rules:'Make an Attack with +1 Attack against one Enemy within 2 connections.'},
 ]},
 {hero:'Mordren',range:2,cards:[
  {id:'H014-001',name:'Grave Bolt',cost:1,bonus:1,rules:'Make an Attack with +1 Attack against one Enemy within 2 connections.'},
 ]},
 {hero:'Asha',range:2,cards:[
  {id:'H016-001',name:'Spirit Bolt',cost:1,bonus:1,rules:'Make an Attack with +1 Attack against one Enemy within 2 connections.'},
  {id:'H016-002',name:'Storm Spirit',cost:1,bonus:2,rules:'Make an Attack with +2 Attack against one Enemy within 2 connections.'},
  {id:'H016-004',name:'Spirit Flame',cost:2,bonus:3,rules:'Make an Attack with +3 Attack against one Enemy within 2 connections.'},
 ]},
];

for(const multi of [false,true])for(const {hero,range,cards} of printedAttackCards){
 test(`${multi?'Room':'Solo'}: printed single-target Attack costs and range for ${hero}`,async({browser},info)=>{
  test.setTimeout(60000);
  const targetKey=`${range+1},0`;
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:6,Aldric:3},
   heroes:{Aldric:{key:'-2,0'}},cards:{[hero]:cards.map(card=>card.id)},
   tiles:{'3,0':{edges:{W:1,E:1}},'4,0':{name:'Far Road',edges:{W:1}},
    '0,1':{name:'Disconnected Road',edges:{N:0}}},
   enemies:[{id:'E001',key:targetKey,patch:{hp:100,max:100,armor:1}},
    {id:'E020',key:'0,1',patch:{hp:100,max:100,armor:1}}]},multi);
  const [actor,peer]=room.pages;
  const read=page=>page.evaluate(({hero,targetKey})=>{
   const body=runtimeHeroState(hero),target=g.tiles[targetKey].enemies[0];
   return {actions:heroActionCount(hero),position:heroPos(hero),hp:target.hp,decoy:g.tiles['0,1'].enemies[0].hp,
    hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)};
  },{hero,targetKey});
  const handle=name=>actor.locator('#runtimeHeroHand button').filter({hasText:name});
  const getTargets=id=>actor.evaluate(({hero,id})=>{
   const held=runtimeHeroState(hero).hand.find(card=>card.id===id);
   return extraLegalEnemyTargets(hero,held).map(({x,y,dist})=>({key:`${x},${y}`,distance:dist}));
  },{hero,id});
  try{
   const held=await actor.evaluate(h=>runtimeHeroState(h).hand.map(({id,uid,name,cost,rules,range,target,category,speed})=>
    ({id,uid,name,cost,rules,range,target,category,speed})),hero);
   expect(held).toHaveLength(cards.length);
   expect(new Set(held.map(card=>card.uid)).size).toBe(cards.length);
   const printedRange=range===0?'Your Location':`Within ${range} Connections`;
   const before=await read(actor);
   expect(before).toMatchObject({actions:6,position:{x:0,y:0},hp:100,decoy:100,discard:[]});
   const refusals=[];
   for(const {id,name,cost,rules} of cards){
    expect(held.find(card=>card.id===id)).toMatchObject({id,name,cost,rules,range:printedRange,target:'One Enemy',category:'Attack',speed:'Action'});
    expect(await getTargets(id)).toEqual([]);
    const button=handle(name);
    await expect(button).toBeVisible();
    const disabled=await button.isDisabled();
    if(!disabled)await button.click();
    expect(await read(actor)).toEqual(before);
    refusals.push({id,disabled});
   }
   if(peer)expect(await read(peer)).toEqual(before);
   expect(await actor.evaluate(()=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'))).toEqual([]);
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   const inRange={...before,actions:5,position:{x:1,y:0}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(inRange);
   const proofs=[];
   let expected=inRange;
   for(const {id,name,cost,bonus} of cards){
    const {uid}=held.find(card=>card.id===id);
    expect(await getTargets(id)).toEqual([{key:targetKey,distance:range}]);
    const base=await actor.evaluate(h=>extraAttack(h),hero),damage=base+bonus-1;
    expect(damage).toBeGreaterThan(0);
    const button=handle(name);
    await expect(button).toBeEnabled();
    await button.click();
    expected={...expected,actions:expected.actions-cost,hp:expected.hp-damage,
     hand:expected.hand.filter(copy=>copy!==uid),discard:[...expected.discard,uid]};
    for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
    proofs.push({id,uid,cost,bonus,base,armor:1,damage,after:expected});
   }
   if(peer){
    const events=await actor.evaluate(()=>enemyAudit1074.commands.flatMap(({message})=>message.data.enemyEvents1074||[])
     .filter(event=>event.attack?.isAttack).map(event=>({card:event.attack.equipmentCard1061,hero:event.attack.attackerId,
      ranged:event.attack.ranged,damage:event.afterDamage})));
    expect(events).toEqual(proofs.map(({id,damage})=>({card:id,hero,ranged:range>0,damage})));
    const game=await canonical(peer),body=game.heroRuntimeStates[hero];
    expect(body.actions).toBe(expected.actions);
    expect(body.discard.map(card=>card.uid)).toEqual(expected.discard);
    expect(game.tiles[targetKey].enemies[0].hp).toBe(expected.hp);
   }
   await reload(room,multi?1:0);
   expect(await read(peer||actor)).toEqual(expected);
   await info.attach('printed-single-target-attacks',{body:JSON.stringify({hero,range,held,refusals,before,inRange,proofs},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });
}

for(const multi of [false,true])for(const scenario of ['ordinary','concealed','armor'])test(`${multi?'Room':'Solo'}: ${
 scenario==='concealed'?'Corpse Explosion Area includes a Hidden Enemy at the paid Servant’s site':
 scenario==='armor'?'Corpse Explosion hits the Armor minimum before Protected at the paid site':
 'Corpse Explosion pays one Servant and hits only its Location'}`,async({browser},info)=>{
 const concealed=scenario==='concealed',armorFloor=scenario==='armor',chooseCopy=scenario==='ordinary';
 const cardId='H014-007';
 const room=await setup(browser,{
  party:['Mordren','Aldric'],actor:'Mordren',turnActions:{Mordren:3},heroLevels:{Mordren:chooseCopy?4:2},
  heroXp:chooseCopy?{Mordren:900}:undefined,
  heroes:{Aldric:{key:'-2,0'}},cards:{Mordren:[cardId]},boneServants:chooseCopy?['3,0','3,0','4,0']:['3,0','4,0'],
  firstServantWounded:chooseCopy,
  tiles:{'3,0':{edges:{W:true,E:true}},'4,0':{name:'Further Servant road',edges:{W:true}}},
  enemies:[
   {id:'E001',key:'3,0',patch:{hp:20,max:20,armor:armorFloor?20:1}},
   {id:concealed?'E039':'E003',key:'3,0',patch:{hp:20,max:20,armor:armorFloor?20:2,
    conditions:concealed?['Hidden']:armorFloor?['Protected']:[]}},
   {id:'E020',key:'2,0',patch:{hp:20,max:20,armor:1,conditions:concealed?['Hidden']:armorFloor?['Protected']:[]}},
   {id:'E025',key:'4,0',patch:{hp:20,max:20,armor:0}},
  ],
 },multi);
 const [actor,peer]=room.pages;
 const cardButton=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Corpse Explosion · 2',exact:true});
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Mordren');
  return {actions:body.actions,position:heroPos('Mordren'),hand:body.hand.map(card=>card.uid),
   discard:body.discard.map(card=>card.uid),retired:g.boneRetired1071||[],
   pieces:ascBattlefieldSupport1071.pieces(g).map(piece=>({id:piece.id,key:piece.locationKey,hp:piece.hp})),
   enemies:Object.fromEntries(['2,0','3,0','4,0'].map(key=>[key,g.tiles[key].enemies.map(enemy=>({
    id:enemy.roomEnemyId3301??enemy.enemyUid1074,hp:enemy.hp,armor:effArmor(enemy),
    concealed:ascStatusRules33627.isConcealed(enemy),
    protected:ascStatusRules33627.has(enemy,'Protected'),
   }))])),
  };
 });
 try{
  const card=await actor.evaluate(()=>runtimeHeroState('Mordren').hand[0]);
  expect(card).toMatchObject({id:cardId,cost:2,range:'Within 2 Connections',target:'One Location',category:'Attack',speed:'Action'});
  const before=await read(actor),spent=before.pieces[chooseCopy?1:0],retained=before.pieces.filter(piece=>piece!==spent);
  expect(before).toMatchObject({actions:3,position:{x:0,y:0},hand:[card.uid],discard:[],retired:[],
   pieces:[...(chooseCopy?[{key:'3,0',hp:1}]:[]),{key:'3,0',hp:2},{key:'4,0',hp:2}]});
  expect(before.enemies['3,0'].map(enemy=>enemy.concealed)).toEqual([false,concealed]);
  await expect(cardButton).toBeEnabled();
  await cardButton.click();
  await expect(actor.locator('#log')).toContainText('Corpse Explosion: no Bone Servant within 2 connections.');
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  if(peer)expect(await actor.evaluate(()=>enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND'))).toEqual([]);

  await actor.locator('.tile[data-key="1,0"] .tname').click();
  const positioned={...before,actions:2,position:{x:1,y:0}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(positioned);
  const base=await actor.evaluate(()=>extraAttack('Mordren'));
  expect(base).toBe(2);
  const targets=positioned.enemies['3,0'].map(enemy=>({...enemy,
   hp:enemy.hp-(Math.max(1,base+3-enemy.armor)-Number(enemy.protected)),protected:false}));
  const after={...positioned,actions:0,hand:[],discard:[card.uid],retired:[spent.id],pieces:retained,
   enemies:{...positioned.enemies,'3,0':targets}};
  await expect(cardButton).toBeEnabled();
  await cardButton.click();
  if(chooseCopy){
   const picker=actor.getByRole('dialog',{name:'Corpse Explosion: choose a Bone Servant'});
   const wounded=picker.getByRole('button').filter({hasText:'1 / 2 Health'});
   const fullHealth=picker.getByRole('button').filter({hasText:'2 / 2 Health'});
   await expect(wounded).toBeVisible();
   await expect(fullHealth).toHaveCount(1);
   await expect(picker.getByRole('button',{name:'Further Servant road',exact:true})).toHaveCount(0);
   await picker.getByRole('button',{name:'Cancel',exact:true}).click();
   for(const page of room.pages)expect(await read(page)).toEqual(positioned);
   await cardButton.click();
   await fullHealth.click();
  }
  await expect(cardButton).toHaveCount(0);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);

  let hits=[];
  if(peer){
   const commits=await actor.evaluate(()=>enemyAudit1074.commands.map(({message})=>message.data)
    .filter(data=>data.weaponAttack33621?.corpseExplosion1061));
   expect(commits).toHaveLength(1);
   const [commit]=commits;
   expect(commit.weaponAttack33621.corpseExplosion1061).toEqual({cardUid:card.uid,servantId:spent.id,locationKey:'3,0',
    targets:targets.map(target=>target.id)});
   hits=commit.enemyEvents1074.filter(event=>event.attack?.equipmentCard1061==='H014-007').map(event=>({
    enemy:event.enemyId,hero:event.attack.attackerId,attack:event.attack.isAttack,damage:event.afterDamage,
   }));
   expect(hits).toEqual(targets.map(target=>({enemy:target.id,hero:'Mordren',attack:true,damage:20-target.hp})));
   if(concealed)expect(commit.enemyEvents1074.find(event=>event.enemyId===targets[1].id)?.attack?.corpseExplosionArea1061).toBe(true);
   if(armorFloor)expect(commit.enemyEvents1074.map(event=>({incoming:event.incoming,damage:event.afterDamage}))).toEqual([
    {incoming:1,damage:1},{incoming:1,damage:0},
   ]);
   const canonicalGame=await canonical(peer),body=canonicalGame.heroRuntimeStates.Mordren;
   expect(body).toMatchObject({actions:0,hand:[],discard:[{id:cardId,uid:card.uid}]});
   expect(canonicalGame.asc329.bone).toEqual(chooseCopy?{'3,0':1,'4,0':1}:{'4,0':1});
   expect(canonicalGame.boneRetired1071).toContain(spent.id);
   const onDisk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
   expect(onDisk.asc329.bone).toEqual(chooseCopy?{'3,0':1,'4,0':1}:{'4,0':1});
   expect(onDisk.tiles['3,0'].enemies.map(enemy=>enemy.hp)).toEqual(targets.map(enemy=>enemy.hp));
  }
  await reload(room,0);
  expect(await read(actor)).toEqual(after);
  await info.attach('corpse-explosion-cost-and-site',{body:JSON.stringify({mode:multi?'room':'solo',card,before,positioned,after,hits},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

const halfHealthAttackCards=[
 {hero:'Garruk',id:'H012-005',name:'Bloodied Strike',subject:'Hero',cost:1,baseBonus:0,halfBonus:3,
  maxHealth:12,rules:'Make an Attack. If Garruk is at half his Maximum Health or less, this Attack gains +3 Attack.'},
 {hero:'Garruk',id:'H012-006',name:"Executioner's Swing",subject:'Enemy',cost:2,baseBonus:3,halfBonus:2,
  maxHealth:12,rules:'Make an Attack with +3 Attack. If the target is at half its Maximum Health or less, gain an additional +2 Attack.'},
 {hero:'Lucien',id:'H015-010',name:'Finishing Thrust',subject:'Enemy',cost:2,baseBonus:2,halfBonus:2,
  maxHealth:9,rules:'Make an Attack with +2 Attack. If the target is at half its Maximum Health or less, gain +2 additional Attack.'},
];

for(const multi of [false,true])for(const card of halfHealthAttackCards)for(const atHalf of [false,true]){
 test(`${multi?'Room':'Solo'}: printed half-Health Attack for ${card.name} ${atHalf?'at half':'just above half'}`,async({browser},info)=>{
  test.setTimeout(55000);
  const {hero,id,name,subject,cost,baseBonus,halfBonus,maxHealth,rules}=card;
  const heroHp=subject==='Hero'?maxHealth/2+Number(!atHalf):maxHealth;
  const enemyHp=subject==='Enemy'?20+Number(!atHalf):40;
  const maximumFields=subject==='Enemy'&&atHalf?{max:undefined,maxHp:40}:{max:40};
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:cost,Aldric:3},
   heroes:{[hero]:{hp:heroHp,maxHp:maxHealth},Aldric:{key:'-2,0'}},cards:{[hero]:[id]},
   enemies:[{id:'E001',patch:{hp:enemyHp,...maximumFields,armor:1}},
    {id:'E020',key:'1,0',patch:{hp:40,max:40,armor:1}}]},multi);
  const [actor,peer]=room.pages;
  const read=page=>page.evaluate(h=>{
   const body=runtimeHeroState(h),target=g.tiles['0,0'].enemies[0];
   return {health:heroCurrentHp(h),maximum:heroMaxHp(h),actions:heroActionCount(h),position:heroPos(h),
    hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
    enemy:{hp:target.hp,max:target.max||target.maxHp,armor:effArmor(target)},decoy:g.tiles['1,0'].enemies[0].hp};
  },hero);
  try{
   const {held,targets,maximumField}=await actor.evaluate(({hero,id})=>{
    const hand=runtimeHeroState(hero).hand;
    return {held:hand.map(({id,uid,name,cost,rules,range,target,category,speed})=>
      ({id,uid,name,cost,rules,range,target,category,speed})),
     targets:extraLegalEnemyTargets(hero,hand.find(held=>held.id===id)).map(({x,y,dist})=>({key:`${x},${y}`,distance:dist})),
     maximumField:g.tiles['0,0'].enemies[0].max?'max':'maxHp'};
   },{hero,id});
   expect(held).toHaveLength(1);
   expect(held[0]).toMatchObject({id,name,cost,rules,range:'Your Location',target:'One Enemy',category:'Attack',speed:'Action'});
   expect(targets).toEqual([{key:'0,0',distance:0}]);
   expect(maximumField).toBe(subject==='Enemy'&&atHalf?'maxHp':'max');
   const [{uid}]=held;
   const before=await read(actor);
   expect(before).toEqual({health:heroHp,maximum:maxHealth,actions:cost,position:{x:0,y:0},
    hand:[uid],discard:[],enemy:{hp:enemyHp,max:40,armor:1},decoy:40});
   const base=await actor.evaluate(h=>extraAttack(h),hero);
   const bonus=baseBonus+(atHalf?halfBonus:0);
   const damage=base+bonus-before.enemy.armor;
   expect(damage).toBeGreaterThan(0);
   expect(damage).toBeLessThan(enemyHp);
   const button=actor.locator('#runtimeHeroHand button').filter({hasText:name});
   await expect(button).toBeEnabled();
   await button.click();
   const expected={...before,actions:0,hand:[],discard:[uid],enemy:{...before.enemy,hp:enemyHp-damage}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
   let attacks=[];
   if(peer){
    const game=await canonical(peer),body=game.heroRuntimeStates[hero],target=game.tiles['0,0'].enemies[0];
    expect({actions:body.actions,health:body.hp,discard:body.discard.map(card=>card.uid)}).toEqual({actions:0,health:heroHp,discard:[uid]});
    expect({hp:target.hp,max:target.max||target.maxHp,armor:target.armor}).toEqual(expected.enemy);
    expect(game.tiles['1,0'].enemies[0].hp).toBe(40);
    attacks=await actor.evaluate(cardId=>enemyAudit1074.commands.flatMap(({message})=>(message.data.enemyEvents1074||[])
     .filter(event=>event.attack?.equipmentCard1061===cardId)
     .map(event=>({command:message.data.id,target:event.enemyId,actor:event.attack.attackerId,damage:event.afterDamage,
      acknowledged:enemyAudit1074.packets.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===message.data.id)}))),id);
    expect(attacks).toEqual([{command:expect.any(String),target:target.roomEnemyId3301,actor:hero,damage,acknowledged:true}]);
   }
   await reload(room,multi?1:0);
   for(const page of room.pages)expect(await read(page)).toEqual(expected);
   await info.attach('printed-half-health-attacks',{body:JSON.stringify({card,held,maximumField,atHalf,before,base,
    bonus,damage,expected,attacks},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });
}

const localAreaAttackCards=[
 {hero:'Thorne',id:'H007-004',name:"Nature's Wrath",rules:"Make an Attack with +1 Attack against each Enemy in Thorne's Location."},
 {hero:'Cassian',id:'H008-004',name:'Crescendo',rules:"Make an Attack with +1 Attack against each Enemy in Cassian's Location."},
 {hero:'Garruk',id:'H012-008',name:'Groundbreaker',rules:"Make an Attack with +1 Attack against each Enemy in your Location."},
 {hero:'Asha',id:'H016-006',name:'Thunder Circle',rules:"Make an Attack with +1 Attack against each Enemy in Asha's Location."},
];

for(const multi of [false,true])for(const {hero,id,name,rules} of localAreaAttackCards){
 test(`${multi?'Room':'Solo'}: printed local Area Attack for ${name}`,async({browser},info)=>{
  test.setTimeout(55000);
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:3,Aldric:3},
   heroes:{Aldric:{key:'-2,0'}},cards:{[hero]:[id]},enemies:[
    {id:'E001',key:'1,0',patch:{name:'Armored Raider',hp:40,max:40,armor:1}},
    {id:'E001',key:'1,0',patch:{name:'Barrier Raider',hp:40,max:40,armor:2,conditions:[{name:'Barrier',remaining:2}]}},
    {id:'E020',key:'2,0',patch:{name:'Adjacent Wolf',hp:40,max:40,armor:0}},
   ]},multi);
  const [actor,peer]=room.pages;
  const button=actor.locator('#runtimeHeroHand button').filter({hasText:name});
  const read=page=>page.evaluate(h=>{
   const body=runtimeHeroState(h);
   const enemyState=enemy=>({hp:enemy.hp,armor:enemy.armor,conditions:(enemy.conditions||[]).map(condition=>
    typeof condition==='string'?condition:{name:condition.name,remaining:condition.remaining})});
   return {actions:heroActionCount(h),pos:heroPos(h),hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
    figures:Object.fromEntries(['1,0','2,0'].flatMap(key=>g.tiles[key].enemies.map(enemy=>[enemy.name,enemyState(enemy)])))};
  },hero);
  const legal=()=>actor.evaluate(({hero,id})=>{
   const card=runtimeHeroState(hero).hand.find(held=>held.id===id);
   return extraLegalEnemyTargets(hero,card).map(({en,dist})=>({name:en.name,distance:dist}));
  },{hero,id});
  try{
   const held=await actor.evaluate(h=>runtimeHeroState(h).hand.map(({id,uid,name,cost,rules,range,target,category,speed})=>
    ({id,uid,name,cost,rules,range,target,category,speed})),hero);
   expect(held).toHaveLength(1);
   expect(held[0]).toMatchObject({id,name,cost:2,rules,range:'Your Location',target:'All Enemies',category:'Attack',speed:'Action'});
   const [{uid}]=held,before=await read(actor);
   expect(before).toMatchObject({actions:3,pos:{x:0,y:0},hand:[uid],discard:[]});
   expect(before.figures).toEqual({
    'Armored Raider':{hp:40,armor:1,conditions:[]},
    'Barrier Raider':{hp:40,armor:2,conditions:[{name:'Barrier',remaining:2}]},
    'Adjacent Wolf':{hp:40,armor:0,conditions:[]},
   });
   expect(await legal()).toEqual([]);
   await expect(button).toBeVisible();
   const unavailable=await button.isDisabled();
   if(!unavailable)await button.click();
   for(const page of room.pages)expect(await read(page)).toEqual(before);
   expect(await actor.evaluate(()=>enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND'))).toEqual([]);

   await actor.locator('.tile[data-key="1,0"] .tname').click();
   const ready={...before,actions:2,pos:{x:1,y:0}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(ready);
   expect(await legal()).toEqual([{name:'Armored Raider',distance:0},{name:'Barrier Raider',distance:0}]);
   const base=await actor.evaluate(h=>extraAttack(h),hero);
   const beforeBarrier=base+1-2;
   expect(beforeBarrier).toBeGreaterThan(0);
   expect(beforeBarrier).toBeLessThanOrEqual(2);
   const expected={...ready,actions:0,hand:[],discard:[uid],figures:{
    ...before.figures,'Armored Raider':{hp:40-(base+1-1),armor:1,conditions:[]},
    'Barrier Raider':{hp:40,armor:2,conditions:beforeBarrier===2?[]:[{name:'Barrier',remaining:2-beforeBarrier}]},
   }};
   await expect(button).toBeEnabled();
   await button.click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);

   let events=[];
   if(peer){
    const game=await canonical(peer),body=game.heroRuntimeStates[hero];
    expect(body.actions).toBe(0);
    expect(body.discard.map(card=>card.uid)).toEqual(expected.discard);
    for(const t of ['1,0','2,0'])for(const enemy of game.tiles[t].enemies)
     expect({hp:enemy.hp,armor:enemy.armor,conditions:enemy.conditions}).toEqual(expected.figures[enemy.name]);
    events=await actor.evaluate(cardId=>enemyAudit1074.commands.flatMap(({message})=>(message.data.enemyEvents1074||[])
     .filter(event=>event.attack?.equipmentCard1061===cardId)
     .map(event=>({id:message.data.id,target:event.enemyId,actor:event.attack.attackerId,ranged:event.attack.ranged,
      attack:event.attack.isAttack,damage:event.afterDamage,ack:enemyAudit1074.packets.some(packet=>
       packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===message.data.id)}))),id);
    const targets=game.tiles['1,0'].enemies;
    expect(events).toEqual(targets.map(enemy=>({id:expect.any(String),target:enemy.roomEnemyId3301,actor:hero,
     ranged:false,attack:true,damage:enemy.name==='Armored Raider'?base:0,ack:true})));
   }
   await reload(room,multi?1:0);
   for(const page of room.pages)expect(await read(page)).toEqual(expected);
   await info.attach('printed-local-area-attacks',{body:JSON.stringify({hero,id,name,held,before,unavailable,
    ready,base,beforeBarrier,expected,events},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });
}

const armorBypassAttackCards=[
 {hero:'Rowan',id:'H005-005',name:'Armor Piercer',range:3,cost:2,bonus:2,bypass:2,
  rules:'Make an Attack with +2 Attack against one Enemy within 3 connections. Ignore 2 Armor when resolving this Attack.'},
 {hero:'Kael',id:'H009-006',name:'Dragon Fist',range:0,cost:2,bonus:2,bypass:2,
  rules:'Make an Attack with +2 Attack. Ignore 2 Armor.'},
 {hero:'Mira',id:'H010-006',name:'Armor Breaker',range:3,cost:2,bonus:1,bypass:2,
  rules:'Make an Attack with +1 Attack against one Enemy within 3 connections. Ignore 2 Armor.'},
 {hero:'Garruk',id:'H012-003',name:'Crushing Blow',range:0,cost:2,bonus:3,bypass:1,
  rules:'Make an Attack with +3 Attack. This Attack ignores 1 Armor.'},
 {hero:'Mordren',id:'H014-002',name:'Bone Spear',range:2,cost:1,bonus:2,bypass:1,
  rules:'Make an Attack with +2 Attack. This Attack ignores 1 Armor.'},
];

for(const multi of [false,true])for(const card of armorBypassAttackCards){
 test(`${multi?'Room':'Solo'}: printed Armor bypass Attack for ${card.name}`,async({browser},info)=>{
  test.setTimeout(55000);
  const {hero,id,name,range,cost,bonus,bypass,rules}=card;
  const targetKey=`${range+1},0`,decoyKey=`${range+2},0`,armor=bypass+2;
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,
   turnActions:{[hero]:cost+1,Aldric:3},heroes:{Aldric:{key:'-2,0'}},cards:{[hero]:[id]},
   tiles:{'3,0':{edges:{W:1,E:1}},'4,0':{edges:{W:1,E:1}},'5,0':{edges:{W:1}}},
   enemies:[{id:'E001',key:targetKey,patch:{hp:60,max:60,armor}},
    {id:'E018',key:decoyKey,patch:{hp:40,max:40,armor:0}}]},multi);
  const [actor,peer]=room.pages;
  const button=actor.locator('#runtimeHeroHand button').filter({hasText:name}).first();
  const read=page=>page.evaluate(({hero,targetKey,decoyKey})=>{
   const body=runtimeHeroState(hero),target=g.tiles[targetKey].enemies[0];
   return {actions:heroActionCount(hero),position:heroPos(hero),hp:target.hp,armor:effArmor(target),
    decoy:g.tiles[decoyKey].enemies[0].hp,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
    weapon:g.equipped[hero].Weapon};
  },{hero,targetKey,decoyKey});
  const legal=()=>actor.evaluate(({hero,id})=>{
   const c=runtimeHeroState(hero).hand.find(card=>card.id===id);
   return extraLegalEnemyTargets(hero,c).map(({x,y,dist})=>({key:`${x},${y}`,distance:dist}));
  },{hero,id});
  try{
   const initial=await read(actor);
   const held=await actor.evaluate(h=>runtimeHeroState(h).hand.map(({id,uid,name,cost,rules,range,target,category,speed})=>
    ({id,uid,name,cost,rules,range,target,category,speed})),hero);
   const printedRange=range===0?'Your Location':`Within ${range} Connections`;
   expect(held).toHaveLength(1);
   expect(held[0]).toMatchObject({id,name,cost,rules,range:printedRange,target:'One Enemy',category:'Attack',speed:'Action'});
   const {uid}=held[0];
   expect(initial).toEqual({actions:cost+1,position:{x:0,y:0},hp:60,armor,decoy:40,hand:[uid],discard:[],weapon:null});
   expect(await legal()).toEqual([]);
   await expect(button).toBeVisible();
   const outOfRangeDisabled=await button.isDisabled();
   if(!outOfRangeDisabled)await button.click();
   for(const page of room.pages)expect(await read(page)).toEqual(initial);
   if(peer)expect(await actor.evaluate(()=>enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND'))).toEqual([]);

   await actor.locator('.tile[data-key="1,0"] .tname').click();
   const ready={...initial,actions:cost,position:{x:1,y:0}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(ready);
   expect(await legal()).toEqual([{key:targetKey,distance:range}]);
   const base=await actor.evaluate(h=>extraAttack(h),hero);
   const damage=base+bonus-(armor-bypass);
   expect(damage).toBeGreaterThan(0);
   await expect(button).toBeEnabled();
   await button.click();
   const expected={...ready,actions:0,hp:60-damage,hand:[],discard:[uid]};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);

   let combat=[];
   if(peer){
    combat=await actor.evaluate(id=>enemyAudit1074.commands.flatMap(({message})=>
     (message.data.enemyEvents1074||[]).filter(event=>event.attack?.equipmentCard1061===id)
      .map(event=>({id:message.data.id,enemyId:event.enemyId,card:event.attack.equipmentCard1061,
       hero:event.attack.attackerId,damage:event.afterDamage}))),id);
    const game=await canonical(peer),body=game.heroRuntimeStates[hero],target=game.tiles[targetKey].enemies[0];
    expect(body.actions).toBe(0);
    expect(body.discard.map(card=>card.uid)).toEqual([uid]);
    expect(target).toMatchObject({hp:expected.hp,armor});
    expect(game.tiles[decoyKey].enemies[0].hp).toBe(40);
    expect(combat).toEqual([{id:expect.any(String),enemyId:target.roomEnemyId3301,card:id,hero,damage}]);
    const commandId=combat[0].id;
    expect(await actor.evaluate(id=>enemyAudit1074.packets.some(message=>
     message.type==='COMBAT_COMMAND_ACK'&&message.data?.id===id),commandId)).toBe(true);
   }
   await reload(room,multi?1:0);
   for(const page of room.pages)expect(await read(page)).toEqual(expected);
   await info.attach('printed-armor-bypass-attacks',{body:JSON.stringify({card,held,initial,outOfRangeDisabled,
    ready,base,armor,bypass,remainingArmor:armor-bypass,damage,expected,combat},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });
}

const damageStatusAttackCards=[
 {hero:'Rowan',range:3,cards:[
  {id:'H005-003',name:'Pinning Arrow',status:'Rooted',rules:'Make an Attack against one Enemy within 3 connections. If the attack deals damage, the target gains Rooted until the end of its next activation.'},
 ]},
 {hero:'Cassian',range:2,cards:[
  {id:'H008-001',name:'Piercing Note',status:'Shaken',rules:'Make an Attack against one Enemy within 2 connections. If it deals damage, the target gains Shaken until the end of its next activation.'},
  {id:'H008-003',name:'Discordant Chord',status:'Weakened',rules:'Make an Attack against one Enemy within 2 connections. If it deals damage, the target gains Weakened until the end of its next activation.'},
 ]},
 {hero:'Kael',range:0,cards:[
  {id:'H009-002',name:'Palm Strike',status:'Stunned',rules:'Make an Attack. If it deals damage, the target gains Stunned until the end of its next activation.'},
 ]},
 {hero:'Veyra',range:2,cards:[
  {id:'H013-002',name:'Hexing Blast',status:'Weakened',rules:'Make an Attack. If it deals damage, the target gains Weakened until the end of its next activation.'},
 ]},
 {hero:'Asha',range:2,cards:[
  {id:'H016-003',name:'Thorn Spirit',status:'Rooted',rules:'Make an Attack. If it deals damage, the target gains Rooted until the end of its next activation.'},
 ]},
];

for(const multi of [false,true])for(const {hero,range,cards} of damageStatusAttackCards){
 test(`${multi?'Room':'Solo'}: printed damaging Attack Conditions for ${hero}`,async({browser},info)=>{
  test.setTimeout(60000);
  const targetKey=`${range+1},0`;
  const targets=cards.flatMap(({id})=>[{id:'E001',key:targetKey,
   patch:{name:`Guard ${id}`,hp:70,max:70,armor:20,attack:0,move:0}},{id:'E001',key:targetKey,
   patch:{name:`Scout ${id}`,hp:70,max:70,armor:0,attack:0,move:0}}]);
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:6,Aldric:3},
   heroes:{Aldric:{key:'-2,0'}},cards:{[hero]:cards.flatMap(({id})=>[id,id])},
   tiles:{'3,0':{edges:{W:1,E:1}},'4,0':{name:'Distant Road',edges:{W:1}}},enemies:targets},multi);
  const [actor,peer]=room.pages;
  let chosenTarget;
  const prompts=[];
  const choose=dialog=>{
   const message=dialog.message();
   const line=message.split(/\n|\\n/).find(row=>row.includes(chosenTarget));
   const index=line?.match(/^\s*(\d+)[.)]/)?.[1];
   if(dialog.type()!=='prompt'||!index)return dialog.dismiss();
   prompts.push({chosenTarget,message});
   return dialog.accept(index);
  };
  actor.removeAllListeners('dialog');
  actor.on('dialog',choose);
  const targetNames=targets.map(({patch})=>patch.name);
  const read=page=>page.evaluate(({hero,targetNames})=>{
   const body=runtimeHeroState(hero);
   return {actions:heroActionCount(hero),position:heroPos(hero),hand:body.hand.map(card=>card.uid),
    discard:body.discard.map(card=>card.uid),targets:Object.fromEntries(Object.values(g.tiles)
     .flatMap(tile=>tile.enemies||[]).filter(enemy=>targetNames.includes(enemy.name)).map(enemy=>
     [enemy.name,{hp:enemy.hp,conditions:(enemy.conditions||[]).map(ascStatusRules33627.name)}]))};
  },{hero,targetNames});
  const button=name=>actor.locator('#runtimeHeroHand button').filter({hasText:name}).first();
  const legal=id=>actor.evaluate(({hero,id})=>extraLegalEnemyTargets(hero,runtimeHeroState(hero).hand.find(card=>card.id===id))
   .map(({en,dist})=>({name:en.name,distance:dist})),{hero,id});
  try{
   const held=await actor.evaluate(h=>runtimeHeroState(h).hand.map(({id,uid,name,cost,rules,range,target,category,speed})=>
    ({id,uid,name,cost,rules,range,target,category,speed})),hero);
   expect(held).toHaveLength(cards.length*2);
   expect(new Set(held.map(card=>card.uid)).size).toBe(held.length);
   const before=await read(actor);
   expect(before).toMatchObject({actions:6,position:{x:0,y:0},discard:[]});
   const printedRange=range===0?'Your Location':`Within ${range} Connections`;
   const refusals=[];
   for(const {id,name,rules} of cards){
    const copies=held.filter(card=>card.id===id);
    expect(copies).toHaveLength(2);
    for(const card of copies)expect(card).toMatchObject({name,cost:1,rules,range:printedRange,target:'One Enemy',category:'Attack',speed:'Action'});
    expect(await legal(id)).toEqual([]);
    await expect(button(name)).toBeVisible();
    const disabled=await button(name).isDisabled();
    if(!disabled)await button(name).click();
    expect(await read(actor)).toEqual(before);
    refusals.push({id,disabled});
   }
   if(peer)expect(await read(peer)).toEqual(before);
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   let expected={...before,actions:5,position:{x:1,y:0}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
   const base=await actor.evaluate(h=>extraAttack(h),hero);
   expect(base).toBeGreaterThan(0);
   expect(base).toBeLessThan(20);
   const proofs=[];
   for(const {id,name,status} of cards){
    expect(await legal(id)).toEqual(targets.map(({patch})=>({name:patch.name,distance:range})));
    for(const [index,{kind,damage,condition}] of [{kind:'Guard',damage:0},{kind:'Scout',damage:base,condition:status}].entries()){
     const {uid}=held.filter(card=>card.id===id)[index];
     chosenTarget=`${kind} ${id}`;
     const play=button(name);
     await expect(play).toBeEnabled();
     await play.click();
     expected={...expected,actions:expected.actions-1,hand:expected.hand.filter(copy=>copy!==uid),
      discard:[...expected.discard,uid],targets:{...expected.targets,
       [chosenTarget]:{hp:70-damage,conditions:condition?[condition]:[]}}};
     for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
     proofs.push({id,uid,target:chosenTarget,damage,status:condition,after:expected});
    }
   }

   let events=[];
   if(peer){
    events=await actor.evaluate(()=>enemyAudit1074.commands.flatMap(({message})=>message.data.enemyEvents1074||[])
     .filter(event=>event.attack?.isAttack).map(event=>({card:event.attack.equipmentCard1061,
      uid:event.attack.equipmentCardUid1061,hero:event.attack.attackerId,damage:event.afterDamage})));
    expect(events).toEqual(proofs.map(({id,uid,damage})=>({card:id,uid,hero,damage})));
    const game=await canonical(peer),body=game.heroRuntimeStates[hero];
    expect(body.actions).toBe(expected.actions);
    expect(body.discard.map(card=>card.uid)).toEqual(expected.discard);
    for(const enemy of game.tiles[targetKey].enemies){
     expect({hp:enemy.hp,conditions:enemy.conditions}).toEqual(expected.targets[enemy.name]);
    }
   }
   await reload(room,multi?1:0);
   expect(await read(peer||actor)).toEqual(expected);
   const savedDurations=await (peer||actor).evaluate(key=>Object.fromEntries(g.tiles[key].enemies
    .map(enemy=>[enemy.name,enemy.statusDurations33628||{}])),targetKey);
   for(const {id,status} of cards){
    expect(savedDurations[`Guard ${id}`]).toEqual({});
    expect(savedDurations[`Scout ${id}`][status].sources).toMatchObject([
     {source:id,duration:'Until the end of its next activation.'},
    ]);
   }

   for(const page of room.pages)await page.evaluate(names=>{
    enemyAudit1074.cardStatusActivation=[];
    const lifecycle=ascStatus33627;
    for(const phase of ['enemyStart','enemyEnd']){
     const original=lifecycle[phase];
     lifecycle[phase]=function(enemy){
      const statuses=()=>(enemy.conditions||[]).map(ascStatusRules33627.name);
      const before=statuses(),result=original.apply(this,arguments);
      if(names.includes(enemy.name))enemyAudit1074.cardStatusActivation.push({name:enemy.name,phase,before,after:statuses()});
      return result;
     };
    }
   },targetNames);
   await finishRound(room);
   const phaseEvidence=(await Promise.all(room.pages.map(page=>page.evaluate(()=>enemyAudit1074.cardStatusActivation)))).flat();
   const finalTargets=Object.fromEntries(Object.entries(expected.targets).map(([name,target])=>[name,{...target,conditions:[]}]));
   for(const page of room.pages)expect((await read(page)).targets).toEqual(finalTargets);
   if(peer){
    const game=await canonical(peer);
    const enemies=Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>targetNames.includes(enemy.name));
    expect(enemies).toHaveLength(targetNames.length);
    for(const enemy of enemies)expect({hp:enemy.hp,conditions:enemy.conditions}).toEqual(finalTargets[enemy.name]);
   }
   for(const {id,status} of cards){
    const start=phaseEvidence.filter(e=>e.name===`Scout ${id}`&&e.phase==='enemyStart');
    expect(start).toContainEqual({name:`Scout ${id}`,phase:'enemyStart',before:[status],after:[status]});
    const end=phaseEvidence.filter(e=>e.name===`Scout ${id}`&&e.phase==='enemyEnd');
    expect(end).toContainEqual({name:`Scout ${id}`,phase:'enemyEnd',before:[status],after:[]});
   }
   await info.attach('printed-damaging-status-attacks',{body:JSON.stringify({hero,range,held,refusals,proofs,prompts,events,savedDurations,phaseEvidence},null,2),
    contentType:'application/json'});
  }finally{actor.off('dialog',choose);await room.close();}
 });
}

for(const defender of ['Mira','Aldric'])test(`H003-007 solo native Divine Shield protects ${defender} and credits Elara for the recovery`,async({browser})=>{
 const room=await setup(browser,{party:['Elara',defender],actor:'Elara',turnActions:{Elara:1,[defender]:0},
  heroes:{Elara:{hp:10},[defender]:{hp:5,maxHp:12}},equipped:{Elara:{Accessory:['EQ142']},[defender]:{Armor:'EQ083'}},
  cards:{Elara:['H003-007']},deckCards:{Elara:['H003-001','H003-002','H003-003','H003-004']},
  enemies:[{id:'E001',patch:{hp:20,move:0}}]},false);
 const [owner]=room.pages;
 try{
  await trackIncomingArmor(room,defender);
  const before=await owner.evaluate(hero=>{
   const enemy=g.tiles['0,0'].enemies[0],armor=heroArmorValue(hero);
   // A lone Goblin Raider adds 1 Attack through its printed Reckless Assault.
   enemy.attack=armor+1;
   const elara=runtimeHeroState('Elara');
   const chosen=elara.hand.find(row=>row.id==='H003-007');
   const heal=window.healHeroBy;
   enemyAudit1074.shieldHeal=[];
   window.healHeroBy=function(target,amount,label){
    const result=heal.apply(this,arguments);
    if(label==='Divine Shield')enemyAudit1074.shieldHeal.push({target,hp:heroCurrentHp(target),
     use:elara.equipmentLoot33612?.['eq142:round'],armor:ascStatusRules33627.body(g,target).equipmentLoot33612?.steadfastPrayerRound,
     paid:elara.discard.some(card=>card.uid===chosen.uid),actions:elara.actions});
    return result;
   };
   return {hp:heroCurrentHp(hero),round:g.round,actions:elara.actions,selected:ascEnemyWorld1074.B.chooseTarget(ascEnemyWorld1074.context(g,enemy))?.id};
  },defender);
  expect(before).toMatchObject({hp:5,actions:1,selected:defender});
  const phase=finishRound(room);
  const choice=owner.getByRole('dialog',{name:'Divine Shield',exact:true});
  await expect(choice).toContainText(defender);
  await choice.getByRole('button',{name:'Play Divine Shield (1 Action)',exact:true}).click();
  await phase;
  expect(await owner.evaluate(()=>enemyAudit1074.armorHits)).toContainEqual({incoming:1,dealt:0});
  expect(await owner.evaluate(()=>enemyAudit1074.shieldHeal)).toEqual([
   {target:defender,hp:6,use:before.round,armor:before.round,paid:true,actions:0},
  ]);
  await reload(room);
  expect(await owner.evaluate(hero=>heroCurrentHp(hero),defender)).toBe(6);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ088 reduces the live Goblin Attack with the same Armor and leaves the Wolf unchanged`,async({browser},info)=>{
 test.setTimeout(90000);
 const trials=[];
 for(const armor of ['EQ089','EQ088']){
  const room=await setup(browser,{party:['Mira','Lyra'],actor:'Mira',turnActions:{Mira:3,Lyra:3},
   heroes:{Lyra:{key:'3,0',stealth:true,vanishUntargetable:true}},equipped:{Mira:{Armor:armor}},
   enemies:[{id:'E003',patch:{attack:10,move:0}},
    {id:'E020',patch:{name:'Goblin Decoy Wolf',traits:'Goblin',attack:10,move:0}}]},multi);
  const [host,peer]=room.pages;
  try{
   await trackIncomingArmor(room,'Mira');
   const before=await host.evaluate(()=>({armor:heroArmorValue('Mira'),hp:heroCurrentHp('Mira'),
    worn:g.equipped.Mira.Armor,stock:g.equipmentDecks.Rare.filter(id=>id===g.equipped.Mira.Armor).length}));
   expect(before).toMatchObject({worn:armor,stock:0});
   await finishRound(room);
   const result=await host.evaluate(()=>({hp:heroCurrentHp('Mira'),damage:enemyAudit1074.armorHits,
    attacks:enemyAudit1074.attacks.filter(hit=>hit.hero==='Mira'&&['E003','E020'].includes(hit.enemy)),
    log:g.adventureLog.filter(line=>typeof line==='string'&&line.includes('ENEMY ATTACK —'))}));
   expect(result.attacks.map(hit=>hit.enemy).sort()).toEqual(['E003','E020']);
   const byId=id=>result.attacks.find(hit=>hit.enemy===id);
   const goblin=byId('E003'),wolf=byId('E020');
   expect(goblin.attackValue).toBe(armor==='EQ088'?9:10);
   expect(wolf.attackValue).toBe(10);
   for(const hit of [goblin,wolf])expect(hit.rawDamage).toBe(Math.max(1,hit.die+hit.attackValue-before.armor));
   expect(result.hp).toBe(before.hp-result.damage.reduce((sum,hit)=>sum+hit.dealt,0));
   if(multi)expect((await canonical(peer)).heroRuntimeStates.Mira.hp).toBe(result.hp);
   await reload(room,0);
   if(multi)expect((await canonical(host)).heroRuntimeStates.Mira.hp).toBe(result.hp);
   else expect(await host.evaluate(()=>heroCurrentHp('Mira'))).toBe(result.hp);
   trials.push({armor,before,result});
  }finally{await room.close();}
 }
 expect(new Set(trials.map(({before})=>before.armor)).size).toBe(1);
 await info.attach('goblinbreaker-live-attacks',{body:JSON.stringify(trials,null,2),contentType:'application/json'});
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ096 Arcane Thread lowers the live Spearman Attack after a paid Arcane Ward`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:['Vaelis','Mira'],actor:'Vaelis',
  heroes:{Vaelis:{key:'3,0'},Mira:{key:'0,0'}},turnActions:{Vaelis:3,Mira:3},
  equipped:{Mira:{Armor:'EQ096'}},cards:{Vaelis:['H004-019']},
  enemies:[{id:'E003',patch:{attack:11,move:0}}],
 },multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const equipment='EQ096',hero='Mira',caster=ascStatusRules33627.body(g,'Vaelis');
  return {hp:heroCurrentHp(hero),name:heroDisplayName(hero),armor:heroArmorValue(hero),
   printed:ascHeroStats33628.get(hero,1).armor+Number(equipmentById(equipment).armor),
   stock:g.equipmentDecks.Rare.filter(id=>id===equipment).length,worn:g.equipped[hero].Armor,
   ward:ascArcaneWard1061.active(g)?.locationKey??null,actions:caster.actions,
   held:caster.hand.find(card=>card.id==='H004-019')?.uid??null,discard:caster.discard.map(card=>card.uid)};
 });
 try{
  await trackIncomingArmor(room,'Mira');
  const before=await read(owner);
  expect(before).toMatchObject({armor:before.printed,stock:0,worn:'EQ096',ward:null,actions:3,held:expect.any(String),discard:[]});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:'Arcane Ward · 2',exact:true}).click();
  await selectWardTile(owner,'0,0');
  const marked={...before,armor:before.armor+1,ward:'0,0',actions:1,held:null,discard:[before.held]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(marked);
  await finishRound(room);
  const measured=await owner.evaluate(()=>({hp:heroCurrentHp('Mira'),
   attacks:enemyAudit1074.attacks.filter(hit=>hit.enemy==='E003'&&hit.hero==='Mira'),
   logs:g.adventureLog.filter(line=>typeof line==='string'&&line.startsWith('Goblin Spearman:')),
  }));
  expect(measured.attacks).toHaveLength(1);
  const [{die,attackValue,rawDamage}]=measured.attacks;
  expect(rawDamage).toBe(die+attackValue-marked.armor);
  expect(rawDamage).toBeGreaterThan(0);
  expect(measured.hp).toBe(before.hp-rawDamage);
  expect(measured.logs).toContain(`Goblin Spearman: ${die} + Attack ${attackValue} − ${before.name} Armor ${marked.armor} = ${rawDamage} damage to ${before.name}.`);
  const verified={hp:measured.hp,armor:marked.armor,ward:'0,0',worn:'EQ096',stock:0};
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(peer||owner)).toMatchObject(verified);
  if(peer){
   const game=await canonical(peer);
   expect(game.heroRuntimeStates.Mira.hp).toBe(measured.hp);
   expect(game.equipped.Mira.Armor).toBe('EQ096');
  }
  await info.attach('eq096-arcane-thread',{body:JSON.stringify({before,marked,measured,verified}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ093 Fortress reduces the live Spearman Attack with two engaged Enemies`,async({browser},info)=>{
 test.setTimeout(90000);
 const results=[];
 for(const secondKey of ['1,0','0,0']){
  const room=await setup(browser,{
   party:['Mira','Lyra'],actor:'Mira',turnActions:{Mira:3,Lyra:3},
   heroes:{Mira:{key:'0,0'},Lyra:{key:'3,0',stealth:true,vanishUntargetable:true}},
   equipped:{Mira:{Armor:'EQ093'}},
   enemies:[{id:'E003',patch:{attack:11,move:0}},{id:'E020',key:secondKey,patch:{attack:0,move:0}}],
  },multi);
  const [host,peer]=room.pages;
  try{
   await trackIncomingArmor(room,'Mira');
   const before=await host.evaluate(()=>({armor:heroArmorValue('Mira'),hp:heroCurrentHp('Mira'),name:heroDisplayName('Mira'),
    stock:g.equipmentDecks.Epic.filter(item=>item==='EQ093').length,worn:g.equipped.Mira.Armor,
    engaged:g.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).length}));
   expect(before).toMatchObject({stock:0,worn:'EQ093',engaged:secondKey==='0,0'?2:1});
   await finishRound(room);
   const measured=await host.evaluate(()=>({
    attacks:enemyAudit1074.attacks.filter(hit=>hit.enemy==='E003'&&hit.hero==='Mira'),
    damage:enemyAudit1074.armorHits,hp:heroCurrentHp('Mira'),
    log:g.adventureLog.filter(line=>typeof line==='string'&&line.includes('Goblin Spearman')&&line.includes(`damage to ${heroDisplayName('Mira')}.`)),
   }));
   expect(measured.attacks).toHaveLength(1);
   const {die,attackValue,rawDamage}=measured.attacks[0];
   expect(die+attackValue-before.armor).toBeGreaterThan(1);
   expect(rawDamage).toBe(die+attackValue-before.armor);
   expect(measured.log).toContain(`Goblin Spearman: ${die} + Attack ${attackValue} − ${before.name} Armor ${before.armor} = ${rawDamage} damage to ${before.name}.`);
   expect(measured.hp).toBe(before.hp-measured.damage.reduce((total,hit)=>total+hit.dealt,0));
   if(multi){
    const saved=await canonical(peer);
    expect(saved.heroRuntimeStates.Mira.hp).toBe(measured.hp);
    expect(saved.equipped.Mira.Armor).toBe('EQ093');
    await reload(room,0);
    expect((await canonical(host)).heroRuntimeStates.Mira.hp).toBe(measured.hp);
   }
   results.push({secondKey,before,die,attackValue,rawDamage,measured});
  }finally{await room.close();}
 }
 const [nearby,engaged]=results;
 expect(engaged.attackValue).toBe(nearby.attackValue);
 expect(engaged.before.armor).toBe(nearby.before.armor+1);
 expect(engaged.rawDamage-engaged.die).toBe(nearby.rawDamage-nearby.die-1);
 await info.attach('fortress-plate-comparison',{body:JSON.stringify(results,null,2),contentType:'application/json'});
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ093 Immovable stops the War Chief Push and Dorga Pull`,async({browser},info)=>{
 test.setTimeout(100000);
 const results=[];
 for(const {id,key} of [{id:'E010',key:'0,0'},{id:'E060',key:'1,0'}]){
  for(const wearsPlate of [false,true]){
   const room=await setup(browser,{
    party:['Mira','Lyra'],actor:'Mira',turnActions:{Mira:3,Lyra:3},
    heroes:{Mira:{key:'0,0'},Lyra:{key:'3,0',stealth:true,vanishUntargetable:true}},
    equipped:{Mira:{Armor:wearsPlate?'EQ093':null}},
    tiles:{'0,0':{edges:{E:1}},'1,0':{edges:{W:1}}},
    enemies:[{id,key,patch:{attack:11,move:0}}],
   },multi);
   const [host,peer]=room.pages;
   try{
    await trackIncomingArmor(room,'Mira');
    const hpBefore=await host.evaluate(()=>heroCurrentHp('Mira'));
    await finishRound(room);
    const after=await host.evaluate(id=>({
     hp:heroCurrentHp('Mira'),position:heroPos('Mira'),
     attacks:enemyAudit1074.attacks.filter(hit=>hit.enemy===id&&hit.hero==='Mira'),
     activations:enemyAudit1074.activations.filter(activation=>activation.enemy===id),
     blocks:g.adventureLog.filter(line=>typeof line==='string'&&line.includes('Fortress Plate — Immovable prevents the Push or Pull.')),
    }),id);
    expect(after.activations).toHaveLength(1);
    expect(after.position).toEqual({x:wearsPlate?0:1,y:0});
    expect(after.blocks).toHaveLength(wearsPlate?1:0);
    if(id==='E010'){
     expect(after.attacks).toHaveLength(1);
     expect(after.hp).toBeLessThan(hpBefore);
    }
    if(multi){
     const saved=await canonical(peer);
     expect(saved.heroRuntimeStates.Mira).toMatchObject({x:after.position.x,y:0,hp:after.hp});
     await reload(room,0);
     expect((await canonical(host)).heroRuntimeStates.Mira).toMatchObject({x:after.position.x,y:0,hp:after.hp});
    }
    results.push({id,wearsPlate,hpBefore,after});
   }finally{await room.close();}
  }
 }
 await info.attach('fortress-plate-forced-movement',{body:JSON.stringify(results,null,2),contentType:'application/json'});
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ087 Overlapping Plates saves the first ranged reduction after Reach and melee`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Aldric'],actor:'Aldric',turnActions:{Lyra:3,Aldric:3},
  heroes:{Lyra:{key:'3,0',stealth:true,vanishUntargetable:true},Aldric:{key:'0,0'}},equipped:{Aldric:{Armor:'EQ087'}},
  enemies:[{id:'E003',key:'-1,0',patch:{attack:0,move:0}},{id:'E001',patch:{attack:0,move:0}},
   {id:'E093',key:'1,0',patch:{attack:0,move:0}},{id:'E093',key:'1,0',patch:{attack:0,move:0}}],
 },multi);
 const [host,peer]=room.pages,owner=peer||host;
 try{
  await trackIncomingArmor(room,'Aldric');
  const before=await owner.evaluate(()=>heroCurrentHp('Aldric'));
  const expected=[{incoming:1,dealt:1},{incoming:1,dealt:1},{incoming:1,dealt:0},{incoming:1,dealt:1}];
  await finishRound(room);
  expect(await host.evaluate(()=>enemyAudit1074.armorHits)).toEqual(expected);
  expect(await owner.evaluate(()=>({hp:g.hp,receipt:g.armorDefense1061?.rounds.EQ087}))).toEqual({hp:before-3,receipt:3});
  if(multi){
   const saved=await canonical(host);
   expect(saved.hp).toBe(before-3);
   expect(saved.armorDefense1061.rounds).toEqual({EQ087:3});
   await reload(room,1);
  }
  await trackIncomingArmor(room,'Aldric');
  await finishRound(room);
  expect(await host.evaluate(()=>enemyAudit1074.armorHits)).toEqual(expected);
  expect(await owner.evaluate(()=>({hp:g.hp,receipt:g.armorDefense1061?.rounds.EQ087}))).toEqual({hp:before-6,receipt:4});
 }finally{await room.close()}
});

test('EQ087 saves Overlapping Plates for real damage when Blink cancels a ranged Attack',async({browser})=>{
 const room=await setup(browser,{
  party:['Vaelis','Lyra'],actor:'Vaelis',turnActions:{Vaelis:3,Lyra:3},
  heroes:{Vaelis:{key:'1,0'},Lyra:{key:'0,0',stealth:true,vanishUntargetable:true}},
  equipped:{Vaelis:{Armor:'EQ087'}},cards:{Vaelis:['H004-008']},
  enemies:[{id:'E093',key:'-1,0',patch:{attack:0,move:0}},{id:'E093',key:'3,0',patch:{attack:0,move:0}}],
 });
 const [page]=room.pages;
 try{
  await trackIncomingArmor(room,'Vaelis');
  const before=await page.evaluate(()=>heroCurrentHp('Vaelis'));
  const end=finishRound(room);
  const blink=page.getByRole('dialog',{name:'Blink',exact:true});
  await blink.getByRole('button',{name:/^Blink to Enemy rules road 2/}).click();
  await end;
  expect(await page.evaluate(()=>({
   hp:heroCurrentHp('Vaelis'),x:heroPos('Vaelis').x,armor:ascStatusRules33627.body(g,'Vaelis').armorDefense1061?.rounds.EQ087,
   hits:enemyAudit1074.armorHits,log:g.adventureLog,
  }))).toMatchObject({hp:before,x:2,armor:3,hits:[{incoming:1,dealt:0}],
   log:expect.arrayContaining([expect.stringMatching(/Tidebound Gunner.*Attack against.*Vaelis.*ends before damage/)])});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ083 Reinforced prevents only the first exact one-damage hit each Round`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Aldric'],actor:'Aldric',turnActions:{Lyra:3,Aldric:3},
  heroes:{Lyra:{key:'3,0',stealth:true},Aldric:{key:'0,0'}},equipped:{Aldric:{Armor:'EQ083'}},
  enemies:[{id:'E001',patch:{attack:11,move:0}},{id:'E001',patch:{attack:0,move:0}},{id:'E001',patch:{attack:0,move:0}}],
 },multi);
 const [host,peer]=room.pages,owner=peer||host;
 try{
  await trackIncomingArmor(room,'Aldric');
  const before=await owner.evaluate(()=>heroCurrentHp('Aldric'));
  await finishRound(room);
  const hits=await host.evaluate(()=>enemyAudit1074.armorHits);
  expect(hits).toHaveLength(3);
  expect(hits[0].incoming).toBeGreaterThan(1);
  expect(hits[0].dealt).toBe(hits[0].incoming);
  expect(hits.slice(1)).toEqual([{incoming:1,dealt:0},{incoming:1,dealt:1}]);
  const after=before-hits[0].dealt-1;
  expect(await owner.evaluate(()=>({hp:g.hp,receipt:g.armorDefense1061?.rounds.EQ083}))).toEqual({hp:after,receipt:3});
  if(multi){
   const saved=await canonical(host);
   expect(saved.hp).toBe(after);
   expect(saved.armorDefense1061.rounds).toEqual({EQ083:3});
   await reload(room,1);
   expect(await owner.evaluate(()=>({hp:g.hp,receipt:g.armorDefense1061?.rounds.EQ083}))).toEqual({hp:after,receipt:3});
  }
  await trackIncomingArmor(room,'Aldric');
  await finishRound(room);
  expect((await host.evaluate(()=>enemyAudit1074.armorHits)).slice(1)).toEqual([{incoming:1,dealt:0},{incoming:1,dealt:1}]);
  expect(await owner.evaluate(()=>g.armorDefense1061?.rounds.EQ083)).toBe(4);
 }finally{await room.close()}
});

test('EQ083 keeps one native Bleeding prevention through a room rejoin and takes same-round Burning damage',async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Garruk'],actor:'Lyra',turnActions:{Lyra:3},
  heroes:{Garruk:{hp:5,conditions:['Bleeding','Burning']}},equipped:{Garruk:{Armor:'EQ083'}},
 },true);
 const [host,owner]=room.pages;
 try{
  await host.evaluate(()=>ascRoomTurn33618.end());
  await owner.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
  await claim(room,'Garruk');
  await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='TURN_COMMAND_ACK'&&message.data.op==='CLAIM_TURN'));
  const afterClaim=await canonical(host);
  expect(afterClaim.heroRuntimeStates.Garruk).toMatchObject({hp:5,armorDefense1061:{rounds:{EQ083:3}}});
  await reload(room,1);
  await expect.poll(()=>owner.evaluate(()=>({hp:heroCurrentHp('Garruk'),used:ascStatusRules33627.body(g,'Garruk').armorDefense1061?.rounds.EQ083}))).toEqual({hp:5,used:3});
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='TURN_COMMAND_ACK'&&message.data.op==='PASS'));
  const afterPass=await canonical(host);
  expect(afterPass.heroRuntimeStates.Garruk).toMatchObject({hp:4,armorDefense1061:{rounds:{EQ083:3}}});
 }finally{await room.close()}
});

for(const [wearer,card,name,deck,attacks] of [
 ['Malachar','H011-012','Mana Burn',['H011-001','H011-002','H011-003'],false],
 ['Garruk','H012-002','Reckless Swing',['H012-001','H012-004','H012-003'],true],
 ['Garruk','H012-012','Feed the Rage',['H012-001','H012-004','H012-003'],false],
 ['Garruk','H012-019','Berserker Frenzy',['H012-001','H012-004','H012-003'],true],
 ['Veyra','H013-012','Dark Bargain',['H013-001','H013-002','H013-003'],false],
])test(`EQ083 room pays ${name}, saves the exact Reinforced use, and takes same-round Burning after rejoin`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra',wearer],actor:wearer,turnActions:{Lyra:3,[wearer]:3},
  heroes:{[wearer]:{hp:5,conditions:['Burning']}},equipped:{[wearer]:{Armor:'EQ083'}},
  cards:{[wearer]:[card]},deckCards:{[wearer]:deck},enemies:attacks?[{id:'E001',patch:{hp:20,attack:0,move:0}}]:[],
 },true);
 const [host,owner]=room.pages;
 try{
  const button=owner.locator('#runtimeHeroHand button').filter({hasText:name});
  const uid=await owner.evaluate(({wearer,card})=>runtimeHeroState(wearer).hand.find(row=>row.id===card).uid,{wearer,card});
  await expect(button).toBeEnabled();await button.click();
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game.heroRuntimeStates[wearer];
  await expect.poll(()=>disk().discard.filter(row=>row.uid===uid).length).toBe(1);
  const game=await canonical(host);
  expect(game.heroRuntimeStates[wearer]).toMatchObject({hp:5,armorDefense1061:{rounds:{EQ083:3}}});
  await reload(room,1);
  expect(await owner.evaluate(wearer=>ascStatusRules33627.body(g,wearer).armorDefense1061?.rounds.EQ083,wearer)).toBe(3);
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='TURN_COMMAND_ACK'&&message.data.op==='PASS'));
  const burned=await canonical(host);
  expect(burned.heroRuntimeStates[wearer]).toMatchObject({hp:4,armorDefense1061:{rounds:{EQ083:3}}});
 }finally{await room.close()}
});

const printedLucienCards=[
 {id:'H015-001',name:'Quick Thrust',cost:1,category:'Attack',range:'Your Location',target:'One Enemy',copies:2,bonus:2,
  rules:"Make an Attack with +2 Attack against one Enemy in Lucien's Location."},
 {id:'H015-007',name:'Precision Lunge',cost:2,category:'Attack',range:'Your Location',target:'One Enemy',copies:1,bonus:4,
  rules:"Make an Attack with +4 Attack against one Enemy in Lucien's Location."},
 {id:'H015-017',name:'Second Wind',cost:1,category:'Support',range:'Self',target:'Self',copies:1,
  rules:'Lucien recovers 2 Health.'},
];

for(const multi of [false,true])for(const printed of printedLucienCards){
 test(`${multi?'Room':'Solo'}: ${printed.id} ${printed.name} applies its printed effect and spends the chosen physical card`,async({browser},info)=>{
  test.setTimeout(55000);
  const {id,name,cost,category,range,target,copies,bonus,rules}=printed;
  const isAttack=category==='Attack';
  const enemies=isAttack?[
   {id:'E002',patch:{name:'Unselected local target',hp:20,max:20,armor:1}},
   {id:'E001',patch:{name:'Selected local target',hp:20,max:20,armor:1}},
   {id:'E039',patch:{name:'Hidden local target',hp:20,max:20,armor:1,conditions:['Hidden']}},
   {id:'E020',key:'1,0',patch:{name:'Connected offsite target',hp:20,max:20,armor:1}},
  ]:[];
  const room=await setup(browser,{party:['Lucien','Aldric'],actor:'Lucien',turnActions:{Lucien:3,Aldric:3},
   heroes:{Lucien:{hp:7,maxHp:9},Aldric:{hp:6}},cards:{Lucien:Array(copies).fill(id)},
   deckCards:{Lucien:['H015-011','H015-012']},enemies},multi);
  const [actor,peer]=room.pages,prompts=[];
  function lucienState(game=g){
   const body=game.heroRuntimeStates.Lucien;
   return {hp:body.hp,maxHp:body.maxHp,allyHealth:game.hp,actions:body.actions,pos:[body.x,body.y],
    hand:body.hand.map(card=>card.uid),deck:body.deck.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
    enemies:Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp]))) };
  }
  try{
   const before=await actor.evaluate(lucienState),chosenUid=before.hand[copies-1];
   expect(before).toMatchObject({hp:7,maxHp:9,actions:3,pos:[0,0],discard:[]});
   expect(before.hand).toHaveLength(copies);
   expect(new Set(before.hand).size).toBe(copies);
   const card=await actor.evaluate(uid=>{
    const {id,name,cost,category,speed,range,target,rules}=runtimeHeroState('Lucien').hand.find(row=>row.uid===uid);
    return {id,name,cost,category,speed,range,target,rules};
   },chosenUid);
   expect(card).toEqual({id,name,cost,category,speed:'Action',range,target,rules});

   const cards=actor.locator('#runtimeHeroHand').getByRole('button',{name:`${name} · ${cost}`,exact:true});
   await expect(cards).toHaveCount(copies);
   const button=cards.nth(copies-1);
   await expect(button).toBeEnabled();
   const chosenTarget='Selected local target';
   let baseAttack=null;
   actor.removeAllListeners('dialog');
   actor.on('dialog',dialog=>{
    prompts.push(dialog.message());
    return dialog.dismiss();
   });
   const expected={...before,actions:3-cost,hand:before.hand.filter(uid=>uid!==chosenUid),discard:[chosenUid]};
   const dialog=actor.getByRole('dialog',{name:`${name}: choose an Enemy`});
   if(isAttack){
    await button.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button',{name:/^Unselected local target\b/})).toBeVisible();
    await expect(dialog.getByRole('button',{name:/^Selected local target\b/})).toBeVisible();
    await expect(dialog.getByRole('button',{name:/Hidden local target|Connected offsite target/})).toHaveCount(0);
    if(peer)await expect(peer.getByRole('dialog',{name:`${name}: choose an Enemy`})).toHaveCount(0);
    if(multi)await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
    else await actor.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    for(const page of room.pages)expect(await page.evaluate(lucienState)).toEqual(before);
    expect(await actor.evaluate(()=>enemyAudit1074.commands)).toEqual([]);
    baseAttack=await actor.evaluate(()=>heroAttackValueFor('Lucien'));
    // The in-game balance override is 3. These cards add their printed bonus to that value.
    expect(baseAttack).toBe(3);
    expected.enemies={...before.enemies,[chosenTarget]:before.enemies[chosenTarget]-(baseAttack+bonus-1)};
   }else expected.hp=9;
   await button.click();
   if(isAttack)await dialog.getByRole('button',{name:/^Selected local target\b/}).click();
   for(const page of room.pages)await expect.poll(()=>page.evaluate(lucienState)).toEqual(expected);
   expect(prompts).toEqual([]);
   if(peer){
    if(isAttack){
     const commands=await actor.evaluate(()=>enemyAudit1074.commands.map(item=>item.message));
     const command=commands.find(row=>row.type==='COMBAT_COMMAND'&&row.data.enemyEvents1074?.some(event=>event.attack?.equipmentCard1061===id));
     expect(command).toBeTruthy();
     expect(command.data.enemyEvents1074).toMatchObject([{afterDamage:before.enemies[chosenTarget]-expected.enemies[chosenTarget],attack:{attackerId:'Lucien',equipmentCard1061:id,isAttack:true}}]);
     await actor.waitForFunction(commandId=>enemyAudit1074.packets.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===commandId),command.data.id);
    }
    const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
    expect(lucienState(disk)).toEqual(expected);
    expect(lucienState(await canonical(peer))).toEqual(expected);
   }
   await reload(room);
   for(const page of room.pages)expect(await page.evaluate(lucienState)).toEqual(expected);
   await info.attach('printed-lucien-effect',{body:JSON.stringify({card,chosenUid,baseAttack,before,expected,prompts},null,2),contentType:'application/json'});
  }finally{await room.close()}
 });
}

test('Room: a stale Quick Thrust target choice cannot Attack after Lucien passes',async({browser})=>{
 const hero='Lucien',id='H015-001';
 const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:3,Aldric:3},cards:{[hero]:[id]},enemies:[
  {id:'E001',patch:{name:'Stale choice Raider',hp:20,max:20}},
  {id:'E002',patch:{name:'Stale choice Archer',hp:20,max:20}},
 ]},true);
 const [actor,peer]=room.pages;
 const snapshot=game=>({
  hand:game.heroRuntimeStates[hero].hand.map(card=>card.uid),
  discard:game.heroRuntimeStates[hero].discard.map(card=>card.uid),
  enemyHealth:game.tiles['0,0'].enemies.map(enemy=>enemy.hp),
 });
 try{
  const before=snapshot(await canonical(peer));
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:'Quick Thrust · 1',exact:true}).click();
  const dialog=actor.getByRole('dialog',{name:'Quick Thrust: choose an Enemy'});
  await expect(dialog).toBeVisible();
  await actor.evaluate(()=>ascRoomTurn33618.end());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Lucien===true);
  await expect(dialog).toBeHidden();
  expect(snapshot(await canonical(peer))).toEqual(before);
  expect(await actor.evaluate(()=>enemyAudit1074.commands.filter(row=>row.message.type==='COMBAT_COMMAND'))).toEqual([]);
 }finally{await room.close()}
});

const printedConditionalAttacks={
 duel:{hero:'Lucien',id:'H015-003',name:"Duelist's Cut",cost:1,range:'Your Location',target:'One Enemy',copies:2,
  rules:"Make an Attack. If the target is the only Enemy in Lucien's Location, gain +3 Attack."},
 flash:{hero:'Lucien',id:'H015-004',name:'Flashing Blades',cost:2,range:'Your Location',target:'Up to Two Enemies',copies:2,
  rules:"Make an Attack with +1 Attack against up to two different Enemies in Lucien's Location."},
 cleave:{hero:'Garruk',id:'H012-004',name:'Sweeping Cleave',cost:2,range:'Your Location',target:'Up to Two Enemies',copies:2,
  rules:'Make an Attack with +1 Attack against up to two different Enemies in your Location.'},
 mercy:{hero:'Garruk',id:'H012-010',name:'No Mercy',cost:2,range:'Your Location',target:'One Enemy',copies:1,
  rules:'Make an Attack with +4 Attack against one Enemy that has a harmful Status Effect.'},
 curse:{hero:'Veyra',id:'H013-004',name:'Agonizing Curse',cost:2,range:'Within 2 Connections',target:'One Enemy',copies:2,
  rules:'Make an Attack with +3 Attack. If the target already has a harmful Status Effect, gain +2 additional Attack.'},
};
const conditionalAttackTrials=[
 {card:printedConditionalAttacks.duel,branch:'adds three Attack against its only local Enemy',only:true,bonus:3},
 {card:printedConditionalAttacks.duel,branch:'uses ordinary Attack with two local Enemies',bonus:0},
 ...[printedConditionalAttacks.flash,printedConditionalAttacks.cleave].flatMap(card=>[
  {card,branch:'attacks two different local Enemies with one payment',second:true,bonus:1},
  {card,branch:'can finish after one local Enemy with one payment',second:false,bonus:1},
 ]),
 {card:printedConditionalAttacks.mercy,branch:'rejects a beneficial-only Enemy and attacks the harmful one',rejectOther:true,harmful:true,bonus:4},
 {card:printedConditionalAttacks.curse,branch:'adds its harmful-status bonus exactly two connections away',distance:2,harmful:true,bonus:5},
 {card:printedConditionalAttacks.curse,branch:'gives no extra bonus for a beneficial status two connections away',distance:2,bonus:3},
];

for(const multi of [false,true])for(const trial of conditionalAttackTrials){
 test(`${multi?'Room':'Solo'}: ${trial.card.id} ${trial.card.name} ${trial.branch}`,async({browser},info)=>{
  test.setTimeout(65000);
  const {hero,id,name,cost,range,target,copies,rules}=trial.card;
  const {only=false,distance=0,second,harmful=false,rejectOther=false,bonus}=trial;
  const chosen='Chosen Enemy',other='Other eligible Enemy',outside='Enemy beyond printed range';
  const afflicted='Other afflicted Enemy';
  const enemy=(id,key,name,conditions=[])=>({id,key,patch:{name,hp:30,max:30,armor:1,conditions}});
  const enemies=[enemy('E001',`${distance},0`,chosen,harmful?['Weakened']:distance?['Inspired']:[]),
   enemy('E020',`${distance+1},0`,outside)];
  if(!only)enemies.push(enemy('E002',`${distance},0`,other,rejectOther?['Inspired']:[]));
  if(rejectOther)enemies.push(enemy('E003',`${distance},0`,afflicted,['Weakened']));
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:3,Aldric:3},
   heroes:{Aldric:{key:'-2,0'}},cards:{[hero]:Array(copies).fill(id)},enemies},multi);
  const [actor,peer]=room.pages,prompts=[];
  function measure({game,hero}){
   const live=game||g,body=live.heroRuntimeStates[hero];
   return {actions:body.actions,pos:[body.x,body.y],hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
    enemies:Object.fromEntries(Object.values(live.tiles).flatMap(tile=>tile.enemies.map(unit=>[unit.name,unit.hp])))};
  }
  const snapshot=page=>page.evaluate(measure,{hero});
  try{
   const before=await snapshot(actor),chosenUid=before.hand[copies-1];
   expect(before).toMatchObject({actions:3,pos:[0,0],discard:[]});
   expect(before.hand).toHaveLength(copies);
   expect(new Set(before.hand).size).toBe(copies);
   const printed=await actor.evaluate(({hero,uid})=>{
    const {id,name,cost,category,speed,range,target,rules}=runtimeHeroState(hero).hand.find(card=>card.uid===uid);
    return {id,name,cost,category,speed,range,target,rules};
   },{hero,uid:chosenUid});
   expect(printed).toEqual({id,name,cost,category:'Attack',speed:'Action',range,target,rules});
   const targets=await actor.evaluate(hero=>{
    const S=ascStatusRules33627,p=S.position(g,hero);
    return Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.map(unit=>[unit.name,{
     enemyId:unit.roomEnemyId3301,conditionNames:unit.conditions.map(S.name),harmful:unit.conditions.some(S.isHarmful),
     distance:graphDistance(p.x,p.y,...key.split(',').map(Number)),armor:effArmor(unit),
    }])).reduce((group,[name,target])=>Object.assign(group,{[name]:target}),{});
   },hero);
   expect(targets[chosen]).toMatchObject({distance,armor:1,harmful});
   expect(targets[outside].distance).toBe(distance+1);
   if(rejectOther)expect(targets[other]).toMatchObject({conditionNames:['Inspired'],harmful:false});
   if(distance&&!harmful)expect(targets[chosen].conditionNames).toEqual(['Inspired']);

   actor.removeAllListeners('dialog');
   actor.on('dialog',dialog=>{
    prompts.push({type:dialog.type(),message:dialog.message()});
    return dialog.dismiss();
   });
   const buttons=actor.locator('#runtimeHeroHand').getByRole('button',{name:`${name} · ${cost}`,exact:true});
   await expect(buttons).toHaveCount(copies);
   const play=buttons.nth(copies-1);
   const baseAttack=await actor.evaluate(hero=>heroAttackValueFor(hero),hero);
   expect(baseAttack).toBeGreaterThan(0);
   const selected=second?[chosen,other]:[chosen];
   const expectedDamage=Object.fromEntries(selected.map(target=>[target,baseAttack+bonus-targets[target].armor]));
   const expected={...before,actions:3-cost,hand:before.hand.filter(uid=>uid!==chosenUid),discard:[chosenUid],
    enemies:Object.fromEntries(Object.entries(before.enemies).map(([name,hp])=>[name,hp-(expectedDamage[name]||0)]))};
   await expect(play).toBeEnabled();
   await play.click();
   if(!only){
    const first=actor.getByRole('dialog',{name:`${name}: choose ${second===undefined?'an':'the first'} Enemy`,exact:true});
    await expect(first).toBeVisible();
    await expect(first.getByRole('button',{name:outside,exact:true})).toHaveCount(0);
    if(rejectOther){
     await expect(first.getByRole('button',{name:other,exact:true})).toHaveCount(0);
     await expect(first.getByRole('button',{name:afflicted,exact:true})).toBeVisible();
     for(const page of room.pages)expect(await snapshot(page)).toEqual(before);
     expect(await actor.evaluate(()=>enemyAudit1074.commands)).toEqual([]);
    }else await expect(first.getByRole('button',{name:other,exact:true})).toBeVisible();
    await first.getByRole('button',{name:chosen,exact:true}).click();
    if(second!==undefined){
     const next=actor.getByRole('dialog',{name:`${name}: choose a second Enemy`,exact:true});
     await expect(next.getByRole('button',{name:chosen,exact:true})).toHaveCount(0);
     await next.getByRole('button',{name:second?other:'Attack first Enemy only',exact:true}).click();
    }
   }
   for(const page of room.pages)await expect.poll(()=>snapshot(page)).toEqual(expected);
   expect(prompts).toEqual([]);
   if(peer){
    const commands=await actor.evaluate(()=>enemyAudit1074.commands.map(item=>item.message));
    const combat=commands.filter(row=>row.type==='COMBAT_COMMAND'&&row.data.enemyEvents1074?.some(event=>event.attack?.equipmentCard1061===id));
    expect(combat.flatMap(row=>row.data.enemyEvents1074)).toMatchObject(selected.map(name=>({
     enemyId:targets[name].enemyId,afterDamage:expectedDamage[name],attack:{attackerId:hero,equipmentCard1061:id,isAttack:true},
    })));
    for(const command of combat)await actor.waitForFunction(commandId=>enemyAudit1074.packets.some(packet=>
     packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===commandId),command.data.id);
    const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
    expect(measure({game:disk,hero})).toEqual(expected);
    expect(measure({game:await canonical(peer),hero})).toEqual(expected);
   }
   await reload(room);
   for(const page of room.pages)expect(await snapshot(page)).toEqual(expected);
   await info.attach('printed-conditional-attack',{body:JSON.stringify({printed,chosenUid,baseAttack,before,expected,prompts,targets,expectedDamage},null,2),
    contentType:'application/json'});
  }finally{await room.close()}
 });
}

const printedDrawCards={
 overcharge:{hero:'Malachar',id:'H011-019',name:'Overcharged Casting',control:'H011-005',
  deck:['H011-001','H011-002','H011-003','H011-004'],
  rules:'Draw 2 cards, then discard 1 card. You may suffer 1 damage to draw 1 additional card.'},
 insight:{hero:'Veyra',id:'H013-016',name:'Cruel Insight',control:'H013-005',
  deck:['H013-001','H013-002','H013-003','H013-004'],
  rules:"Draw 2 cards, then discard 1 card. If an Enemy in Veyra's Location is afflicted, do not discard."},
 feed:{hero:'Garruk',id:'H012-012',name:'Feed the Rage',control:'H012-005',category:'Support',
  deck:['H012-001','H012-003','H012-004','H012-006'],draw:2,damage:1,
  rules:'Suffer 1 damage. Draw 2 cards, then discard 1 card.'},
 bargain:{hero:'Veyra',id:'H013-012',name:'Dark Bargain',control:'H013-005',category:'Support',
  deck:['H013-001','H013-002','H013-003','H013-004'],draw:3,damage:1,
  rules:'Suffer 1 damage. Draw 3 cards, then discard 1 card.'},
};
const printedDrawCases=[
 {card:printedDrawCards.overcharge,clause:'accepts the extra draw after discarding',chooseDamage:true,dropIndex:1},
 {card:printedDrawCards.overcharge,clause:'declines the extra draw and still discards if the picker is canceled',chooseDamage:false,cancel:true},
 {card:printedDrawCards.insight,clause:'waives the discard for a co-located harmful Status',waive:true,
  enemies:[{id:'E001',patch:{conditions:[{name:'SE008'}]}}]},
 {card:printedDrawCards.insight,clause:'pays the discard for distant harmful and co-located neutral statuses',dropIndex:1,
  enemies:[{id:'E001',patch:{conditions:[{name:'SE036'}]}},{id:'E020',key:'1,0',patch:{conditions:[{name:'SE008'}]}}]},
 ...[printedDrawCards.feed,printedDrawCards.bargain].flatMap(card=>[
  {card,clause:'suffers one damage and lets the owner discard the last drawn copy',dropIndex:card.draw-1},
  {card,clause:'suffers one damage and still discards when the mandatory picker is canceled',cancel:true},
 ]),
];

for(const multi of [false,true])for(const trial of printedDrawCases){
 test(`${multi?'Room':'Solo'}: printed draw and discard for ${trial.card.name} ${trial.clause}`,async({browser},info)=>{
  test.setTimeout(55000);
  const {hero,id,name,control,deck,rules,category='Utility',draw=2,damage=0}=trial.card;
  const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:1,Aldric:3},
   heroes:{[hero]:{hp:5},Aldric:{key:'-2,0'}},cards:{[hero]:[id,control]},deckCards:{[hero]:deck},enemies:trial.enemies},multi);
  const [actor,peer]=room.pages;
  const read=page=>page.evaluate(h=>{
   const body=runtimeHeroState(h),zone=cards=>cards.map(({id,uid})=>({id,uid}));
   return {hp:body.hp,actions:heroActionCount(h),hand:zone(body.hand),deck:zone(body.deck),discard:zone(body.discard)};
  },hero);
  const prompts=[];
  try{
   const before=await read(actor),played=before.hand.find(card=>card.id===id),kept=before.hand.find(card=>card.id===control);
   expect(before).toMatchObject({hp:5,actions:1,discard:[]});
   expect(before.hand).toEqual([played,kept]);
   expect(before.deck.map(card=>card.id)).toEqual(deck);
   const printed=await actor.evaluate(({hero,id})=>{
    const {id:cardId,name,cost,category,speed,range,target,rules}=runtimeHeroState(hero).hand.find(card=>card.id===id);
    return {cardId,name,cost,category,speed,range,target,rules};
   },{hero,id});
   expect(printed).toEqual({cardId:id,name,cost:1,category,speed:'Action',range:'Self',target:'Self',rules});
   const conditions=await actor.evaluate(h=>{
    const S=ascStatusRules33627,p=heroPos(h);
    return Object.entries(g.tiles).flatMap(([key,tile])=>(tile.enemies||[]).map(enemy=>({
     key,here:key===`${p.x},${p.y}`,conditions:(enemy.conditions||[]).map(S.name),
     harmful:(enemy.conditions||[]).filter(S.isHarmful).map(S.name)
    })));
   },hero);
   if(trial.waive)expect(conditions).toEqual([{key:'0,0',here:true,conditions:['Vulnerable'],harmful:['Vulnerable']}]);
   else if(trial.enemies)expect(conditions).toEqual([
    {key:'0,0',here:true,conditions:['Wet'],harmful:[]},
    {key:'1,0',here:false,conditions:['Vulnerable'],harmful:['Vulnerable']},
   ]);
   const names=await actor.evaluate(h=>runtimeHeroState(h).deck.slice(0,3).map(card=>card.name),hero);
   actor.removeAllListeners('dialog');
   actor.on('dialog',dialog=>{
    const message=dialog.message(),type=dialog.type();
    prompts.push({type,message});
    if(type==='confirm'&&message.startsWith('Overcharged Casting:'))return trial.chooseDamage?dialog.accept():dialog.dismiss();
    if(type!=='prompt'||!message.startsWith('Choose a card to discard')||trial.cancel)return dialog.dismiss();
    const entry=message.split(/\n|\\n/).find(line=>line.replace(/^\s*\d+\.\s*/,'')===names[trial.dropIndex]);
    return entry?dialog.accept(entry.match(/^\s*(\d+)/)[1]):dialog.dismiss();
   });
   const play=actor.locator('#runtimeHeroHand button').filter({hasText:name});
   await expect(play).toBeEnabled();
   await play.click();
   const count=draw+Number(trial.chooseDamage===true),drawn=before.deck.slice(0,count);
   const discarded=trial.waive?null:trial.cancel?kept:drawn[trial.dropIndex];
   const expected={hp:5-damage-Number(trial.chooseDamage===true),actions:0,
    hand:[kept,...drawn].filter(card=>card.uid!==discarded?.uid),deck:before.deck.slice(count),
    discard:discarded?[discarded,played]:[played]};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
   const discardPrompts=prompts.filter(p=>p.type==='prompt');
   expect(discardPrompts).toHaveLength(trial.waive?0:1);
   for(const {message} of discardPrompts){
    for(const option of names.slice(0,draw))expect(message).toContain(option);
    for(const option of names.slice(draw))expect(message).not.toContain(option);
    expect(message).not.toContain(name);
   }
   const confirmPrompts=prompts.filter(p=>p.type==='confirm');
   expect(confirmPrompts).toHaveLength(trial.chooseDamage===undefined?0:1);
   if(confirmPrompts.length)expect(confirmPrompts[0].message).toBe('Overcharged Casting: suffer 1 damage to draw 1 additional card?');
   if(peer){
    const game=await canonical(peer),body=game.heroRuntimeStates[hero],zone=cards=>cards.map(({id,uid})=>({id,uid}));
    expect({hp:body.hp,actions:body.actions,hand:zone(body.hand),deck:zone(body.deck),discard:zone(body.discard)}).toEqual(expected);
   }
   await reload(room,multi?1:0);
   for(const page of room.pages)expect(await read(page)).toEqual(expected);
   await info.attach('printed-draw-and-discard',{body:JSON.stringify({printed,clause:trial.clause,before,
    conditions,prompts,drawn,discarded,expected},null,2),contentType:'application/json'});
  }finally{await room.close();}
 });
}

for(const choose of [false,true])test(`EQ083 Overcharged Casting ${choose?'saves the selected third draw with Reinforced':'keeps Reinforced when the third draw is declined'}`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Malachar'],actor:'Malachar',turnActions:{Lyra:3,Malachar:3},
  heroes:{Malachar:{hp:5}},equipped:{Malachar:{Armor:'EQ083'}},cards:{Malachar:['H011-019']},
  deckCards:{Malachar:['H011-001','H011-002','H011-003','H011-004']},
 },true);
 const [host,owner]=room.pages;
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):
   dialog.message().includes('Overcharged Casting')&&choose?dialog.accept():dialog.dismiss());
  const before=await canonical(host),prior=before.heroRuntimeStates.Malachar;
  const uid=prior.hand.find(card=>card.id==='H011-019').uid;
  const button=owner.locator('#runtimeHeroHand button').filter({hasText:'Overcharged Casting'});
  await expect(button).toBeEnabled();await button.click();
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game.heroRuntimeStates.Malachar;
  await expect.poll(()=>disk().discard.filter(row=>row.uid===uid).length).toBe(1);
  const result=(await canonical(host)).heroRuntimeStates.Malachar;
  expect(result.hp).toBe(5);
  expect(result.deck.map(row=>row.uid)).toEqual(prior.deck.slice(choose?3:2).map(row=>row.uid));
  expect(result.armorDefense1061?.rounds.EQ083).toBe(choose?3:undefined);
 }finally{await room.close()}
});

for(const [absorbed,heatSink] of [[false,false],[true,false],[false,true]])test(`EQ083 Volatile Magic settles after the next paid ranged Spell Attack${absorbed?' even at zero damage':heatSink?' and keeps Reinforced when Heat Sink prevents the loss':''}`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Malachar'],actor:'Malachar',turnActions:{Lyra:3,Malachar:3},
  heroes:{Malachar:{hp:5,key:'0,0',conditions:heatSink?['Burning']:[]},Lyra:{key:'3,0'}},
  equipped:{Malachar:{Armor:'EQ083',Accessory:heatSink?['EQ140']:[]}},
  cards:{Malachar:['H011-015','H011-001']},deckCards:{Malachar:['H011-002','H011-003','H011-004']},
  enemies:[{id:'E001',key:'1,0',patch:{hp:30,move:0,armor:absorbed?99:0}}],
 },true);
 const [host,owner]=room.pages;
 try{
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  const play=async(name,id)=>{
   const button=owner.locator('#runtimeHeroHand button').filter({hasText:name});
   await expect(button).toBeEnabled();await button.click();
   await expect.poll(()=>disk().heroRuntimeStates.Malachar.discard.some(card=>card.id===id)).toBe(true);
  };
  await play('Volatile Magic','H011-015');
  expect(disk().heroRuntimeStates.Malachar.armorDefense1061).toBeUndefined();
  expect(disk().reinforcedVolatile1061?.activation).toContain(':Malachar:');
  if(absorbed)await reload(room,1);
  expect(await owner.evaluate(()=>heroCurrentHp('Malachar'))).toBe(5);
  await play('Fire Bolt','H011-001');
  const local=await owner.evaluate(()=>({
   volatileAfter:runtimeHeroState('Malachar').volatileAfter,hp:heroCurrentHp('Malachar'),
   armor:runtimeHeroState('Malachar').armorDefense1061??null,
   combat:enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND').map(({message})=>({
    attack:message.data.weaponAttack33621,events:message.data.enemyEvents1074,reason:message.data.reason,
   })),
  }));
  const after=await canonical(host);
  const hit=local.combat.flatMap(command=>command.events||[]).find(event=>event.attack?.equipmentCard1061==='H011-001');
  expect(hit?.afterDamage).toBeDefined();
  if(absorbed)expect(hit.afterDamage).toBe(0);else expect(hit.afterDamage).toBeGreaterThan(0);
  expect(after.tiles['1,0'].enemies[0].hp).toBe(30-hit.afterDamage);
  expect(after.heroRuntimeStates.Malachar.hp).toBe(5);
  expect(after.heroRuntimeStates.Malachar.armorDefense1061?.rounds.EQ083).toBe(heatSink?undefined:3);
  expect(after.reinforcedVolatile1061).toBeUndefined();
  if(heatSink){
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await owner.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='TURN_COMMAND_ACK'&&message.data.op==='PASS'));
   expect((await canonical(host)).heroRuntimeStates.Malachar).toMatchObject({hp:5,armorDefense1061:{rounds:{EQ083:3}}});
  }
 }finally{await room.close()}
});

test('EQ140 native solo Meteor reduces only Malachar’s own loss and saves the Heat Sink use',async({browser})=>{
 const room=await setup(browser,{
  party:['Malachar','Lyra'],actor:'Malachar',turnActions:{Malachar:3,Lyra:3},
  heroes:{Malachar:{hp:6,key:'0,0'},Lyra:{key:'3,0'}},
  equipped:{Malachar:{Armor:null,Accessory:['EQ140']}},
  cards:{Malachar:['H011-017']},deckCards:{Malachar:['H011-001','H011-002','H011-003']},
  enemies:[{id:'E001',key:'0,0',patch:{hp:30,move:0,armor:0}}],
 },false);
 const [owner]=room.pages;
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
  const view=()=>owner.evaluate(()=>{
   const hero=runtimeHeroState('Malachar');
   return {round:g.round,health:hero.hp,actions:hero.actions,enemyHp:g.tiles['0,0'].enemies[0]?.hp??0,
    usedRound:hero.equipmentLoot33612?.['eq140:round']??null,
    spent:hero.discard.filter(card=>card.id==='H011-017').map(card=>card.uid),
    held:hero.hand.find(card=>card.id==='H011-017')?.uid??null};
  });
  const before=await view();
  expect(before).toMatchObject({health:6,actions:3,usedRound:null,enemyHp:30,spent:[]});
  expect(before.held).toBeTruthy();
  await owner.locator('#runtimeHeroHand button').filter({hasText:'Meteor'}).click();
  await expect.poll(view).toMatchObject({round:before.round,health:5,actions:0,
   usedRound:before.round,spent:[before.held],held:null});
  const after=await view();
  expect(after.enemyHp).toBeLessThan(before.enemyHp);
  await owner.evaluate(()=>applyLoadedSave(buildSaveFile('Ember Charm Meteor')));
  await expect.poll(view).toEqual(after);
 }finally{await room.close()}
});

for(const [choose,absorbed] of [[true,false],[true,true],[false,false]])test(`EQ083 Arcane Overload ${choose?'records the chosen self-damage':'keeps its prevention when declined'}${absorbed?' after full absorption':''}`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Malachar'],actor:'Malachar',turnActions:{Lyra:3,Malachar:3},
  heroes:{Malachar:{hp:5,key:'0,0'},Lyra:{key:'3,0'}},equipped:{Malachar:{Armor:'EQ083'}},
  cards:{Malachar:['H011-002']},deckCards:{Malachar:['H011-001','H011-003','H011-004']},
  enemies:[{id:'E001',key:'1,0',patch:{hp:30,move:0,armor:absorbed?99:0}}],
 },true);
 const [host,owner]=room.pages;
 try{
  owner.removeAllListeners('dialog');
  const prompts=[];
  owner.on('dialog',dialog=>{
   if(/Arcane Overload/.test(dialog.message())){prompts.push(dialog.message());return choose?dialog.accept():dialog.dismiss();}
   return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
  });
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  const button=owner.locator('#runtimeHeroHand button').filter({hasText:'Lightning Lance'});
  await expect(button).toBeEnabled();await button.click();
  await expect.poll(()=>disk().heroRuntimeStates.Malachar.discard.some(card=>card.id==='H011-002')).toBe(true);
  const local=await owner.evaluate(()=>({
   hp:heroCurrentHp('Malachar'),armor:runtimeHeroState('Malachar').armorDefense1061??null,
   overload:runtimeHeroState('Malachar').overloadRound,log:g.adventureLog.filter(line=>/Arcane Overload|Reinforced/.test(line)),
   combat:enemyAudit1074.commands.filter(({message})=>message.type==='COMBAT_COMMAND').map(({message})=>({
    attack:message.data.weaponAttack33621,events:message.data.enemyEvents1074,reason:message.data.reason,
   })),
  }));
  const game=await canonical(host);
  expect(prompts).toHaveLength(1);
  const hit=local.combat.flatMap(command=>command.events||[]).find(event=>event.attack?.equipmentCard1061==='H011-002');
  expect(hit?.afterDamage).toBeDefined();
  if(absorbed)expect(hit.afterDamage).toBe(0);else expect(hit.afterDamage).toBeGreaterThan(0);
  expect(game.tiles['1,0'].enemies[0].hp).toBe(30-hit.afterDamage);
  expect(game.heroRuntimeStates.Malachar.hp).toBe(5);
  expect(game.heroRuntimeStates.Malachar.armorDefense1061?.rounds.EQ083).toBe(choose?3:undefined);
 }finally{await room.close()}
});

for(const choose of [false,true])test(`EQ083 Overcharged Casting ${choose?'preserves the exact prevention across a reshuffled deck':'leaves Reinforced available when the reshuffle is declined'}`,async({browser})=>{
 test.setTimeout(90000);
 const room=await setup(browser,{
  party:['Lyra','Malachar'],actor:'Malachar',turnActions:{Lyra:3,Malachar:3},
  heroes:{Malachar:{hp:5}},equipped:{Malachar:{Armor:'EQ083'}},cards:{Malachar:['H011-019']},
  deckCards:{Malachar:['H011-001','H011-002']},
 },true);
 const [host,owner]=room.pages;
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   if(dialog.type()==='confirm'&&dialog.message().includes('Overcharged Casting'))return choose?dialog.accept():dialog.dismiss();
   if(dialog.type()==='prompt')return dialog.accept(/discard/i.test(dialog.message())?'2':'1');
   return dialog.dismiss();
  });
  const prior=(await canonical(host)).heroRuntimeStates.Malachar;
  expect(prior.deck.map(card=>card.id)).toEqual(['H011-001','H011-002']);
  const button=owner.locator('#runtimeHeroHand button').filter({hasText:'Overcharged Casting'});
  const uid=prior.hand.find(card=>card.id==='H011-019').uid;
  await expect(button).toBeEnabled();await button.click();
  const disk=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game.heroRuntimeStates.Malachar;
  await expect.poll(()=>disk().discard.filter(row=>row.uid===uid).length).toBe(1);
  const result=(await canonical(host)).heroRuntimeStates.Malachar;
  expect(result.hp).toBe(5);
  expect(result.deck).toEqual([]);
  const drawn=new Set(prior.deck.map(card=>card.uid));
  expect(result.hand.filter(card=>drawn.has(card.uid))).toHaveLength(choose?2:1);
  expect(result.armorDefense1061?.rounds.EQ083).toBe(choose?3:undefined);
 }finally{await room.close()}
});

for(const scenario of [
 {mode:'Solo',actor:'Garruk',card:'SD047',site:'L009',terrain:'Mountain'},
 {mode:'Room',actor:'Garruk',card:'SD047',site:'L009',terrain:'Mountain'},
 {mode:'Room bystander',actor:'Lyra',card:'SD051',site:'L026',terrain:'Cave'},
])test(`${scenario.mode}: EQ083 preserves the exact Reinforced use during ${scenario.card} Search damage`,async({browser})=>{
 test.setTimeout(90000);
 const multi=scenario.mode!=='Solo';
 const room=await setup(browser,{
  party:['Lyra','Garruk'],actor:scenario.actor,turnActions:{Lyra:3,Garruk:3},
  heroes:{Garruk:{hp:5,conditions:['Burning']}},equipped:{Garruk:{Armor:'EQ083'}},searchCard:scenario.card,
  tiles:{'0,0':{id:scenario.site,terrain:scenario.terrain,name:'Authored Search site',type:scenario.terrain,
   traits:[scenario.terrain],revealed:true,searchLimit:1,searchCount:0}},
 },multi);
 const [host]=room.pages,page=multi?room.pages[room.party.indexOf(scenario.actor)]:host;
 try{
  const before=await page.evaluate(()=>heroCurrentHp('Lyra'));
  await page.locator('#search').click();
  await page.waitForFunction(card=>pSearch?.card?.id===card,scenario.card);
  await page.locator('#resolveSearch').click();
  await page.waitForFunction(()=>!pSearch&&g.tiles['0,0'].searchCount===1);
  const result=multi?await canonical(host):await page.evaluate(()=>g);
  expect(result.heroRuntimeStates.Garruk).toMatchObject({hp:5,armorDefense1061:{rounds:{EQ083:3}}});
  expect(result.lyra.hp).toBe(before-(scenario.card==='SD051'?1:0));
  if(multi&&scenario.actor==='Garruk'){
   await reload(room,1);
   await page.evaluate(()=>ascRoomTurn33618.end());
   await page.waitForFunction(()=>enemyAudit1074.packets.some(message=>message.type==='TURN_COMMAND_ACK'&&message.data.op==='PASS'));
   const burned=await canonical(host);
   expect(burned.heroRuntimeStates.Garruk).toMatchObject({hp:4,armorDefense1061:{rounds:{EQ083:3}}});
  }
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Spell Reflection cancels Crude Hex and the Bloodletter Axe wounds its source`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Vaelis'],turnActions:{Aldric:2,Vaelis:2},
  heroes:{Vaelis:{key:'-1,0'}},tiles:{'-1,0':{id:'L068',name:"Scholar's Row",terrain:'Urban',
   traits:['Urban','Academic','Arcane'],arcaneUntilRound:3,edges:{W:false,E:true},visited:true,revealResolved:true}},
  cards:{Vaelis:['H004-009']},equipped:{Vaelis:{Weapon:'EQ019'}},enemies:[{id:'E005',patch:{hp:6,max:6}}]},multi);
 try{
  const offers=[];
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    if(dialog.type()==='confirm'&&dialog.message().includes('Spell Reflection')){
     offers.push(dialog.message());
     return multi?dialog.dismiss():dialog.accept();
    }
    return dialog.dismiss();
   });
  }
  const round=finishRound(room);
  if(multi){
   const owner=room.pages[1],choice=owner.locator('#reactionOverlay');
   await expect(choice).toContainText('Crude Hex on Aldric');
   await expect(room.pages[0].locator('#reactionOverlay')).toBeHidden();
   await choice.getByRole('button',{name:'Play Spell Reflection (1 Action)'}).click();
  }
  await round;
  const view=page=>page.evaluate(()=>{
   const enemy=g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E005');
   return {hp:enemy?.hp,bleeding:ascStatusRules33627.has(enemy,'Bleeding'),
    duration:enemy?.statusDurations33628?.Bleeding?.duration,weakened:heroHasCondition('Aldric','Weakened')};
  });
  const expected={hp:4,bleeding:true,duration:'Until removed.',weakened:false};
  for(const page of room.pages)expect(await view(page)).toEqual(expected);
  if(multi){
   const result=await room.pages[0].evaluate(()=>enemyAudit1074.packets.find(
    packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.spellReflection1061)?.data.spellReflection1061);
   expect(result).toMatchObject({targets:['Aldric'],arcane:true,ability:'E005.CrudeHex',
    retaliation:{hpBefore:6,hpAfter:4,damage:2,deepWounds:{applied:true}}});
   expect(offers).toHaveLength(0);
  }else{
   expect(offers).toHaveLength(1);expect(offers[0]).toContain('Crude Hex');
   const paid=await room.pages[0].evaluate(()=>enemyAudit1074.reactions.filter(reaction=>reaction.id==='H004-009'));
   expect(paid).toEqual([{hero:'Vaelis',id:'H004-009',accepted:true,before:2,after:1,inHand:false,inDiscard:true}]);
  }
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await view(page)).toEqual(expected);
  await evidence(info,room,[{enemy:'E005',clauses:['Spell Reflection cancels the single Hero-targeting Crude Hex',
   'Vaelis deals 2 untyped damage to the original source','Bloodletter applies Bleeding until removed and survives save or rejoin']}]);
 }finally{await room.close();}
});

test('EQ015 native room Spell Reflection cancels Crude Hex and sunders the surviving source',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Vaelis'],turnActions:{Aldric:2,Vaelis:2},
  heroes:{Vaelis:{key:'-1,0'}},tiles:{'-1,0':{id:'L068',name:"Scholar's Row",terrain:'Urban',
   traits:['Urban','Academic','Arcane'],arcaneUntilRound:3,edges:{W:false,E:true},visited:true,revealResolved:true}},
  cards:{Vaelis:['H004-009']},equipped:{Vaelis:{Weapon:'EQ015'}},activeEncounterToken:'native-steel-reflection',
  enemies:[{id:'E005',patch:{hp:6,max:6,armor:2}}]},true);
 const [aldric,vaelis]=room.pages;
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,enemy=g.tiles['0,0'].enemies.find(row=>enemyId322(row)==='E005');
  return {hp:enemy?.hp,armor:enemy?.armor,id:enemy?.roomEnemyId3301,effectiveArmor:enemy&&enemy.armor+W.enemyArmor(g,enemy),
   weakened:heroHasCondition('Aldric','Weakened'),stock:g.equipmentDecks.Uncommon.includes('EQ015'),
   hand:W.S.body(g,'Vaelis').hand.filter(card=>card.id==='H004-009').map(card=>card.uid),
   discard:W.S.body(g,'Vaelis').discard.filter(card=>card.id==='H004-009').map(card=>card.uid),
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  const before=await read(vaelis),[cardUid]=before.hand;
  expect(before).toMatchObject({hp:6,armor:2,effectiveArmor:2,stock:false,uses:[]});
  const round=finishRound(room),choice=vaelis.locator('#reactionOverlay');
  await expect(choice).toContainText('Crude Hex on Aldric');
  await expect(aldric.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:'Play Spell Reflection (1 Action)',exact:true}).click();
  await round;
  const expected={hp:4,armor:2,effectiveArmor:1,id:before.id,stock:false,weakened:false,
   uses:[{hero:'Vaelis',enemyId:before.id,applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const result=await aldric.evaluate(()=>enemyAudit1074.packets.find(
   packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.spellReflection1061)?.data.spellReflection1061);
  expect(result).toMatchObject({cardUid,targets:['Aldric'],arcane:true,ability:'E005.CrudeHex',
   retaliation:{damage:2,sunderingBlow:{hero:'Vaelis',enemyId:before.id,applied:true,eventId:result?.activationToken}}});
  await reload(room,1);
  await expect.poll(()=>read(vaelis)).toMatchObject(expected);
  await info.attach('steel-spell-reflection',{contentType:'application/json',body:JSON.stringify({before,result,after:await read(vaelis)})});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Room Apprentice’s Wand':'Solo Apprentice’s Staff'}: Spell Reflection keeps the first accepted cast`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Vaelis'],turnActions:{Aldric:2,Vaelis:multi?1:0},
  heroes:{Vaelis:{key:'-1,0'}},tiles:{'-1,0':{id:'L068',name:"Scholar's Row",terrain:'Urban',
   traits:['Urban','Academic','Arcane'],arcaneUntilRound:3,edges:{W:false,E:true},visited:true,revealResolved:true}},
  cards:{Vaelis:['H004-009']},deckCards:{Vaelis:['H004-001','H004-002','H004-004','H004-006','H004-018']},
  equipped:{Vaelis:{Weapon:multi?'EQ069':'EQ061'}},
  enemies:[{id:'E005',patch:{hp:6,max:6}}],activeEncounterToken:'native-reflection-encounter'},multi);
 const owner=room.pages[multi?1:0];
 const read=page=>page.evaluate(()=>{
  const body=runtimeHeroState('Vaelis'),shaman=g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E005');
  return {hp:shaman.hp,discard:body.discard.map(card=>card.id),staff:body.apprenticeStaffUsedEncounter32611,
   wand:g.enemyRules1074.apprenticeWandCasts1061?.Vaelis};
 });
 try{
  const confirmations=[];
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   if(dialog.type()==='confirm'&&dialog.message().includes('Spell Reflection')){
    confirmations.push(dialog.message());
    return multi?dialog.dismiss():dialog.accept();
   }
   return dialog.dismiss();
  });
  const round=finishRound(room);
  if(multi)await owner.locator('#reactionOverlay').getByRole('button',{name:'Play Spell Reflection (1 Action)'}).click();
  await round;
  if(!multi)expect(confirmations).toEqual([expect.stringContaining('for 0 Actions?')]);
  const expected={hp:4,discard:['H004-009'],staff:multi?undefined:'native-reflection-encounter',
   wand:multi?{cardId:'H004-009',cardUid:expect.any(String),round:3}:undefined};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  await reload(room,multi?1:0);
  expect(await read(owner)).toEqual(expected);
  await info.attach('apprentice-spell-reflection-cast',{body:JSON.stringify(await read(owner)),contentType:'application/json'});
 }finally{await room.close()}
});

for(const {multi,tidal} of [{multi:false},{multi:true},{multi:true,tidal:true}])
test(`${multi?'Two clients':'Solo'}: Spell Reflection cancels Rending Claws but keeps the Owlbear Attack damage${tidal?' before Stormwoven Tidal Pull':''}`,async({browser},info)=>{
 const encounter='reflection-rending-claws';
 const room=await setup(browser,{party:['Aldric','Vaelis'],turnActions:{Aldric:2,Vaelis:2},
  heroes:{Vaelis:{key:'-1,0'}},tiles:{'-1,0':{id:'L068',name:"Scholar's Row",terrain:'Urban',
   traits:['Urban','Academic','Arcane'],arcaneUntilRound:3,edges:{W:false,E:true},visited:true,revealResolved:true}},
  cards:{Vaelis:['H004-009']},equipped:{Vaelis:{Weapon:'EQ019'},...(tidal?{Aldric:{Weapon:'EQ034',Armor:'EQ090'}}:{})},
  activeEncounterToken:encounter,
  enemies:[{id:'E028',patch:{enemyState1074:{receipts:{TerrifyingRoar:encounter}}}}]},multi);
 try{
  const offers=[];
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    if(dialog.type()==='confirm'&&dialog.message().includes('Spell Reflection')){
     offers.push(dialog.message());
     return multi?dialog.dismiss():dialog.accept();
    }
    return dialog.dismiss();
   });
  }
  const before=await room.pages[0].evaluate(()=>heroCurrentHp('Aldric'));
  const round=finishRound(room);
  const defense=room.pages[0].locator('#reactionOverlay');
  await expect(defense).toContainText('Owlbear is attacking Aldric');
  await defense.locator('#declineReaction').click();
  if(multi){
   const owner=room.pages[1],choice=owner.locator('#reactionOverlay');
   await expect(choice).toContainText('Rending Claws on Aldric');
   await expect(room.pages[0].locator('#reactionOverlay')).toBeHidden();
   await choice.getByRole('button',{name:'Play Spell Reflection (1 Action)'}).click();
  }
  if(tidal){
   const movement=room.pages[0].locator('#reactionOverlay');
   await expect(movement).toContainText('Tidal Pull');
   await expect(room.pages[1].locator('#reactionOverlay')).toBeHidden();
   await movement.getByRole('button',{name:'Push to Enemy rules road 1'}).click();
  }
  await round;
  const view=page=>page.evaluate(tile=>{
   const enemy=g.tiles[tile].enemies.find(enemy=>enemyId322(enemy)==='E028');
   return {hp:enemy?.hp,bleeding:ascStatusRules33627.has(enemy,'Bleeding'),aldric:heroCurrentHp('Aldric'),
    duration:enemy?.statusDurations33628?.Bleeding?.duration,aldricBleeding:heroHasCondition('Aldric','Bleeding')};
  },tidal?'1,0':'0,0');
  const outcome=await view(room.pages[0]);
  expect(outcome).toMatchObject({hp:tidal?15:16,bleeding:true,duration:'Until removed.',aldricBleeding:false});
  expect(outcome.aldric).toBeLessThan(before);
  expect(outcome.aldric).toBeGreaterThan(0);
  for(const page of room.pages)expect(await view(page)).toEqual(outcome);
  if(multi){
   const result=await room.pages[0].evaluate(()=>enemyAudit1074.packets.find(
    packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.spellReflection1061)?.data.spellReflection1061);
   expect(result).toMatchObject({targets:['Aldric'],arcane:true,ability:'E028.RendingClaws',hitId:expect.stringMatching(/\/1$/),
    retaliation:{hpBefore:18,hpAfter:16,damage:2,deepWounds:{applied:true}}});
   if(tidal){
    const push=await room.pages[0].evaluate(()=>enemyAudit1074.packets.find(
     packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.phaseTidalPull1061)?.data);
    expect(push).toMatchObject({answeredBy:'Aldric',phaseTidalPull1061:{enemyId:result.enemyId,destination:'1,0'}});
   }
   expect(offers).toHaveLength(0);
  }else{
   expect(offers).toHaveLength(1);expect(offers[0]).toContain('Rending Claws');
   const paid=await room.pages[0].evaluate(()=>enemyAudit1074.reactions.filter(reaction=>reaction.id==='H004-009'));
   expect(paid).toEqual([{hero:'Vaelis',id:'H004-009',accepted:true,before:2,after:1,inHand:false,inDiscard:true}]);
  }
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await view(page)).toEqual(outcome);
  await evidence(info,room,[{enemy:'E028',clauses:['the Owlbear Attack deals positive damage to Aldric before Rending Claws',
   'the accepted Spell Reflection cancels the Bleeding rider, and the Attack Health loss persists',
   'Vaelis deals 2 untyped damage and applies lasting Bloodletter Bleeding to the original Owlbear']}]);
 }finally{await room.close();}
});

async function trackQuickBlock(room,{padding=false}={}){
 for(const page of room.pages)await page.evaluate(padding=>{
  enemyAudit1074.quickBlockHits=[];
  if(enemyAudit1074.tracksQuickBlock)return;
  enemyAudit1074.tracksQuickBlock=true;
  const overlay=document.querySelector('#reactionOverlay');
  new MutationObserver(()=>{
   if(!overlay.classList.contains('hidden'))overlay.querySelector('#declineReaction').click();
  }).observe(overlay,{attributes:true,attributeFilter:['class']});
  const rules=ascStatusRules33627,resolve=rules.heroDamage;
  rules.heroDamage=function(game,hero,amount,options){
   const hpBefore=heroCurrentHp(hero),actionsBefore=heroActionCount(hero),result=resolve.apply(this,arguments);
   if(hero==='Aldric')enemyAudit1074.quickBlockHits.push({attack:options?.isAttack===true,melee:options?.meleeAttack===true,
    incoming:amount,dealt:hpBefore-heroCurrentHp(hero),round:game.armorDefense1061?.rounds?.EQ077??null,
    spentActions:actionsBefore-heroActionCount(hero),...(padding?{type:options?.damageType??null,
     padding:game.armorDefense1061?.rounds?.EQ081??null}:{})});
   return result;
  };
 },padding);
}

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ077 Quick Block spends on the first Attack and resets after save`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{party:['Lyra','Aldric'],actor:'Aldric',turnActions:{Lyra:3,Aldric:3},
  heroes:{Lyra:{key:'3,0',stealth:true,vanishUntargetable:true}},equipped:{Aldric:{Shield:'EQ077',Armor:'EQ086'}},
  enemies:[{id:'E031',key:'-1,0',patch:{move:0}},
   {id:'E001',patch:{attack:multi?0:10,move:0}},{id:'E093',key:'1,0',patch:{attack:0,move:0}}]},multi);
 const [host,peer]=room.pages,owner=peer||host;
 const view=page=>page.evaluate(()=>({hp:heroCurrentHp('Aldric'),spent:g.armorDefense1061?.rounds?.EQ077,shield:g.equipped.Aldric.Shield}));
 try{
  const check=async(round,previousRound)=>{
   const hits=await host.evaluate(()=>enemyAudit1074.quickBlockHits);
   const [quiet,melee,ranged]=hits;
   expect(hits).toHaveLength(3);
   expect(quiet).toEqual({attack:false,melee:false,incoming:3,dealt:3,round:previousRound,spentActions:0});
   expect(melee).toEqual({attack:true,melee:true,incoming:melee.incoming,dealt:melee.incoming-1,round,spentActions:0});
   if(multi)expect(melee).toMatchObject({incoming:1,dealt:0});
   else expect(melee.dealt).toBeGreaterThan(0);
   expect(ranged).toEqual({attack:true,melee:false,incoming:ranged.incoming,dealt:ranged.incoming,round,spentActions:0});
   await info.attach(`quick-block-round-${round}`,{body:JSON.stringify(hits,null,2),contentType:'application/json'});
  };
  await trackQuickBlock(room);
  await finishRound(room);
  await check(3,null);
  const saved=await view(owner);
  expect(saved).toMatchObject({spent:3,shield:'EQ077'});
  if(multi)expect((await canonical(host)).armorDefense1061?.rounds).toEqual({EQ077:3});
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await view(page)).toEqual(saved);
  await trackQuickBlock(room);
  await finishRound(room);
  await check(4,3);
  expect(await view(owner)).toMatchObject({spent:4,shield:'EQ077'});
  await evidence(info,room,[{equipment:'EQ077',clauses:['non-Attack Nature damage does not spend Quick Block',
   'a real melee Attack is reduced by one without spending an Action','a later ranged Attack in that Round gets no reduction',
   'the saved receipt survives reload and the next Round grants a new use']}]);
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ081 Layered Padding waits for the first unblocked Physical damage and resets after save`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{party:['Lyra','Aldric'],actor:'Aldric',turnActions:{Lyra:3,Aldric:3},
  heroes:{Lyra:{key:'3,0',stealth:true,vanishUntargetable:true}},equipped:{Aldric:{Shield:'EQ077',Armor:'EQ081'}},
  enemies:[{id:'E031',key:'-1,0',patch:{move:0}},{id:'E001',patch:{attack:0,move:0}},
   {id:'E001',patch:{attack:multi?0:8,move:0}},{id:'E093',key:'1,0',patch:{attack:0,move:0}}]},multi);
 const [host,peer]=room.pages,owner=peer||host;
 const view=page=>page.evaluate(()=>({hp:heroCurrentHp('Aldric'),uses:g.armorDefense1061?.rounds,armor:g.equipped.Aldric.Armor}));
 try{
  const check=async(round,previousRound)=>{
   const hits=await host.evaluate(()=>enemyAudit1074.quickBlockHits);
   const [nature,blocked,reduced,later]=hits;
   expect(hits).toHaveLength(4);
   expect(nature).toEqual({attack:false,melee:false,type:'Nature',incoming:3,dealt:3,
    round:previousRound,padding:previousRound,spentActions:0});
   expect(blocked).toEqual({attack:true,melee:true,type:'Physical',incoming:1,dealt:0,
    round,padding:previousRound,spentActions:0});
   expect(reduced).toEqual({attack:true,melee:true,type:'Physical',incoming:reduced.incoming,dealt:reduced.incoming-1,
    round,padding:round,spentActions:0});
   if(multi)expect(reduced).toMatchObject({incoming:1,dealt:0});
   else expect(reduced.dealt).toBeGreaterThan(0);
   expect(later).toEqual({attack:true,melee:false,type:'Physical',incoming:later.incoming,dealt:later.incoming,
    round,padding:round,spentActions:0});
   await info.attach(`layered-padding-round-${round}`,{body:JSON.stringify(hits,null,2),contentType:'application/json'});
  };
  await trackQuickBlock(room,{padding:true});
  await finishRound(room);
  await check(3,null);
  const saved=await view(owner);
  expect(saved).toMatchObject({uses:{EQ077:3,EQ081:3},armor:'EQ081'});
  if(multi)expect((await canonical(host)).armorDefense1061?.rounds).toEqual({EQ077:3,EQ081:3});
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await view(page)).toEqual(saved);
  await trackQuickBlock(room,{padding:true});
  await finishRound(room);
  await check(4,3);
  expect(await view(owner)).toMatchObject({uses:{EQ077:4,EQ081:4},armor:'EQ081'});
  await evidence(info,room,[{equipment:'EQ081',clauses:['Nature’s Wrath deals its full non-Physical damage','a Physical Attack fully blocked by Quick Block does not spend Layered Padding',
   'the next positive Physical Attack is reduced by 1 and later hits are unchanged',
   'the receipt survives save or room rejoin and a new Round grants a new use']}]);
 }finally{await room.close();}
});

test('Room: EQ081 reduces the authored direct Physical Bleeding tick at activation',async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Aldric'],actor:'Lyra',turnActions:{Lyra:3},
  heroes:{Aldric:{conditions:['Bleeding','Poisoned']}},equipped:{Aldric:{Armor:'EQ081'}}},true);
 const [host,owner]=room.pages;
 const view=page=>page.evaluate(()=>{
  const S=ascStatusRules33627;
  return {hp:heroCurrentHp('Aldric'),use:g.armorDefense1061?.rounds?.EQ081??null,bleeding:S.has(g,'Bleeding'),poisoned:S.has(g,'Poisoned')};
 });
 try{
  const before=await view(owner);
  expect(before).toMatchObject({use:null,bleeding:true,poisoned:true});
  await host.evaluate(()=>ascRoomTurn33618.end());
  await claim(room,'Aldric');
  const expected={hp:before.hp-1,use:3,bleeding:true,poisoned:true};
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(expected);
  const saved=await canonical(owner);
  expect(saved.hp).toBe(expected.hp);
  expect(saved.armorDefense1061?.rounds).toEqual({EQ081:3});
  await reload(room,1);
  expect(await view(owner)).toEqual(expected);
  await evidence(info,room,[{equipment:'EQ081',clauses:['the real Hero activation prevents its 1 Physical Bleeding damage',
   'Poisoned still deals its full 1 and both Conditions persist','rejoining preserves the spent Layered Padding and does not tick again']}]);
 }finally{await room.close();}
});

function soloBraceCounter(page){
 return page.getByRole('dialog',{name:'Brace counterattack',exact:true});
}
async function answerSoloBraceCounter(page,accept=true){
 const option=soloBraceCounter(page).getByRole('button',{name:accept?'Make basic Attack':'Decline Reaction',exact:true});
 await option.click();
}

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ016 Reckless Assault adds only Health cost to the printed Heroic Charge Attack`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],cards:{Aldric:['H001-020']},equipped:{Aldric:{Weapon:'EQ016'}},
  heroes:{Aldric:{hp:12,maxHp:14},Lyra:{hp:8,maxHp:8}},
  enemies:[{id:'E001',key:'1,0',patch:{hp:30,max:30,maxHp:30}}]},multi);
 const dialogs=[];
 try{
  const actor=room.pages[0];
  actor.removeAllListeners('dialog');
  actor.on('dialog',dialog=>{
   const message=dialog.message();
   dialogs.push(message);
   if(dialog.type()==='confirm'&&/Reckless Assault/.test(message))return dialog.accept();
   return dialog.dismiss();
  });
  const read=page=>page.evaluate(()=>({
   health:g.hp,allyHealth:g.lyra.hp,aldric:heroPos('Aldric'),lyra:heroPos('Lyra'),actions:heroActionCount('Aldric'),
   allyActions:heroActionCount('Lyra'),enemyHp:g.tiles['1,0'].enemies[0]?.hp,armor:effArmor(g.tiles['1,0'].enemies[0]),attack:heroAttackValueFor('Aldric'),
   used:g.heroDiscard.filter(card=>card.id==='H001-020').map(card=>card.uid),
  }));
  const before=await read(actor);
  const card=await actor.evaluate(()=>g.heroHand.find(c=>c.id==='H001-020'));
  expect(card).toMatchObject({cost:2,speed:'Action'});
  expect(before).toMatchObject({health:12,enemyHp:30,actions:3,used:[],aldric:{x:0,y:0},lyra:{x:0,y:0}});
  const unmodified=Math.max(1,before.attack+1-before.armor);
  const expected={health:11,allyHealth:before.allyHealth,aldric:{x:1,y:0},lyra:before.lyra,actions:before.actions-card.cost,
   allyActions:before.allyActions,enemyHp:before.enemyHp-unmodified-2,used:[card.uid]};
  await actor.locator('#hand').getByRole('button',{name:/^Heroic Charge/}).click();
  await selectHeroicCharge(actor,[]);
  await acceptCoordinatedAttack(actor);
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  expect(dialogs.filter(message=>message.includes('Reckless Assault'))).toHaveLength(1);
  let grantProof;
  if(multi){
   grantProof=await actor.evaluate(()=>({
    hits:enemyAudit1074.commands.flatMap(command=>command.message.data.enemyEvents1074||[])
     .filter(event=>event.attack?.grant?.cardId==='H001-020'),
    replies:enemyAudit1074.packets.filter(packet=>/^(COMBAT|TURN|HERO|RESOURCE)_COMMAND_REJECTED$/.test(packet.type)),
   }));
   expect(grantProof.replies).toEqual([]);
   expect(grantProof.hits).toHaveLength(1);
   expect(grantProof.hits[0]).toMatchObject({
    incoming:unmodified,afterDamage:unmodified+2,attack:{attackerId:'Aldric',recklessAssault1061:true,
     grant:{byHero:'Aldric',cardId:'H001-020',cardUid:card.uid}},
   });
   const saved=await canonical(actor),[spent]=Object.values(saved.enemyRules1074.grantAttackUses);
   expect(spent).toMatchObject({cost:2});
   expect(Object.keys(spent.attackers)).toEqual(['Aldric']);
   await reload(room,1);
   expect(await read(room.pages[1])).toMatchObject(expected);
  }else{
   const saved=await actor.evaluate(()=>buildSaveFile('Reckless Heroic Charge resolved'));
   await open(actor);
   await actor.evaluate(raw=>applyLoadedSave(raw),saved);
   expect(await read(actor)).toMatchObject(expected);
  }
  await info.attach('greataxe-heroic-charge-proof',{contentType:'application/json',
   body:JSON.stringify({multi,card,before,unmodified,expected,dialogs,grantProof})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ045 Hunter’s Eye modifies the actual Wolf Attack and excludes Goblin Beastmaster`,async({browser},info)=>{
 test.setTimeout(75000);
 const room=await setup(browser,{party:['Rowan','Aldric'],turnActions:{Rowan:3},cards:{Rowan:['H005-001']},
  equipped:{Rowan:{Weapon:'EQ045'}},enemies:[{id:'E020',key:'-1,0',patch:{hp:40,max:40}},{id:'E007',key:'1,0',patch:{hp:40,max:40}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({
  wolf:g.tiles['-1,0'].enemies[0]?.hp,beastmaster:g.tiles['1,0'].enemies[0]?.hp,
  discarded:runtimeHeroState('Rowan').discard.filter(card=>card.id==='H005-001').length,
 }));
 try{
  let next='Wolf';
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   if(dialog.type()!=='prompt')return dialog.dismiss();
   const line=dialog.message().split('\n').find(line=>line.includes(next));
   return dialog.accept(line?.match(/^\s*(\d+)[.)]/)?.[1]||'1');
  });
  await owner.evaluate(()=>{
   const rules=ascEnemyWorld1074,damage=rules.damageEnemy;
   enemyAudit1074.huntingBowHits=[];
   rules.damageEnemy=function(game,enemy,amount,attack){
    const result=damage.apply(this,arguments);
    if(attack?.attackerId==='Rowan')enemyAudit1074.huntingBowHits.push({id:rules.enemyId(enemy),attack:attack.isAttack,
     card:attack.equipmentCard1061||null,amount,damage:result.damage,eventId:attack.eventId});
    return result;
   };
  });
 const strike=async(index,id,button,cardChoice=false)=>{
   await expect(button).toBeEnabled();
   await button.evaluate(element=>element.click());
   if(cardChoice)await owner.getByRole('dialog',{name:/Hunter.s Shot: choose an Enemy/}).getByRole('button',{name:/^Wolf/}).click();
   await expect.poll(()=>owner.evaluate(()=>enemyAudit1074.huntingBowHits.length)).toBe(index+1);
   const hit=await owner.evaluate(i=>enemyAudit1074.huntingBowHits[i],index);
   expect(hit).toMatchObject({id,attack:true,damage:hit.amount+Number(id==='E020')});
   if(peer)await expect.poll(async()=>await owner.evaluate(eventId=>{
    const command=enemyAudit1074.commands.find(row=>row.message.data?.enemyEvents1074?.some(event=>event.attack?.eventId===eventId))?.message.data;
    return command&&enemyAudit1074.packets.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data?.id===command.id);
   },hit.eventId)).toBe(true);
   return hit;
  };
  const first=await strike(0,'E020',owner.locator('#attack'));
  const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Hunter.s Shot/}).first();
  const second=await strike(1,'E020',card,true);
  expect(second.card).toBe('H005-001');
  next='Goblin Beastmaster';
  const control=await strike(2,'E007',owner.locator('#attack'));
  const expected={wolf:40-first.damage-second.damage,beastmaster:40-control.damage,discarded:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  const hits=await owner.evaluate(()=>enemyAudit1074.huntingBowHits);
  expect(hits).toHaveLength(3);
  if(peer)expect((await canonical(owner)).tiles['-1,0'].enemies[0]?.hp).toBe(expected.wolf);
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await read(page)).toEqual(expected);
  await info.attach('hunters-eye-hit-deltas',{body:JSON.stringify(hits,null,2),contentType:'application/json'});
  await evidence(info,room,[{equipment:'EQ045',clauses:['paid Basic and Hunter’s Shot Attacks both add one Damage against Wolf',
   'Goblin Beastmaster receives no bonus, even when its name contains Beast','the shared result survives save or rejoin']}]);
 }finally{await room.close();}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ016 Reckless Assault works on Aldric’s Enemy-phase Brace counterattack`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Aldric'],actor:'Aldric',
  cards:{Aldric:['H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  equipped:{Aldric:{Weapon:'EQ016',Shield:null}},heroes:{Lyra:{key:'2,0',hp:8,maxHp:8},Aldric:{hp:12,maxHp:14}},
  enemies:[{id:'E001',patch:{attack:8,hp:25,max:25,maxHp:25}}]},multi);
 const dialogs=[];
 let roundCompletion;
 try{
  const host=room.pages[0],owner=room.pages[multi?1:0];
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    const message=dialog.message();
    if(page===owner)dialogs.push(message);
    if(!multi&&dialog.type()==='confirm'&&/Reckless Assault/.test(message))return dialog.accept();
    return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
   });
  }
  const read=page=>page.evaluate(()=>({
   health:g.hp,actions:g.actions,round:g.round,weapon:g.equipped.Aldric.Weapon,shield:g.equipped.Aldric.Shield,
   enemy:g.tiles['0,0'].enemies.find(e=>enemyId322(e)==='E001')?.hp,
   used:g.heroDiscard.filter(card=>card.id==='H001-010').map(card=>card.uid),
   log:g.adventureLog.slice(0,24),
  }));
  const before=await read(owner);
  const card=await owner.evaluate(()=>g.heroHand.find(card=>card.id==='H001-010'));
  expect(before).toMatchObject({health:12,actions:3,weapon:'EQ016',shield:null,enemy:25,used:[]});
  expect(card).toMatchObject({cost:2,speed:'Reaction'});
  const baseHit=await owner.evaluate(()=>Math.max(1,heroAttackValueFor('Aldric')-effArmor(g.tiles['0,0'].enemies[0])));
  const reaction=owner.locator('#reactionOverlay');
  roundCompletion=finishRound(room);
  roundCompletion.catch(()=>{});
  await expect(reaction.getByRole('button',{name:/Use Brace/})).toBeVisible();
  await reaction.getByRole('button',{name:/Use Brace/}).click();
  let ownerOffer,enemyDamage,afterCost;
  if(multi){
   await owner.waitForFunction(()=>enemyAudit1074.packets.some(packet=>
    packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H001-010.Counter'));
   ownerOffer=await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>
    packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H001-010.Counter').data);
   expect(ownerOffer).toMatchObject({hero:'Aldric',resolverRole:'Lyra',responderRole:'Aldric',fallback:false,braceStage:'counter'});
   expect(ownerOffer.options.map(option=>option.id)).toEqual(['counter','reckless-counter','decline']);
   const during=await read(host);
   enemyDamage=Number(ownerOffer.prompt.match(/dealt (\d+) damage/)[1]);
   expect(enemyDamage).toBeGreaterThan(2);
   expect(during).toMatchObject({health:before.health-enemyDamage,actions:before.actions-card.cost,used:[]});
   expect(await host.evaluate(uid=>g.heroHand.some(held=>held.uid===uid),card.uid)).toBe(true);
   await expect(host.locator('#reactionOverlay')).toBeHidden();
   await expect(reaction.getByRole('button',{name:'Make basic Attack',exact:true})).toBeVisible();
   await reaction.getByRole('button',{name:/Reckless Assault/}).click();
  }else{
   const counter=soloBraceCounter(owner);
   await expect(counter).toBeVisible();
   enemyDamage=Number((await counter.innerText()).match(/dealt (\d+) damage/)?.[1]);
   await answerSoloBraceCounter(owner);
  }
  await roundCompletion;
  if(!multi){
   expect(enemyDamage).toBeGreaterThan(2);
   expect(dialogs.filter(message=>message.includes('Reckless Assault'))).toHaveLength(1);
  }
  afterCost={round:before.round+1,health:before.health-enemyDamage-1,enemy:before.enemy-baseHit-2,used:[card.uid]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(afterCost);
  const played=await read(owner);
  expect(played.log.some(line=>line.includes('spends 2 saved Action'))).toBe(true);
  let settled;
  if(multi){
   settled=await host.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.recklessBrace1061).data.recklessBrace1061);
   expect(settled).toMatchObject({heroHpBefore:before.health-enemyDamage,heroHpAfter:afterCost.health,enemyHpAfter:afterCost.enemy});
   await reload(room,1);
   expect(await read(owner)).toMatchObject(afterCost);
  }else{
   const saved=await owner.evaluate(()=>buildSaveFile('Reckless Brace after Enemy phase'));
   await open(owner);
   await owner.evaluate(raw=>applyLoadedSave(raw),saved);
   expect(await read(owner)).toMatchObject(afterCost);
  }
  await info.attach('greataxe-brace-proof',{contentType:'application/json',
   body:JSON.stringify({multi,card,before,baseHit,enemyDamage,afterCost,ownerOffer,settled,dialogs})});
 }catch(error){
  const diagnostics=await Promise.all(room.pages.map(page=>page.evaluate(()=>({
   phase:g.phase,activeHero:g.activeHero,role:mpRole,overlay:document.querySelector('#reactionOverlay').outerHTML,
   choices:enemyAudit1074.packets.filter(packet=>packet.type.startsWith('ENEMY_CHOICE')),
   log:g.adventureLog.slice(0,24),
  })).catch(()=>null)));
  await info.attach('greataxe-brace-diagnostics',{contentType:'application/json',body:JSON.stringify({diagnostics,dialogs})});
  throw error;
 }finally{
  await roundCompletion?.catch(()=>{});
  await room.close();
 }
});

for(const [multi,first] of [[false,'Brace'],[true,'Brace'],[false,'Interpose'],[true,'Interpose'],[true,'Raise Shield']])
test(`Q010 ${multi?'Room':'Solo'} native Brace protects Aldric for one ranged Fortress Ballista Attack${first==='Brace'?'':` after ${first}`}`,async({browser},info)=>{
 const redirect=first==='Interpose',stack=first==='Raise Shield',priorId=redirect?'H001-009':stack?'H001-007':null;
 const room=await setup(browser,{quest:'Q010',party:multi||redirect?['Lyra','Aldric']:['Aldric'],actor:'Aldric',
  cards:{Aldric:priorId?[priorId,'H001-010']:['H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{key:'1,0',hp:12,maxHp:14},Lyra:{key:redirect?'1,0':'3,0',hp:12,maxHp:12}},tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate'}},
  questState:{activeEvent:'WE004',questStatus:{Q010:'Available'},genericQuest:{id:'Q010',flags:{q010Setup:true},
   counters:{ballistas:[8,8],gateHp:12,gateDefense:4,ballistaRepairPending:-1}}}},multi);
 const [worker,owner=worker]=room.pages,dialogs=[];
 let completion;
 try{
  const before=await owner.evaluate(priorId=>({round:g.round,hp:g.hp,lyra:g.lyra.hp,armor:heroArmorValue('Aldric'),actions:g.actions,
   uid:g.heroHand.find(card=>card.id==='H001-010')?.uid,priorUid:g.heroHand.find(card=>card.id===priorId)?.uid||null,
   structures:g.campaign.genericQuest.counters.ballistas}),priorId);
  expect(before).toMatchObject({hp:12,armor:3,actions:3,structures:[8,8]});
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.type()==='prompt'&&stack?dialog.accept('1'):dialog.dismiss()});
  await worker.evaluate(({uid,multi})=>{
   if(!multi)Math.random=()=>0.95;
   enemyAudit1074.ballistaBrace=[];
   const apply=window.damageHeroBy;
   window.damageHeroBy=function(hero,damage,label){
    if(label.startsWith('Q010 Ballista'))enemyAudit1074.ballistaBrace.push({hero,damage,label,
     held:g.heroHand.some(card=>card.uid===uid),discarded:g.heroDiscard.some(card=>card.uid===uid),hp:g.hp,actions:g.actions});
    return apply.apply(this,arguments);
   };
  },{uid:before.uid,multi});
  completion=finishRound(room);completion.catch(()=>{});
  const overlay=owner.locator('#reactionOverlay'),use=overlay.getByRole('button',{name:'Use Brace — 2 Actions',exact:true});
  if(priorId){
   const name=redirect?(multi?'Use Interpose — 1 Action':'Use Interpose'):'Use Raise Shield — 1 Action';
   const firstReaction=overlay.getByRole('button',{name,exact:true});
   await expect(firstReaction).toBeVisible();
   if(redirect)await expect(overlay.locator('#reactionText')).toContainText('Lyra');
   await firstReaction.click();
   await expect.poll(()=>worker.evaluate(()=>g.actions)).toBe(2);
  }
  await expect(use).toBeVisible();
  await expect(overlay.locator('#reactionText')).toContainText('Fortress Gate Ballista 1');
  if(multi)await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await use.click();
  await completion;
  const hits=await worker.evaluate(()=>enemyAudit1074.ballistaBrace);
  expect(hits).toHaveLength(2);
  const actions=priorId?0:1,firstArmor=redirect?7:stack?8:6;
  expect(hits[0]).toMatchObject({hero:'Aldric',held:true,discarded:false,hp:12,actions});
  expect(hits[1]).toMatchObject({hero:redirect?'Lyra':'Aldric',held:false,discarded:true,hp:12-hits[0].damage,actions});
  const secondArmor=redirect?await owner.evaluate(()=>heroArmorValue('Lyra')):3;
  for(const [index,armor] of [firstArmor,secondArmor].entries()){
   const die=Number(hits[index].label.match(new RegExp(`^Q010 Ballista ${index+1} \\(([1-6])\\+4 vs Armor ${armor}\\)$`))?.[1]);
   expect(die).toBeGreaterThan(0);
   expect(hits[index].damage).toBe(Math.max(1,die+4-armor));
  }
  if(!multi)expect(hits.map(hit=>hit.damage)).toEqual([10-firstArmor,10-secondArmor]);
  expect(dialogs.filter(message=>message.includes('Brace: the Attack dealt'))).toEqual([]);
  if(multi)expect(await owner.evaluate(()=>enemyAudit1074.packets.some(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&
   packet.data.ability==='H001-010.Counter'))).toBe(false);
  const read=page=>page.evaluate(({uid,priorUid})=>({hp:g.hp,lyra:g.lyra.hp,armor:heroArmorValue('Aldric'),round:g.round,actions:g.actions,
   held:g.heroHand.some(card=>card.uid===uid),discarded:g.heroDiscard.filter(card=>card.uid===uid).length,
   priorDiscarded:g.heroDiscard.filter(card=>card.uid===priorUid).length,structures:g.campaign.genericQuest.counters.ballistas}),before);
  const after=await read(owner);
  expect(after).toMatchObject({hp:before.hp-hits[0].damage-(redirect?0:hits[1].damage),
   lyra:before.lyra-(redirect?hits[1].damage:0),armor:3,round:before.round+1,
   actions:multi?0:3,held:false,discarded:1,priorDiscarded:priorId?1:0,structures:[8,8]});
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('q010-ballista-brace',{contentType:'application/json',body:JSON.stringify({before,hits,after,dialogs},null,2)});
 }finally{
  await completion?.catch(()=>{});
  await room.close();
 }
});

for(const [first,defense] of [['Aldric','Raise Shield'],['Vaelis','Brace']])
test(`Shared Reaction order native room lets both owners choose ${first} first`,async({browser},info)=>{
 const barrier='H004-007',card=defense==='Brace'?'H001-010':'H001-007',cost=defense==='Brace'?2:1;
 const room=await setup(browser,{party:['Aldric','Vaelis'],actor:'Aldric',turnActions:{Aldric:3,Vaelis:3},
  cards:{Aldric:[card],Vaelis:[barrier]},heroes:{Aldric:{hp:6,maxHp:12},Vaelis:{hp:7,maxHp:7}},
  enemies:[{id:'E001',patch:{attack:2,hp:22,max:22,maxHp:22}}]},true);
 const [aldric,vaelis]=room.pages;
 const read=page=>page.evaluate(({barrier,card,defense})=>{
  const caster=ascStatusRules33627.body(g,'Vaelis'),match=(cards,id)=>cards.filter(row=>row.id===id).map(row=>row.uid);
  return {hp:g.hp,round:g.round,armor:heroArmorValue('Aldric'),actions:g.actions,vaelisActions:caster.actions,
   hand:match(g.heroHand,card),discarded:match(g.heroDiscard,card),barrier:match(caster.hand,barrier),
   barrierDiscarded:match(caster.discard,barrier),damage:g.adventureLog.find(line=>line.includes(`${defense} included`))??null};
 },{barrier,card,defense});
 const order=page=>page.locator('#reactionOverlay').getByRole('group',{name:'Reaction order'});
 try{
  const before=await read(aldric);
  expect(before).toMatchObject({hp:6,armor:3,actions:3,vaelisActions:3,hand:[expect.any(String)],barrier:[expect.any(String)]});
  const completion=finishRound(room);completion.catch(()=>{});
  const vote=(page,choice)=>order(page).getByRole('button',{name:`${choice} first`,exact:true}).click();
  await expect(order(aldric)).toBeVisible();await expect(order(vaelis)).toBeVisible();
  if(first==='Aldric'){
   await Promise.all([vote(aldric,defense),vote(vaelis,'Arcane Barrier')]);
   for(const page of room.pages)await expect(page.locator('#reactionText')).toContainText('different orders');
   expect(await read(aldric)).toEqual(before);
  }
  const chosen=first==='Aldric'?defense:'Arcane Barrier';
  await Promise.all([vote(aldric,chosen),vote(vaelis,chosen)]);
  const buttonA=aldric.locator('#reactionOverlay').getByRole('button',{name:`Use ${defense} — ${cost} Action${cost===1?'':'s'}`,exact:true});
  const buttonV=vaelis.locator('#reactionOverlay').getByRole('button',{name:'Play Arcane Barrier (1 Action)',exact:true});
  const firstButton=first==='Aldric'?buttonA:buttonV,secondButton=first==='Aldric'?buttonV:buttonA;
  await expect(firstButton).toBeVisible();await expect(secondButton).toBeHidden();
  expect(await read(aldric)).toEqual(before);
  await firstButton.click();await expect(secondButton).toBeVisible();
  const interim=await read(aldric);
  expect(interim).toMatchObject({hp:before.hp,actions:3-(first==='Aldric'?cost:0),vaelisActions:first==='Vaelis'?2:3,
   hand:before.hand,discarded:[],barrier:first==='Vaelis'?[]:before.barrier,barrierDiscarded:first==='Vaelis'?before.barrier:[]});
  await secondButton.click();await completion;
  const after=await read(aldric);
  const hit=after.damage?.match(/^(?:Goblin Raider): (\d+) \+ Attack (\d+) − Aldric Armor (\d+) .* = (\d+) damage.$/);
  expect(hit).toBeTruthy();
  const [die,attack,armor,damage]=hit.slice(1).map(Number);
  expect(armor).toBe(before.armor+2+(defense==='Brace'?3:2));
  expect(damage).toBe(Math.max(1,die+attack-armor));
  expect(after).toMatchObject({round:before.round+1,hp:before.hp-damage,armor:before.armor,hand:[],discarded:before.hand,
   barrier:[],barrierDiscarded:before.barrier});
  await reload(room,1,{claimTurn:false});await expect.poll(()=>read(vaelis)).toEqual(after);
  await info.attach('shared-reaction-order',{contentType:'application/json',body:JSON.stringify({first,defense,before,interim,after},null,2)});
 }finally{await room.close()}
});

for(const [redirect,victim] of [[true,'Lyra'],[false,'Lyra'],[true,'Seraphine'],[true,'Mira']])
test(`H001-010 Room native Brace rechecks after ${redirect?'Interpose':'Raise Shield'}${victim==='Lyra'?'':` for ${victim}`}`,async({browser},info)=>{
 const priorId=redirect?'H001-009':'H001-007',enemyHP=40;
 const room=await setup(browser,{party:[victim,'Aldric'],actor:'Aldric',
  cards:{Aldric:[priorId,'H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:12},[victim]:{key:redirect?'0,0':'3,0',hp:8,maxHp:8}},
  equipped:redirect?{Aldric:{Weapon:'EQ054'}}:{},
  enemies:[{id:'E001',key:'0,0',patch:{attack:redirect?9:2,hp:enemyHP,max:enemyHP,maxHp:enemyHP}}]},true);
 const [worker,owner]=room.pages;
 const read=page=>page.evaluate(({priorId,victim})=>{
  const target=g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001'),ids=new Set([priorId,'H001-010']);
  const zone=cards=>Object.fromEntries(cards.filter(card=>ids.has(card.id)).map(card=>[card.id,card.uid]));
  return {round:g.round,hp:g.hp,allyHp:ascStatusRules33627.body(g,victim).hp,actions:g.actions,armor:heroArmorValue('Aldric'),
   enemy:{uid:target?.roomEnemyId3301,hp:target?.hp},held:zone(g.heroHand),discarded:zone(g.heroDiscard),
   unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Aldric')};
 },{priorId,victim});
 const waitOffer=(stage,ability)=>owner.waitForFunction(({stage,ability})=>enemyAudit1074.packets.find(packet=>
  packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability===ability&&packet.data.options.some(option=>option.id===stage))?.data,
 {stage,ability}).then(handle=>handle.jsonValue());
 try{
  const before=await read(owner),overlay=owner.locator('#reactionOverlay');
  expect(before).toMatchObject({hp:12,allyHp:8,armor:3,actions:3,enemy:{hp:enemyHP},unloaded:false});
  expect(before.discarded).toEqual({});
  const completion=finishRound(room);completion.catch(()=>{});
  const first=await (redirect?waitOffer('interpose','H001-009.Interpose'):waitOffer('raise-shield','H001-010.Brace'));
  expect(first).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:victim});
  if(redirect)expect(first.prompt).toContain(`targets ${victim}.`);
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await overlay.getByRole('button',{name:redirect?'Use Interpose — 1 Action':'Use Raise Shield — 1 Action',exact:true}).click();
  const second=overlay.getByRole('button',{name:'Use Brace — 2 Actions',exact:true});
  await expect(second).toBeVisible();
  const reserved=await read(worker);
  expect(reserved).toMatchObject({hp:12,allyHp:8,actions:2,enemy:before.enemy,
   held:redirect?{'H001-010':before.held['H001-010']}:before.held,
   discarded:redirect?{[priorId]:before.held[priorId]}:{}});
  if(redirect)expect(reserved.held).not.toHaveProperty(priorId);
  await second.click();
  let counter=null;
  if(redirect){
   counter=await waitOffer('counter','H001-010.Counter');
   expect(counter).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:victim});
   const hit=await read(worker);
   expect(12-hit.hp).toBeGreaterThan(2);
   expect(hit.hp).toBeGreaterThan(0);
   expect(hit).toMatchObject({allyHp:8,actions:0,held:{'H001-010':before.held['H001-010']},enemy:before.enemy,unloaded:false});
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await overlay.getByRole('button',{name:'Make basic Attack',exact:true}).click();
  }
  await completion;
  const after=await read(owner);
  expect(after).toMatchObject({round:before.round+1,allyHp:8,armor:3,actions:0,enemy:{uid:before.enemy.uid},
   discarded:before.held,unloaded:redirect});
  expect(after.held).toEqual({});
  if(redirect)expect(after.enemy.hp).toBeLessThan(before.enemy.hp);
  else{
   expect(after).toMatchObject({hp:11,enemy:before.enemy});
   expect(await owner.evaluate(()=>enemyAudit1074.packets.some(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&
     packet.data.ability==='H001-010.Counter'))).toBe(false);
  }
  await reload(room,1,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await info.attach('brace-defensive-recheck',{contentType:'application/json',body:JSON.stringify({before,first,reserved,counter,after},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ058 ${multi?'Room':'Solo'} native Brace resolves the paid defense and ready Ballista`,async({browser},info)=>{
 test.setTimeout(50000);
 const barrier={name:'Barrier',remaining:2},enemyId=multi?'E002':'E001',key=multi?'1,0':'0,0';
 const copy='EQ058:copy:native-brace-ballista';
 const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Aldric'],actor:'Aldric',
  cards:{Aldric:['H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:14},Lyra:{key:'3,0'}},tiles:{'0,0':{id:'L001'},'1,0':{id:'L001'}},
  equipped:{Aldric:{Weapon:'EQ058'}},equippedInstances:{Aldric:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',
   qty:1,instanceId:'native-brace-ballista',attachment:{id:'CR183'}}}},
  enemies:[{id:enemyId,key,patch:{attack:8,hp:40,max:40,maxHp:40,armor:18,conditions:['Guarded',barrier]}}]},multi);
 let roundCompletion;
 try{
  const resolver=room.pages[0],owner=room.pages[multi?1:0];
  const read=page=>page.evaluate(({key,enemyId})=>{
   const target=g.tiles[key].enemies.find(enemy=>enemyId322(enemy)===enemyId),status=ascStatusRules33627;
   const cardUids=zone=>zone.filter(card=>card.id==='H001-010').map(card=>card.uid);
   return {round:g.round,hp:g.hp,actions:heroActionCount('Aldric'),enemyHP:target?.hp,enemyArmor:target?.armor,
    guarded:status.has(target,'Guarded'),barrier:target?.conditions.find(condition=>status.name(condition)==='Barrier'),
    held:cardUids(g.heroHand),discard:cardUids(g.heroDiscard),copy:ascEnemyHeroAttack1074.arcaneBallistaCopy(g,'Aldric'),
    exhausted:g.arcaneBallistaExhausted1061??null};
  },{key,enemyId});
  const before=await read(owner),[uid]=before.held;
  expect(before).toMatchObject({hp:12,actions:3,enemyHP:40,enemyArmor:18,guarded:true,barrier,discard:[],copy,exhausted:null});
  await resolver.evaluate(({uid,multi})=>{
   if(!multi)Math.random=()=>0.01;
   enemyAudit1074.braceBallista=[];
   const world=ascEnemyWorld1074,original=world.damageEnemy;
   world.damageEnemy=function(game,enemy,incoming,frame){
    if(frame?.arcaneBallista1061?.cardUid!==uid)return original.apply(this,arguments);
    const worn=()=>({actions:ascStatusRules33627.body(game,'Aldric').actions,held:game.heroHand.some(card=>card.uid===uid),
     discarded:game.heroDiscard.some(card=>card.uid===uid),exhausted:ascEnemyHeroAttack1074.arcaneBallistaExhausted(game,'Aldric')});
    const before=worn(),result=original.apply(this,arguments);
    enemyAudit1074.braceBallista.push({incoming,before,after:worn(),damage:result.damage,frame,enemyId:enemyId322(enemy)});
    return result;
   };
  },{uid,multi});
  roundCompletion=finishRound(room);roundCompletion.catch(()=>{});
  const overlay=owner.locator('#reactionOverlay');
  await overlay.getByRole('button',{name:'Use Brace — 2 Actions',exact:true}).click();
  if(multi){
   const offered=await (await owner.waitForFunction(()=>enemyAudit1074.packets.find(packet=>
    packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H001-010.Counter')?.data)).jsonValue();
   expect(offered).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra'});
   expect(await read(resolver)).toMatchObject({actions:1,enemyHP:40,held:[uid],discard:[],exhausted:null});
   await expect(resolver.locator('#reactionOverlay')).toBeHidden();
   await overlay.getByRole('button',{name:'Make basic Attack',exact:true}).click();
  }else await answerSoloBraceCounter(owner);
  await roundCompletion;
  const after=await read(owner),shots=await resolver.evaluate(()=>enemyAudit1074.braceBallista),[shot]=shots;
  expect(before.hp-after.hp).toBeGreaterThan(2);
  expect(after.hp).toBeGreaterThan(0);
  expect(shots).toHaveLength(1);
  expect(shot).toMatchObject({enemyId,before:{actions:1,held:true,discarded:false,exhausted:false},
   after:{actions:1,held:true,discarded:false,exhausted:true},frame:{attackerId:'Aldric',isAttack:true,weaponAttack:true,
    ranged:multi,weaponId:'EQ058',damageType:'Force',arcaneBallista1061:{copy,cardUid:uid}}});
  expect(shot.damage).toBeGreaterThan(0);
  expect(shot.damage).toBe(shot.incoming);
  expect(after).toMatchObject({round:before.round+1,enemyHP:40-shot.damage,enemyArmor:18,barrier,copy,
   held:[],discard:[uid],actions:multi?0:3,exhausted:multi?{[copy]:true}:null});
  await reload(room,multi?1:0,{claimTurn:false});
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  if(multi){
   const saved=await canonical(owner);
   expect(saved.arcaneBallistaExhausted1061).toEqual({[copy]:true});
   await claim(room,'Lyra');
   expect((await read(owner)).exhausted).toEqual({[copy]:true});
   await resolver.evaluate(()=>ascRoomTurn33618.end());
   await claim(room,'Aldric');
   await expect.poll(()=>read(owner)).toMatchObject({actions:3,enemyHP:after.enemyHP,exhausted:null});
  }
  await info.attach('brace-ballista',{contentType:'application/json',body:JSON.stringify({before,after,shot},null,2)});
 }finally{
  await roundCompletion?.catch(()=>{});
  await room.close();
 }
});

for(const mode of ['two damage','declined three damage','authenticated accepted'])test(`H001-010 Brace pays and discards in order for ${mode}`,async({browser},info)=>{
 test.setTimeout(65000);
 const multi=mode==='authenticated accepted',decline=mode==='declined three damage';
 const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Aldric'],actor:'Aldric',
  cards:{Aldric:['H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:14},Lyra:{key:'2,0',hp:8,maxHp:8}},
  equipped:{Aldric:{Weapon:null,Shield:null}},enemies:[
   {id:'E001',patch:{attack:multi?8:decline?7:6,hp:15,max:15,maxHp:15}},
   {id:'E004',key:'3,0',patch:{conditions:['Stunned']}},
  ]},multi);
 const dialogs=[];
 let roundCompletion;
 try{
  const resolver=room.pages[0],owner=room.pages[multi?1:0];
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   dialogs.push(dialog.message());
   return dialog.dismiss();
  });
  if(!multi)await owner.evaluate(()=>{Math.random=()=>0;});
  const view=page=>page.evaluate(()=>({
   hp:g.hp,actions:g.actions,round:g.round,held:g.heroHand.filter(card=>card.id==='H001-010').map(card=>card.uid),
   discarded:g.heroDiscard.filter(card=>card.id==='H001-010').map(card=>card.uid),
   raider:g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E001')?.hp,
   archer:g.tiles['3,0'].enemies.find(enemy=>enemyId322(enemy)==='E004')?.hp,
   logs:g.adventureLog.slice(0,45),
  }));
  const before=await view(owner),[uid]=before.held;
  expect(before).toMatchObject({hp:12,actions:3,raider:15,discarded:[]});
  expect(await owner.evaluate(()=>g.heroHand.find(card=>card.id==='H001-010'))).toMatchObject({uid,cost:2,speed:'Reaction'});
  roundCompletion=finishRound(room);roundCompletion.catch(()=>{});
  const reaction=owner.locator('#reactionOverlay');
  await reaction.getByRole('button',{name:/Use Brace — 2 Actions/}).click();
  let offer;
  if(multi){
   await owner.waitForFunction(()=>enemyAudit1074.packets.some(packet=>
     packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H001-010.Counter'));
   offer=await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>
    packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='H001-010.Counter').data);
   expect(offer).toMatchObject({hero:'Aldric',responderRole:'Aldric',resolverRole:'Lyra'});
   await expect(resolver.locator('#reactionOverlay')).toBeHidden();
   expect(offer.options.map(option=>option.id)).toEqual(['counter','decline']);
   expect(await view(resolver)).toMatchObject({actions:1,held:[uid],discarded:[],raider:15});
   await reaction.getByRole('button',{name:'Make basic Attack'}).click();
  }else if(decline){
   await expect(soloBraceCounter(owner)).toContainText('The Attack dealt 3 damage');
   expect(await view(owner)).toMatchObject({actions:1,held:[uid],discarded:[],raider:15});
   await answerSoloBraceCounter(owner,false);
  }
  await roundCompletion;
  const after=await view(owner);
  const unbraced=after.logs.find(line=>line.includes('Goblin Raider →')&&line.includes('Pre-Reaction Damage'));
  const braced=after.logs.find(line=>line.includes('Goblin Raider:')&&line.includes('(Brace included)'));
  const parse=braced?.match(/(\d+) \+ Attack (\d+) − Aldric Armor (\d+) \(Brace included\) = (\d+) damage/);
  const match=unbraced?.match(/Effective Armor (\d+)/);
  expect(parse?.slice(1)).toHaveLength(4);
  expect(match?.slice(1)).toHaveLength(1);
  const [die,attack,armor,damage]=parse.slice(1).map(Number);
  expect(armor).toBe(Number(match[1])+3);
  expect(damage).toBe(Math.max(1,die+attack-armor));
  if(!multi){
   expect(damage).toBe(decline?3:2);
   await expect(soloBraceCounter(owner)).toHaveCount(0);
  }else expect(damage).toBeGreaterThan(2);
  const expected={hp:before.hp-damage,round:before.round+1,held:[],discarded:[uid],
   raider:before.raider-Number(multi),archer:before.archer};
  for(const page of room.pages)expect(await view(page)).toMatchObject(expected);
  expect(after.logs.findIndex(line=>line.includes('discards Brace after it resolves'))).toBeLessThan(after.logs.indexOf(braced));
  if(multi){
   expect(after.logs.some(line=>line.includes('Brace counterattack')&&line.includes('Goblin Raider'))).toBe(true);
   await reload(room,1);
   expect(await view(owner)).toMatchObject(expected);
  }
  await info.attach('brace-card-timing-proof',{contentType:'application/json',
   body:JSON.stringify({mode,uid,before,expected,damage,armor,unbraced,braced,offer,dialogs})});
 }finally{
  await roundCompletion?.catch(()=>{});
  await room.close();
 }
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ037 Quick Draw applies only to the first Round 1 Attack across save or rejoin`,async({browser},info)=>{
 const room=await setup(browser,{party:multi?['Lyra','Aldric']:['Lyra'],actor:'Lyra',round:1,
  equipped:{Lyra:{Weapon:'EQ037'}},tiles:{'0,0':{id:'IRON-DAGGER-TEST-FLOOR'}},
  enemies:[{id:'E001',patch:{hp:24,max:24,maxHp:24}}]},multi);
 try{
  const [owner]=room.pages;
  const read=page=>page.evaluate(()=>({round:g.round,hp:g.tiles['0,0'].enemies[0].hp,actions:heroActionCount('Lyra')}));
  const baseDamage=await owner.evaluate(()=>heroAttackValueFor('Lyra')-effArmor(g.tiles['0,0'].enemies[0]));
  expect(baseDamage).toBe(4);
  const strike=async()=>{
   const button=owner.locator('#attack');
   await expect(button).toBeEnabled();
   await button.evaluate(element=>element.click());
  };
  await strike();
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({round:1,hp:24-baseDamage-2,actions:2});
  await reload(room,0);
  await strike();
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({round:1,hp:24-baseDamage*2-2,actions:1});
  await evidence(info,room,[{equipment:'EQ037',clauses:['the first paid Round 1 Attack adds 2 Attack','the later paid Attack after save or rejoin uses ordinary damage']}]);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const ember of [false,true])test(ember?
 `LT147 ${multi?'Room':'Solo'} Rage Beyond Death adds Garruk’s Ember and unloads the exact Heavy Crossbow`:
 `${multi?'Room':'Solo'}: Garruk’s Rage Beyond Death fires and unloads the exact Heavy Crossbow`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Garruk'],actor:'Garruk',
  heroXp:{Garruk:11900},heroLevels:{Garruk:15},turnActions:{Garruk:2,Lyra:3},heroes:{Garruk:{hp:1},Lyra:{key:'3,0'}},
  equipped:{Garruk:{Weapon:'EQ054'}},emberOwner:ember?'Garruk':null,
  enemies:[{id:'E001',patch:{hp:40,max:40,armor:3,attack:20,move:0,range:0}}],
 },multi);
 const [worker,owner=worker]=room.pages;
 try{
  const before=await owner.evaluate(()=>({health:heroCurrentHp('Garruk'),level:heroLevel('Garruk'),
   copy:ascEnemyHeroAttack1074.reloadableCrossbow(g,'Garruk','EQ054').copy,
   value:ascEnemyHeroAttack1074.preview(g,'Garruk',{key:'0,0'},{primaryWeaponOnly:true,enemy:g.tiles['0,0'].enemies[0]}).attackValue}));
  expect(before).toMatchObject({health:1,level:15});
  if(multi)await finishRound(room);
  else await worker.evaluate(async()=>{g.phase='Enemy Phase';Math.random=()=>0;await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0])});
  const after=multi?await canonical(owner):await owner.evaluate(()=>serializableGameState().game);
  const proof={health:after.heroRuntimeStates.Garruk.hp,enemyHp:after.tiles['0,0'].enemies[0]?.hp,
   unloaded:after.explosiveCrossbow1061?.[before.copy]===true};
  const damage=before.value+4-1,mark=after.dragonfireEmber1061?.Garruk;
  expect(proof).toEqual({health:1,enemyHp:40-damage-Number(ember),unloaded:true});
  expect(after.garrukRageBeyondDeath1061).toMatchObject({before:1,health:1,attack:{armor:1,copy:before.copy,damage}});
  if(ember)expect(mark).toMatchObject({eventId:after.garrukRageBeyondDeath1061.lossId});
  else expect(mark).toBeUndefined();
  expect(after.garrukRageBeyondDeath1061.attack.dragonfire).toEqual(mark);
  await reload(room,multi?1:0);
  const persisted=multi?await canonical(owner):await owner.evaluate(()=>serializableGameState().game);
  expect(persisted.garrukRageBeyondDeath1061).toEqual(after.garrukRageBeyondDeath1061);
  expect(persisted.explosiveCrossbow1061[before.copy]).toBe(true);
  expect(persisted.dragonfireEmber1061?.Garruk).toEqual(mark);
  await info.attach('rage-heavy-crossbow',{contentType:'application/json',body:JSON.stringify({before,proof,saved:persisted.garrukRageBeyondDeath1061},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const ember of [false,true])test(ember?
 `LT147 ${multi?'Room':'Solo'} Rage Beyond Death applies the separate Ember damage to Garruk’s selected two-connection target`:
 `${multi?'Room: only Garruk’s owner chooses':'Solo: Garruk chooses'} the two-connection Rage Beyond Death shot`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Garruk'],actor:'Garruk',
  heroXp:{Garruk:11900},heroLevels:{Garruk:15},turnActions:{Garruk:2,Lyra:3},heroes:{Garruk:{hp:1},Lyra:{key:'3,0'}},
  equipped:{Garruk:{Weapon:'EQ054'}},emberOwner:ember?'Garruk':null,
  enemies:[{id:'E001',patch:{hp:40,max:40,armor:3,attack:20,move:0,range:0}},
   {id:'E018',key:'2,0',patch:{hp:40,max:40,armor:3,attack:0,move:0,range:0}}],
 },multi);
 const [worker,owner=worker]=room.pages;
 try{
  const phase=multi?finishRound(room):worker.evaluate(async()=>{
   g.phase='Enemy Phase';Math.random=()=>0;await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
  });
  const rage=multi?owner.getByRole('dialog',{name:/Garruk/}).filter({hasText:'Rage Beyond Death'}):
   owner.getByRole('dialog',{name:'Rage Beyond Death',exact:true});
  const targetButton=rage.getByRole('button',{name:/^Goblin Chieftain's Bodyguard/});
  await expect(targetButton).toBeVisible();
  if(multi)await expect(worker.getByRole('dialog',{name:/Garruk/})).toHaveCount(0);
  await targetButton.click();
  await phase;
  const committed=multi?await canonical(owner):await owner.evaluate(()=>serializableGameState().game);
  const source=committed.tiles['0,0'].enemies[0],target=committed.tiles['2,0'].enemies[0];
  const sourceId=source.roomEnemyId3301||source.enemyUid1074,targetId=target.roomEnemyId3301||target.enemyUid1074;
  expect(source.hp).toBe(39);
  expect(target.hp).toBe(28-Number(ember));
  expect(committed.garrukRageBeyondDeath1061.attack).toMatchObject({enemyId:targetId,armor:1,damage:12});
  if(ember)expect(committed.dragonfireEmber1061?.Garruk).toMatchObject({eventId:committed.garrukRageBeyondDeath1061.lossId});
  expect(committed.garrukRageBeyondDeath1061.attack.dragonfire).toEqual(committed.dragonfireEmber1061?.Garruk);
  expect(committed.garrukRageBeyondDeath1061.sourceId).toBe(sourceId);
  expect(committed.explosiveCrossbow1061[committed.garrukRageBeyondDeath1061.attack.copy]).toBe(true);
  expect(committed.heroRuntimeStates.Garruk.hp).toBe(1);
  if(ember)await info.attach('rage-selected-target',{contentType:'application/json',body:JSON.stringify({
   source:{id:sourceId,health:source.hp},target:{id:targetId,health:target.hp},receipt:committed.garrukRageBeyondDeath1061},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 Hold the Line redirects one actual Enemy Attack and spends one saved Action`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Aldric'],turnActions:{Lyra:2,Aldric:1},
  heroes:{Lyra:{hp:8,maxHp:8},Aldric:{hp:40,maxHp:40}},
  equipped:{Aldric:{Weapon:'EQ005'}},
  enemies:[{id:'E001',patch:{attack:2,move:0,range:0}}]},multi);
 const [worker,owner=worker]=room.pages;
 try{
  for(const page of room.pages)await page.evaluate(()=>{Math.random=()=>0});
  const before=await owner.evaluate(()=>({Aldric:g.hp,Lyra:g.lyra.hp,actions:g.actions,armor:aldricArmor(),
   target:ascEnemyBehavior1074.chooseTarget(ascEnemyRuntime1074.context(g.tiles['0,0'].enemies[0])).id}));
  expect(before.target).toBe('Lyra');
  const end=multi?finishRound(room):worker.evaluate(async()=>{
   g.phase='Enemy Phase';await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
  });
  if(multi){
   const buy=owner.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true});
   await expect(buy).toBeVisible();
   await expect(worker.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true})).toHaveCount(0);
   await buy.click();
  }else{
   const choice=worker.getByRole('dialog',{name:'Hold the Line',exact:true});
   await expect(choice).toContainText('Goblin Raider’s Attack from Lyra Nightshade to Sir Aldric');
   await choice.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true}).click();
  }
  await worker.locator('#reactionOverlay').getByRole('button',{name:'Decline',exact:true}).click({timeout:12000});
  await end;
  const read=page=>page.evaluate(()=>({Aldric:g.hp,Lyra:g.lyra.hp,actions:g.actions,receipt:ascKnightsLongsword1061.uses(g),
   lines:g.adventureLog.filter(message=>message.includes('Hold the Line')||message.startsWith('ENEMY ATTACK —'))}));
  const after=await read(owner);
  expect(after.Lyra).toBe(before.Lyra);
  expect(after.Aldric).toBeLessThan(before.Aldric);
  expect(after.receipt).toEqual([expect.objectContaining({hero:'Aldric',victim:'Lyra',cost:1,beforeActions:before.actions})]);
  if(!multi)expect(after.actions).toBe(before.actions-1);
  expect(after.lines.join('\n')).toContain(`Effective Armor ${before.armor}`);
  await reload(room,multi?1:0);
  expect((await read(owner)).receipt).toEqual(after.receipt);
  await info.attach('eq005-hold-the-line',{contentType:'application/json',body:JSON.stringify({before,after},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 Feeding Pulse opens the wearer’s choice after a real paid Bloom Root action`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q048',party:['Lyra','Rowan'],turnActions:{Lyra:2,Rowan:1},
  heroes:{Lyra:{hp:8,maxHp:8},Rowan:{hp:12,maxHp:12}},equipped:{Rowan:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L161',name:'Hollow Bloom Core',revealed:true}},enemies:[{id:'E087'}],
  questState:{activeEvent:'WE016',questStatus:{Q048:'Available'},c34Quest:{id:'Q048',resolved:false,flags:{},
   objectives:{'L161#0':{loc:'L161',hp:2,max:2,kind:'Bloom Root',label:'Bloom Root'}}}}},multi);
 const [actor,owner=actor]=room.pages,prompts=[];
 const read=page=>page.evaluate(()=>({lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,
  lyraActions:g.lyra.actions,rowanActions:runtimeHeroState('Rowan').actions,root:g.campaign.c34Quest.objectives['L161#0'].hp,
  uses:ascKnightsLongsword1061.uses(g)}));
 try{
  if(!multi){
   actor.removeAllListeners('dialog');
   actor.on('dialog',dialog=>{
    if(!dialog.message().includes('Hold the Line'))return dialog.dismiss();
    prompts.push(dialog.message());return dialog.accept();
   });
  }
  const before=await read(actor);
  expect(before).toMatchObject({lyra:8,rowan:12,lyraActions:2,rowanActions:1,root:2,uses:[]});
  await actor.locator('#questObjectiveStatus button[data-q048-root="L161#0"]').click();
  if(multi){
   const button=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect effect · 1 Action',exact:true});
   await expect(button).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Feeding Pulse instead of Lyra');
   await expect(actor.getByRole('button',{name:'Redirect effect · 1 Action',exact:true})).toHaveCount(0);
   expect(await read(owner)).toMatchObject({root:1,lyra:8,rowan:12,rowanActions:1,uses:[]});
   await button.click();
  }else expect(prompts).toEqual([expect.stringContaining('Feeding Pulse instead of Lyra')]);
  const result={lyra:8,rowan:11,lyraActions:1,rowanActions:0,root:1,
   uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',directAbility:'E087.FeedingPulse',cost:1})]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(result);
  await reload(room,multi?1:0);
  expect(await read(owner)).toMatchObject(result);
  await info.attach('eq005-feeding-pulse',{contentType:'application/json',body:JSON.stringify({before,after:await read(owner)},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 Drowning Toll redirects its Enemy activation damage with the wearer’s approval`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Lyra','Rowan'],turnActions:{Lyra:2,Rowan:1},
  heroes:{Lyra:{hp:30,maxHp:30},Rowan:{hp:40,maxHp:40}},equipped:{Rowan:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},enemies:[{id:'E097',patch:{attack:0,move:0,range:0}}]},multi);
 const [worker,owner=worker]=room.pages;
 try{
  await worker.evaluate(()=>{
   const apply=ascEnemyWorld1074.applyPlan;
   ascEnemyWorld1074.applyPlan=function(game,source,plan){
    const toll=plan?.effects?.find(e=>e.ability==='E097.DrowningToll');
    if(!toll)return apply.apply(this,arguments);
    const hp=()=>Object.fromEntries(['Lyra','Rowan'].map(hero=>[hero,ascStatusRules33627.body(game,hero).hp]));
    const before=hp(),result=apply.apply(this,arguments);
    enemyAudit1074.drowningToll={before,after:hp(),target:toll.targetId,uses:ascKnightsLongsword1061.uses(game)};
    return result;
   };
  });
  const end=multi?finishRound(room):worker.evaluate(async()=>{
   g.phase='Enemy Phase';await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
  });
  if(multi){
   const button=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect effect · 1 Action',exact:true});
   await expect(button).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Drowning Toll instead of Lyra');
   await expect(worker.getByRole('button',{name:'Redirect effect · 1 Action',exact:true})).toHaveCount(0);
   await button.click();
  }else{
   const choice=worker.getByRole('dialog',{name:'Hold the Line',exact:true});
   await expect(choice).toContainText('Drowning Toll instead of Lyra');
   await choice.getByRole('button',{name:'Redirect effect · 1 Action',exact:true}).click();
  }
  await end;
  const measured=await worker.evaluate(()=>enemyAudit1074.drowningToll);
  expect(measured).toMatchObject({target:'Rowan',before:{Lyra:30,Rowan:40},after:{Lyra:30,Rowan:39},
   uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',directAbility:'E097.DrowningToll',cost:1,beforeActions:1})]});
  await reload(room,multi?1:0);
  expect(await owner.evaluate(()=>ascKnightsLongsword1061.uses(g))).toEqual(measured.uses);
  await info.attach('eq005-drowning-toll',{contentType:'application/json',body:JSON.stringify(measured,null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 redirects the single surviving Fortress Gate Ballista to its owner`,async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{quest:'Q010',party:['Lyra','Aldric'],turnActions:{Lyra:2,Aldric:2},
  heroes:{Lyra:{key:'2,0'},Aldric:{key:'2,0'}},equipped:{Aldric:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate',revealed:true}},
  questState:{genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[0,8],gateHp:12,ballistaRepairPending:-1}}}},multi);
 const [worker,wearer=worker]=room.pages;
 const read=page=>page.evaluate(()=>({health:[g.lyra.hp,g.hp],actions:[heroActionCount('Lyra'),heroActionCount('Aldric')],
  ballistas:g.campaign.genericQuest.counters.ballistas,uses:ascKnightsLongsword1061.uses(g),
  lines:g.adventureLog.filter(line=>line.startsWith('Q010 Ballista'))}));
 try{
  const before=await read(worker);
  expect(before).toMatchObject({ballistas:[0,8],actions:[2,2],uses:[]});
  await Promise.all([finishRound(room),(async()=>{
   const chooser=multi?wearer.locator('#reactionOverlay'):wearer.getByRole('dialog',{name:'Hold the Line',exact:true});
   const button=chooser.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true});
   await expect(button).toBeVisible();
   await expect(chooser).toContainText(multi?'Ballista 2’s Attack instead of Lyra':'Ballista 2’s Attack from Lyra');
   if(multi)await expect(worker.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true})).toHaveCount(0);
   expect(await read(worker)).toMatchObject({health:before.health,actions:[2,2],uses:[]});
   await button.click();
  })()]);
  const after=await read(wearer);
  expect(after.lines).toHaveLength(1);
  const damage=after.lines[0].match(/^Q010 Ballista 2 \((\d+)\+4 vs Armor (\d+)\).*?suffers (\d+) Damage/);
  expect(damage).toBeTruthy();
  expect(Number(damage[3])).toBe(Math.max(1,Number(damage[1])+4-Number(damage[2])));
  expect(after.health).toEqual([before.health[0],before.health[1]-Number(damage[3])]);
  expect(after.uses).toEqual([expect.objectContaining({hero:'Aldric',victim:'Lyra',ballista:2,cost:1,beforeActions:2,tile:'2,0'})]);
  await reload(room,multi?1:0);
  expect(await read(wearer)).toMatchObject({health:after.health,uses:after.uses});
  await info.attach('eq005-fortress-gate-ballista',{contentType:'application/json',body:JSON.stringify({before,after},null,2)});
 }finally{await room.close()}
});

async function observeDodgeRoll(page){
 await page.evaluate(()=>{
  const rule=ascDodgeRoll1061,play=rule.play;
  enemyAudit1074.dodgeRoll=[];
  rule.play=function(game,proof){
   const rowan=ascStatusRules33627.body(game,'Rowan'),before=rowan.actions;
   const applied=play.apply(this,arguments);
   if(applied)enemyAudit1074.dodgeRoll.push({before,after:rowan.actions,cardUid:proof.cardUid,
    guarded:ascStatusRules33627.has(rowan,'Guarded'),armor:heroArmorValue('Rowan')});
   return applied;
  };
 });
}

function rowanDodgeState(){
 const rules=ascStatusRules33627,body=rules.body(g,'Rowan');
 return {hp:body.hp,actions:body.actions,guarded:rules.has(body,'Guarded'),guardSource:body.statusDurations33628?.Guarded,
  temporary:ascDodgeRoll1061.active(body),hand:body.hand.filter(card=>card.id==='H005-018').map(card=>card.uid),
  discard:body.discard.filter(card=>card.id==='H005-018').map(card=>card.uid)};
}

test('H005-018 Solo Dodge Roll reacts for zero Actions and preserves existing Guarded without adding a second Armor',async({browser},info)=>{
 const room=await setup(browser,{party:['Rowan'],turnActions:{Rowan:3},cards:{Rowan:['H005-018']},
  keepStartingEquipment:'Rowan',heroes:{Rowan:{hp:9,maxHp:9,conditions:['Guarded']}},enemies:[{id:'E001'}]},false);
 const [page]=room.pages;
 try{
  await observeDodgeRoll(page);
  await page.evaluate(()=>ascStatusRules33627.recordApplication(runtimeHeroState('Rowan'),'Guarded',{
   round:g.round,duration:'Until removed.',sourceToken:'existing-rowan-guard',
  }));
  const before=await page.evaluate(rowanDodgeState);
  expect(before).toMatchObject({hp:9,actions:3,guarded:true,temporary:false,discard:[]});
  expect(before.hand).toHaveLength(1);
  const resolve=page.evaluate(async()=>{
   g.phase='Enemy Phase';
   const random=Math.random;Math.random=()=>0.5;
   try{await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);}
   finally{Math.random=random;}
  });
  const dodge=page.getByRole('dialog',{name:'Dodge Roll',exact:true});
  await expect(dodge).toContainText('Goblin Raider targets Rowan.');
  await dodge.getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true}).click();
  await resolve;
  const after=await page.evaluate(rowanDodgeState),observed=await page.evaluate(()=>enemyAudit1074.dodgeRoll);
  expect(observed).toEqual([{before:3,after:3,cardUid:before.hand[0],guarded:true,armor:3}]);
  expect(after).toMatchObject({hp:5,actions:3,guarded:true,guardSource:before.guardSource,temporary:false,hand:[],discard:before.hand});
  await info.attach('dodge-roll-solo',{contentType:'application/json',body:JSON.stringify({before,after,observed},null,2)});
 }finally{await room.close()}
});

test('H005-018 Room Fortress Gate Ballista sends the zero-Action Dodge Roll to Rowan and saves its expiry across rejoin',async({browser},info)=>{
 test.setTimeout(65000);
 const room=await setup(browser,{quest:'Q010',party:['Aldric','Rowan'],turnActions:{Aldric:3,Rowan:3},cards:{Rowan:['H005-018']},
  keepStartingEquipment:'Rowan',heroes:{Aldric:{key:'2,0'},Rowan:{key:'0,0',hp:9,maxHp:9}},
  tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate',revealed:true}},
  questState:{genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[0,8],gateHp:12,ballistaRepairPending:-1}}}},true);
 const [worker,owner]=room.pages;
 try{
  await observeDodgeRoll(worker);
  const before=await owner.evaluate(rowanDodgeState);
  expect(before).toMatchObject({hp:9,actions:3,guarded:false,temporary:false,discard:[]});
  expect(before.hand).toHaveLength(1);
  await Promise.all([finishRound(room),(async()=>{
   const choose=page=>page.getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true});
   await expect(choose(owner)).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Fortress Gate Ballista 2 targets Rowan');
   await expect(choose(worker)).toHaveCount(0);
   expect(await owner.evaluate(rowanDodgeState)).toMatchObject({hp:9,actions:3,guarded:false,hand:before.hand});
   await choose(owner).click();
  })()]);
  const recorded=await worker.evaluate(()=>g.adventureLog.find(line=>line.startsWith('Q010 Ballista 2')));
  const damage=recorded?.match(/^Q010 Ballista 2 \((\d+)\+4 vs Armor (\d+)\).*?suffers (\d+) Damage/);
  expect(damage).toBeTruthy();
  expect(Number(damage[2])).toBe(3);
  expect(Number(damage[3])).toBe(Math.max(1,Number(damage[1])+4-3));
  const after={hp:9-Number(damage[3]),guarded:false,temporary:false,hand:[],discard:before.hand};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(rowanDodgeState)).toMatchObject(after);
  const observed=await worker.evaluate(()=>enemyAudit1074.dodgeRoll);
  expect(observed).toEqual([{before:3,after:3,cardUid:before.hand[0],guarded:true,armor:3}]);
  const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  expect(disk.heroRuntimeStates.Rowan).toMatchObject({hp:after.hp,conditions:[]});
  expect(disk.dodgeRollProof1061).toBeUndefined();
  await reload(room,1);
  expect(await owner.evaluate(rowanDodgeState)).toMatchObject(after);
  await info.attach('dodge-roll-ballista',{contentType:'application/json',body:JSON.stringify({before,after,observed,recorded},null,2)});
 }finally{await room.close()}
});

for(const ballistas of [false,true])test(`H005-018 native hosted ${ballistas?'Q010 Ballista':'Goblin Raider'} retargets the second hit after Aldric falls`,async({browser},info)=>{
 test.setTimeout(65000);
 const route=ballistas?{quest:'Q010',tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate',revealed:true}},
  questState:{genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[8,8],gateHp:12,ballistaRepairPending:-1}}}}:
  {quest:'Q003',enemies:[{id:'E001',patch:{name:'First Goblin Raider'}},{id:'E001',patch:{name:'Second Goblin Raider'}}]};
 const room=await setup(browser,{...route,party:['Aldric','Rowan'],turnActions:{Aldric:3,Rowan:3},cards:{Rowan:['H005-018']},
  keepStartingEquipment:'Rowan',heroes:{Aldric:{hp:1,maxHp:12},Rowan:{hp:9,maxHp:9}}},true);
 const [worker,owner]=room.pages;
 let advance;
 try{
  await observeDodgeRoll(worker);
  const before=await owner.evaluate(rowanDodgeState),[uid]=before.hand;
  expect(before).toMatchObject({hp:9,actions:3,guarded:false,temporary:false,discard:[]});
  expect(uid).toEqual(expect.any(String));
  advance=finishRound(room);advance.catch(()=>{});
  if(!ballistas){
   const defense=worker.locator('#reactionOverlay:visible');
   await expect(defense.locator('#reactionText')).toContainText('First Goblin Raider is attacking Aldric.');
   await expect(defense.locator('#useReaction')).toBeDisabled();
   expect(await worker.evaluate(()=>heroCurrentHp('Aldric'))).toBe(1);
   await defense.locator('#declineReaction').click();
  }
  const choose=page=>page.locator('#reactionOverlay').getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true});
  await expect(choose(owner)).toBeVisible();
  await expect(owner.locator('#reactionText')).toContainText(ballistas?'Fortress Gate Ballista 2 targets Rowan':'Second Goblin Raider targets Rowan');
  await expect(choose(worker)).toHaveCount(0);
  expect(await owner.evaluate(()=>heroCurrentHp('Aldric'))).toBe(1);
  expect(await worker.evaluate(()=>heroCurrentHp('Aldric'))).toBe(0);
  expect(await owner.evaluate(rowanDodgeState)).toMatchObject({hp:9,guarded:false,hand:[uid]});
  await choose(owner).click();
  await advance;
  const log=await worker.evaluate(()=>[...g.adventureLog].reverse());
  const first=log.findIndex(line=>ballistas?line.startsWith('Q010 Ballista 1')&&line.includes('Aldric'):
   line.includes('ENEMY ATTACK — First Goblin Raider → Sir Aldric'));
  const second=log.findIndex(line=>ballistas?line.startsWith('Q010 Ballista 2')&&line.includes('Rowan'):
   line.includes('ENEMY ATTACK — Second Goblin Raider → Rowan'));
  expect(first).toBeGreaterThanOrEqual(0);
  expect(second).toBeGreaterThan(first);
  const observed=await worker.evaluate(()=>enemyAudit1074.dodgeRoll);
  expect(observed).toHaveLength(1);
  expect(observed[0]).toMatchObject({after:observed[0].before,cardUid:uid,guarded:true,armor:3});
  const after=await owner.evaluate(rowanDodgeState);
  expect(after.hp).toBeLessThan(before.hp);
  expect(after).toMatchObject({guarded:false,temporary:false,hand:[],discard:[uid]});
  const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  expect(disk.hp).toBe(0);
  expect(disk.heroRuntimeStates.Rowan).toMatchObject({hp:after.hp,conditions:[]});
  expect(disk.dodgeRollProof1061).toBeUndefined();
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>owner.evaluate(rowanDodgeState)).toMatchObject({hp:after.hp,guarded:false,temporary:false,discard:[uid]});
  await info.attach('rowan-dodge-roll-ordered-retarget',{contentType:'application/json',
   body:JSON.stringify({before,after,observed,first:log[first],second:log[second]},null,2)});
 }finally{
  await advance?.catch(()=>{});
  await room.close();
 }
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 Resonant Toll redirects damage only after the affected Hero chooses it`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Lyra','Rowan'],turnActions:{Lyra:2,Rowan:1},
  heroes:{Lyra:{hp:30,maxHp:30},Rowan:{hp:40,maxHp:40}},equipped:{Rowan:{Weapon:'EQ005'}},cards:{Lyra:['Evasive Maneuver']},
  tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},enemies:[{id:'E096',patch:{attack:0,move:0,range:0}}],
  questState:{c56Quest:{id:'Q051',resolved:false,flags:{revealed:{L176:true},optional:{}},counters:{},
   objectives:{'L176#0':{loc:'L176',kind:'Bell Lock',hp:1,max:2}}}}},multi);
 const [worker,owner=worker]=room.pages;
 try{
  await worker.evaluate(()=>{
   const apply=ascEnemyWorld1074.apply;
   ascEnemyWorld1074.apply=function(game,effect){
    if(effect?.ability!=='E096.ResonantToll'||effect.type!=='damage')return apply.apply(this,arguments);
    const hp=()=>Object.fromEntries(['Lyra','Rowan'].map(hero=>[hero,ascStatusRules33627.body(game,hero).hp]));
    const before=hp(),result=apply.apply(this,arguments);
    enemyAudit1074.resonantToll={before,after:hp(),target:effect.targetId,uses:ascKnightsLongsword1061.uses(game)};
    return result;
   };
  });
  const end=multi?finishRound(room):worker.evaluate(async()=>{
   g.phase='Enemy Phase';await ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0]);
  });
  await worker.getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
  if(multi){
   const button=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect effect · 1 Action',exact:true});
   await expect(button).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Resonant Toll instead of Lyra');
   await expect(worker.getByRole('button',{name:'Redirect effect · 1 Action',exact:true})).toHaveCount(0);
   await button.click();
  }else{
   const choice=worker.getByRole('dialog',{name:'Hold the Line',exact:true});
   await expect(choice).toContainText('Resonant Toll instead of Lyra');
   await choice.getByRole('button',{name:'Redirect effect · 1 Action',exact:true}).click();
  }
  await end;
  const measured=await worker.evaluate(()=>enemyAudit1074.resonantToll);
  expect(measured).toMatchObject({target:'Rowan',before:{Lyra:30,Rowan:40},after:{Lyra:30,Rowan:39},
   uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',directAbility:'E096.ResonantToll',cost:1,beforeActions:1})]});
  await reload(room,multi?1:0);
  expect(await owner.evaluate(()=>ascKnightsLongsword1061.uses(g))).toEqual(measured.uses);
  await info.attach('eq005-resonant-toll',{contentType:'application/json',body:JSON.stringify(measured,null,2)});
 }finally{await room.close()}
});

test('Solo: Aldric’s Brace waits for the actual Spiderling Attack before countering',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric'],cards:{Aldric:['H001-010']},
  deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:14,conditions:['Vulnerable','Cracked Armor']}},
  enemies:[{id:'E023',key:'2,0',patch:{attack:0,move:0,range:0}}],savedBrood:'2,0'});
 const [page]=room.pages;
 let completion;
 try{
  const before=await page.evaluate(()=>({round:g.round,health:g.hp,armor:heroArmorValue('Aldric'),actions:g.actions,
   uid:g.heroHand.find(card=>card.id==='H001-010')?.uid,
   spider:g.tiles['1,0'].enemies.map(enemy=>({name:enemy.name,id:enemy.enemyUid1074,hp:enemy.hp,typed:ascEnemyRuntime1074.handles(enemy)}))}));
  expect(before).toMatchObject({health:12,armor:1,actions:3,spider:[{name:'Spiderling',typed:false,hp:2}]});
  const [attacker]=before.spider;
  await page.evaluate(()=>{Math.random=()=>0.95;});
  completion=finishRound(room);completion.catch(()=>{});
  const reaction=page.locator('#reactionOverlay');
  await expect(reaction.locator('#reactionText')).toContainText('Spiderling is attacking Aldric');
  await reaction.getByRole('button',{name:'Use Brace — 2 Actions',exact:true}).click();
  const counterChoice=soloBraceCounter(page);
  await expect(counterChoice).toContainText('The Attack dealt 3 damage.');
  await expect(counterChoice).toContainText('against Spiderling');
  const counter=await page.evaluate(({uid,spiderId})=>({hp:g.hp,actions:g.actions,
   held:g.heroHand.some(card=>card.uid===uid),discarded:g.heroDiscard.some(card=>card.uid===uid),
   attacker:g.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074===spiderId)?.hp}),{uid:before.uid,spiderId:attacker.id});
  await answerSoloBraceCounter(page);
  await completion;
  const read=()=>page.evaluate(({uid,spiderId})=>({round:g.round,health:g.hp,
   held:g.heroHand.some(card=>card.uid===uid),discardCount:g.heroDiscard.filter(card=>card.uid===uid).length,
   attacker:g.tiles['0,0'].enemies.find(enemy=>enemy.enemyUid1074===spiderId)?.hp??0}),{uid:before.uid,spiderId:attacker.id});
  const after=await read();
  expect(counter).toEqual({hp:9,actions:1,held:true,discarded:false,attacker:2});
  expect(after).toMatchObject({round:before.round+1,health:9,held:false,discardCount:1});
  expect(after.attacker).toBeLessThan(attacker.hp);
  await reload(room,0);
  expect(await read()).toEqual(after);
  await info.attach('spiderling-brace-local',{contentType:'application/json',body:JSON.stringify({before,after,counter},null,2)});
 }finally{
  await completion?.catch(()=>{});
  await room.close();
 }
});

test('H002-011 hosted Acrobatic Escape reduces the actual legacy Spiderling hit and survives Lyra’s rejoin',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Lyra',turnActions:{Aldric:3,Lyra:3},
  cards:{Lyra:['H002-011']},heroes:{Aldric:{key:'-2,0'},Lyra:{hp:8,maxHp:8}},
  enemies:[{id:'E023',key:'2,0',patch:{attack:0,move:0,range:0}}],savedBrood:'2,0'},true);
 const [worker,owner]=room.pages,native=[];
 let completion;
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
  }
  const before=await owner.evaluate(()=>({round:g.round,hp:g.lyra.hp,actions:g.lyra.actions,
   uid:g.lyraHand.find(card=>card.id==='H002-011').uid,
   spider:g.tiles['1,0'].enemies.map(enemy=>({name:enemy.name,id:enemy.roomEnemyId3301,typed:ascEnemyRuntime1074.handles(enemy)}))}));
  expect(before).toMatchObject({hp:8,actions:3,spider:[{name:'Spiderling',typed:false}]});
  const sourceUid=before.spider[0].id;
  const read=page=>page.evaluate(({uid,sourceUid})=>({round:g.round,hp:g.lyra.hp,position:[g.lyra.x,g.lyra.y],stealth:lyraStealth(),
   held:g.lyraHand.some(card=>card.uid===uid),spent:g.lyraDiscard.filter(card=>card.uid===uid).length,
   source:g.tiles['0,0'].enemies.some(enemy=>enemy.roomEnemyId3301===sourceUid)}),{uid:before.uid,sourceUid});
  await worker.evaluate(()=>{
   enemyAudit1074.legacyEscape=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(value){
    const message=JSON.parse(value);
    if(message.type==='ENEMY_CHOICE_REQUEST1074'&&['escape','settle-escape'].includes(message.data?.lyraStage)){
     enemyAudit1074.legacyEscape.push(message.data);
    }
    return send.apply(this,arguments);
   };
  });
  completion=finishRound(room);completion.catch(()=>{});
  const dialog=owner.getByRole('dialog',{name:'Acrobatic Escape',exact:true});
  await expect(dialog).toContainText(/Spiderling dealt [1-7] damage to Lyra/);
  await expect(worker.getByRole('dialog',{name:'Acrobatic Escape',exact:true})).toHaveCount(0);
  await expect(dialog.getByRole('button',{name:/^Move to/})).toHaveCount(0);
  const loss=Number((await dialog.innerText()).match(/Spiderling dealt (\d+) damage to Lyra/)[1]);
  await dialog.getByRole('button',{name:'Gain Stealth (1 Action)',exact:true}).click();
  await completion;
  const stages=await worker.evaluate(()=>enemyAudit1074.legacyEscape);
  expect(stages.map(message=>message.lyraStage)).toEqual(['escape','settle-escape']);
  expect(stages[0]).toMatchObject({sourceUid,cardUid:before.uid,
   escapeProof:{legacySpiderling:true,from:'0,0',enemyKey:'0,0',route:['1,0','0,0'],actions:3,
    hit:{before:before.hp,after:before.hp-loss}}});
  expect(stages[0].escapeProof.hitId).toMatch(/:legacy\/1$/);
  expect(stages[1]).toMatchObject({sourceUid,cardUid:before.uid,escapeResult:{beforeActions:3,afterActions:2,
   to:null,reduced:1,beforeHealth:before.hp,afterHealth:before.hp-loss+1}});
  const expected={round:before.round+1,hp:before.hp-loss+1,position:[0,0],stealth:true,held:false,spent:1,source:true};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
  expect(disk.lyra).toMatchObject({hp:expected.hp,x:0,y:0,stealth:true});
  expect(disk.lyraDiscard.filter(card=>card.uid===before.uid)).toHaveLength(1);
  expect(disk.lyraHand.some(card=>card.uid===before.uid)).toBe(false);
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(expected);
  expect(native).toEqual([]);
  await info.attach('spiderling-acrobatic-escape',{contentType:'application/json',body:JSON.stringify({before,stages,expected})});
 }finally{
  await completion?.catch(()=>{});
  await room.close();
 }
});

test('Room: Aldric owns Brace against the legacy Spiderling and rejoins the saved result',async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Aldric'],actor:'Aldric',cards:{Aldric:['H001-010']},
  deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:14},Lyra:{key:'-2,0'}},
  enemies:[{id:'E023',key:'2,0',patch:{attack:0,move:0,range:0}}],savedBrood:'2,0',broodAttack:{'1,0':8}},true);
 const [worker,owner]=room.pages;
 let completion;
 try{
  const before=await owner.evaluate(()=>({round:g.round,health:g.hp,armor:heroArmorValue('Aldric'),actions:g.actions,
   uid:g.heroHand.find(card=>card.id==='H001-010')?.uid,
   spider:g.tiles['1,0'].enemies.map(enemy=>({name:enemy.name,id:enemy.roomEnemyId3301,hp:enemy.hp,typed:ascEnemyRuntime1074.handles(enemy)}))}));
  expect(before).toMatchObject({health:12,armor:3,actions:3,spider:[{name:'Spiderling',typed:false,hp:2}]});
  const [attacker]=before.spider;
  const read=page=>page.evaluate(({uid,id})=>({round:g.round,health:g.hp,actions:g.actions,
   held:g.heroHand.some(card=>card.uid===uid),discardCount:g.heroDiscard.filter(card=>card.uid===uid).length,
   attacker:g.tiles['0,0'].enemies.find(enemy=>enemy.roomEnemyId3301===id)?.hp??0}),{uid:before.uid,id:attacker.id});
  await worker.evaluate(()=>{
   enemyAudit1074.spiderPackets=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(value){
    const message=JSON.parse(value);
    if(message.type==='ENEMY_CHOICE_REQUEST1074'&&message.data?.braceStage)enemyAudit1074.spiderPackets.push(message.data);
    return send.apply(this,arguments);
   };
  });
  completion=finishRound(room);completion.catch(()=>{});
  const overlay=owner.locator('#reactionOverlay');
  const play=overlay.getByRole('button',{name:'Use Brace — 2 Actions',exact:true});
  await expect(play).toBeVisible();
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  await play.click();
  const counter=overlay.getByRole('button',{name:'Make basic Attack',exact:true});
  await expect(counter).toBeVisible();
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  const overlaid=await read(worker);
  expect(overlaid).toMatchObject({round:before.round,actions:1,held:true,discardCount:0,attacker:2});
  expect(before.health-overlaid.health).toBeGreaterThan(2);
  expect(overlaid.health).toBeGreaterThan(0);
  await counter.click();
  await completion;
  const after=await read(owner),sent=await worker.evaluate(()=>enemyAudit1074.spiderPackets);
  expect(after).toMatchObject({round:before.round+1,health:overlaid.health,actions:0,held:false,discardCount:1});
  expect(after.attacker).toBeLessThan(attacker.hp);
  expect(sent.map(packet=>packet.braceStage)).toEqual(['play','counter','settle']);
  expect(sent[0]).toMatchObject({sourceUid:attacker.id,cardUid:before.uid,legacyBrace1061:{heroKey:'0,0',enemyKey:'0,0',route:['1,0','0,0']}});
  expect(sent[2]).toMatchObject({sourceUid:attacker.id,cardUid:before.uid,strike:{enemyId:attacker.id,enemyHpBefore:2,enemyHpAfter:after.attacker}});
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('spiderling-brace-hosted',{contentType:'application/json',body:JSON.stringify({before,overlaid,after,sent},null,2)});
 }finally{
  await completion?.catch(()=>{});
  await room.close();
 }
});

test('SD043 native paid Search protects Rowan from the actual legacy Spiderling Attack',async({browser},info)=>{
 const uid='prepared-spiderling-physical-search-copy';
 const room=await setup(browser,{quest:'Q003',party:['Aldric','Rowan'],actor:'Rowan',turnActions:{Aldric:3,Rowan:3},
  searchLocation:'L005',searchCard:'SD043',searchCardUid:uid,
  heroes:{Aldric:{key:'-2,0'},Rowan:{hp:25,maxHp:25}},
  enemies:[{id:'E023',key:'2,0',patch:{attack:0,move:0,range:0}}],savedBrood:'2,0'},true);
 const [worker,owner]=room.pages;
 const read=(game=g)=>{
  const unit=game.heroRuntimeStates.Rowan,site=game.tiles['0,0'];
  return {round:game.round,hp:unit.hp,actions:unit.actions,count:site.searchCount,
   receipt:ascStatusRules33627.preparedPositionReceipt(game,'0,0'),
   stock:game.searchDeck.map(card=>card.uid),discard:(game.partySearchDiscard1058||[]).map(card=>card.uid)};
 };
 try{
  const before=await owner.evaluate(read),armor=await owner.evaluate(()=>heroArmorValue('Rowan'));
  expect(before).toMatchObject({hp:25,actions:3,count:0,receipt:null,stock:[uid],discard:[]});
  expect(armor).toBe(1);
  await owner.locator('#search').click();
  await owner.waitForFunction(uid=>pSearch?.card?.uid===uid,uid);
  expect(await owner.evaluate(read)).toMatchObject({actions:2,count:0,receipt:null});
  await owner.locator('#resolveSearch').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(read)).toMatchObject({
   hp:25,actions:2,count:1,receipt:{round:before.round,used:[]},discard:[uid],
  });
  await finishRound(room);
  const logs=await worker.evaluate(()=>g.adventureLog.filter(line=>line.startsWith('Spiderling: ')&&line.includes('damage to Rowan')));
  expect(logs).toHaveLength(1);
  const hit=logs[0].match(/Spiderling: (\d+) \+ Attack (\d+) − Rowan Greenward Armor (\d+) = (\d+) damage to Rowan Greenward/);
  expect(hit).toBeTruthy();
  const [die,attack,defense,damage]=hit.slice(1).map(Number);
  expect(attack).toBe(1);
  expect(defense).toBe(armor+1);
  expect(damage).toBe(Math.max(1,die+attack-defense));
  const expected={hp:25-damage,round:before.round+1,count:1,receipt:null,discard:[uid]};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(read)).toMatchObject(expected);
  expect(await owner.evaluate(read,await canonical(owner))).toMatchObject(expected);
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>owner.evaluate(read)).toMatchObject(expected);
  await info.attach('prepared-position-legacy-spiderling',{contentType:'application/json',
   body:JSON.stringify({before,expected,attack:logs[0]},null,2)});
 }finally{await room.close();}
});

test('H005-018 hosted native Dodge Roll guards the actual legacy Spiderling Attack on Rowan',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Rowan'],turnActions:{Aldric:3,Rowan:3},cards:{Rowan:['H005-018']},
  deckCards:{Rowan:['H005-001','H005-002','H005-003','H005-004','H005-005']},keepStartingEquipment:'Rowan',
  heroes:{Aldric:{key:'-2,0'},Rowan:{hp:25,maxHp:25}},
  enemies:[{id:'E023',key:'2,0',patch:{attack:0,move:0,range:0}}],savedBrood:'2,0',broodAttack:{'1,0':8}},true);
 const [worker,owner]=room.pages;
 const view=page=>page.evaluate(()=>{
  const unit=ascStatusRules33627.body(g,'Rowan');
  const copies=zone=>zone.filter(card=>card.id==='H005-018').map(card=>card.uid);
  return {hp:unit.hp,armor:heroArmorValue('Rowan'),actions:heroActionCount('Rowan'),guarded:ascStatusRules33627.has(unit,'Guarded'),
   temporary:ascDodgeRoll1061.active(unit),held:copies(unit.hand),discard:copies(unit.discard),
   source:g.tiles['1,0'].enemies.find(enemy=>enemy.enemyId==='E023_SPIDERLING')?.roomEnemyId3301??null};
 });
 let advance;
 try{
  const before=await view(owner),[uid]=before.held;
  expect(before).toMatchObject({hp:25,guarded:false,temporary:false,discard:[],source:expect.any(String)});
  expect(uid).toEqual(expect.any(String));
  advance=finishRound(room);advance.catch(()=>{});
  const play=owner.locator('#reactionOverlay').getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true});
  await expect(play).toBeVisible();
  await expect(owner.locator('#reactionText')).toContainText('Spiderling targets Rowan');
  await expect(worker.getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true})).toHaveCount(0);
  expect(await view(owner)).toMatchObject({hp:before.hp,actions:before.actions,held:[uid],guarded:false});
  await play.click();
  await advance;
  const after=await view(owner);
  expect(after.hp).toBeLessThan(before.hp);
  expect(after).toMatchObject({armor:before.armor,guarded:false,temporary:false,held:[],discard:[uid]});
  const [declared,settled]=await worker.evaluate(()=>[
   g.adventureLog.find(line=>line.includes('ENEMY ATTACK — Spiderling → Rowan')),
   g.adventureLog.find(line=>line.startsWith('Spiderling: ')&&line.includes('damage to Rowan')),
  ]);
  expect(declared).toContain(`Effective Armor ${before.armor}`);
  const hit=settled?.match(/(\d+) \+ Attack (\d+) − Rowan Greenward Armor (\d+) = (\d+) damage to Rowan Greenward/);
  expect(hit).toBeTruthy();
  const [die,attack,armor,damage]=hit.slice(1).map(Number);
  expect(armor).toBe(before.armor+1);
  expect(damage).toBe(Math.max(1,die+attack-armor));
  expect(after.hp).toBe(before.hp-damage);
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>view(owner)).toMatchObject({hp:after.hp,guarded:false,temporary:false,discard:[uid]});
  await info.attach('rowan-spiderling-dodge',{contentType:'application/json',body:JSON.stringify({before,after,declared,settled},null,2)});
 }finally{
  await advance?.catch(()=>{});
  await room.close();
 }
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 redirects an authored Spiderling’s legacy World-phase Attack`,async({browser},info)=>{
 const room=await setup(browser,{party:['Lyra','Rowan'],turnActions:{Lyra:2,Rowan:1},
  heroes:{Lyra:{hp:30,maxHp:30},Rowan:{hp:40,maxHp:40}},equipped:{Rowan:{Weapon:'EQ005'}},
  enemies:[{id:'E023',key:'2,0',patch:{attack:0,move:0,range:0}}],savedBrood:'2,0'},multi);
 const [worker,owner=worker]=room.pages;
 const read=page=>page.evaluate(()=>({lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,
  uses:ascKnightsLongsword1061.uses(g),lines:g.adventureLog.filter(line=>line.includes('Spiderling')||line.includes('Hold the Line'))}));
 try{
  expect(await worker.evaluate(()=>g.tiles['1,0'].enemies.map(enemy=>({name:enemy.name,typed:ascEnemyRuntime1074.handles(enemy)}))))
   .toEqual([{name:'Spiderling',typed:false}]);
  if(!multi)await worker.evaluate(()=>{Math.random=()=>0.8});
  const end=finishRound(room);
  if(multi){
   const button=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect Attack · 1 Action',exact:true});
   await expect(button).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Spiderling’s Attack instead of Lyra');
   await expect(worker.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true})).toHaveCount(0);
   await button.click();
  }else{
   const choice=worker.getByRole('dialog',{name:'Hold the Line',exact:true});
   await expect(choice).toContainText('Spiderling’s Attack from Lyra Nightshade to Rowan Greenward');
   await choice.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true}).click();
  }
  await end;
  const measured=await read(owner);
  expect(measured.lyra).toBe(30);
  const damage=measured.lines.map(line=>line.match(/^Spiderling: (\d+) \+ Attack (\d+) − Rowan.* Armor (\d+) = (\d+) damage to Rowan/)).find(Boolean);
  expect(damage).toBeTruthy();
  const [die,attack,armor,dealt]=damage.slice(1).map(Number);
  expect(dealt).toBe(Math.max(0,die+attack-armor));
  expect(measured.rowan).toBe(40-dealt);
  if(!multi)expect(dealt).toBeGreaterThan(0);
  expect(measured.uses).toEqual([expect.objectContaining({hero:'Rowan',victim:'Lyra',cost:1,beforeActions:1,hitId:expect.stringContaining(':legacy/1')})]);
  expect(measured.lines).toEqual(expect.arrayContaining([expect.stringMatching(/ENEMY ATTACK — Spiderling → Rowan/)]));
  await reload(room,multi?1:0);
  expect((await read(owner)).uses).toEqual(measured.uses);
  await info.attach('eq005-authored-spiderling',{contentType:'application/json',body:JSON.stringify(measured,null,2)});
 }finally{await room.close()}
});

test('H001-007 Solo native Last Bastion transfers the hit without a Raise Shield trigger',async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',heroLevels:{Aldric:2},
  cards:{Aldric:['H001-019','H001-007']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:12},Lyra:{hp:8,maxHp:8}},enemies:[{id:'E001'}]});
 const [page]=room.pages;
 const read=()=>page.evaluate(()=>{
  const byId=(cards,id)=>cards.filter(card=>card.id===id).map(card=>card.uid);
  return {hp:g.hp,lyra:g.lyra.hp,actions:g.actions,shield:byId(g.heroHand,'H001-007'),shieldDiscard:byId(g.heroDiscard,'H001-007'),
   bastion:byId(g.heroHand,'H001-019'),bastionDiscard:byId(g.heroDiscard,'H001-019')};
 });
 try{
  const before=await read();
  expect(before).toMatchObject({hp:12,lyra:8,actions:3,shield:[expect.any(String)],bastion:[expect.any(String)]});
  await page.evaluate(()=>{
   Math.random=()=>0.95;
   enemyAudit1074.lastBastion=[];
   const damage=window.damageHero;
   window.damageHero=function(target,amount){
    if(target.id==='Aldric'&&g.lastBastion)enemyAudit1074.lastBastion.push({amount,actions:g.actions,
     shield:g.heroHand.find(card=>card.id==='H001-007')?.uid});
    return damage.apply(this,arguments);
   };
   playHandCard(g.heroHand.find(card=>card.id==='H001-019'));
  });
  expect(await read()).toMatchObject({actions:1,shield:before.shield,bastion:[],bastionDiscard:before.bastion});
  const completion=finishRound(room);completion.catch(()=>{});
  const overlay=page.locator('#reactionOverlay');
  await expect(overlay.locator('#reactionText')).toContainText('targeting Lyra');
  await overlay.getByRole('button',{name:'Use Last Bastion',exact:true}).click();
  await completion;
  const hits=await page.evaluate(()=>enemyAudit1074.lastBastion),after=await read();
  expect(hits).toEqual([{amount:4,actions:1,shield:before.shield[0]}]);
  expect(after).toMatchObject({hp:8,lyra:8,shield:before.shield,shieldDiscard:[],bastionDiscard:before.bastion});
  await reload(room,0);expect(await read()).toEqual(after);
  await info.attach('last-bastion-target-only',{contentType:'application/json',body:JSON.stringify({before,hits,after},null,2)});
 }finally{await room.close()}
});

for(const [quest,event,site,bossId] of [['Q051','WE017','L176','E097'],['Q063','WE021','L215','E115'],['Q066','WE022','L224','E120']])
test(`H001-010 ${quest} Solo native Interpose and Brace after the paid final objective`,async({browser},info)=>{
 const distant=quest==='Q066',tile=distant?'0,2':'0,0',bossTile=distant?'0,1':tile;
 const objectiveIds=distant?['L223#0','L223#1','L224#0']:[0,1,2].map(i=>site+'#'+i);
 const tiles=distant?{'0,0':{id:'L219',edges:{S:1}},'0,1':{id:'L223',edges:{N:1,S:1}},'0,2':{id:site,edges:{N:1}}}:{[tile]:{id:site}};
 const room=await setup(browser,{quest,party:['Lyra','Aldric'],actor:'Lyra',turnActions:{Lyra:2,Aldric:3},
  cards:{Aldric:['H001-009','H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Lyra:{key:tile,hp:8,maxHp:8},Aldric:{key:tile,hp:12,maxHp:12}},tiles,enemies:[{id:bossId,key:bossTile}],
  questState:{activeEvent:event,questStatus:{[quest]:'Available'},c56Quest:{id:quest,resolved:false,counters:{},
   flags:{revealed:{[site]:true,...(distant?{L223:true}:{})},optional:{}},
   objectives:Object.fromEntries(objectiveIds.map((id,i)=>[id,{loc:id.split('#')[0],hp:Number(i===2),max:2}]))}}});
 const [page]=room.pages,dialogs=[];
 const read=()=>page.evaluate(({bossId,bossTile})=>{
  const boss=g.tiles[bossTile].enemies.find(enemy=>enemyId322(enemy)===bossId),ids=new Set(['H001-009','H001-010']);
  const zone=cards=>Object.fromEntries(cards.filter(card=>ids.has(card.id)).map(card=>[card.id,card.uid]));
  return {objectives:Object.values(g.campaign.c56Quest.objectives).map(row=>row.hp),round:g.round,hp:g.hp,lyra:g.lyra.hp,
   lyraActions:g.lyra.actions,actions:g.actions,held:zone(g.heroHand),discarded:zone(g.heroDiscard),enemy:{name:boss.name,hp:boss.hp,
    activatedRound:boss.activatedRound??null}};
 },{bossId,bossTile});
 try{
  const before=await read();
  expect(before).toMatchObject({objectives:[0,0,1],hp:12,lyra:8,lyraActions:2,actions:3});
  await page.evaluate(()=>{Math.random=()=>0.55;});
  await page.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const overlay=page.locator('#reactionOverlay');
  await expect(overlay.locator('#reactionText')).toContainText('targeting Lyra');
  await overlay.getByRole('button',{name:'Use Interpose',exact:true}).click();
  const brace=overlay.getByRole('button',{name:'Use Brace — 2 Actions',exact:true});
  await expect(brace).toBeVisible();
  expect(await read()).toMatchObject({objectives:[0,0,0],hp:12,lyra:8,lyraActions:1,actions:2,
   held:{'H001-010':before.held['H001-010']},discarded:{'H001-009':before.held['H001-009']}});
  await brace.click();
  if(!distant){
   const counterChoice=soloBraceCounter(page);
   await expect(counterChoice).toContainText(before.enemy.name);
   dialogs.push(await counterChoice.innerText());
   await answerSoloBraceCounter(page);
  }
  await expect.poll(read).toMatchObject({objectives:[0,0,0],round:before.round,hp:9,lyra:8,lyraActions:1,actions:0,
   discarded:before.held,enemy:{activatedRound:before.round}});
  const after=await read(),counters=dialogs;
  expect(after.held).toEqual({});
  if(distant){expect(counters).toEqual([]);expect(after.enemy.hp).toBe(before.enemy.hp);}
  else{expect(counters).toEqual([expect.stringContaining(before.enemy.name)]);expect(after.enemy.hp).toBeLessThan(before.enemy.hp);}
  await reload(room,0);expect(await read()).toEqual(after);
  await info.attach('finale-actual-target',{contentType:'application/json',body:JSON.stringify({before,after,counters},null,2)});
 }finally{await room.close()}
});

test('Solo: Q051’s paid last Bell Lock resolves Brace against the living Bell-Keeper',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Aldric','Lyra'],cards:{Aldric:['H001-010']},
  deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Aldric:{hp:12,maxHp:14},Lyra:{key:'2,0'}},
  tiles:{'0,0':{id:'L176',name:'Drowned Bell Vault',revealed:true}},enemies:[{id:'E097'}],
  questState:{activeEvent:'WE017',questStatus:{Q051:'Available'},c56Quest:{id:'Q051',resolved:false,counters:{},
   flags:{revealed:{L176:true},optional:{}},objectives:{'L176#0':{loc:'L176',hp:0,max:2},
    'L176#1':{loc:'L176',hp:0,max:2},'L176#2':{loc:'L176',hp:1,max:2},
   }}}});
 const [page]=room.pages;
 const read=()=>page.evaluate(()=>{
  const boss=g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E097');
  const cardUids=zone=>zone.filter(card=>card.id==='H001-010').map(card=>card.uid);
  return {locks:Object.values(g.campaign.c56Quest.objectives).map(lock=>lock.hp),round:g.round,phase:g.phase,
   alder:g.hp,armor:heroArmorValue('Aldric'),actions:g.actions,held:cardUids(g.heroHand),discarded:cardUids(g.heroDiscard),
   bossHp:boss?.hp,activatedRound:boss?.activatedRound??null};
 });
 try{
  const before=await read(),[uid]=before.held;
  expect(before).toMatchObject({locks:[0,0,1],alder:12,actions:3,bossHp:26,discarded:[],phase:'Hero Phase'});
  await page.evaluate(()=>{Math.random=()=>0.55;});
  await page.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const use=page.locator('#reactionOverlay').getByRole('button',{name:'Use Brace — 2 Actions',exact:true});
  await expect(use).toBeVisible();
  expect(await read()).toMatchObject({locks:[0,0,0],actions:2,alder:12,bossHp:26,held:[uid],discarded:[]});
  await use.click();
  const counterChoice=soloBraceCounter(page);
  await expect(counterChoice).toContainText('against Morcant Bell-Keeper');
  const midHit=await read();
  const counter={hp:midHit.alder,actions:midHit.actions,held:midHit.held.includes(uid),discarded:midHit.discarded.includes(uid)};
  await answerSoloBraceCounter(page);
  await expect.poll(read).toMatchObject({locks:[0,0,0],round:before.round,phase:before.phase,actions:0,
   armor:before.armor,held:[],discarded:[uid],activatedRound:before.round});
  const after=await read();
  expect(before.alder-after.alder).toBeGreaterThan(2);
  expect(after.alder).toBeGreaterThan(0);
  expect(after.bossHp).toBeLessThan(before.bossHp);
  expect(counter).toEqual({hp:after.alder,actions:0,held:true,discarded:false});
  const scored=await page.evaluate(()=>g.adventureLog.find(line=>line.includes('Q051 final Bell Lock: Morcant Bell-Keeper rolls')));
  expect(scored).toContain(`− Armor ${before.armor+3} = ${before.alder-after.alder} damage`);
  await reload(room,0);
  expect(await read()).toEqual(after);
  await info.attach('q051-solo-brace',{contentType:'application/json',body:JSON.stringify({before,after,counter,scored},null,2)});
 }finally{await room.close()}
});

for(const withVest of [false,true])test(withVest?
 'EQ138 solo Q051 Close Guard combines with the named Dodge Roll on the same entering Boss’s paid Bell Lock Attack':
 'H005-018 solo Q051 native Dodge Roll is a free named choice on the paid Bell Lock Attack',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Rowan','Aldric'],cards:{Rowan:['H005-018']},
  heroes:{Rowan:{hp:25,maxHp:25},Aldric:{key:'2,0'}},
  ...(withVest?{equipped:{Rowan:{Armor:'EQ138'}}}:{keepStartingEquipment:'Rowan'}),
  tiles:{'0,0':{id:'L176',name:'Drowned Bell Vault',revealed:true}},enemies:[{id:'E097',key:withVest?'1,0':'0,0'}],
  questState:{activeEvent:'WE017',questStatus:{Q051:'Available'},c56Quest:{id:'Q051',resolved:false,counters:{},
   flags:{revealed:{L176:true},optional:{}},objectives:{'L176#0':{loc:'L176',hp:0,max:2},
    'L176#1':{loc:'L176',hp:0,max:2},'L176#2':{loc:'L176',hp:1,max:2},}}}});
 const [page]=room.pages;
 const view=()=>page.evaluate(()=>{
  const unit=ascStatusRules33627.body(g,'Rowan');
  const boss=g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E097');
  const guard=Object.values(g[ascEnemyWorld1074.closeGuardField]?.byHero?.Rowan||{})[0]??null;
  const copies=cards=>cards.filter(card=>card.id==='H005-018').map(card=>card.uid);
  return {hp:unit.hp,actions:heroActionCount('Rowan'),armor:heroArmorValue('Rowan'),
   guarded:ascStatusRules33627.has(unit,'Guarded'),temporary:ascDodgeRoll1061.active(unit),
   bossId:boss?ascEnemyWorld1074.uid(g,boss):null,
   defense:ascEnemyWorld1074.closeGuardArmor(g,'Rowan',boss),guard,round:g.round,
   held:copies(unit.hand),discard:copies(unit.discard),
   lock:g.campaign.c56Quest.objectives['L176#2'].hp,
   score:g.adventureLog.find(line=>line.includes('Q051 final Bell Lock: Morcant Bell-Keeper rolls'))??null};
 });
 try{
  if(withVest)expect(await page.evaluate(()=>{
   const world=ascEnemyWorld1074,boss=g.tiles['1,0'].enemies.find(enemy=>enemyId322(enemy)==='E097');
   return world.moveUnit(g,{type:'moveEnemy',targetUid:world.uid(g,boss),toKey:'0,0'});
  })).toBe(true);
  const before=await view(),[uid]=before.held;
  const closeGuard=withVest?{enemy:before.bossId,round:before.round,spent:false}:null;
  expect(before).toMatchObject({defense:Number(withVest),guard:closeGuard});
  expect(before).toMatchObject({actions:3,guarded:false,temporary:false,discard:[],lock:1});
  expect(uid).toEqual(expect.any(String));
  await page.evaluate(()=>{Math.random=()=>0.55;});
  await page.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const picker=page.getByRole('dialog',{name:'Dodge Roll',exact:true});
  await expect(picker).toContainText('Morcant Bell-Keeper targets Rowan');
  expect(await view()).toMatchObject({hp:before.hp,actions:2,lock:0,held:[uid],discard:[],guard:closeGuard});
  await picker.getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true}).click();
  const expectedArmor=before.armor+1+Number(withVest);
  await expect.poll(view).toMatchObject({actions:2,lock:0,guarded:false,temporary:false,
   armor:before.armor,defense:0,guard:closeGuard?{...closeGuard,spent:true}:null,
   held:[],discard:[uid],score:expect.stringContaining(`− Armor ${expectedArmor}`)});
  const after=await view();
  const hit=after.score.match(/rolls (\d+) \+ Attack (\d+) − Armor (\d+) = (\d+) damage to Rowan Greenward/);
  expect(hit).toBeTruthy();
  const [die,attack,armor,damage]=hit.slice(1).map(Number);
  expect(armor).toBe(expectedArmor);
  expect(damage).toBe(Math.max(1,die+attack-armor));
  expect(after.hp).toBe(before.hp-damage);
  await reload(room);
  expect(await view()).toEqual(after);
  await info.attach('q051-solo-dodge-roll',{contentType:'application/json',body:JSON.stringify({before,after},null,2)});
 }finally{await room.close()}
});

for(const [quest,event,location,bossId,key] of [
 ['Q051','WE017','L176','E097','0,0'],['Q063','WE021','L215','E115','1,0'],['Q066','WE022','L224','E120','0,2'],
])test(`H001-010 ${quest} Room native Brace counters the paid final objective’s original attacker`,async({browser},info)=>{
 const finalWard=quest==='Q066',bossKey=finalWard?'0,1':key;
 const objectiveIds=finalWard?['L223#0','L223#1','L224#0']:[0,1,2].map(index=>location+'#'+index);
 const tiles=finalWard?{'0,0':{id:'L219',edges:{S:1}},'0,1':{id:'L223',edges:{N:1,S:1}},
  '0,2':{id:'L224',edges:{N:1}}}:{[key]:{id:location}};
 const room=await setup(browser,{quest,party:['Lyra','Aldric'],turnActions:{Lyra:1,Aldric:3},
  cards:{Aldric:['H001-010']},deckCards:{Aldric:['H001-001','H001-002','H001-003','H001-004','H001-005']},
  heroes:{Lyra:{key,conditions:['Hidden']},Aldric:{key,hp:12,maxHp:14,conditions:['Vulnerable','Cracked Armor']}},
  equipped:{Aldric:{Weapon:'EQ054'}},tiles,enemies:[{id:bossId,key:bossKey}],
  questState:{activeEvent:event,questStatus:{[quest]:'Available'},c56Quest:{id:quest,resolved:false,counters:{},
   flags:{revealed:{[location]:true,...(finalWard?{L223:true}:{})},optional:{}},
   objectives:Object.fromEntries(objectiveIds.map((id,index)=>[id,{loc:id.split('#')[0],hp:Number(index===2),max:2}]))}}},true);
 const [worker,owner]=room.pages;
 const read=page=>page.evaluate(({bossId,bossKey})=>{
  const enemy=g.tiles[bossKey].enemies.find(row=>enemyId322(row)===bossId);
  const uids=zone=>zone.filter(card=>card.id==='H001-010').map(card=>card.uid);
  return {objectives:Object.values(g.campaign.c56Quest.objectives).map(row=>row.hp),round:g.round,phase:g.phase,
   hp:g.hp,actions:g.actions,held:uids(g.heroHand),discarded:uids(g.heroDiscard),lyra:g.lyra.hp,lyraActions:g.lyra.actions,
   positions:[g.hero,heroPos('Lyra')],enemy:{id:enemy?.roomEnemyId3301,hp:enemy?.hp,activation:enemy?.enemyState1074?.activationToken??null},
   paid:ascEnemyWorld1074.finalObjectiveAttackReceipt(g),pending:ascEnemyWorld1074.state(g).pending.filter(ascEnemyWorld1074.isFinalObjectiveAttack),
   unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Aldric')};
 },{bossId,bossKey});
 try{
  const before=await read(owner),[uid]=before.held;
  expect(before).toMatchObject({objectives:[0,0,1],hp:12,actions:3,lyraActions:1,held:[uid],discarded:[],unloaded:false,pending:[]});
  expect(await owner.evaluate(()=>heroArmorValue('Aldric'))).toBe(1);
  await worker.evaluate(()=>{
   enemyAudit1074.finalBraceWire=[];
   const original=WebSocket.prototype.send;
   WebSocket.prototype.send=function(value){
    const packet=JSON.parse(value);
    if(packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data?.braceStage)enemyAudit1074.finalBraceWire.push(packet.data);
    return original.apply(this,arguments);
   };
  });
  await worker.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const overlay=owner.locator('#reactionOverlay'),defense=overlay.getByRole('button',{name:'Use Brace — 2 Actions',exact:true});
  await expect(defense).toBeVisible();
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  const paid=await read(owner);
  expect(paid).toMatchObject({objectives:[0,0,0],hp:12,actions:3,lyraActions:0,held:[uid],discarded:[],unloaded:false,
   paid:{hero:'Lyra',result:{cost:1,enemyId:before.enemy.id,tileKey:key}},pending:[{key:bossKey,sourceId:quest}]});
  await defense.click();
  const counter=overlay.getByRole('button',{name:'Make basic Attack',exact:true});
  await expect(counter).toBeVisible();
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  const ready=await read(worker);
  expect(ready).toMatchObject({actions:1,held:[uid],discarded:[],enemy:{id:before.enemy.id,hp:before.enemy.hp},unloaded:false});
  expect(before.hp-ready.hp).toBeGreaterThan(2);
  expect(ready.hp).toBeGreaterThan(0);
  await counter.click();
  await expect.poll(()=>read(owner)).toMatchObject({objectives:[0,0,0],round:before.round,phase:before.phase,hp:ready.hp,actions:1,
   lyra:before.lyra,lyraActions:0,held:[],discarded:[uid],paid:paid.paid,pending:[],positions:before.positions,unloaded:true,
   enemy:{id:before.enemy.id,activation:before.enemy.activation}});
  const after=await read(owner),sent=await worker.evaluate(()=>enemyAudit1074.finalBraceWire);
  expect(after.enemy.hp).toBeLessThan(before.enemy.hp);
  expect(sent.map(packet=>packet.braceStage)).toEqual(['play','counter','settle']);
  expect(sent[0]).toMatchObject({sourceUid:before.enemy.id,cardUid:uid,immediate:{heroKey:key,enemyKey:bossKey}});
  expect(sent[2]).toMatchObject({sourceUid:before.enemy.id,cardUid:uid,strike:{enemyId:before.enemy.id,
   enemyHpAfter:after.enemy.hp,attack:{attackerId:'Aldric',weaponId:'EQ054',ranged:finalWard}}});
  expect(sent[0].immediate.hitId).toBe(sent[2].strike.beforeState.activationToken+'/1');
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('hosted-final-objective-brace',{contentType:'application/json',body:JSON.stringify({quest,before,paid,ready,after,sent},null,2)});
 }finally{await room.close()}
});

test('Room: Q051’s last Bell Lock queues one Bell-Keeper Attack and Rowan can rejoin to redirect it',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Lyra','Rowan'],turnActions:{Lyra:1,Rowan:1},
  heroes:{Lyra:{hp:30,maxHp:30},Rowan:{hp:40,maxHp:40}},equipped:{Rowan:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L176',name:'Drowned Bell Vault',revealed:true}},enemies:[{id:'E097'}],
  questState:{activeEvent:'WE017',questStatus:{Q051:'Available'},c56Quest:{id:'Q051',resolved:false,counters:{},
   flags:{revealed:{L176:true},optional:{}},objectives:{
    'L176#0':{loc:'L176',hp:0,max:2},'L176#1':{loc:'L176',hp:0,max:2},'L176#2':{loc:'L176',hp:1,max:2},
   }}}},true);
 const [actor,owner]=room.pages;
 const snapshot=page=>page.evaluate(()=>({locks:Object.values(g.campaign.c56Quest.objectives).map(lock=>lock.hp),
  lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,lyraActions:g.lyra.actions,rowanActions:runtimeHeroState('Rowan').actions,
  paid:ascEnemyWorld1074.q051FinalBellReceipt(g),pending:ascEnemyWorld1074.state(g).pending.filter(ascEnemyWorld1074.isQ051FinalBellAttack),
  uses:ascKnightsLongsword1061.uses(g),enemyIds:g.tiles['0,0'].enemies.map(enemy=>enemyId322(enemy)),
  lines:g.adventureLog.filter(message=>message.includes('Bell-Keeper')||message.includes('Bell Lock'))}));
 try{
  expect(await snapshot(actor)).toMatchObject({locks:[0,0,1],lyra:30,rowan:40,lyraActions:1,rowanActions:1,uses:[]});
  await actor.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const use=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect Attack · 1 Action',exact:true});
  await expect(use).toBeVisible();
  await expect(actor.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true})).toHaveCount(0);
  const paid=await snapshot(owner);
  expect(paid).toMatchObject({locks:[0,0,0],lyra:30,rowan:40,lyraActions:0,rowanActions:1,uses:[],enemyIds:['E097'],
   paid:{hero:'Lyra',result:{cost:1,lockId:'L176#2'}},pending:[expect.objectContaining({sourceId:'Q051',actor:'Lyra'})]});
  await reload(room,1);
  await expect(use).toBeVisible();
  expect(await snapshot(owner)).toMatchObject({paid:paid.paid,pending:paid.pending,rowan:40,rowanActions:1});
  await use.click();
  await expect.poll(()=>snapshot(owner)).toMatchObject({locks:[0,0,0],lyra:30,lyraActions:0,rowanActions:0,
   paid:paid.paid,pending:[],enemyIds:['E097'],uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',cost:1})]});
  const after=await snapshot(owner);
  expect(after.rowan).toBeLessThan(40);
  expect(after.lines.filter(message=>message.startsWith('ENEMY ATTACK —'))).toEqual([expect.stringContaining('Morcant Bell-Keeper → Rowan')]);
  expect(after.lines.some(message=>message.includes('Drowning Toll'))).toBe(false);
  await reload(room,1);
  expect(await snapshot(owner)).toMatchObject({paid:paid.paid,pending:[],uses:after.uses,rowan:after.rowan});
  await info.attach('q051-bell-keeper-paid-room-attack',{contentType:'application/json',body:JSON.stringify({paid,after},null,2)});
 }finally{await room.close()}
});

test('Room: Q063’s third Solar Seal authorizes one Cinder Seer Attack and the wearer can rejoin to redirect it',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q063',party:['Lyra','Rowan'],turnActions:{Lyra:1,Rowan:1},
  heroes:{Lyra:{hp:30,maxHp:30,key:'1,0'},Rowan:{hp:40,maxHp:40,key:'1,0'}},equipped:{Rowan:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L214',name:'Dune Road',revealed:true},'1,0':{id:'L215',name:'Tomb of Kings',revealed:true}},
  enemies:[{id:'E115',key:'1,0'}],questState:{activeEvent:'WE021',questStatus:{Q063:'Available'},
   c56Quest:{id:'Q063',resolved:false,counters:{},flags:{revealed:{L215:true},optional:{}},objectives:{
    'L215#0':{loc:'L215',hp:0,max:2},'L215#1':{loc:'L215',hp:0,max:2},'L215#2':{loc:'L215',hp:1,max:2},
   }}}},true);
 const [actor,owner]=room.pages;
 const read=page=>page.evaluate(()=>({seals:Object.values(g.campaign.c56Quest.objectives).map(seal=>seal.hp),
  lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,lyraActions:g.lyra.actions,rowanActions:runtimeHeroState('Rowan').actions,
  paid:ascEnemyWorld1074.finalObjectiveAttackReceipt(g),pending:ascEnemyWorld1074.state(g).pending.filter(ascEnemyWorld1074.isFinalObjectiveAttack),
  uses:ascKnightsLongsword1061.uses(g),attacks:g.adventureLog.filter(message=>message.startsWith('ENEMY ATTACK —'))}));
 try{
  expect(await read(actor)).toMatchObject({seals:[0,0,1],lyra:30,rowan:40,lyraActions:1,rowanActions:1,uses:[]});
  await actor.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const redirect=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect Attack · 1 Action',exact:true});
  await expect(redirect).toBeVisible();
  await expect(actor.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true})).toHaveCount(0);
  const paid=await read(owner);
  expect(paid).toMatchObject({seals:[0,0,0],lyra:30,rowan:40,lyraActions:0,rowanActions:1,uses:[],
   paid:{hero:'Lyra',result:{cost:1,sealId:'L215#2'}},pending:[expect.objectContaining({sourceId:'Q063',actor:'Lyra'})]});
  await reload(room,1);
  await expect(redirect).toBeVisible();
  await redirect.click();
  await expect.poll(()=>read(owner)).toMatchObject({seals:[0,0,0],lyra:30,lyraActions:0,rowanActions:0,paid:paid.paid,pending:[],
   uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',cost:1})],attacks:[expect.stringContaining('Cinder Seer → Rowan')]});
  const after=await read(owner);
  expect(after.rowan).toBeLessThan(40);
  await reload(room,1);
  expect(await read(owner)).toMatchObject({paid:paid.paid,pending:[],uses:after.uses,rowan:after.rowan});
  await info.attach('q063-cinder-seer-paid-room-attack',{contentType:'application/json',body:JSON.stringify({paid,after},null,2)});
 }finally{await room.close()}
});

test('Room: Q066’s paid Hall Ward triggers one Vizier Attack from the Palace without moving either Hero',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q066',party:['Lyra','Rowan'],turnActions:{Lyra:1,Rowan:1},
  heroes:{Lyra:{hp:30,maxHp:30,key:'0,2'},Rowan:{hp:40,maxHp:40,key:'0,2'}},equipped:{Rowan:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L219',name:'Sunken Ziggurat',edges:{S:1},revealed:true},
   '0,1':{id:'L223',name:'Palace of Noon',edges:{N:1,S:1},revealed:true},
   '0,2':{id:'L224',name:'Hall of Mirrors',edges:{N:1},revealed:true}},
  enemies:[{id:'E120',key:'0,1'}],questState:{activeEvent:'WE022',questStatus:{Q066:'Available'},
   c56Quest:{id:'Q066',resolved:false,counters:{},flags:{revealed:{L223:true,L224:true},optional:{}},objectives:{
    'L223#0':{loc:'L223',hp:0,max:2},'L223#1':{loc:'L223',hp:0,max:2},'L224#0':{loc:'L224',hp:1,max:2},
   }}}},true);
 const [actor,owner]=room.pages;
 const read=page=>page.evaluate(()=>({wards:Object.values(g.campaign.c56Quest.objectives).map(ward=>ward.hp),
  lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,lyraActions:g.lyra.actions,rowanActions:runtimeHeroState('Rowan').actions,
  positions:['Lyra','Rowan'].map(hero=>heroPos(hero)),boss:g.tiles['0,1'].enemies.map(enemy=>enemyId322(enemy)),
  paid:ascEnemyWorld1074.finalObjectiveAttackReceipt(g),pending:ascEnemyWorld1074.state(g).pending.filter(ascEnemyWorld1074.isFinalObjectiveAttack),
  uses:ascKnightsLongsword1061.uses(g),attacks:g.adventureLog.filter(message=>message.startsWith('ENEMY ATTACK —'))}));
 try{
  expect(await read(actor)).toMatchObject({wards:[0,0,1],lyra:30,rowan:40,lyraActions:1,rowanActions:1,uses:[],boss:['E120']});
  await actor.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  const redirect=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect Attack · 1 Action',exact:true});
  await expect(redirect).toBeVisible();
  await expect(actor.getByRole('button',{name:'Redirect Attack · 1 Action',exact:true})).toHaveCount(0);
  const paid=await read(owner);
  expect(paid).toMatchObject({wards:[0,0,0],lyra:30,rowan:40,lyraActions:0,rowanActions:1,uses:[],boss:['E120'],
   paid:{hero:'Lyra',result:{cost:1,tileKey:'0,2',attackTileKey:'0,1',wardId:'L224#0'}},
   pending:[expect.objectContaining({sourceId:'Q066',actor:'Lyra',key:'0,1'})]});
  await reload(room,1);
  await expect(redirect).toBeVisible();
  await redirect.click();
  await expect.poll(()=>read(owner)).toMatchObject({wards:[0,0,0],lyra:30,lyraActions:0,rowanActions:0,paid:paid.paid,pending:[],boss:['E120'],
   positions:[{x:0,y:2},{x:0,y:2}],uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',cost:1})],
   attacks:[expect.stringContaining('Vizier Sahmet, Crown-Bound → Rowan')]});
  const after=await read(owner);
  expect(after.rowan).toBeLessThan(40);
  await reload(room,1);
  expect(await read(owner)).toMatchObject({paid:paid.paid,pending:[],uses:after.uses,rowan:after.rowan});
  await info.attach('q066-vizier-paid-room-attack',{contentType:'application/json',body:JSON.stringify({paid,after},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 redirects the real Blightling Rot Cloud after a basic Attack`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q037',party:['Lyra','Rowan'],turnActions:{Lyra:2,Rowan:1},
  heroes:{Lyra:{hp:8,maxHp:8},Rowan:{hp:12,maxHp:12}},equipped:{Rowan:{Weapon:'EQ005'}},
  tiles:{'0,0':{id:'L134',revealed:true}},enemies:[{id:'E069',patch:{hp:1}}]},multi);
 const [attacker,owner=attacker]=room.pages,prompts=[];
 const read=page=>page.evaluate(()=>({lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,rowanActions:runtimeHeroState('Rowan').actions,
  alive:g.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).length,uses:ascKnightsLongsword1061.uses(g),
  pending:ascEnemyWorld1074.state(g).pending.filter(ascKnightsLongsword1061.isDamageChoice)}));
 try{
  if(!multi){
   attacker.removeAllListeners('dialog');
   attacker.on('dialog',dialog=>{
    if(!dialog.message().includes('Rot Cloud'))return dialog.dismiss();
    prompts.push(dialog.message());return dialog.accept();
   });
  }
  const before=await read(owner);
  expect(before).toEqual({lyra:8,rowan:12,rowanActions:1,alive:1,uses:[],pending:[]});
  await attacker.locator('#attack').click();
  if(multi){
   const use=owner.locator('#reactionOverlay').getByRole('button',{name:'Redirect effect · 1 Action',exact:true});
   await expect(use).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Rot Cloud instead of Lyra');
   await expect(attacker.getByRole('button',{name:'Redirect effect · 1 Action',exact:true})).toHaveCount(0);
   expect(await read(owner)).toMatchObject({lyra:8,rowan:12,rowanActions:1,alive:0,
    pending:[expect.objectContaining({targetId:'Rowan',holdTheLineDamage1061:expect.objectContaining({targetId:'Lyra'})})]});
   await reload(room,1);
   await expect(use).toBeVisible();
   await use.click();
  }else expect(prompts).toEqual([expect.stringContaining('Rot Cloud instead of Lyra')]);
  await expect.poll(()=>read(owner)).toEqual({lyra:8,rowan:11,rowanActions:0,alive:0,pending:[],uses:[expect.objectContaining({
   hero:'Rowan',victim:'Lyra',directAbility:'E069.RotCloud',defeatAttacker:'Lyra',cost:1,
  })]});
  const after=await read(owner);
  await reload(room,multi?1:0);
  expect(await read(owner)).toEqual(after);
  await info.attach('eq005-rot-cloud',{contentType:'application/json',body:JSON.stringify({before,after},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: EQ005 redirects Undertow’s selected damage after both forced moves`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q056',party:['Lyra','Rowan'],turnActions:{Lyra:2,Rowan:1},
  heroes:{Lyra:{hp:8,maxHp:8},Rowan:{hp:12,maxHp:12}},equipped:{Rowan:{Weapon:'EQ005'}},questState:{c5Doomtide:2},
  tiles:{'0,0':{id:'L181',name:'Ghost Anchorage',terrain:'Sea',revealed:true,edges:{E:1}},
   '1,0':{id:'L180',name:'Sea Caves',terrain:'Cave',revealed:true,edges:{W:1}}},encounterCard:'EN084',encounterFixedSeverity:7},multi);
 const [actor,wearer=actor]=room.pages,prompts=[];
 const read=page=>page.evaluate(()=>({positions:[g.lyra.x,runtimeHeroState('Rowan').x],lyra:g.lyra.hp,rowan:runtimeHeroState('Rowan').hp,
  rowanActions:runtimeHeroState('Rowan').actions,discard:g.encDiscard.map(card=>card.id),uses:ascKnightsLongsword1061.uses(g),
  pending:(g.enemyRules1074?.pending||[]).filter(ascKnightsLongsword1061.isDamageChoice)}));
 try{
  actor.removeAllListeners('dialog');
  actor.on('dialog',dialog=>{
   const message=dialog.message();prompts.push(message);
   if(message.includes('Choose one affected Hero'))return dialog.accept('1');
   if(message.includes('Hold the Line'))return dialog.accept('2');
   return dialog.dismiss();
  });
  const before=await read(wearer);
  expect(before).toEqual({positions:[0,0],lyra:8,rowan:12,rowanActions:1,discard:[],uses:[],pending:[]});
  await actor.evaluate(()=>{startEncounter('Travel',{x:0,y:0,hero:'Lyra'});});
  await expect(actor.locator('#encName')).toHaveText('Undertow');
  await actor.locator('#resolveEnc').click();
  if(multi){
   const use=wearer.locator('#reactionOverlay').getByRole('button',{name:'Redirect effect · 1 Action',exact:true});
   await expect(use).toBeVisible();
   await expect(wearer.locator('#reactionText')).toContainText('Undertow’s damage instead of Lyra');
   await expect(actor.getByRole('button',{name:'Redirect effect · 1 Action',exact:true})).toHaveCount(0);
   const queued=await read(wearer);
   expect(queued).toMatchObject({...before,positions:[1,1],discard:['EN084'],
    pending:[expect.objectContaining({targetId:'Rowan',holdTheLineDamage1061:expect.objectContaining({targetId:'Lyra'})})]});
   await reload(room,1);
   await expect(use).toBeVisible();
   await use.click();
  }
  await expect.poll(()=>read(wearer)).toEqual({positions:[1,1],lyra:8,rowan:11,rowanActions:0,discard:['EN084'],pending:[],
   uses:[expect.objectContaining({hero:'Rowan',victim:'Lyra',tile:'1,0',directAbility:'EN084.Undertow',cost:1})]});
  expect(prompts).toEqual(multi?[expect.stringContaining('Choose one affected Hero')]:
   [expect.stringContaining('Choose one affected Hero'),expect.stringContaining('Hold the Line')]);
  const after=await read(wearer);
  await reload(room,multi?1:0);
  expect(await read(wearer)).toEqual(after);
  await info.attach('eq005-undertow',{contentType:'application/json',body:JSON.stringify({before,after},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: LT187 waives one persisted Q071 Mirage tax through an ordinary Move`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q071',party:['Lyra','Rowan'],turnActions:{Lyra:3,Rowan:3},partyQuestItems:['LT187'],
  questState:{c6Sunfall:6},tiles:{'0,0':{id:'L228',name:'Fallen Sun Road',terrain:'Ruins',revealed:true,edges:{E:1}},
   '1,0':{id:'L229',name:'Crownless Throne',terrain:'Ruins',revealed:true,edges:{W:1},c56Mirage:true}}},multi);
 const [actor,peer=actor]=room.pages;
 const view=page=>page.evaluate(()=>({position:g.lyra.x,actions:g.lyra.actions,marker:g.tiles['1,0'].c56Mirage,
  items:g.partyQuestItems,receipt:g.enemyRules1074?.markerReceipts?.oasisCovenantRoute||null}));
 try{
  const arrival=actor.locator('#firstVisitDialog1061');
  const startingFeature=arrival.getByRole('heading',{name:'Cut Dead Weight',exact:true});
  await expect(startingFeature).toBeVisible({timeout:5000});
  const continueArrival=arrival.getByRole('button',{name:'No eligible option — continue',exact:true});
  const prompts=[{title:await startingFeature.textContent(),choice:await continueArrival.textContent({timeout:5000})}];
  await continueArrival.click({timeout:5000});
  await expect(arrival).toBeHidden({timeout:5000});
  const before=await view(actor);expect(before).toMatchObject({position:0,actions:3,marker:true,items:['LT187'],receipt:null});
  expect(await actor.evaluate(()=>ascEnemyWorld1074.moveCost(g,'Lyra','1,0',{moveAction:true}).markers.oasisWaiver)).toMatchObject({
   item:'LT187',hero:'Lyra',from:'0,0',to:'1,0',tax:{kind:'Mirage',direction:'enter',amount:1}});
  await actor.locator('.tile[data-key="1,0"] .tname').click({timeout:5000});
  await expect.poll(()=>view(peer)).toMatchObject({position:1,actions:2,marker:true,items:['LT187'],receipt:{item:'LT187',hero:'Lyra',tax:{kind:'Mirage'}}});
  if(await arrival.isVisible())prompts.push({title:await arrival.getByRole('heading').textContent()});
  const after=await view(peer);await reload(room,multi?1:0);
  expect(await view(peer)).toEqual(after);
  expect(await peer.evaluate(()=>ascEnemyWorld1074.moveCost(g,'Rowan','1,0',{moveAction:true}).cost)).toBe(1);
  await info.attach('lt187-q071-waiver',{contentType:'application/json',body:JSON.stringify({prompts,before,after},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const spell of [
 {hero:'Malachar',card:'H011-018',name:'Static Reprisal',key:'0,0',enemyKey:'-1,0',damage:2},
 {hero:'Veyra',card:'H013-017',name:'Malefic Echo',key:'1,0',enemyKey:'0,0',damage:0},
])test(`${multi?'Room Apprentice’s Wand':'Solo Apprentice’s Staff'} pays ${spell.name} for its printed non-Attack effect`,async({browser},info)=>{
 const weapon=multi?'EQ069':'EQ061',cost=multi?1:0,token='native-apprentice-reaction';
 const room=await setup(browser,{party:['Lyra',spell.hero],turnActions:{Lyra:3,[spell.hero]:1},
  heroes:{Lyra:{key:spell.damage?'3,0':'0,0',hp:16,maxHp:16},[spell.hero]:{key:spell.key,hp:16,maxHp:16}},
  equipped:{[spell.hero]:{Weapon:weapon}},cards:{[spell.hero]:[spell.card]},activeEncounterToken:token,
  deckCards:{[spell.hero]:(spell.hero==='Malachar'?['H011-001','H011-002','H011-003']:['H013-001','H013-002','H013-003'])},
  enemies:[{id:'E001',key:spell.enemyKey,patch:{hp:20,max:20,move:spell.damage?1:0,conditions:spell.damage?[]:['Staggered']}}]},multi);
 const [worker,owner=worker]=room.pages;
 const read=(page,card)=>page.evaluate(({hero,card})=>({round:g.round,enemy:ascEnemyWorld1074.all(g).find(row=>row.en.enemyId==='E001')?.en.hp,
  staff:runtimeHeroState(hero).apprenticeStaffUsedEncounter32611,wand:g.enemyRules1074.apprenticeWandCasts1061?.[hero],
  paid:runtimeHeroState(hero).discard.find(held=>held.id===card)?.uid}),{hero:spell.hero,card});
 try{
  await worker.evaluate(({hero,card})=>{
   enemyAudit1074.apprenticePayment=[];
   const spend=window.spendExtraReaction;
   window.spendExtraReaction=function(actor,held){
    const before=heroActionCount(actor),result=spend.apply(this,arguments);
    if(actor===hero&&held.id===card)enemyAudit1074.apprenticePayment.push({before,after:heroActionCount(actor),result,uid:held.uid});
    return result;
   };
   if(hero==='Veyra'){
    const end=ascStatus33627.enemyEnd;
    ascStatus33627.enemyEnd=function(enemy){
     const reapplied=ascStatusRules33627.has(enemy,'Staggered')&&enemy.statusDurations33628?.Staggered;
     const result=end.apply(this,arguments);
     if(reapplied)enemyAudit1074.echoEffect={reapplied,removed:!ascStatusRules33627.has(enemy,'Staggered')};
     return result;
    };
   }
  },{hero:spell.hero,card:spell.card});
  const phase=finishRound(room);
  if(multi&&spell.damage){
   await expect(owner.locator('#reactionOverlay')).toContainText('Deal 2 Lightning damage');
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await owner.locator('#reactionOverlay').getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }else if(spell.damage){
   const reprisal=owner.getByRole('dialog',{name:'Static Reprisal',exact:true});
   await reprisal.getByRole('button',{name:'Use Static Reprisal (0 Actions)',exact:true}).click();
  }
  if(!spell.damage){
   const echo=owner.getByRole('dialog',{name:'Malefic Echo',exact:true});
   if(multi){
    await expect(echo).toContainText('for 1 Action');
    await expect(worker.getByRole('dialog',{name:'Malefic Echo',exact:true})).toHaveCount(0);
   }
   await echo.getByRole('button',{name:multi?'Reapply Staggered':'Reapply Staggered (0 Actions)',exact:true}).click();
  }
  await phase;
  const payment=await worker.evaluate(()=>enemyAudit1074.apprenticePayment);
  expect(payment).toEqual([{before:1,after:1-cost,result:true,uid:expect.any(String)}]);
  if(!spell.damage){
   const echo=await worker.evaluate(()=>enemyAudit1074.echoEffect);
   expect(echo.removed).toBe(true);expect(JSON.stringify(echo.reapplied)).toContain('H013-017');
  }
  const after=await read(owner,spell.card);
  expect(after).toMatchObject({round:4,enemy:20-spell.damage,paid:payment[0].uid});
  if(multi)expect(after.wand).toEqual({cardId:spell.card,cardUid:payment[0].uid,round:3});
  else expect(after.staff).toBe(token);
  await reload(room,multi?1:0);
  expect(await read(owner,spell.card)).toEqual(after);
  await info.attach('apprentice-non-attack-reaction',{body:JSON.stringify({after,payment}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const mode of ['Condition removal','discard recovery'])test(`${multi?'Room':'Solo'} Veteran’s Resolve commits one ${mode} choice`,async({browser},info)=>{
 const remove=mode==='Condition removal';
 const room=await setup(browser,{party:['Aldric','Lyra'],turnActions:{Aldric:3,Lyra:2},
  heroes:{Aldric:{inspired:true,stealth:true,conditions:['Guarded','Burning']}},
  cards:{Aldric:['H001-018']},deckCards:{Aldric:['H001-001','H001-002','H001-003']},discardCards:{Aldric:['H001-013']}},multi);
 const [aldric]=room.pages,prompts=[];let cancelled=true;
 const read=page=>page.evaluate(()=>({actions:g.actions,inspired:!!g.inspired,stealth:!!g.stealth,
  conditions:g.conditions.map(ascStatusRules33627.name),held:g.heroHand.filter(c=>['H001-018','H001-013'].includes(c.id)).map(c=>c.uid),
  discarded:g.heroDiscard.map(c=>c.uid)}));
 const play=()=>aldric.evaluate(()=>playHandCard(g.heroHand.find(card=>card.id==='H001-018')));
 try{
  aldric.removeAllListeners('dialog');
  aldric.on('dialog',dialog=>{
   const text=dialog.message();prompts.push(text);
   if(text.includes('choose one'))return dialog.accept(remove?'2':'1');
   if(cancelled)return dialog.dismiss();
   const choice=text.split('\n').find(line=>line.includes(remove?'Inspired':'Coordinated Strike'));
   return choice?dialog.accept(choice.split('.')[0]):dialog.dismiss();
  });
  const before=await read(aldric),[cardUid]=before.held,[recoveredUid]=before.discarded;
  expect(before).toMatchObject({actions:3,inspired:true,stealth:true,conditions:['Guarded','Burning']});
  await play();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  cancelled=false;
  await play();
  const expected={...before,actions:2,inspired:!remove,held:remove?[]:[recoveredUid],discarded:remove?[recoveredUid,cardUid]:[cardUid]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  await reload(room,multi?1:0);
  for(const page of room.pages)expect(await read(page)).toEqual(expected);
  expect(prompts).toHaveLength(4);
  await info.attach('veterans-resolve-exact-choice',{body:JSON.stringify({before,after:await read(aldric),prompts}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room Apprentice’s Wand':'Solo Apprentice’s Staff'}: Temporal Stasis saves Lyra from the last Blightling Rot Cloud`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q037',party:['Lyra','Vaelis'],turnActions:{Lyra:2,Vaelis:2},
  heroes:{Lyra:{key:'0,0',hp:1},Vaelis:{key:'1,0'}},equipped:{Vaelis:{Weapon:multi?'EQ069':'EQ061'}},
  tiles:{'0,0':{id:'L134',revealed:true},'1,0':{id:'L068',name:'Scholar’s Row',traits:['Arcane'],arcaneUntilRound:3,revealed:true}},
  cards:{Vaelis:['H004-011']},activeEncounterToken:'stasis-rot-cloud',enemies:[{id:'E069',patch:{hp:1}}]},multi);
 const [attacker,owner=attacker]=room.pages;
 const read=page=>page.evaluate(()=>({round:g.round,hp:g.lyra.hp,at:ascEnemyWorld1074.key(heroPos('Lyra')),alive:ascEnemyWorld1074.all(g).length,
  stasis:g.lyra.temporalStasis33611,card:runtimeHeroState('Vaelis').discard.find(card=>card.id==='H004-011')?.uid,
  actions:runtimeHeroState('Vaelis').actions,staff:runtimeHeroState('Vaelis').apprenticeStaffUsedEncounter32611,
  wand:g.enemyRules1074.apprenticeWandCasts1061?.Vaelis}));
 try{
  const before=await read(owner);
  expect(before).toMatchObject({round:3,hp:1,at:'0,0',alive:1,actions:2});
  await attacker.locator('#attack').click();
  if(multi){
   const overlay=owner.locator('#reactionOverlay');
   await expect(overlay).toContainText('Rot Cloud would defeat Lyra');
   await expect(attacker.locator('#reactionOverlay')).toBeHidden();
   expect(await read(owner)).toMatchObject({hp:1,at:'0,0',alive:0,actions:2});
   await reload(room,1);
   await overlay.getByRole('button',{name:'Play Temporal Stasis (2 Actions)',exact:true}).click();
  }else{
   const stasis=owner.getByRole('dialog',{name:'Temporal Stasis',exact:true});
   await stasis.getByRole('button',{name:'Play Temporal Stasis (1 Action)',exact:true}).click();
  }
  await expect.poll(()=>read(owner)).toMatchObject({round:3,hp:1,at:'9999,9999',alive:0,actions:multi?0:1,card:expect.any(String),
   stasis:{from:'0,0',draw:true}});
  const saved=await read(owner);
  if(multi)expect(saved.wand).toEqual({cardId:'H004-011',cardUid:saved.card,round:3});
  else expect(saved.staff).toBe('stasis-rot-cloud');
  await reload(room,multi?1:0);
  expect(await read(owner)).toEqual(saved);
  await info.attach('temporal-stasis-rot-cloud',{body:JSON.stringify({before,saved}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`LT142 ${multi?'Room':'Solo'} native Q010 chooses a Ballista or the Gate and pays an actual Banner Attack`,async({browser})=>{
 const room=await setup(browser,{quest:'Q010',party:['Lyra','Aldric'],bannerOwner:'Aldric',
  tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate',revealed:true,revealResolved:true}},
  questState:{genericQuest:{id:'Q010',resolved:false,revealed:{L020:true},flags:{q010Setup:true,gateReinforced:false},
   counters:{ballistas:[8,8],gateHp:12,gateDefense:4,ballistaRepairPending:-1}}}},multi);
 const [owner]=room.pages,panel=owner.locator('#questObjectiveStatus');
 const read=page=>page.evaluate(()=>({
  actions:heroActionCount('Lyra'),round:g.round,banner:ascEnemyWorld1074.bannerAttackBonus(g,'Lyra'),
  mark:g.enemyRules1074?.receipts?.bannerAttacks1061?.Lyra??null,
  ballistas:g.campaign.genericQuest.counters.ballistas,
  gateHp:g.campaign.genericQuest.counters.gateHp,
  gateArmor:g.campaign.genericQuest.counters.gateDefense,
 }));
 try{
  const before={actions:3,round:3,banner:1,mark:null,ballistas:[8,8],gateHp:12,gateArmor:4};
  expect(await read(owner)).toEqual(before);
  await panel.getByRole('button',{name:'Attack Ballista 2 · 1 Action',exact:true}).click();
  const ballista={...before,actions:2,banner:0,mark:3,ballistas:[8,5]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(ballista);
  await panel.getByRole('button',{name:'Attack Fortress Gate · 1 Action',exact:true}).click();
  const gate={...ballista,actions:1,gateHp:11};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(gate);
  if(multi){
   const saved=await canonical(owner);
   expect(saved.enemyRules1074.receipts.bannerAttacks1061.Lyra).toBe(3);
   expect(saved.campaign.genericQuest.counters).toMatchObject({ballistas:[8,5],gateHp:11,gateDefense:4});
  }
 }finally{await room.close();}
});

for(const multi of [false,true])test(`EQ058 ${multi?'Room':'Solo'} native Q010 pays for Arcane Bolt against the Fortress Gate`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q010',party:['Lyra','Aldric'],bannerOwner:'Aldric',equipped:{Lyra:{Weapon:'EQ058'}},
  tiles:{'0,0':{id:'L020',name:'Goblin Fortress Gate',revealed:true,revealResolved:true}},
  questState:{genericQuest:{id:'Q010',resolved:false,revealed:{L020:true},flags:{q010Setup:true,gateReinforced:false},
   counters:{ballistas:[8,8],gateHp:12,gateDefense:4,ballistaRepairPending:-1}}}},multi);
 const [owner]=room.pages,panel=owner.locator('#questObjectiveStatus');
 const read=page=>page.evaluate(()=>({actions:heroActionCount('Lyra'),exhausted:ascEnemyHeroAttack1074.arcaneBallistaExhausted(g,'Lyra'),
  banner:ascEnemyWorld1074.bannerAttackBonus(g,'Lyra'),used:g.enemyRules1074?.receipts?.bannerAttacks1061?.Lyra??null,
  gateHp:g.campaign.genericQuest.counters.gateHp,armor:g.campaign.genericQuest.counters.gateDefense,
  ballistas:g.campaign.genericQuest.counters.ballistas,
  wave:ascEnemyWorld1074.all(g).map(row=>ascEnemyWorld1074.enemyId(row.en))}));
 try{
  const before=await read(owner);
  expect(before).toMatchObject({actions:3,exhausted:false,banner:1,used:null,gateHp:12,armor:4,ballistas:[8,8],wave:[]});
  const preview=await owner.evaluate(()=>ascEnemyHeroAttack1074.preview(g,'Lyra',{key:'0,0'}));
  expect(preview.breakdown).toMatchObject({equipment:6,relic:1});
  await panel.getByRole('button',{name:'Attack Fortress Gate · 1 Action',exact:true}).click();
  const paid={...before,actions:2,exhausted:true,banner:0,used:3,gateHp:Math.max(0,12-preview.attackValue),wave:['E015','E018','E018']};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  await expect(owner.locator('#log')).toContainText('against 0 Armor (Arcane Bolt)');
  await panel.getByRole('button',{name:'Attack Ballista 2 · 1 Action',exact:true}).click();
  await expect(owner.locator('#log')).toContainText('Arcane Ballista is Exhausted');
  expect(await read(owner)).toEqual(paid);
  await reload(room);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  if(multi){
   const saved=await canonical(owner);
   expect(saved.arcaneBallistaExhausted1061).toEqual({EQ058:true});
   expect(saved.campaign.genericQuest.counters.gateHp).toBe(paid.gateHp);
  }
  await info.attach('q010-arcane-bolt',{body:JSON.stringify({before,preview,paid}),contentType:'application/json'});
 }finally{await room.close();}
});

test('LT142 Room native progression applies the Banner to Kael’s Perfect Sequence',async({browser},info)=>{
 const round=3;
 const room=await setup(browser,{party:['Kael','Aldric'],bannerOwner:'Aldric',round,turnActions:{Kael:1},heroLevels:{Kael:15},heroXp:{Kael:11900},
  kaelSequenceActions:['Attack','Move','Search'],
  questState:{levelRuntime3360:{quest:'Q003',round,hero:{Kael:{used:{},round:{actionTypes:['Attack','Move','Search']},buff:{}}}}},
  tiles:{'0,0':{id:'L001'},'1,0':{id:'L007'},'2,0':{id:'L001'}},equipped:{Kael:{Weapon:'EQ054'}},
  enemies:[{id:'E018',key:'2,0',patch:{hp:40,max:40}}]},true);
 const [owner]=room.pages,sequence=owner.locator('#heroAbilities3360 [data-lv3360="15"]');
 const read=page=>page.evaluate(()=>({hp:g.tiles['2,0'].enemies[0].hp,actions:heroActionCount('Kael'),
  copy:ascEnemyHeroAttack1074.reloadableCrossbow(g,'Kael')?.copy,
  unloaded:ascEnemyHeroAttack1074.crossbowUnloaded(g,'Kael'),
  used:ascEnemyWorld1074.state(g).receipts.bannerAttacks1061?.Kael??null}));
 try{
  const before=await read(owner);
  const quote=await owner.evaluate(()=>{
   const withBanner=ascEnemyHeroAttack1074.preview(g,'Kael',{key:'2,0'});
   const without=structuredClone(g);without.inventory.Aldric=[];
   const withoutBanner=ascEnemyHeroAttack1074.preview(without,'Kael',{key:'2,0'});
   return {attack:withBanner.attackValue,bonus:withBanner.attackValue-withoutBanner.attackValue,relic:withBanner.breakdown.relic};
  });
  expect(quote).toMatchObject({bonus:1,relic:1});
  expect(before.copy).toBe('EQ054:copy:native-kael-crossbow');
  expect(before.unloaded).toBe(false);
  await expect(sequence).toBeEnabled();
  await sequence.evaluate(button=>button.click());
  await owner.getByRole('dialog',{name:'Perfect Sequence',exact:true}).getByRole('button',{name:'Repeat Attack',exact:true}).click();
  const expected={...before,hp:40-quote.attack,unloaded:true,used:3};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  await expect(sequence).toBeDisabled();
  await reload(room,0);
  await expect.poll(()=>read(owner)).toEqual(expected);
  await expect(sequence).toBeDisabled();
  await info.attach('perfect-sequence-heavy-crossbow',{
   body:JSON.stringify({before,expected},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const item of [null,'EQ143','EQ134'])
test(`${item?item+' ':''}No Witnesses native ${multi?'hosted':'solo'} paid knockout unlocks two legal moves and one free Basic Attack`,async({browser},info)=>{
 const openingActions=1,paidActions=openingActions-1,firstVisit=!multi&&!item;
 const tempo=item==='EQ143',daggers=item==='EQ134';
 const room=await setup(browser,{party:['Lyra','Aldric'],heroLevels:{Lyra:15},heroXp:{Lyra:11900},turnActions:{Lyra:openingActions},
  ...(tempo?{equipped:{Lyra:{Accessory:['EQ143']}}}:daggers?{equipped:{Lyra:{Weapon:'EQ134'}}}:{}),
  tiles:{'0,0':{id:'L001',name:'Origin'},'1,0':{id:firstVisit?'L002':'L001',name:'Scout Road',
   ...(firstVisit?{visited:false,firstVisitUsed:false,firstVisitTriggered:false}:{})},'2,0':{id:'L001',name:'Overlook'}},
  enemies:[{id:'E001',patch:{hp:1,max:1,armor:0}},
   ...(!multi?[{id:'E003',key:'2,0',patch:{name:'Spare Goblin',hp:20,max:20,armor:0}}]:[]),
   {id:'E002',key:'2,0',patch:{hp:20,max:20,armor:0}}]},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({
  actions:heroActionCount('Lyra'),tile:ascEnemyWorld1074.key(heroPos('Lyra')),
  foes:ascEnemyWorld1074.all(g).map(row=>[ascEnemyWorld1074.enemyId(row.en),row.en.hp]),
  hostedPending:ascLyraNoWitnesses1061.pending(g)?.moves??null,
  used:mpMode==='remote'?ascLyraNoWitnesses1061.used(g):ascLevel3360.state().hero.Lyra?.used?.noWitnesses===true,
 }));
 const receipt=page=>page.evaluate(id=>g.enemyRules1074.receipts.starterAttackBonuses1061?.Lyra?.[id]??null,item);
 const button=page=>page.locator('#heroAbilities3360')
  .getByRole('button',{name:'Resolve No Witnesses',exact:true});
 const hostedChoice=owner.getByRole('dialog',{name:'No Witnesses — Move or make a free Basic Attack',exact:true});
 try{
  const spare=multi?[]:[['E003',20]],survivors=[...spare,['E002',20]];
  const before={actions:openingActions,tile:'0,0',foes:[['E001',1],...survivors],hostedPending:null,used:false};
  expect(await read(owner)).toEqual(before);
  expect(await receipt(owner)).toBeNull();
  const seen=[];
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{
   const message=dialog.message();
   seen.push({kind:dialog.type(),message});
   return dialog.dismiss();
  });
  const targetName=await owner.evaluate(()=>g.tiles['2,0'].enemies.find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E002').name);
  if(peer){
   await expect(button(peer)).toHaveCount(0);
   await owner.evaluate(()=>{
    window.noWitnessesNativeSource=[];
    const send=WebSocket.prototype.send;
    WebSocket.prototype.send=function(packet){
     const message=JSON.parse(packet);
     if(message.type==='TURN_COMMAND'&&message.data?.delta<0||message.type==='COMBAT_COMMAND')
      window.noWitnessesNativeSource.push({type:message.type,delta:message.data?.delta,reason:message.data?.reason});
     return send.apply(this,arguments);
    };
   });
  }
  await owner.locator('#attack').click();
  if(multi){
   await expect.poll(()=>read(owner)).toEqual({...before,actions:paidActions,foes:[['E002',20]],hostedPending:[]});
   expect(await receipt(owner)).toBeNull();
   const source=await owner.evaluate(()=>window.noWitnessesNativeSource);
   expect(source[0]).toMatchObject({type:'TURN_COMMAND',delta:-1,reason:'no-witnesses-attack-payment'});
   expect(source[1]?.type).toBe('COMBAT_COMMAND');
   await expect(button(owner)).toBeVisible();await expect(button(peer)).toHaveCount(0);
   await button(owner).click();
   await hostedChoice.getByRole('button',{name:'Move to Scout Road',exact:true}).click();
   await expect.poll(()=>read(owner)).toEqual({...before,actions:paidActions,tile:'1,0',foes:[['E002',20]],hostedPending:['1,0'],used:true});
   await reload(room,0);
   await button(owner).click();
   await hostedChoice.getByRole('button',{name:'Move to Overlook',exact:true}).click();
   await expect.poll(()=>read(owner)).toEqual({...before,actions:paidActions,tile:'2,0',foes:[['E002',20]],hostedPending:['1,0','2,0'],used:true});
   await button(owner).click();
   await expect(hostedChoice.getByRole('button',{name:/^Move to /})).toHaveCount(0);
   await hostedChoice.getByRole('button',{name:`Basic Attack ${targetName} · Overlook`,exact:true}).click();
   await expect(button(owner)).toHaveCount(0);
   await expect(button(peer)).toHaveCount(0);
  }else{
   await expect.poll(()=>read(owner)).toEqual({...before,actions:paidActions,foes:survivors});
   const offer=owner.getByRole('dialog',{name:'No Witnesses',exact:true});
   await offer.getByRole('button',{name:'Take No Witnesses',exact:true}).click();
   const moveOne=owner.getByRole('dialog',{name:'No Witnesses — Move 1 of up to 2',exact:true});
   const moveTwo=owner.getByRole('dialog',{name:'No Witnesses — Move 2 of up to 2',exact:true});
   await expect(moveOne.getByRole('button',{name:'Stop Moving',exact:true})).toBeVisible();
   await moveOne.getByRole('button',{name:'Move to Scout Road',exact:true}).click();
   if(firstVisit){
    const arrival=owner.locator('#firstVisitDialog1061');
    await expect(arrival.getByRole('heading',{name:'An Opening in the Brush',exact:true})).toBeVisible();
    await expect(moveTwo).toHaveCount(0);
    await arrival.getByRole('button',{name:'Decline this feature',exact:true}).click();
   }
   await expect(moveTwo.getByRole('button',{name:'Stop Moving',exact:true})).toBeVisible();
   await moveTwo.getByRole('button',{name:'Move to Overlook',exact:true}).click();
   const chooser=owner.getByRole('dialog',{name:'No Witnesses — choose target',exact:true});
   await expect(chooser.getByRole('button',{name:'Spare Goblin',exact:true})).toBeVisible();
   await chooser.getByRole('button',{name:targetName,exact:true}).click();
  }
  const expected={actions:paidActions,tile:'2,0',foes:[...spare,['E002',16-Number(!!item)-2*Number(daggers)]],hostedPending:null,used:true};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  expect(seen).toEqual([]);
  const spent=await receipt(owner);
  const round=await owner.evaluate(()=>g.round);
  expect(spent).toEqual(item?{round,eventId:multi?null:expect.any(String)}:null);
  if(peer)await expect.poll(()=>receipt(peer)).toEqual(spent);
  await reload(room,0);
  await expect.poll(()=>read(owner)).toEqual(expected);
  await expect.poll(()=>receipt(owner)).toEqual(spent);
  if(item)await info.attach('no-witnesses-starter-equipment',{body:JSON.stringify({before,expected,spent}),
   contentType:'application/json'});
 }finally{await room.close();}
});

for(const [hero,cardId,name,cost] of [['Aldric','H001-010','Brace',2],['Lyra','H002-010','Uncanny Reflexes',1]])
for(const weapon of ['EQ133','EQ134'])test(`${weapon} native ${name} uses its paid original-attacker Basic in solo and room`,async({browser},info)=>{
 test.setTimeout(90000);
 const other=hero==='Aldric'?'Lyra':'Aldric';
 for(const multi of [false,true]){
  const room=await setup(browser,{party:multi?[other,hero]:[hero],actor:hero,cards:{[hero]:[cardId]},
   deckCards:{[hero]:Array.from({length:8},(_,index)=>cardId.slice(0,5)+String(index+1).padStart(3,'0'))},
   heroes:{[other]:{key:'2,0'}},equipped:{[hero]:{Weapon:weapon,Shield:null}},
   enemies:[{id:'E009',patch:{attack:9,hp:24,max:24,maxHp:24}}]},multi);
  const [worker]=room.pages,owner=room.pages[multi?1:0],dialogs=[];
  let completion;
  try{
   for(const page of room.pages){
    await page.evaluate(()=>{Math.random=()=>0.99;});
    page.removeAllListeners('dialog');
    page.on('dialog',dialog=>{
     const message=dialog.message();
     dialogs.push({owner:page===owner,message});
     if(dialog.type()==='prompt')return dialog.accept('1');
     return dialog.dismiss();
    });
   }
   const view=page=>page.evaluate(({hero,cardId,weapon})=>{
    const unit=ascStatusRules33627.body(g,hero);
    const enemy=g.tiles['0,0'].enemies.find(en=>enemyId322(en)==='E009');
    const held=hero==='Aldric'?g.heroHand:g.lyraHand,discard=hero==='Aldric'?g.heroDiscard:g.lyraDiscard;
    return {round:g.round,health:unit.hp,enemyHp:enemy?.hp,held:held.find(card=>card.id===cardId)??null,
     discarded:discard.filter(card=>card.id===cardId).map(card=>card.uid),
     used:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]?.[weapon]??null,
     ordinary:enemy&&Math.max(1,heroAttackValueFor(hero)-effArmor(enemy))};
   },{hero,cardId,weapon});
   const before=await view(owner);
   expect(before.held).toMatchObject({id:cardId,cost,speed:'Reaction'});
   expect(before).toMatchObject({enemyHp:24,used:null});
   completion=finishRound(room);completion.catch(()=>{});
   if(hero==='Aldric'){
    const reaction=owner.locator('#reactionOverlay');
    await reaction.getByRole('button',{name:/Use Brace/}).click();
    if(multi){
     await expect(worker.locator('#reactionOverlay')).toBeHidden();
     await reaction.getByRole('button',{name:'Make basic Attack',exact:true}).click();
    }else await answerSoloBraceCounter(owner);
   }else{
    if(multi)await expect(uncannyReflexesPicker(worker)).toHaveCount(0);
    await answerUncannyReflexes(owner);
   }
   await completion;
   for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject({
    round:before.round+1,enemyHp:before.enemyHp-before.ordinary-1,held:null,discarded:[before.held.uid],
    used:{round:before.round,eventId:expect.any(String)},
   });
   const after=await view(owner);
   expect(after.health).toBeLessThan(before.health);
   if(hero==='Aldric')expect(before.health-after.health).toBeGreaterThan(2);
   if(multi){
    const offers=await owner.evaluate(({hero,cardId})=>enemyAudit1074.packets.filter(packet=>
     packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.hero===hero&&
      (packet.data.ability?.startsWith(cardId)||packet.data.lyraStage==='declare')).map(packet=>packet.data),{hero,cardId});
    expect(offers).toHaveLength(hero==='Aldric'?2:1);
    expect(offers.every(offer=>offer.responderRole===hero&&offer.resolverRole===other)).toBe(true);
    const saved=await canonical(owner);
    expect(saved.enemyRules1074.receipts.starterAttackBonuses1061[hero][weapon]).toEqual(after.used);
    await reload(room,1,{claimTurn:false});
    await expect.poll(()=>view(owner)).toEqual(after);
   }
   expect(dialogs.some(row=>row.message.includes('Uncanny Reflexes'))).toBe(false);
   await info.attach(`${hero}-${weapon}-${multi?'hosted':'solo'}`,{
    body:JSON.stringify({before,after},null,2),contentType:'application/json'});
  }finally{await room.close();}
 }
});

for(const multi of [false,true])test(`EQ015 ${multi?'room':'solo'} native Uncanny Reflexes sunders the original surviving attacker`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-010';
 const room=await setup(browser,{party:multi?['Aldric',hero]:[hero],actor:hero,cards:{Lyra:[cardId]},
  deckCards:{Lyra:['H002-001','H002-002','H002-003','H002-004','H002-005','H002-006','H002-007','H002-008']},
  heroes:{Aldric:{key:'2,0'}},equipped:{Lyra:{Weapon:'EQ015'}},activeEncounterToken:'eq015-uncanny-native',
  enemies:[{id:'E009',patch:{attack:9,hp:24,max:24,maxHp:24,armor:2}}]},multi);
 const [worker]=room.pages,owner=room.pages[multi?1:0],prompts=[];
 const read=page=>page.evaluate(cardId=>{
  const W=ascEnemyWorld1074,enemy=g.tiles['0,0'].enemies.find(en=>W.enemyId(en)==='E009');
  return {round:g.round,health:g.lyra.hp,actions:g.lyra.actions,held:g.lyraHand.find(card=>card.id===cardId)?.uid??null,
   spent:g.lyraDiscard.filter(card=>card.id===cardId).map(card=>card.uid),
   target:{id:enemy?.roomEnemyId3301||enemy?.enemyUid1074,hp:enemy?.hp,armor:enemy&&effArmor(enemy)},
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 },cardId);
 try{
  for(const page of room.pages){
   await page.evaluate(()=>{Math.random=()=>0.99;});
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    prompts.push(dialog.message());
    return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
   });
  }
  await worker.evaluate(cardId=>{
   const prior=window.lyraAttackEnemy;
   window.lyraAttackEnemy=function(enemy,label){
    const paid={actions:g.lyra.actions,held:g.lyraHand.some(card=>card.id===cardId),
     discarded:g.lyraDiscard.find(card=>card.id===cardId)?.uid,enemyHp:enemy.hp};
    const result=prior.apply(this,arguments);
    if(label==='Uncanny Reflexes counterattack')enemyAudit1074.uncannySundering={...paid,after:enemy.hp};
    return result;
   };
  },cardId);
  const before=await read(owner);
  expect(before).toMatchObject({held:expect.any(String),spent:[],target:{id:expect.any(String),hp:24,armor:2},uses:[]});
  const round=finishRound(room);
  const reaction=uncannyReflexesPicker(owner);
  await expect(reaction).toBeVisible();
  if(multi)await expect(uncannyReflexesPicker(worker)).toHaveCount(0);
  expect(await read(worker)).toMatchObject({health:before.health,held:before.held,actions:before.actions});
  await answerUncannyReflexes(owner);
  await round;
  const paid=await worker.evaluate(()=>enemyAudit1074.uncannySundering);
  expect(paid).toMatchObject({actions:before.actions-1,held:false,discarded:before.held,enemyHp:24});
  expect(paid.after).toBeGreaterThan(0);
  expect(paid.after).toBeLessThan(paid.enemyHp);
  expect(prompts.some(message=>message.includes('Uncanny Reflexes'))).toBe(false);
  const expected={round:before.round+1,held:null,spent:[before.held],target:{...before.target,hp:paid.after,armor:1},
   uses:[{hero,enemyId:before.target.id,eventId:expect.any(String),applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const after=await read(owner);
  expect(after.health).toBeLessThan(before.health);
  if(multi){
   const proof=await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.sunderingBlow)?.data);
   expect(proof).toMatchObject({strike:{hero,cardUid:before.held,sourceEnemyId:before.target.id,targetId:before.target.id,
    beforeHp:24,afterHp:paid.after},sunderingBlow:{...after.uses[0],encounter:expect.any(String)}});
   const wire=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.data?.lyraStage==='settle-counter')?.data.strike);
   expect(wire.payment).toMatchObject({cardUid:before.held,before:before.actions,after:before.actions-1,discarded:true});
   await reload(room,1,{claimTurn:false});
   await expect.poll(()=>read(owner)).toMatchObject(expected);
  }else await reload(room);
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  await info.attach('eq015-uncanny-reflexes-sundering',{body:JSON.stringify({before,paid,after}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])test(`EQ058 ${multi?'Room':'Solo'} native Uncanny Reflexes fires one paid Arcane Ballista shot`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-010',barrier={name:'Barrier',remaining:2};
 const room=await setup(browser,{party:multi?['Aldric',hero]:[hero],actor:hero,cards:{Lyra:[cardId]},
  deckCards:{Lyra:['H002-001','H002-002','H002-003','H002-004','H002-005','H002-006','H002-007','H002-008']},
  heroes:{Aldric:{key:'2,0'}},equipped:{Lyra:{Weapon:'EQ058'}},
  enemies:[{id:'E009',patch:{attack:9,hp:24,max:24,maxHp:24,armor:18,conditions:[barrier]}}]},multi);
 const [worker]=room.pages,owner=room.pages[multi?1:0],prompts=[];
 const view=page=>page.evaluate(cardId=>{
  const enemy=g.tiles['0,0'].enemies.find(en=>enemyId322(en)==='E009');
  return {round:g.round,health:g.lyra.hp,hp:enemy?.hp,barrier:enemy?.conditions.find(condition=>ascStatusRules33627.name(condition)==='Barrier'),
   actions:g.lyra.actions,exhausted:g.arcaneBallistaExhausted1061??null,
   held:g.lyraHand.find(card=>card.id===cardId)?.uid??null,discarded:g.lyraDiscard.filter(card=>card.id===cardId).map(card=>card.uid)};
 },cardId);
 try{
  for(const page of room.pages){
   await page.evaluate(()=>{Math.random=()=>0.99;});
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    prompts.push(dialog.message());
    return dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss();
   });
  }
  await worker.evaluate(()=>{
   const prior=window.lyraAttackEnemy;
   window.lyraAttackEnemy=function(enemy,label){
    const actions=g.lyra.actions,before=enemy.hp;
    const result=prior.apply(this,arguments);
    if(label==='Uncanny Reflexes counterattack')enemyAudit1074.uncannyBallista={actions,before,after:enemy.hp,
     exhausted:ascEnemyHeroAttack1074.arcaneBallistaExhausted(g,'Lyra')};
    return result;
   };
  });
  const before=await view(owner);
  expect(before).toMatchObject({hp:24,barrier,exhausted:null,held:expect.any(String),discarded:[]});
  const value=await owner.evaluate(()=>heroAttackValueFor('Lyra'));
  const round=finishRound(room);
  const reaction=uncannyReflexesPicker(owner);
  await expect(reaction).toBeVisible();
  if(multi)await expect(uncannyReflexesPicker(worker)).toHaveCount(0);
  expect(await view(worker)).toMatchObject({health:before.health,held:before.held,actions:before.actions});
  await answerUncannyReflexes(owner);
  await round;
  const paid=await worker.evaluate(()=>enemyAudit1074.uncannyBallista);
  expect(paid).toEqual({actions:before.actions-1,before:24,after:24-value,exhausted:true});
  expect(prompts.some(message=>message.includes('Uncanny Reflexes'))).toBe(false);
  for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject({round:before.round+1,hp:paid.after,
   barrier,held:null,discarded:[before.held]});
  expect((await view(owner)).health).toBeLessThan(before.health);
  if(multi){
   const saved=await canonical(owner);
   expect(saved.arcaneBallistaExhausted1061).toEqual({EQ058:true});
   const wire=await worker.evaluate(()=>enemyAudit1074.sent.find(message=>message.data?.lyraStage==='settle-counter')?.data.strike);
   expect(wire).toMatchObject({payment:{cardUid:before.held,before:before.actions,after:before.actions-1},
    attack:{weaponId:'EQ058',damageType:'Force',weaponAttack:true,arcaneBallista1061:{copy:'EQ058',cardUid:before.held}}});
   await reload(room,1,{claimTurn:false});
   await expect.poll(()=>view(owner)).toMatchObject({exhausted:{EQ058:true},hp:paid.after});
   await claim(room,hero);
   for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject({exhausted:null,hp:paid.after});
  }
  await info.attach('arcane-ballista-uncanny-reflexes',{body:JSON.stringify({before,paid,after:await view(owner)}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const [weapon,multi,mode] of [['EQ054',false,'same'],['EQ054',true,'distinct'],['EQ058',false,'distinct'],['EQ058',true,'same']])
test(`${weapon} ${multi?'Room':'Solo'} native Twin Blades stops after the first physical Crossbow shot (${mode})`,async({browser},info)=>{
 const hero='Lyra',ballista=weapon==='EQ058',barrier={name:'Barrier',remaining:2};
 const room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],turnActions:{Lyra:4},
  equipped:{Lyra:{Weapon:weapon}},cards:{Lyra:['H002-004','H002-004']},
  enemies:['First Twin Target','Second Twin Target'].map(name=>({id:'E001',
   patch:{name,hp:24,max:24,armor:ballista?12:4,conditions:ballista?[barrier]:[]}}))},multi);
 const [owner]=room.pages,button=owner.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}),prompts=[];
 const view=page=>page.evaluate(()=>({actions:g.lyra.actions,hp:g.tiles['0,0'].enemies.map(enemy=>enemy.hp),
  barriers:g.tiles['0,0'].enemies.map(enemy=>enemy.conditions.find(condition=>ascStatusRules33627.name(condition)==='Barrier')??null),
  unavailable:ascEnemyHeroAttack1074.twinBladesWeaponError(g,'Lyra'),
  hand:g.lyraHand.filter(card=>card.id==='H002-004').map(card=>card.uid),discard:g.lyraDiscard.filter(card=>card.id==='H002-004').map(card=>card.uid)}));
 try{
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  const before=await view(owner);
  expect(before).toEqual({actions:4,hp:[24,24],barriers:ballista?[barrier,barrier]:[null,null],unavailable:null,
   hand:[expect.any(String),expect.any(String)],discard:[]});
  await button.first().click();
  await finishTwinBlades(owner,mode,2,mode==='same'?[0]:[1,0]);
  const hp=[24,24];hp[mode==='same'?0:1]-=ballista?10:7;
  const reason=ballista?/Arcane Ballista is Exhausted/:/Reload the Heavy Crossbow/;
  for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject({actions:2,hp,barriers:before.barriers,
   unavailable:expect.stringMatching(reason),hand:[before.hand[1]],discard:[before.hand[0]]});
  const after=await view(owner);
  await button.click();
  await expect(owner.locator('#log')).toContainText(reason);
  await expect(owner.getByRole('dialog',{name:/Twin Blades/})).toHaveCount(0);
  expect(prompts).toEqual([]);
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(after);
  if(multi){
   const cast=await owner.evaluate(()=>enemyAudit1074.commands.find(row=>row.message.data?.weaponAttack33621?.twinBlades1061)?.message.data);
   expect(cast.weaponAttack33621.twinBlades1061).toMatchObject({mode,cardUid:before.hand[0]});
   expect(cast.enemyEvents1074).toHaveLength(1);
   expect(cast.enemyEvents1074[0].attack).toMatchObject({weaponId:weapon,
    ...(ballista?{damageType:'Force',arcaneBallista1061:{copy:weapon,cardUid:before.hand[0]}}:{})});
   const saved=await canonical(owner);
   expect(ballista?saved.arcaneBallistaExhausted1061:saved.explosiveCrossbow1061).toEqual({[weapon]:true});
  }
  await reload(room);
  for(const page of room.pages)await expect.poll(()=>view(page)).toEqual(after);
  await info.attach('twin-blades-physical-crossbow',{body:JSON.stringify({before,after,prompts}),contentType:'application/json'});
 }finally{await room.close();}
});

for(const multi of [false,true])for(const shield of [true,false])test(
 `${multi?'Room':'Solo'}: ${shield?'Bone Shield':'Dead Interpose'} pays Mordren’s chosen card and Servant before an Enemy hit`,
 async({browser},info)=>{
 const hero='Mordren',victim=shield?hero:'Aldric',name=shield?'Bone Shield':'Dead Interpose',cardId=shield?'H014-012':'H014-013';
 const room=await setup(browser,{party:['Aldric',hero],actor:'Aldric',
  heroes:{Aldric:{hp:shield?13:5,maxHp:14},[hero]:{hp:shield?5:12,maxHp:12}},
  heroXp:{[hero]:200},heroLevels:{[hero]:2},turnActions:{Aldric:2,[hero]:2},
  cards:{[hero]:shield?[cardId,cardId]:[cardId]},
  deckCards:{[hero]:['H014-001','H014-002','H014-003','H014-004','H014-005','H014-006','H014-007','H014-008']},
  boneServants:['0,0','0,0'],firstServantWounded:true,
  enemies:[{id:'E003',key:'1,0',patch:{hp:24,max:24,move:0,attack:4}}],
 },multi);
 const [worker,owner=worker]=room.pages,cardNumber=shield?2:1,reduction=shield?4:3;
 let roundCompletion;
 const read=(game,victim)=>{
  const mordren=game.heroRuntimeStates.Mordren;
  return {round:game.round,hp:victim==='Mordren'?mordren.hp:game.hp,
   hand:mordren.hand.map(card=>card.uid),discard:mordren.discard.map(card=>card.uid),
   bones:game.heroCreatedPieces3294.filter(piece=>piece.type==='bone').map(({id,hp,locationKey})=>({id,hp,locationKey})),
   retired:game.boneRetired1071||[]};
 };
 const state=async page=>read(await page.evaluate(()=>serializableGameState().game),victim);
 try{
  const before=await state(owner),[wounded,chosen]=before.bones,pay=before.hand[cardNumber-1];
  expect([wounded.hp,chosen.hp]).toEqual([1,2]);
  if(!multi)await worker.evaluate(()=>{Math.random=()=>0.01});
  roundCompletion=finishRound(room);
  roundCompletion.catch(()=>{});
  if(!shield){
   // Finish Aldric’s ordinary declaration window before Mordren sees the damage.
   await expect(worker.locator('#reactionText')).toContainText('attacking Aldric');
   await worker.locator('#declineReaction').click();
  }
  const group=owner.getByRole('group',{name:'Bone Servant Reaction choices'});
  await expect(group).toBeVisible({timeout:12000});
  if(multi)await expect(worker.getByRole('group',{name:'Bone Servant Reaction choices'})).toHaveCount(0);
  const warning=await owner.locator('#reactionText').innerText();
  expect(warning).toMatch(new RegExp(`would deal \\d+ damage to ${shield?hero:"(?:Sir )?Aldric"}`));
  const damage=Number(/would deal (\d+) damage/.exec(warning)[1]);
  await group.getByRole('button',{name:`${name} · card ${cardNumber} · Bone Servant 2 (2/2 Health)`,exact:true}).click();
  await roundCompletion;
  const after=await state(owner);
  expect(after.hp).toBe(before.hp-Math.max(0,damage-reduction));
  expect(after.bones).toEqual([wounded]);
  expect(after.retired).toContain(chosen.id);
  expect(after.discard).toContain(pay);
  expect(after.hand).not.toContain(pay);
  if(shield)expect(after.hand).toContain(before.hand[0]);
  if(multi){
   const canonicalState=await canonical(worker);
   expect(read(canonicalState,victim)).toEqual(after);
   const response=await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>
    packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.boneProtection1071)?.data);
   expect(response).toMatchObject({answeredBy:hero,boneProtection1071:{hero,victim,cardUid:pay,pieceId:chosen.id,
    prevented:Math.min(damage,reduction),damage:Math.max(0,damage-reduction),cost:1}});
  }
  await reload(room,multi?1:0,{claimTurn:false});
  expect(await state(owner)).toEqual(after);
  await info.attach('mordren-paid-bone-protection',{contentType:'application/json',
   body:JSON.stringify({warning,before,after,cardId,pay,chosen},null,2)});
 }finally{await room.close();await roundCompletion?.catch(()=>{})}
});

for(const multi of [false,true])for(const shield of [true,false])test(
 `${multi?'Room':'Solo'}: ${shield?'Bone Shield':'Dead Interpose'} spends one retained Action on a Burning end tick`,
 async({browser},info)=>{
 const hero='Mordren',victim=shield?hero:'Aldric',name=shield?'Bone Shield':'Dead Interpose',cardId=shield?'H014-012':'H014-013';
 const room=await setup(browser,{party:[hero,'Aldric','Lyra'],actor:multi?hero:victim,threeClients:true,
  heroes:{[victim]:{hp:7,maxHp:12,conditions:['Burning']}},
  heroXp:{[hero]:200},heroLevels:{[hero]:2},turnActions:{Aldric:2,[hero]:2},
  cards:{[hero]:[cardId]},deckCards:{[hero]:['H014-001','H014-002','H014-003','H014-004','H014-005','H014-006']},
  boneServants:['0,0','0,0'],firstServantWounded:true,
 },multi);
 const [owner,ally=owner]=room.pages,actor=shield?owner:ally,native=[];
 const read=page=>page.evaluate(({hero,victim})=>{
  const mordren=ascStatusRules33627.body(g,hero),target=ascStatusRules33627.body(g,victim);
  return {round:g.round,actions:mordren.actions,hp:target.hp,hand:mordren.hand.map(card=>card.uid),
   discard:mordren.discard.map(card=>card.uid),retired:g.boneRetired1071||[],
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp,locationKey})=>({id,hp,locationKey}))};
 },{hero,victim});
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss();});
  }
  if(multi&&!shield){
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await claim(room,victim);
  }
  const before=await read(actor),[wounded,chosen]=before.bones,pay=before.hand.find(uid=>uid.includes(cardId));
  expect([wounded.hp,chosen.hp]).toEqual([1,2]);
  expect(before.actions).toBeGreaterThan(0);
  expect(pay).toBeTruthy();
  await actor.evaluate(multi=>multi?ascRoomTurn33618.end():passHero32521(),multi);
  const choice=owner.getByRole('dialog',{name:'Bone Servant protection'});
  await expect(choice).toContainText('would suffer 1 Burning damage');
  expect(await read(actor)).toEqual(before);
  if(multi){
   await expect(room.pages[2].getByRole('dialog',{name:'Bone Servant protection'})).toHaveCount(0);
   if(actor!==owner)await expect(actor.getByRole('dialog',{name:'Bone Servant protection'})).toHaveCount(0);
  }else expect(await actor.evaluate(()=>!!g.passedHeroes32521?.[controlledHero()])).toBe(false);
  const warning=await choice.textContent();
  await choice.getByRole('button',{name:new RegExp(`${name}.*2/2 Health`)}).click();
  const after={...before,actions:before.actions-1,hand:before.hand.filter(uid=>uid!==pay),
   discard:[...before.discard,pay],bones:[wounded],retired:[chosen.id]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await expect(choice).toBeHidden();expect(native).toEqual([]);
  if(multi){
   const wire=await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='BONE_END_STATUS_OFFER1071')?.data);
   expect(wire).toMatchObject({status:'Burning',damage:1,victim});
   const saved=await canonical(owner);
   expect(saved.boneRetired1071).toEqual([chosen.id]);
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('mordren-paid-burning-end-status',{contentType:'application/json',
   body:JSON.stringify({name,victim,before,after,warning},null,2)});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Falling Scree pays both selected Bone protections before simultaneous site damage`,
 async({browser},info)=>{
 const hero='Mordren',actorHero='Aldric';
 const room=await setup(browser,{quest:'Q025',party:[actorHero,hero],actor:actorHero,questState:{c3Instability:2},
  heroXp:{[hero]:200},heroLevels:{[hero]:2},turnActions:{Aldric:2,[hero]:2},
  heroes:{Aldric:{hp:8,maxHp:12},[hero]:{hp:8,maxHp:12}},
  cards:{[hero]:['H014-013','H014-012']},boneServants:['0,0','0,0'],firstServantWounded:true,
  encounterCard:'EN046',encounterFixedSeverity:7,
  tiles:{'0,0':{name:'Falling Scree Mountain',terrain:'Mountain',traits:['Mountain'],revealed:true}},
 },multi);
 const [actor,owner=actor]=room.pages,prompts=[];
 const read=page=>page.evaluate(()=>{
  const m=runtimeHeroState('Mordren');
  return {aldric:g.hp,mordren:m.hp,actions:m.actions,hand:m.hand.map(card=>card.uid),discard:m.discard.map(card=>card.uid),
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp,locationKey})=>({id,hp,locationKey})),retired:g.boneRetired1071||[],
   caveIn:ascEncounterEffects1070.hazardsAt(g,'0,0').filter(hazard=>hazard.kind==='cave-in').length,
   encDiscard:g.encDiscard.filter(card=>card.id==='EN046').length};
 });
 try{
  actor.removeAllListeners('dialog');
  actor.on('dialog',dialog=>{
   const message=dialog.message();prompts.push(message);
   if(!multi&&message.includes('before Falling Scree damage')){
    const search=prompts.length===1?'Aldric · Dead Interpose':'Mordren · Bone Shield';
    const line=message.split('\n').find(line=>line.includes(search)&&(prompts.length!==1||line.includes('2/2 Health')));
    return dialog.accept(line?.match(/^\s*(\d+)/)?.[1]);
   }
   return dialog.dismiss();
  });
  const before=await read(owner),[wounded,healthy]=before.bones,[interpose,shield]=before.hand;
  expect([wounded.hp,healthy.hp]).toEqual([1,2]);
  await actor.evaluate(()=>{startEncounter('Travel',{x:0,y:0,hero:'Aldric'});});
  await expect(actor.locator('#encName')).toHaveText('Falling Scree');
  const resolve=actor.locator('#resolveEnc');
  await resolve.click();
  if(multi){
   const panel=owner.locator('.hazard-owner-choice1070');
   await expect(panel.getByRole('button',{name:/Aldric · Dead Interpose.*2\/2 Health/})).toBeVisible();
   await expect(actor.locator('.hazard-owner-choice1070').getByRole('button',{name:/Dead Interpose/})).toHaveCount(0);
   expect(await read(owner)).toEqual(before);
   const healthyChoice=panel.getByRole('button',{name:/Aldric · Dead Interpose.*2\/2 Health/});
   await healthyChoice.click();
   await expect(healthyChoice).toHaveCount(0);
   await expect(panel.getByRole('button',{name:/Mordren · Bone Shield.*1\/2 Health/})).toBeVisible();
   await reload(room,1,{claimTurn:false});
   await expect(panel.getByRole('button',{name:/Mordren · Bone Shield.*1\/2 Health/})).toBeVisible();
   await expect(healthyChoice).toHaveCount(0);
   await panel.getByRole('button',{name:/Mordren · Bone Shield.*1\/2 Health/}).click();
   await expect(panel.getByRole('button',{name:/Bone Shield/})).toHaveCount(0);
   expect(await read(owner)).toEqual(before);
   await resolve.click();
  }
  const after={...before,actions:before.actions-2,hand:[],discard:[interpose,shield],bones:[],
   retired:[healthy.id,wounded.id],caveIn:1,encDiscard:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('falling-scree-simultaneous-paid-protection',{contentType:'application/json',
   body:JSON.stringify({before,after,prompts},null,2)});
 }finally{await room.close()}
});

for(const mode of ['solo','room with declined protection','room with paid protection'])test(
 `EQ108 EN046 native ${mode} resolves the single Falling Scree wearer after protection`,async({browser},info)=>{
 const multi=mode!=='solo',protectedHit=mode==='room with paid protection';
 const room=await setup(browser,{quest:'Q025',party:multi?['Aldric','Mordren']:['Aldric'],actor:'Aldric',
  questState:{c3Instability:2,activeEvent:'WE009'},turnActions:{Aldric:3,Mordren:2},
  heroes:{Aldric:{hp:8,maxHp:12},Mordren:{hp:8,maxHp:12}},heroLevels:{Mordren:2},heroXp:{Mordren:200},
  cards:{Aldric:['H001-001'],...(multi?{Mordren:['H014-013']}:{})},boneServants:multi?['0,0']:[],
  equipped:{Aldric:{Accessory:['EQ108']}},equippedInstances:{Aldric:{'Accessory:0':{
   id:'EQ108',kind:'equipment',key:'equipment:EQ108',qty:1,instanceId:'native-scree-cloak',
  }}},encounterCard:'EN046',encounterFixedSeverity:1,
  tiles:{'0,0':{id:'L095',name:'Outer Mine',terrain:'Mine',traits:['Ironspine','Mine'],revealed:true,edges:{S:1}},
   '0,1':{id:'L094',name:'Stonegate Pass',terrain:'Mountain',traits:['Ironspine','Mountain'],revealed:true,edges:{N:1}}},
 },multi);
 const [wearer,mordren]=room.pages;
 const read=page=>page.evaluate(()=>{
  const actor=g.inventory.Aldric||[],owner=partyHeroes().includes('Mordren')?runtimeHeroState('Mordren'):null;
  return {hp:g.hp,position:ascEnemyWorld1074.key(g.hero),actions:g.actions,hidden:ascStatusRules33627.has(g,'Hidden'),
   uses:g.cloakVanish1061?.uses.Aldric?.length??0,
   ore:actor.filter(row=>['LT031','LT032','LT033','LT035','LT036','LT037'].includes(row.id)).reduce((sum,row)=>sum+row.qty,0),
   stock:g.lootDeck.length,discard:g.encDiscard.filter(card=>card.id==='EN046').length,
   bones:ascBattlefieldSupport1071.pieces(g).length,ownerActions:owner?.actions??null,
   protection:owner?.discard.some(card=>card.id==='H014-013')??false};
 });
 try{
  const opening=await read(wearer);
  const ownHand=()=>wearer.evaluate(()=>g.heroHand.map(card=>card.uid));
  const initialHand=await ownHand();
  await wearer.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(wearer.locator('#encName')).toHaveText('Falling Scree');
  const picker=wearer.getByRole('dialog',{name:'Falling Scree',exact:true});
  const vanishing=picker.getByRole('button',{name:'Stonegate Pass',exact:true});
  const resolve=wearer.locator('#resolveEnc');
  await resolve.click();
  await picker.getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
  if(multi){
   const choice=mordren.locator('.hazard-owner-choice1070').getByRole('button',{
    name:protectedHit?/Aldric · Dead Interpose.*2\/2 Health/:/Finish Bone Servant Reactions/,
   });
   await expect(choice).toBeVisible();
   await expect(vanishing).toHaveCount(0);
   expect(await read(wearer)).toEqual(opening);
   await choice.click();
   await expect(choice).toHaveCount(0);
   await resolve.click();
  }
  if(!protectedHit){
   await expect(vanishing).toBeVisible();
   await expect(picker.getByRole('button',{name:'Stay here',exact:true})).toBeVisible();
   expect(await read(wearer)).toEqual(opening);
   await vanishing.click();
  }
  const expected={...opening,hp:protectedHit?8:7,position:protectedHit?'0,0':'0,1',hidden:!protectedHit,
   uses:Number(!protectedHit),ore:opening.ore+1,stock:opening.stock-1,discard:1,
   bones:opening.bones-Number(protectedHit),ownerActions:multi?opening.ownerActions-Number(protectedHit):null,
   protection:protectedHit};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  expect(await ownHand()).toEqual(initialHand);
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(wearer)).toEqual(expected);
  await info.attach('falling-scree-physical-wearer',{body:JSON.stringify({mode,opening,expected,after:await read(wearer)}),
   contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(
 `${multi?'Room':'Solo'}: Dead Interpose offers a fresh choice on the ally’s second start tick before Action gain`,
 async({browser},info)=>{
 const hero='Mordren',victim='Aldric',room=await setup(browser,{party:[hero,victim],actor:hero,
  heroes:{[victim]:{hp:8,maxHp:12,actions:0,conditions:['Bleeding','Poisoned']}},
  heroXp:{[hero]:200},heroLevels:{[hero]:2},turnActions:{[hero]:2},cards:{[hero]:['H014-013']},
  deckCards:{[hero]:['H014-001','H014-002','H014-003','H014-004','H014-005','H014-006']},
  boneServants:['0,0','0,0'],firstServantWounded:true,
 },multi);
 const [owner,actor=owner]=room.pages,windows=[];
 const read=page=>page.evaluate(()=>{
  const m=runtimeHeroState('Mordren');
  return {mordrenActions:m.actions,aldricActions:g.actions,hp:g.hp,hand:m.hand.map(card=>card.uid),discard:m.discard.map(card=>card.uid),
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp})=>({id,hp})),retired:g.boneRetired1071||[]};
 });
 try{
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{
    if(/would suffer 1 (Bleeding|Poisoned) damage/.test(dialog.message()))windows.push({native:dialog.message()});
    return dialog.dismiss();
   });
  }
  if(multi)await owner.evaluate(()=>ascRoomTurn33618.end());
  const before=await read(owner),[wounded,healthy]=before.bones,[card]=before.hand;
  expect([wounded.hp,healthy.hp]).toEqual([1,2]);
  expect(before.mordrenActions).toBe(2);
  expect(before.aldricActions).toBe(0);
  if(multi)await actor.evaluate(()=>ascRoomTurn33618.claim());
  else await claim(room,victim);
  const choice=owner.getByRole('dialog',{name:'Bone Servant protection'});
  await expect(choice).toContainText('would suffer 1 Bleeding damage');
  if(multi)await expect(actor.getByRole('dialog',{name:'Bone Servant protection'})).toHaveCount(0);
  expect(await read(owner)).toEqual(before);
  windows.push({owner:true,status:'Bleeding'});
  await choice.getByRole('button',{name:'Decline Bone Servant protection',exact:true}).click();
  await expect(choice).toContainText('would suffer 1 Poisoned damage');
  expect(await read(owner)).toEqual(before);
  windows.push({owner:true,status:'Poisoned'});
  await choice.getByRole('button',{name:/Dead Interpose.*2\/2 Health/}).click();
  if(multi)await actor.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,victim);
  const after={...before,mordrenActions:1,aldricActions:3,hp:before.hp-1,
   hand:[],discard:[card],bones:[wounded],retired:[healthy.id]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  expect(windows).toEqual([{owner:true,status:'Bleeding'},{owner:true,status:'Poisoned'}]);
  if(multi){
   expect(await owner.evaluate(()=>enemyAudit1074.packets.filter(packet=>packet.type==='BONE_END_STATUS_OFFER1071')
    .map(({data})=>({victim:data.victim,status:data.status})))).toEqual([
     {victim,status:'Bleeding'},{victim,status:'Poisoned'},
    ]);
   await reload(room,0,{claimTurn:false});
   await expect.poll(()=>read(owner)).toEqual(after);
  }
  await info.attach('mordren-paid-other-hero-start-tick',{contentType:'application/json',
   body:JSON.stringify({before,after,windows},null,2)});
 }finally{await room.close()}
});

test('Solo: Q021 Ritual Pulse leaves Bone Shield and Dead Interpose unspent when damage cannot be prevented',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q021',party:['Aldric','Mordren'],actor:'Aldric',
  questState:{c2Quest:{id:'Q021',counters:{focus:3},flags:{setup:true,cathedralSetup:true}}},
  heroXp:{Mordren:200},heroLevels:{Mordren:2},turnActions:{Aldric:2,Mordren:2},
  heroes:{Aldric:{hp:8,maxHp:12,conditions:['Protected']},Mordren:{hp:8,maxHp:12,conditions:['Barrier']}},
  cards:{Mordren:['H014-012','H014-013']},boneServants:['0,0','0,0'],
  tiles:{'0,0':{id:'L086',name:'Black Cathedral'}},enemies:[{id:'E048'}],
 });
 const [page]=room.pages,prompts=[];
 try{
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  await page.evaluate(()=>{
   window.bonePulseProof=[];
   const apply=window.damageHeroBy;
   window.damageHeroBy=function(hero,damage,label,options){
    if(options?.preventDamage!==false)return apply.apply(this,arguments);
    const m=runtimeHeroState('Mordren'),parties=()=>({heroHp:heroCurrentHp(hero),mordrenActions:m.actions,
     cards:m.hand.map(card=>card.uid),pieces:ascBattlefieldSupport1071.pieces(g).map(piece=>piece.id)});
    const before=parties(),out=apply.apply(this,arguments);
    bonePulseProof.push({hero,damage,label,before,after:parties()});
    return out;
   };
   g.phase='World Phase';Math.random=()=>0;
  });
  const activation=page.evaluate(()=>ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies.find(enemy=>enemyId322(enemy)==='E048')));
  activation.catch(()=>{});
  await expect.poll(()=>page.evaluate(()=>bonePulseProof.length)).toBe(2);
  const proof=await page.evaluate(()=>bonePulseProof);
  await info.attach('ritual-pulse-excludes-paid-bone-protection',{contentType:'application/json',body:JSON.stringify({proof,prompts})});
  expect(proof.map(row=>row.hero).sort()).toEqual(['Aldric','Mordren']);
  for(const hit of proof){
   expect(hit).toMatchObject({label:'E048.RitualPulse',damage:1,before:{mordrenActions:2,
    cards:[expect.stringContaining('H014-012'),expect.stringContaining('H014-013')],pieces:[expect.any(String),expect.any(String)]}});
   expect(hit.after).toEqual({...hit.before,heroHp:hit.before.heroHp-1});
  }
  expect(prompts.some(prompt=>/RitualPulse.*(?:Bone Shield|Dead Interpose)/.test(prompt))).toBe(false);
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ015 ${multi?'room':'solo'} native paid Malachar Static Reprisal sunders the surviving attacker`,async({browser},info)=>{
 const room=await setup(browser,{
  party:multi?['Aldric','Malachar']:['Malachar'],turnActions:{Aldric:1,Malachar:1},
  heroes:{Aldric:{key:'3,0'},Malachar:{key:'0,0'}},equipped:{Malachar:{Weapon:'EQ015'}},
  cards:{Malachar:['H011-018']},activeEncounterToken:'eq015-native-paid-static-reprisal',
  deckCards:{Malachar:['H011-001','H011-002','H011-003','H011-004','H011-005']},
  enemies:[{id:'E093',key:'-1,0',patch:{hp:8,max:8,move:0,attack:8,armor:2}}],
 },multi);
 const worker=room.pages[0],owner=room.pages[multi?1:0],confirmed=[];
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,'Malachar'),enemy=g.tiles['-1,0'].enemies[0];
  return {round:g.round,hand:unit.hand.filter(card=>card.id==='H011-018').map(card=>card.uid),
   discard:unit.discard.filter(card=>card.id==='H011-018').map(card=>card.uid),health:unit.hp,
   stock:g.equipmentDecks.Uncommon.includes('EQ015'),weapon:g.equipped.Malachar.Weapon,
   enemy:{id:enemy?.roomEnemyId3301||enemy?.enemyUid1074,hp:enemy?.hp,armor:enemy?.armor,
    effectiveArmor:enemy&&enemy.armor+W.enemyArmor(g,enemy)},
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  const before=await read(owner),[cardUid]=before.hand;
  expect(before).toMatchObject({stock:false,weapon:'EQ015',enemy:{hp:8,armor:2,effectiveArmor:2},uses:[]});
  const round=finishRound(room);
  if(multi){
   const choice=owner.locator('#reactionOverlay');
   await expect(choice).toContainText('damaged Malachar');
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }else{
   const choice=owner.getByRole('dialog',{name:'Static Reprisal',exact:true});
   await expect(choice).toContainText('dealt');
   confirmed.push(await choice.innerText());
   await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }
  await round;
  if(!multi)expect(confirmed).toHaveLength(1);
  const expected={round:before.round+1,stock:false,weapon:'EQ015',hand:[],discard:[cardUid],
   enemy:{id:before.enemy.id,hp:6,armor:2,effectiveArmor:1},uses:[{hero:'Malachar',enemyId:before.enemy.id,applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  expect((await read(owner)).health).toBeLessThan(before.health);
  const payment=await worker.evaluate(()=>enemyAudit1074.reactions.filter(row=>row.id==='H011-018'));
  expect(payment).toEqual([{hero:'Malachar',id:'H011-018',accepted:true,before:1,after:0,inHand:false,inDiscard:true}]);
  const proof=multi&&await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>
   packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.sunderingBlow?.hero==='Malachar')?.data);
  if(multi)expect(proof).toMatchObject({enemyId:before.enemy.id,damage:2,afterHp:6,
   sunderingBlow:{hero:'Malachar',enemyId:before.enemy.id,applied:true}});
  await reload(room,multi?1:0);
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  await info.attach('eq015-native-paid-static-reprisal',{contentType:'application/json',
   body:JSON.stringify({before,payment,proof,confirmed,after:await read(owner)})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ015 ${multi?'room':'solo'} native Static Reprisal hits the Wolf ordered by Crack the Whip`,async({browser},info)=>{
 const room=await setup(browser,{
  quest:'Q013',party:multi?['Aldric','Malachar']:['Malachar'],turnActions:{Aldric:1,Malachar:1},
  heroes:{Aldric:{key:'3,0'},Malachar:{key:'0,0'}},equipped:{Malachar:{Weapon:'EQ015'}},
  cards:{Malachar:['H011-018']},deckCards:{Malachar:['H011-001','H011-002','H011-003','H011-004','H011-005']},
  activeEncounterToken:'eq015-native-commanded-reprisal',
  enemies:[{id:'E007',patch:{move:0}},{id:'E020',patch:{name:'Commanded Wolf',hp:6,max:6,armor:2,move:0}}],
 },multi);
 const worker=room.pages[0],owner=room.pages[multi?1:0],accepted=[];
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,'Malachar'),tile=g.tiles['0,0'];
  const wolf=tile.enemies.find(enemy=>W.enemyId(enemy)==='E020'),master=tile.enemies.find(enemy=>W.enemyId(enemy)==='E007');
  const id=enemy=>enemy?.roomEnemyId3301||enemy?.enemyUid1074;
  return {hp:unit.hp,commander:{id:id(master),hp:master?.hp},attacker:{id:id(wolf),hp:wolf?.hp,
   effectiveArmor:wolf&&wolf.armor+W.enemyArmor(g,wolf)},
   used:unit.discard.filter(card=>card.id==='H011-018').map(card=>card.uid),
   held:unit.hand.filter(card=>card.id==='H011-018').map(card=>card.uid),
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  const before=await read(owner),[cardUid]=before.held;
  expect(before).toMatchObject({attacker:{hp:6,effectiveArmor:2},uses:[]});
  if(multi)await worker.evaluate(()=>{
   enemyAudit1074.commandedReprisals=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(text){
    const result=send.apply(this,arguments);
    try{
     const message=JSON.parse(text),data=message?.data;
     if(message?.type==='ENEMY_CHOICE_REQUEST1074'&&data?.postDamageCounter1061)enemyAudit1074.commandedReprisals.push(data);
    }catch(_){}
    return result;
   };
  });
  const round=finishRound(room);
  if(multi){
   const choice=owner.locator('#reactionOverlay');
   await expect(choice).toContainText('Wolf damaged Malachar');
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }else{
   const choice=owner.getByRole('dialog',{name:'Static Reprisal',exact:true});
   await expect(choice).toContainText('Commanded Wolf dealt');
   accepted.push(await choice.innerText());
   await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }
  await round;
  if(!multi)expect(accepted).toHaveLength(1);
  const expected={commander:before.commander,attacker:{id:before.attacker.id,hp:4,effectiveArmor:1},held:[],used:[cardUid],
   uses:[{hero:'Malachar',enemyId:before.attacker.id,applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  expect((await read(owner)).hp).toBeLessThan(before.hp);
  const payment=await worker.evaluate(()=>enemyAudit1074.reactions.filter(reaction=>reaction.id==='H011-018'));
  expect(payment).toEqual([{hero:'Malachar',id:'H011-018',accepted:true,before:1,after:0,inHand:false,inDiscard:true}]);
  const wire=multi&&await worker.evaluate(()=>enemyAudit1074.commandedReprisals);
  if(multi){
   const offer=wire.find(data=>data.postDamageCounter1061.stage==='offer');
   expect(offer).toMatchObject({sourceUid:before.attacker.id,targetId:'Malachar',postDamageCounter1061:{cardUid,
    hitId:expect.stringContaining('fixture-E007'),hit:{command:{sourceId:before.commander.id,ability:'E007.CrackTheWhip'}}}});
  }
  await reload(room,multi?1:0);
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  await info.attach('eq015-commanded-static-reprisal',{contentType:'application/json',
   body:JSON.stringify({before,payment,wire,after:await read(owner)})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EQ015 ${multi?'room':'solo'} native Static Reprisal follows Drowning Toll before an Attack`,async({browser},info)=>{
 const room=await setup(browser,{
  quest:'Q051',party:multi?['Aldric','Malachar']:['Malachar'],turnActions:{Aldric:1,Malachar:1},
  heroes:{Aldric:{key:'3,0'},Malachar:{key:'0,0'}},equipped:{Malachar:{Weapon:'EQ015'}},
  cards:{Malachar:['H011-018']},deckCards:{Malachar:['H011-001','H011-002','H011-003','H011-004','H011-005']},
  activeEncounterToken:'eq015-native-paid-drowning-reprisal',
  enemies:[{id:'E097',patch:{hp:20,armor:3,move:0}},{id:'E096',key:'-2,0',patch:{move:0}}],
 },multi);
 const worker=room.pages[0],owner=room.pages[multi?1:0],offers=[];
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,'Malachar'),enemy=g.tiles['0,0'].enemies.find(enemy=>W.enemyId(enemy)==='E097');
  return {hp:unit.hp,id:enemy?.roomEnemyId3301||enemy?.enemyUid1074,enemyHp:enemy?.hp,
   effectiveArmor:enemy&&enemy.armor+W.enemyArmor(g,enemy),
   held:unit.hand.filter(card=>card.id==='H011-018').map(card=>card.uid),
   spent:unit.discard.filter(card=>card.id==='H011-018').map(card=>card.uid),
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  const before=await read(owner),[cardUid]=before.held;
  expect(before).toMatchObject({enemyHp:20,effectiveArmor:3,uses:[]});
  const round=finishRound(room);
  if(multi){
   const choice=owner.locator('#reactionOverlay');
   await expect(choice).toContainText('Morcant Bell-Keeper damaged Malachar');
   expect(await worker.evaluate(()=>enemyAudit1074.attacks.filter(attack=>attack.hero==='Malachar'))).toEqual([]);
   expect((await read(worker)).hp).toBe(before.hp-1);
   await expect(worker.locator('#reactionOverlay')).toBeHidden();
   await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }else{
   const choice=owner.getByRole('dialog',{name:'Static Reprisal',exact:true});
   await expect(choice).toContainText('Morcant Bell-Keeper dealt 1 damage');
   offers.push(await choice.innerText());
   await choice.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  }
  await round;
  if(!multi)expect(offers).toEqual([expect.stringMatching(/dealt 1 damage[^]*Use Static Reprisal/)]);
  const expected={id:before.id,enemyHp:18,effectiveArmor:2,held:[],spent:[cardUid],uses:[{hero:'Malachar',enemyId:before.id,applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const payment=await worker.evaluate(()=>enemyAudit1074.reactions.filter(reaction=>reaction.id==='H011-018'));
  expect(payment).toEqual([{hero:'Malachar',id:'H011-018',accepted:true,before:1,after:0,inHand:false,inDiscard:true}]);
  await reload(room,multi?1:0);
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  await info.attach('eq015-drowning-toll-paid-reprisal',{contentType:'application/json',body:JSON.stringify({before,payment,after:await read(owner),offers})});
 }finally{await room.close()}
});

test('EQ015 room native paid Static Reprisal follows Barrier, Tidal Pull and Caltrops at three connections',async({browser},info)=>{
 const room=await setup(browser,{
  party:['Vaelis','Malachar'],turnActions:{Vaelis:1,Malachar:1},
  heroes:{Vaelis:{key:'0,0'},Malachar:{key:'0,0'}},equipped:{Vaelis:{Weapon:'EQ034',Armor:'EQ081'},Malachar:{Weapon:'EQ015'}},
  cards:{Vaelis:['H004-007'],Malachar:['H011-018']},deckCards:{Malachar:['H011-001','H011-002','H011-003','H011-004','H011-005']},
  tiles:{'0,0':{traits:['Arcane'],arcaneUntilRound:3},'3,0':{caltrops:1}},activeEncounterToken:'eq015-native-trident-caltrops',
  enemies:[{id:'E034',key:'2,0',patch:{hp:7,max:7,armor:1,move:0,attack:8}}],
 },true);
 const [vaelis,malachar]=room.pages;
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,hero=W.S.body(g,'Malachar'),caster=W.S.body(g,'Vaelis');
  const source=W.all(g).find(row=>W.enemyId(row.en)==='E034');
  return {hp:hero.hp,actions:hero.actions,barrierActions:caster.actions,held:hero.hand.filter(card=>card.id==='H011-018').map(card=>card.uid),
   discard:hero.discard.filter(card=>card.id==='H011-018').map(card=>card.uid),
   barrierDiscard:caster.discard.filter(card=>card.id==='H004-007').map(card=>card.uid),caltrops:g.tiles['3,0'].caltrops||0,
   target:{id:source?.en.roomEnemyId3301,key:source?.key,hp:source?.en.hp,effectiveArmor:source&&source.en.armor+W.enemyArmor(g,source.en)},
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  const before=await read(malachar),[cardUid]=before.held;
  expect(before).toMatchObject({caltrops:1,actions:1,barrierActions:1,target:{key:'2,0',hp:7,effectiveArmor:1},uses:[]});
  const round=finishRound(room),barrier=vaelis.locator('#reactionOverlay'),reprisal=malachar.locator('#reactionOverlay');
  await expect(barrier).toContainText('attacks Malachar in Vaelis’s Location');
  await expect(reprisal).toBeHidden();
  await barrier.getByRole('button',{name:'Play Arcane Barrier (1 Action)',exact:true}).click();
  await expect(barrier).toContainText('Tidal Pull');
  await barrier.getByRole('button',{name:'Push to Enemy rules road 3',exact:true}).click();
  await expect(reprisal).toContainText('Crossbow Thug damaged Malachar');
  await expect(barrier).toBeHidden();
  const landed=await read(vaelis);
  expect(landed).toMatchObject({caltrops:0,barrierActions:0,actions:1,target:{id:before.target.id,key:'3,0',hp:5,effectiveArmor:1}});
  expect(landed.hp).toBeLessThan(before.hp);
  await reprisal.getByRole('button',{name:'Use Static Reprisal (1 Action)',exact:true}).click();
  await round;
  const expected={caltrops:0,held:[],discard:[cardUid],target:{id:before.target.id,key:'3,0',hp:3,effectiveArmor:0},
   uses:[{hero:'Malachar',enemyId:before.target.id,applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  expect(await vaelis.evaluate(()=>enemyAudit1074.reactions.filter(row=>row.id==='H011-018'))).toEqual([
   {hero:'Malachar',id:'H011-018',accepted:true,before:1,after:0,inHand:false,inDiscard:true},
  ]);
  await reload(room,1);
  await expect.poll(()=>read(malachar)).toMatchObject(expected);
  await info.attach('paid-reprisal-tidal-caltrops',{contentType:'application/json',body:JSON.stringify({before,landed,after:await read(malachar)})});
 }finally{await room.close()}
});

for(const [hero,id,label,cost,needsZero] of [
 ['Kael','H009-018','Counter Strike',0,true],['Garruk','H012-018','Blood for Blood',1,false],['Lucien','H015-005','Riposte',1,true],
])test(`EQ015 room native ${hero} ${label} spends Sundering on the approved Basic`,async({browser},info)=>{
 const room=await setup(browser,{
  party:['Aldric',hero],turnActions:{Aldric:1,[hero]:cost+1},
  heroes:{Aldric:{key:'3,0'},[hero]:{key:'0,0',conditions:needsZero?[{name:'Barrier',remaining:2}]:[]}},
  equipped:{[hero]:{Weapon:'EQ015',...(needsZero?{Armor:'EQ093'}:{})}},cards:{[hero]:[id]},activeEncounterToken:`eq015-native-${id}`,
  enemies:[{id:'E001',patch:{hp:12,max:12,armor:2,move:0,attack:1}}],
 },true);
 const [worker,owner]=room.pages;
 const read=page=>page.evaluate(({hero,id})=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,hero),target=g.tiles['0,0'].enemies[0];
  return {hp:unit.hp,actions:unit.actions,held:unit.hand.filter(card=>card.id===id).map(card=>card.uid),
   spent:unit.discard.filter(card=>card.id===id).map(card=>card.uid),
   target:{id:target?.roomEnemyId3301,hp:target?.hp,effectiveArmor:target&&target.armor+W.enemyArmor(g,target)},
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 },{hero,id});
 try{
  const before=await read(owner),[cardUid]=before.held;
  expect(before).toMatchObject({actions:cost+1,target:{hp:12,effectiveArmor:2},uses:[]});
  const round=finishRound(room),choice=owner.locator('#reactionOverlay');
  await expect(choice).toContainText('Make a Basic Attack against it?');
  await expect(worker.locator('#reactionOverlay')).toBeHidden();
  const afterHit=await read(worker);
  if(needsZero)expect(afterHit.hp).toBe(before.hp);
  else expect(afterHit.hp).toBeLessThan(before.hp);
  await choice.getByRole('button',{name:`Use ${label} (${cost} Action${cost===1?'':'s'})`,exact:true}).click();
  await round;
  const proof=await worker.evaluate(hero=>enemyAudit1074.packets.find(packet=>
   packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.sunderingBlow?.hero===hero)?.data,hero);
  expect(proof).toMatchObject({enemyId:before.target.id,sunderingBlow:{hero,enemyId:before.target.id,applied:true}});
  expect(proof.damage).toBeGreaterThan(0);
  const expected={held:[],spent:[cardUid],target:{id:before.target.id,hp:12-proof.damage,effectiveArmor:1},
   uses:[{hero,enemyId:before.target.id,applied:true}]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const payment=await worker.evaluate(id=>enemyAudit1074.reactions.filter(row=>row.id===id),id);
  expect(payment).toEqual([{hero,id,accepted:true,before:cost+1,after:1,inHand:false,inDiscard:true}]);
  await reload(room,1);
  await expect.poll(()=>read(owner)).toMatchObject(expected);
  await info.attach('eq015-paid-basic-sundering',{contentType:'application/json',body:JSON.stringify({before,afterHit,payment,proof,after:await read(owner)})});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const [enemyId,ability]of [['E096','E096.ResonantToll'],['E097','E097.DrowningToll']])
test(`${multi?'Room':'Solo'}: ${ability} offers paid Bone protection for the chosen direct damage before Health loss`,async({browser},info)=>{
 const hero='Mordren',workerHero='Lyra',resonant=enemyId==='E096',victim=resonant?workerHero:hero;
 const cardId=resonant?'H014-013':'H014-012',cardName=resonant?'Dead Interpose':'Bone Shield';
 const room=await setup(browser,{quest:'Q051',party:[workerHero,hero],actor:workerHero,turnActions:{[workerHero]:2,[hero]:2},
  heroXp:{[hero]:200},heroLevels:{[hero]:2},heroes:{
   [workerHero]:{hp:30,maxHp:30,key:resonant?'0,0':'2,0'},[hero]:{hp:40,maxHp:40}},
  cards:{[workerHero]:['H002-001'],[hero]:[cardId]},boneServants:['2,0','0,0'],firstServantWounded:true,
  tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},enemies:[{id:enemyId,patch:{attack:0,move:0,range:0}}],
  questState:{c56Quest:{id:'Q051',resolved:false,flags:{revealed:{L176:true},optional:{}},counters:{},
   objectives:{'L176#0':{loc:'L176',kind:'Bell Lock',hp:1,max:2}}}},
 },multi);
 const [worker,owner=worker]=room.pages,dialogs=[];
 let completion;
 const read=page=>page.evaluate(()=>{
  const m=runtimeHeroState('Mordren');
  return {hand:m.hand.map(card=>card.uid),discard:m.discard.map(card=>card.uid),
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp,locationKey})=>({id,hp,locationKey})),
   retired:g.boneRetired1071||[]};
 });
 try{
  worker.removeAllListeners('dialog');
  worker.on('dialog',dialog=>{
   const text=dialog.message();dialogs.push(text);
   return dialog.dismiss();
  });
  await worker.evaluate(({ability,resonant})=>{
   const world=ascEnemyWorld1074,store=enemyAudit1074;
   const capture=(game,effect,apply)=>{
    if(effect?.ability!==ability||effect.type!=='damage')return apply();
    const hp=heroCurrentHp(effect.targetId),result=apply();
    store.bonePaidToll={victim:effect.targetId,before:hp,after:heroCurrentHp(effect.targetId),
     incoming:effect.amount,settled:effect.boneProtectionResolved1071};
    return result;
   };
   if(resonant){
    const apply=world.apply;
    world.apply=function(game,effect){return capture(game,effect,()=>apply.apply(this,arguments))};
   }else{
    const applyPlan=world.applyPlan;
    world.applyPlan=function(game,source,plan){
     const effect=plan?.effects?.find(effect=>effect.ability===ability);
     return capture(game,effect,()=>applyPlan.apply(this,arguments));
    };
   }
  },{ability,resonant});
  const before=await read(owner),[wounded,chosen]=before.bones,[card]=before.hand;
  expect(before.bones).toEqual([{id:expect.any(String),hp:1,locationKey:'2,0'},
   {id:expect.any(String),hp:2,locationKey:'0,0'}]);
  completion=multi?finishRound(room):worker.evaluate(()=>{g.phase='Enemy Phase';return ascEnemyRuntime1074.activate(g.tiles['0,0'].enemies[0])});
  completion.catch(()=>{});
  if(resonant)await worker.getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
  const choices=owner.getByRole('group',{name:'Bone Servant Reaction choices'});
  await expect(choices).toBeVisible();
  if(multi)await expect(worker.getByRole('group',{name:'Bone Servant Reaction choices'})).toHaveCount(0);
  await expect(owner.locator('#reactionText')).toContainText('would deal 1 damage to '+victim);
  await choices.getByRole('button',{name:new RegExp(cardName+' .*2/2 Health')}).click();
  await completion;
  const observed=await worker.evaluate(()=>enemyAudit1074.bonePaidToll);
  const health=resonant?30:40;
  expect(observed).toEqual({victim,before:health,after:health,incoming:0,settled:true});
  if(resonant)expect(dialogs.some(text=>text.includes('Choose a card discard or damage.'))).toBe(false);
  if(multi){
   const receipt=await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>
    packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.boneProtection1071)?.data);
   expect(receipt).toMatchObject({answeredBy:hero,boneProtection1071:{victim,cardUid:card,pieceId:chosen.id,cost:1,prevented:1,damage:0}});
  }
  const after={hand:[],discard:[card],bones:[wounded],retired:[chosen.id]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('mordren-approved-direct-toll',{contentType:'application/json',body:JSON.stringify({observed,before,after,dialogs})});
 }finally{await room.close();await completion?.catch(()=>{})}
});

test('Solo: Drowning Toll removes the redirecting Mordren’s Inspired without offering Bone Shield',async({browser},info)=>{
 const hero='Mordren',room=await setup(browser,{quest:'Q051',party:['Lyra',hero],turnActions:{Lyra:2,[hero]:2},
  heroes:{Lyra:{hp:30,maxHp:30},[hero]:{hp:40,maxHp:40,conditions:['Inspired']}},
  cards:{[hero]:['H014-012']},equipped:{[hero]:{Weapon:'EQ005'}},boneServants:['0,0'],
  tiles:{'0,0':{id:'L176',name:'Sunken Road',revealed:true}},enemies:[{id:'E097',patch:{move:0,range:0}}]},false);
 const [page]=room.pages,prompts=[];
 const read=()=>page.evaluate(()=>{
  const status=ascStatusRules33627,unit=status.body(g,'Mordren');
  return {health:unit.hp,inspired:status.has(unit,'Inspired'),actions:unit.actions,
   hand:unit.hand.map(card=>card.uid),discard:unit.discard.map(card=>card.uid),
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp})=>({id,hp})),uses:ascKnightsLongsword1061.uses(g)};
 });
 try{
  const before=await read();
  expect(before).toMatchObject({health:40,inspired:true,actions:2,hand:[expect.any(String)],discard:[],
   bones:[{id:expect.any(String),hp:2}],uses:[]});
  const activation=page.evaluate(()=>{
   g.phase='Enemy Phase';
   return ascEnemyRuntime1074.begin(g.tiles['0,0'].enemies[0]);
  }).then(()=>false);
  const redirect=page.getByRole('dialog',{name:'Hold the Line',exact:true});
  await expect(redirect).toContainText('Drowning Toll instead of Lyra');
  prompts.push(await redirect.innerText());
  await redirect.getByRole('button',{name:'Redirect effect · 1 Action',exact:true}).click();
  const choices=page.getByRole('group',{name:'Bone Servant Reaction choices'});
  const offered=await Promise.race([activation,choices.waitFor({state:'visible',timeout:15000}).then(()=>true)]);
  if(offered)await choices.getByRole('button',{name:'Decline Reaction'}).click();
  await activation;
  const after=await read();
  expect(offered).toBe(false);
  expect(prompts).toEqual([expect.stringContaining('Drowning Toll instead of Lyra')]);
  expect(after).toEqual({...before,inspired:false,actions:1,uses:[expect.objectContaining({hero,victim:'Lyra',
   directAbility:'E097.DrowningToll',cost:1})]});
  await info.attach('mordren-toll-inspired-removal',{contentType:'application/json',body:JSON.stringify({before,after,prompts})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Command the Fallen uses Mordren’s chosen Servant at an actual two-link Enemy entry`,async({browser},info)=>{
 const hero='Mordren',cardId='H014-018',room=await setup(browser,{quest:'Q003',party:['Lyra',hero],actor:'Lyra',
  turnActions:{Lyra:2,[hero]:2},heroXp:{[hero]:200},heroLevels:{[hero]:2},
  heroes:{Lyra:{key:'1,0',hp:20,maxHp:20},[hero]:{key:'0,0'}},cards:{[hero]:[cardId]},
  boneServants:['2,0','2,0'],firstServantWounded:true,activeEncounterToken:'command-the-fallen-entry',
  enemies:[{id:'E001',key:'3,0',patch:{hp:2,max:7,armor:20,move:1,range:0}}]},multi);
 const [worker,owner=worker]=room.pages;
 const read=page=>page.evaluate(cardId=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,'Mordren'),enemy=W.find(g,'fixture-E001-0',false);
  return {round:g.round,hand:unit.hand.filter(card=>card.id===cardId).map(card=>card.uid),
   discard:unit.discard.filter(card=>card.id===cardId).map(card=>card.uid),actions:unit.actions,
   enemy:enemy?{id:enemy.en.roomEnemyId3301??null,key:enemy.key,hp:enemy.en.hp}:null,
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp,locationKey})=>({id,hp,locationKey})),
   defeats:g.heroKills3259?.Mordren||0};
 },cardId);
 let completion;
 try{
  const before=await read(owner),[held]=before.hand,[wounded,healthy]=before.bones;
  expect(before).toMatchObject({actions:2,enemy:{key:'3,0',hp:2},discard:[],bones:[
   {hp:1,locationKey:'2,0'},{hp:2,locationKey:'2,0'}],defeats:0});
  completion=multi?finishRound(room):worker.evaluate(()=>{
   g.phase='Enemy Phase';return ascEnemyRuntime1074.activate(g.tiles['3,0'].enemies[0]);
  });
  completion.catch(()=>{});
  const choices=owner.getByRole('group',{name:'Bone Servant Reaction choices'});
  await expect(choices).toBeVisible();
  await expect(owner.locator('#reactionText')).toContainText('enters Enemy rules road 2');
  if(multi)await expect(worker.getByRole('group',{name:'Bone Servant Reaction choices'})).toHaveCount(0);
  expect((await read(worker)).enemy).toMatchObject({key:'2,0',hp:2});
  await expect(choices.getByRole('button',{name:/Command the Fallen.*1\/2 Health/})).toBeVisible();
  await choices.getByRole('button',{name:/Command the Fallen.*2\/2 Health/}).click();
  await completion;
  const result={hand:[],discard:[held],enemy:null,bones:[wounded,healthy],defeats:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(result);
  let receipt=null;
  if(multi){
   receipt=await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&
    packet.data?.commandTheFallen1061)?.data);
   expect(receipt).toMatchObject({answeredBy:hero,commandTheFallen1061:{cardUid:held,pieceId:healthy.id,
    enemyId:before.enemy.id,from:'3,0',to:'2,0',cost:1,hpBefore:2,hpAfter:0,damage:2,credited:true}});
  }else expect((await read(owner)).actions).toBe(1);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toMatchObject(result);
  await info.attach('command-the-fallen-native-entry',{contentType:'application/json',body:JSON.stringify({before,result,receipt})});
 }finally{await room.close();await completion?.catch(()=>{})}
});

for(const multi of [false,true])for(const [enemy,ability,label] of [
 ['E021','E021.SavagePounce','Knocked Down'],['E024','E024.BoarCharge','Knockback'],
])test(`H006-018 ${multi?'hosted':'solo'} Stand Firm prevents ${label} after an actual ${enemy} charge`,async({browser},info)=>{
 const hero='Seraphine',cardId='H006-018',needsGuaranteedPounce=multi&&enemy==='E021';
 const room=await setup(browser,{quest:'Q004',party:['Aldric',hero],turnActions:{Aldric:3,[hero]:0},
  heroes:{Aldric:{key:'3,0'}},cards:{[hero]:[cardId,cardId]},deckCards:{[hero]:['H006-001','H006-002','H006-003']},
  // A minimum Dire Wolf roll still deals damage against Leather Jerkin without Parry.
  equipped:needsGuaranteedPounce?{[hero]:{Weapon:'EQ001',Armor:'EQ082',Shield:null}}:undefined,
  tiles:{'1,0':{edges:{W:true,E:false}},'2,0':{edges:{W:false,E:false}},'3,0':{edges:{W:false,E:false}}},
  enemies:[{id:enemy,key:'-2,0'}]},multi);
 const [worker,owner=worker]=room.pages;
 const read=page=>page.evaluate(({hero,enemy,cardId})=>{
  const source=ascEnemyWorld1074.all(g).find(row=>ascEnemyWorld1074.enemyId(row.en)===enemy);
  return {hp:g.seraphine.hp,position:heroPos(hero),condition:heroHasCondition(hero,'Knocked Down'),
   hand:g.seraphineHand.filter(card=>card.id===cardId).map(card=>card.uid),discard:g.seraphineDiscard.map(card=>card.uid),
   enemy:{key:source?.key,moved:source?.en.enemyState1074?.moved}};
 },{hero,enemy,cardId});
 let completion;
 try{
  const before=await read(owner);
  expect(before).toMatchObject({position:{x:0,y:0},condition:false,discard:[],enemy:{key:'-2,0'}});
  expect(before.hand).toHaveLength(2);
  const loadout=needsGuaranteedPounce?await owner.evaluate(()=>({
   weapon:g.equipped.Seraphine.Weapon,armor:g.equipped.Seraphine.Armor,
   shield:g.equipped.Seraphine.Shield,armorValue:seraphineArmor(),
  })):null;
  if(needsGuaranteedPounce){
   expect(loadout).toMatchObject({weapon:'EQ001',armor:'EQ082',shield:null});
   expect(loadout.armorValue).toBeLessThan(6);
  }
  if(!multi)await worker.evaluate(()=>{Math.random=()=>0.6});
  completion=finishRound(room);completion.catch(()=>{});
  const use=owner.getByRole('button',{name:'Play Stand Firm (0 Actions)',exact:true});
  await expect(use).toBeVisible();
  await expect(owner.locator('#reactionText')).toContainText(label);
  if(multi)await expect(worker.getByRole('button',{name:'Play Stand Firm (0 Actions)',exact:true})).toBeHidden();
  const afterDamage=await read(worker);
  const savedActions=await worker.evaluate(()=>g.seraphine.actions);
  expect(afterDamage).toMatchObject({position:{x:0,y:0},condition:false,hand:before.hand,discard:[],enemy:{key:'0,0',moved:2}});
  expect(afterDamage.hp).toBeLessThan(before.hp);
  expect(savedActions).toBe(0);
  await use.click();await completion;
  const settled={...afterDamage,hand:before.hand.slice(1),discard:before.hand.slice(0,1)};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  const receipt=multi?await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data?.standFirmEnemy1061)?.data):null;
  if(multi)expect(receipt).toMatchObject({answeredBy:hero,standFirmEnemy1061:{cardUid:before.hand[0],ability,from:'0,0'}});
  await reload(room,multi?1:0,{claimTurn:false});await expect.poll(()=>read(owner)).toEqual(settled);
  await info.attach('stand-firm-after-actual-charge',{contentType:'application/json',body:JSON.stringify({before,loadout,afterDamage,savedActions,settled,receipt})});
 }finally{await room.close();await completion?.catch(()=>{})}
});

for(const multi of [false,true])for(const use of [true,false])test(
 `H006-018 ${multi?'hosted':'solo'} Spider Webs ${use?'accepts Stand Firm':'applies Rooted on decline'}`,
 async({browser},info)=>{
 const hero='Seraphine',room=await setup(browser,{quest:'Q004',party:[hero,'Aldric'],cards:{[hero]:['H006-018','H006-018']},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest']}},encounterCard:'EN012',encounterFixedSeverity:5},multi);
 const [owner]=room.pages,dialogs=[];
 const answer=dialog=>{dialogs.push(dialog.message());return dialog.dismiss()};
 owner.removeAllListeners('dialog');owner.on('dialog',answer);
 const read=page=>page.evaluate(()=>({actions:heroActionCount('Seraphine'),rooted:partyHeroes().filter(hero=>heroHasCondition(hero,'Rooted')),
  hand:g.seraphineHand.filter(card=>card.id==='H006-018').map(card=>card.uid),discard:g.seraphineDiscard.map(card=>card.uid),
  enemies:g.tiles['0,0'].enemies.map(enemy=>ascEnemyWorld1074.enemyId(enemy)),encounters:g.encDiscard.map(card=>card.id),
  webSources:ascEncounterEffects1070.spiderWebs(g,'Seraphine').length,loot:g.lootDeck}));
 try{
  const before=await read(owner);
  expect(before).toMatchObject({actions:3,rooted:[],discard:[],enemies:[],encounters:[],webSources:0});
  expect(before.hand).toHaveLength(2);
  await owner.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Seraphine'}));
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN012'&&pEnc.severity===5);
  await owner.locator('#resolveEnc').click();
  const picker=owner.getByRole('dialog',{name:'Spider Webs',exact:true});
  await picker.getByRole('button',{name:use?'Play Stand Firm (0 Actions)':'Decline Stand Firm',exact:true}).click();
  const settled={...before,rooted:use?[]:[hero],hand:use?before.hand.slice(1):before.hand,discard:use?before.hand.slice(0,1):[],
   enemies:['E022','E022'],encounters:['EN012'],webSources:use?0:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  expect(dialogs).toEqual([]);
  await reload(room);await expect.poll(()=>read(owner)).toEqual(settled);
  await info.attach('spider-webs-stand-firm-and-unchanged-combat',{contentType:'application/json',body:JSON.stringify({before,settled,dialogs})});
 }finally{owner.off('dialog',answer);await room.close()}
});

for(const multi of [false,true])for(const use of [false,true])for(const [enemy,ability] of [
 ['E022','E022.WebShot'],['E077','E077.GraspingCrown'],['E081','E081.RootSnare'],
])test(`H006-018 ${multi?'hosted':'solo'} ${enemy} ${use?'plays the physical Stand Firm':'declines and gains Rooted'}`,async({browser},info)=>{
 const hero='Seraphine',cardId='H006-018',sourceKey=enemy==='E081'?'1,0':'0,0';
 const room=await setup(browser,{quest:enemy==='E077'?'Q042':enemy==='E081'?'Q043':'Q004',party:['Aldric',hero],
  turnActions:{Aldric:3,[hero]:0},heroes:{Aldric:{key:'3,0'}},cards:{[hero]:[cardId,cardId]},
  deckCards:{[hero]:['H006-001','H006-002','H006-003']},
  equipped:{[hero]:{Weapon:'EQ001',Armor:'EQ082',Shield:null}},
  tiles:{'1,0':{edges:{W:true,E:false}},'2,0':{edges:{W:false,E:false}},'3,0':{edges:{W:false,E:false}}},
  enemies:[{id:enemy,key:sourceKey}]},multi);
 const [worker,owner=worker]=room.pages;
 const read=page=>page.evaluate(({hero,enemy,cardId,ability})=>{
  const W=ascEnemyWorld1074,source=W.all(g).find(row=>W.enemyId(row.en)===enemy);
  return {round:g.round,hp:g.seraphine.hp,position:W.key(heroPos(hero)),rooted:heroHasCondition(hero,'Rooted'),sourceKey:source?.key,
   hand:g.seraphineHand.filter(card=>card.id===cardId).map(card=>card.uid),discard:g.seraphineDiscard.filter(card=>card.id===cardId).map(card=>card.uid),
   effects:W.heroEffects(g,hero).filter(row=>row.ability===ability).map(({status,duration,removalActionCost})=>({status,duration,removalActionCost:removalActionCost??null})),
   usedCrown:source?.en.enemyState1074?.receipts?.GraspingCrown??null};
 },{hero,enemy,cardId,ability});
 let completion;
 try{
  const before=await read(owner);
  expect(before).toMatchObject({position:'0,0',rooted:false,discard:[],effects:[],usedCrown:null,sourceKey});
  expect(before.hand).toHaveLength(2);
  if(!multi)await worker.evaluate(()=>{Math.random=()=>0.6});
  completion=finishRound(room);completion.catch(()=>{});
  const play=owner.getByRole('button',{name:'Play Stand Firm (0 Actions)',exact:true});
  await expect(play).toBeVisible();
  await expect(owner.locator('#reactionText')).toContainText('Rooted');
  if(multi)await expect(worker.getByRole('button',{name:'Play Stand Firm (0 Actions)',exact:true})).toBeHidden();
  const resolving=await read(worker);
  expect(resolving).toMatchObject({position:'0,0',rooted:false,hand:before.hand,discard:[],effects:[]});
  expect(await owner.evaluate(()=>g.seraphine.actions)).toBe(0);
  if(enemy!=='E077')expect(resolving.hp).toBe(before.hp);
  else expect(resolving.hp).toBeLessThan(before.hp);
  await (use?play:owner.locator('#declineReaction')).click();
  await completion;
  const settled={...resolving,round:before.round+1,rooted:!use,hand:use?before.hand.slice(1):before.hand,
   discard:use?before.hand.slice(0,1):[],
   effects:use?[]:[{status:'Rooted',duration:'endNextHeroActivation',removalActionCost:enemy==='E022'?1:null}],
   usedCrown:enemy==='E077'?String(before.round):null};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  const receipt=multi&&use?await worker.evaluate(ability=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&
   packet.data?.standFirmEnemy1061?.ability===ability)?.data,ability):null;
  if(multi&&use)expect(receipt).toMatchObject({answeredBy:hero,standFirmEnemy1061:{cardUid:before.hand[0],ability,status:'Rooted',from:'0,0'}});
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(settled);
  await info.attach('stand-firm-after-active-rooted-source',{contentType:'application/json',body:JSON.stringify({before,resolving,settled,receipt})});
 }finally{await room.close();await completion?.catch(()=>{})}
});

for(const multi of [false,true])for(const [terrain,use] of [['Forest',true],['Forest',false],['Meadow',false]])test(
 `H006-018 ${multi?'hosted':'solo'} E031 Nature's Wrath ${terrain==='Forest'?use?'spends Stand Firm after both Nature hits':'applies both Rooted layers when declined':'deals both Nature hits without a Meadow Rooted offer'}`,
 async({browser},info)=>{
 const hero='Seraphine',ability='E031.NaturesWrath',cardId='H006-018',forest=terrain==='Forest';
 const room=await setup(browser,{quest:'Q004',party:['Aldric',hero],turnActions:{Aldric:3,[hero]:0},cards:{[hero]:[cardId,cardId]},
  deckCards:{[hero]:['H006-001','H006-002','H006-003']},equipped:{[hero]:{Weapon:'EQ001',Armor:'EQ082',Shield:null}},
  tiles:{'0,0':{id:forest?'L003':'L043',name:terrain,terrain,traits:[]}},enemies:[{id:'E031',key:'-1,0',patch:{move:0}}]},multi);
 const [worker,owner=worker]=room.pages;
 const read=page=>page.evaluate(({hero,ability,cardId})=>{
  const W=ascEnemyWorld1074,targets=['Aldric',hero],source=W.all(g).find(row=>W.enemyId(row.en)==='E031');
  const cards=zone=>zone.filter(card=>card.id===cardId).map(card=>card.uid);
  return {round:g.round,sourceKey:source?.key,hp:targets.map(heroCurrentHp),rooted:targets.map(target=>heroHasCondition(target,'Rooted')),
   durations:targets.map(target=>W.heroEffects(g,target).filter(row=>row.ability===ability).map(row=>row.duration)),
   hand:cards(g.seraphineHand),discard:cards(g.seraphineDiscard)};
 },{hero,ability,cardId});
 let completion;
 try{
  const before=await read(owner);
  expect(before).toMatchObject({sourceKey:'-1,0',rooted:[false,false],durations:[[],[]],discard:[]});
  expect(before.hand).toHaveLength(2);
  const hp=before.hp.map(value=>value-3);
  completion=finishRound(room);completion.catch(()=>{});
  const play=owner.getByRole('button',{name:'Play Stand Firm (0 Actions)',exact:true});
  let resolving;
  if(forest){
   await expect(play).toBeVisible();
   await expect(owner.locator('#reactionText')).toContainText('Rooted');
   if(multi)await expect(worker.getByRole('button',{name:'Play Stand Firm (0 Actions)',exact:true})).toBeHidden();
   resolving=await read(worker);
   expect(resolving).toMatchObject({hp,rooted:[false,false],durations:[[],[]],hand:before.hand,discard:[]});
   expect(await owner.evaluate(()=>g.seraphine.actions)).toBe(0);
   await (use?play:owner.locator('#declineReaction')).click();
  }
  await completion;
  await expect(play).toBeHidden();
  const rooted=[forest,forest&&!use];
  const settled={...before,round:before.round+1,hp,rooted,durations:rooted.map(value=>value?['endNextHeroActivation']:[]),
   hand:use?before.hand.slice(1):before.hand,discard:use?before.hand.slice(0,1):[]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(settled);
  const receipt=multi&&use?await worker.evaluate(ability=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&
   packet.data?.standFirmEnemy1061?.ability===ability)?.data,ability):null;
  if(multi&&use)expect(receipt).toMatchObject({answeredBy:hero,
   standFirmEnemy1061:{cardUid:before.hand[0],ability,status:'Rooted',from:'0,0',hitId:expect.stringMatching(/\/natures-wrath$/)}});
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(settled);
  await info.attach('stand-firm-after-party-nature-damage',{contentType:'application/json',
   body:JSON.stringify({terrain,before,resolving,settled,receipt})});
 }finally{await room.close();await completion?.catch(()=>{})}
});

for(const multi of [false,true])test(
 `SD005 ${multi?'hosted':'solo'} Weathered Map resolves Blanketing Fog on actual E010 Crushing Blow entry`,async({browser},info)=>{
 const quest='Q005',target='Lyra';
 const room=await setup(browser,{quest,party:['Aldric',target],heroes:{Aldric:{key:'-2,0'},Lyra:{key:'0,0'}},
  questState:{activeEvent:'WE002',questStatus:{Q005:'Available'}},
  tiles:{'-2,0':{id:'L000',name:'Stonebrook',edges:{E:false,W:false}},'-1,0':{edges:{E:false,W:false}},
   '0,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest'],edges:{W:false,E:true}},
   '1,0':{id:'L043',name:'Foggy Meadow',terrain:'Meadow',traits:['Outdoor','Meadow','Fog','Low Visibility'],
    edges:{W:true,E:false},visited:false,revealResolved:false,weatheredMapReveal1061:true,
    reveal:'Blanketing Fog — The revealing Hero gains +1 Armor until the start of their next turn.'},'2,0':{edges:{W:false,E:false}}},
  enemies:[{id:'E010',key:'0,0',patch:{hp:20,max:20,move:0,range:0}}]},multi);
 const page=room.pages[0];
 const snapshot=client=>client.evaluate(hero=>{
  const tile=g.tiles['1,0'],body=ascStatusRules33627.body(g,hero);
  return {round:g.round,phase:g.phase,waiting:!!tile.weatheredMapReveal1061,resolved:!!tile.revealResolved,
   position:[body.x,body.y],hp:body.hp,firstReveal:tile.firstReveal33627??null,
   armor:ascEnemyWorld1074.heroEffects(g,hero).filter(row=>row.stackingKey==='locationReveal:L043'),
   phaseEvidence:enemyAudit1074.packets.filter(message=>message.type==='ROUND_RESOLVE_ACK').map(message=>message.data?.toRound),
  };
 },target);
 try{
  const before=await snapshot(page);
  expect(before).toMatchObject({waiting:true,resolved:false,position:[0,0],firstReveal:null,armor:[]});
  await finishRound(room);
  const after=await snapshot(page);
  await info.attach('weathered-map-crushing-blow-entry',{contentType:'application/json',body:JSON.stringify({multi,before,after})});
  expect(after.position).toEqual([1,0]);expect(after.hp).toBeLessThan(before.hp);
  const settled={waiting:false,resolved:true,firstReveal:{hero:target,round:3,weatheredMap1061:true},
   armor:[{amount:1,stat:'armor',duration:'startNextHeroActivation'}]};
  expect(after).toMatchObject(settled);
  if(multi){
   const owner=room.pages[1];
   await expect.poll(()=>snapshot(owner)).toMatchObject(settled);
   await reload(room,1);
   await expect.poll(()=>snapshot(owner)).toMatchObject(settled);
   await info.attach('saved-forced-entry-rejoin',{contentType:'application/json',body:JSON.stringify(await snapshot(owner))});
  }
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Command the Fallen interrupts a genuine Earthbreaker Push before another Action`,async({browser},info)=>{
 const hero='Mordren',cardId='H014-018',room=await setup(browser,{quest:'Q003',party:['Aldric',hero],actor:'Aldric',
  turnActions:{Aldric:3,[hero]:2},heroXp:{[hero]:200},heroLevels:{[hero]:2},
  heroes:{Aldric:{key:'0,0',hp:18,maxHp:18},[hero]:{key:'2,0'}},cards:{[hero]:[cardId]},equipped:{Aldric:{Weapon:'EQ023'}},
  boneServants:['1,0','2,0'],activeEncounterToken:'command-the-fallen-after-earthbreaker',
  enemies:[{id:'E001',key:'0,0',patch:{hp:20,max:20,move:0,range:0}}]},multi);
 const [actor,owner=actor]=room.pages;
 const read=page=>page.evaluate(cardId=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,'Mordren'),enemy=W.find(g,'fixture-E001-0',false);
  return {round:g.round,hand:unit.hand.filter(card=>card.id===cardId).map(card=>card.uid),
   discard:unit.discard.filter(card=>card.id===cardId).map(card=>card.uid),actions:unit.actions,
   enemy:enemy?{id:enemy.en.roomEnemyId3301??null,key:enemy.key,hp:enemy.en.hp}:null,
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp,locationKey})=>({id,hp,locationKey}))};
 },cardId);
 try{
  const before=await read(owner),[held]=before.hand,[chosen]=before.bones;
  expect(before).toMatchObject({actions:2,enemy:{key:'0,0',hp:20},discard:[],bones:[
   {locationKey:'1,0'},{locationKey:'2,0'}]});
  await actor.locator('#attack').click();
  const push=actor.getByRole('group',{name:'Earthbreaker choice'});
  await expect(push).toBeVisible();
  const attacked=await read(actor);
  expect(attacked.enemy.hp).toBeGreaterThan(2);
  await push.getByRole('button',{name:'Push to Enemy rules road 1',exact:true}).click();
  const choices=multi?owner.getByRole('group',{name:'Command the Fallen',exact:true}):
   owner.getByRole('group',{name:'Bone Servant Reaction choices'});
  const button=choices.getByRole('button',{name:/Command the Fallen.*2\/2 Health/});
  await expect(button).toBeVisible();
  expect((await read(actor)).enemy).toMatchObject({key:'1,0',hp:attacked.enemy.hp});
  if(multi){
   await expect(actor.getByRole('group',{name:'Command the Fallen',exact:true})).toContainText('Waiting for Mordren');
   await reload(room,1,{claimTurn:false});await expect(button).toBeVisible();
  }
  await button.click();
  const result={...before,actions:1,hand:[],discard:[held],enemy:{...before.enemy,key:'1,0',hp:attacked.enemy.hp-2}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(result);
  let receipt=null;
  if(multi){
   receipt=await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
    packet.data?.result?.commandTheFallen)?.data.result.commandTheFallen);
   expect(receipt).toMatchObject({cardUid:held,pieceId:chosen.id,from:'0,0',to:'1,0',cost:1,damage:2});
  }
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(result);
  await info.attach('command-the-fallen-native-push',{contentType:'application/json',body:JSON.stringify({before,attacked,result,receipt})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Room':'Solo'}: Command the Fallen follows a paid Shield Charge and Aldric stays at the source`,async({browser},info)=>{
 const hero='Mordren',cardId='H014-018';
 const room=await setup(browser,{quest:'Q003',party:['Aldric',hero],actor:'Aldric',turnActions:{Aldric:3,[hero]:2},
  heroXp:{[hero]:200},heroLevels:{[hero]:2},cards:{Aldric:['H001-006'],[hero]:[cardId]},equipped:{Aldric:{Weapon:'EQ116'}},
  boneServants:['2,0','0,0'],enemies:[{id:'E001',key:'1,0',patch:{name:'Charge target',hp:30,max:30}}]},multi);
 const [actor,owner=actor]=room.pages,prompts=[];
 const read=page=>page.evaluate(cardId=>{
  const W=ascEnemyWorld1074,unit=W.S.body(g,'Mordren'),enemy=W.find(g,'fixture-E001-0',false);
  return {round:g.round,aldric:W.key(heroPos('Aldric')),aldricActions:g.actions,
   charge:g.heroDiscard.filter(card=>card.id==='H001-006').map(card=>card.uid),
   hand:unit.hand.filter(card=>card.id===cardId).map(card=>card.uid),discard:unit.discard.filter(card=>card.id===cardId).map(card=>card.uid),
   actions:unit.actions,enemy:enemy?{id:enemy.en.roomEnemyId3301??null,key:enemy.key,hp:enemy.en.hp}:null,
   bones:ascBattlefieldSupport1071.pieces(g).map(({id,hp,locationKey})=>({id,hp,locationKey}))};
 },cardId);
 try{
  actor.removeAllListeners('dialog');
  actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  const before=await read(owner),[held]=before.hand,[chosen]=before.bones;
  expect(before).toMatchObject({aldric:'0,0',aldricActions:3,actions:2,enemy:{key:'1,0',hp:30},discard:[],charge:[],
   bones:[{locationKey:'2,0'},{locationKey:'0,0'}]});
  await actor.locator('#hand').getByRole('button',{name:/^Shield Charge/}).click();
  await actor.getByRole('dialog',{name:'Shield Charge: Choose a connected Location',exact:true})
   .getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
  await actor.getByRole('dialog',{name:'Shield Charge: Choose a Location to push the Enemy',exact:true})
   .getByRole('button',{name:'Enemy rules road 2',exact:true}).click();
  expect(prompts).toEqual([]);
  const choices=owner.getByRole('group',{name:'Command the Fallen',exact:true});
  const button=choices.getByRole('button',{name:/Command the Fallen.*2\/2 Health/});
  try{await expect(button).toBeVisible({timeout:15000})}catch(error){
   const local=await owner.evaluate(()=>{
    const rule=ascCommandTheFallen1061,pending=rule.pendingForced(g),target=pending&&ascEnemyWorld1074.find(g,pending.enemyId,false);
    return {hero:controlledHero(),phase:g.phase,raw:g[rule.forcedField]??null,pending,
     target:target&&{key:target.key,hp:target.en.hp},
     offer:target&&rule.offer(g,target.en,[pending.from,pending.to],pending.turn,pending.cardUid,pending.entryId),
     group:document.getElementById('commandTheFallenChoice1061')?.innerText??null,
     sync:ascDebug3271.events.filter(event=>event.dir==='COMBAT').slice(-12)
      .map(({type,detail})=>({type,detail}))};
   });
   await info.attach('shield-charge-owner-pending-state',{contentType:'application/json',body:JSON.stringify(local)});
   throw error;
  }
  const afterCharge=await read(actor);
  expect(afterCharge).toMatchObject({aldric:'1,0',aldricActions:1,charge:[expect.any(String)],enemy:{key:'2,0'},hand:[held],actions:2});
  expect(afterCharge.enemy.hp).toBeLessThan(30);expect(afterCharge.enemy.hp).toBeGreaterThan(2);
  if(multi)await expect(actor.getByRole('group',{name:'Command the Fallen',exact:true})).toContainText('Waiting for Mordren');
  await reload(room,multi?1:0,{claimTurn:false});await expect(button).toBeVisible();
  await button.click();
  const expected={...afterCharge,actions:1,hand:[],discard:[held],enemy:{...afterCharge.enemy,hp:afterCharge.enemy.hp-2}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  const receipt=multi?await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
   packet.data?.result?.commandTheFallen)?.data.result.commandTheFallen):null;
  if(multi)expect(receipt).toMatchObject({cardUid:held,pieceId:chosen.id,enemyId:before.enemy.id,from:'1,0',to:'2,0',cost:1,damage:2});
  await reload(room,multi?1:0,{claimTurn:false});await expect.poll(()=>read(owner)).toEqual(expected);
  await info.attach('command-the-fallen-native-shield-charge',{contentType:'application/json',body:JSON.stringify({before,afterCharge,expected,receipt,prompts})});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const fireproof of [false,true]){
 test(`EQ028 native Forgefire ${fireproof?'respects Fireproof':'adds one Fire damage'} on a paid ${multi?'hosted':'solo'} Basic Attack`,async({browser},info)=>{
  const hero='Aldric';
  const room=await setup(browser,{party:multi?[hero,'Lyra']:[hero],equipped:{Aldric:{Weapon:'EQ028'}},
   turnActions:{Aldric:2},enemies:[{id:'E001',patch:{hp:20,max:20,armor:0,conditions:fireproof?['Fireproof']:[]}}]},multi);
  const [owner,peer]=room.pages;
  const view=game=>{const enemy=game.tiles['0,0'].enemies[0];return {weapon:game.equipped.Aldric.Weapon,actions:game.actions,
   health:enemy.hp,fire:enemy.enemyState1074?.fireSinceActivation===true};};
  const read=page=>page.evaluate(source=>(0,eval)(`(${source})`)(g),view.toString());
  try{
   const initial=await read(owner);
   expect(initial).toEqual({weapon:'EQ028',actions:2,health:20,fire:false});
   expect(await owner.evaluate(()=>aldricBaseAttackValue())).toBe(6);
   await owner.locator('#attack').click();
   const expected={weapon:'EQ028',actions:1,health:fireproof?14:13,fire:!fireproof};
   await expect.poll(()=>read(owner)).toEqual(expected);
   if(peer){
    await expect.poll(()=>read(peer)).toEqual(expected);
    expect(view(await canonical(owner))).toEqual(expected);
    await reload(room);
    await expect.poll(()=>read(owner)).toEqual(expected);
   }
   await info.attach('forgefire-typed-damage',{body:JSON.stringify({initial,expected,fireproof}),contentType:'application/json'});
  }finally{await room.close()}
 });
}

for(const mode of ['attack','armor','swift'])for(const multi of mode==='swift'?[false,true]:[false]){
 test(`EQ028 native Master’s Craft ${mode} at a real ${multi?'hosted':'solo'} First Visit Encounter`,async({browser},info)=>{
  const actor=mode==='swift'?'Lyra':'Aldric';
  const room=await setup(browser,{party:mode==='swift'?['Lyra','Aldric']:['Aldric'],actor,
   equipped:{Aldric:{Weapon:'EQ028'}},encounterCard:'EN003',encounterFixedSeverity:3,
   heroes:{Aldric:{key:mode==='swift'?'-1,0':'0,0'}},
   tiles:{'1,0':{id:'L001',name:'Scout Patrol Forest',terrain:'Forest',traits:['Forest','Outdoor'],enc:true,
    visited:false,firstVisitUsed:false,firstVisitTriggered:false},
    '-2,0':{name:'Swift Road',visited:false,firstVisitUsed:false,firstVisitTriggered:false}}},multi);
  const [drawer,owner=drawer]=room.pages;
  const label={attack:'+1 Attack',armor:'+1 Armor',swift:'Swift Craft'}[mode];
  const group=page=>page.getByRole('group',{name:'Master’s Craft',exact:true});
  const read=page=>page.evaluate(()=>({attack:aldricBaseAttackValue(),armor:aldricBaseArmorValue(),
   actions:g.actions,position:g.hero,combat:g.firstForgeMasterCraft1061?.combat??null}));
  const errors=[];
  for(const page of room.pages)page.on('pageerror',error=>errors.push(error.message));
  const trace=()=>Promise.all(room.pages.map(page=>page.evaluate(()=>({hero:controlledHero(),phase:g.phase,round:g.round,
   pending:pEnc&&{card:pEnc.card?.id,serial:pEnc.encounterSerial33621,owner:pEnc.roomHero3300},
   choice:g.firstForgeMasterCraft1061,active:g.activeEncounter320,
   enemies:ascEnemyWorld1074.all(g).map(({en})=>({id:en.enemyId,token:en.encounterToken,hp:en.hp})),
   choiceReply:enemyAudit1074.packets.filter(packet=>/^MECHANICS_COMMAND_(?:ACK|REJECTED)$/.test(packet.type))
    .slice(-5).map(({type,data})=>({type,id:data.id,reason:data.reason,result:data.result})),
   alerts:(g.adventureLog||[]).slice(0,12)}))));
  let afterChoice;
  try{
   const before=await read(owner);
   await drawer.evaluate(h=>h==='Aldric'?move(1,0):moveLyra(1,0),actor);
   await expect(drawer.locator('#encName')).toHaveText('Scout Patrol');
   const resolve=drawer.locator('#resolveEnc');
   await expect(resolve).toBeDisabled();
   for(const title of ['+1 Attack','+1 Armor','Swift Craft'])await expect(group(owner).getByRole('button',{name:title,exact:true})).toBeVisible();
   if(multi){
    await expect(group(drawer)).toContainText('Waiting for');
    await expect(group(drawer).getByRole('button')).toHaveCount(0);
    await reload(room,1,{claimTurn:false});
   }
   await group(owner).getByRole('button',{name:label,exact:true}).click();
   afterChoice=await trace();
   await expect(resolve).toBeEnabled();
   await resolve.click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({
    attack:before.attack+Number(mode==='attack'),armor:before.armor+Number(mode==='armor'),
    combat:{hero:'Aldric',mode,encounterId:'EN003',token:expect.any(String)},
   });
   if(mode==='swift'){
    if(multi)await drawer.evaluate(()=>ascRoomTurn33618.end());
    await claim(room,'Aldric');
    const beforeMove=await read(owner),swift=owner.getByRole('button',{name:'Swift Craft → Swift Road · 0 Actions',exact:true});
    await expect(swift).toBeVisible();await swift.click();
    for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({
     actions:beforeMove.actions,position:{x:-2,y:0},combat:{swiftUsed:expect.any(String)},
    });
    await expect(swift).toHaveCount(0);
   }
   await reload(room,multi?1:0,{claimTurn:false});
   const after=await read(owner);
   expect(after.combat).toMatchObject({hero:'Aldric',mode,encounterId:'EN003'});
   if(mode==='swift')expect(after.position).toEqual({x:-2,y:0});
   await info.attach('first-forge-master-craft',{body:JSON.stringify({before,after}),contentType:'application/json'});
  }catch(error){
   await info.attach('first-forge-choice-diagnostics',{body:JSON.stringify({afterChoice,current:await trace(),errors}),contentType:'application/json'});
   throw error;
  }finally{await room.close()}
 });
}

for(const [multi,mode] of [[false,'same'],[true,'distinct']])test(
 `${multi?'Room':'Solo'}: EQ116 Channel applies only to the first Basic of a paid Twin Blades card`,async({browser},info)=>{
 const hero='Lyra',room=await setup(browser,{party:multi?[hero,'Aldric']:[hero],turnActions:{Lyra:3},
  equipped:{Lyra:{Weapon:'EQ116'}},cards:{Lyra:['H002-004']},
  heroes:{Aldric:{key:'3,0'}},tiles:multi?{'0,0':{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane'],arcaneUntilRound:3}}:{},
  enemies:['First Twin Target','Second Twin Target'].map(name=>({id:'E001',patch:{name,hp:30,max:30,armor:3}}))},multi);
 const [owner]=room.pages;
 const snapshot=page=>page.evaluate(()=>({
  round:g.round,actions:g.lyra.actions,hp:g.tiles['0,0'].enemies.map(enemy=>enemy.hp),
  hand:g.lyraHand.filter(card=>card.id==='H002-004').map(card=>card.uid),
  discard:g.lyraDiscard.filter(card=>card.id==='H002-004').map(card=>card.uid),
  channel:g.enemyRules1074?.receipts?.channelAttack1061?.Lyra??null,
 }));
 try{
  const before=await snapshot(owner),base=await owner.evaluate(()=>lyraAttackValue()+legacyEquipmentAttackBonus('Lyra')-effArmor(g.tiles['0,0'].enemies[0]));
  expect(before).toMatchObject({round:3,actions:3,hp:[30,30],hand:[expect.any(String)],discard:[],channel:null});
  expect(base).toBeGreaterThan(1);
  await owner.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}).click();
  await finishTwinBlades(owner,mode,2,mode==='same'?[0]:[0,1]);
  const bonus=multi?2:1;
  const hp=mode==='same'?[30-base-bonus-(base-1),30]:[30-base-bonus,30-base];
  const expected={round:before.round,actions:1,hp,hand:[],discard:[before.hand[0]],
   channel:{cardUid:before.hand[0],round:before.round,eventId:expect.any(String)}};
  for(const page of room.pages)await expect.poll(()=>snapshot(page)).toMatchObject(expected);
  if(multi){
   const wire=await owner.evaluate(()=>enemyAudit1074.commands.find(row=>row.message.data?.weaponAttack33621?.twinBlades1061)?.message.data);
   expect(wire.enemyEvents1074.map(row=>row.attack.channelAttack1061?.cardUid??null)).toEqual([before.hand[0],null]);
   expect((await canonical(owner)).enemyRules1074.receipts.channelAttack1061.Lyra).toMatchObject(expected.channel);
  }
  await reload(room);
  await expect.poll(()=>snapshot(owner)).toMatchObject(expected);
  await info.attach('channel-twin-blades-native',{body:JSON.stringify({before,base,bonus,after:await snapshot(owner)}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const [armor,reduction] of [['EQ135',1],['EQ096',2]])test(
 `${multi?'Two clients':'Solo'}: ${armor} reduces the Forest Spirit’s Nature damage without changing its Rooted effect`,async({browser},info)=>{
 const hero='Veyra',room=await setup(browser,{quest:'Q004',party:['Aldric',hero],actor:'Aldric',round:3,
  questState:{activeEvent:'WE002'},heroes:{Aldric:{hp:12,maxHp:12,key:'0,0'},Veyra:{hp:10,maxHp:10,key:'0,0'}},
  cards:{Aldric:[],Veyra:[]},equipped:{Veyra:{Armor:armor}},
  tiles:{'0,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest']}},
  enemies:[{id:'E031',key:'1,0',patch:{move:0}}]},multi);
 const [worker,owner=worker]=room.pages;
 const read=page=>page.evaluate(({hero,armor})=>{
  const status=ascStatusRules33627,body=status.body(g,hero);
  return {round:g.round,health:[g.hp,body.hp],rooted:[status.has(g,'Rooted'),status.has(body,'Rooted')],
   equipped:g.equipped[hero].Armor,used:body.armorDefense1061?.rounds?.[armor]??null};
 },{hero,armor});
 try{
  const before=await read(owner);
  expect(before).toEqual({round:3,health:[12,10],rooted:[false,false],equipped:armor,used:null});
  await finishRound(room);
  const after={...before,round:4,health:[9,7+reduction],rooted:[true,true],used:3};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('nature-damage-robe-guard',{contentType:'application/json',body:JSON.stringify({before,after,reduction})});
 }finally{await room.close()}
});

for(const [multi,hero] of [[false,'Mordren'],[true,'Veyra']])test(`${multi?'Two clients':'Solo'}: EQ135 starting robes guard the first Fire Bomb damage each Round and preserve the receipt`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,{quest:'Q003',party:multi?[hero,'Lyra']:[hero],keepStartingEquipment:hero,
  heroes:{[hero]:{hp:8,maxHp:8},Lyra:{key:'-2,0'}},turnActions:{[hero]:4},
  enemyPieces:['1,0','2,0'].map(key=>({id:'spellguard-fire:'+key,key,kind:'Fire',sourceId:'E014',sourceUid:'eq135-firestarter',
   ability:'E014.FireBomb',entryDamage:2,activationDamage:2,damageType:'Fire',duration:'encounter'}))},multi);
 const [owner,peer=owner]=room.pages;
 const read=(page)=>page.evaluate(hero=>{
  const unit=ascStatusRules33627.body(g,hero);
  return {hp:unit.hp,x:heroPos(hero).x,round:g.round,use:unit.armorDefense1061?.rounds?.EQ135??null,
   equipped:g.equipped[hero].Armor,baseArmor:heroArmorValue(hero)-HERO_RUNTIME_DATA[hero].baseArmor,
   actions:heroActionCount(hero)};
 },hero);
 const move=async(x,expected)=>{
  await owner.evaluate(x=>runtimeHeroMove(x,0),x);
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x,...expected});
 };
 try{
  const opening=await read(owner);
  expect(opening).toEqual({hp:8,x:0,round:3,use:null,equipped:'EQ135',baseArmor:1,actions:4});
  const card=await owner.evaluate(()=>equipmentById('EQ135'));
  expect(card).toMatchObject({family:'Robes',rarity:'Common',slot:'Armor',value:'40 Gold',armor:1});
  await move(1,{hp:7,round:3,use:3,actions:3});
  const afterFirst=await read(owner);
  await reload(room,0);
  await expect.poll(()=>read(owner)).toEqual(afterFirst);
  if(multi){
   const saved=await canonical(peer);
   expect(saved.equipped[hero].Armor).toBe('EQ135');
   expect(saved.heroRuntimeStates[hero]).toMatchObject({hp:7,armorDefense1061:{rounds:{EQ135:3}}});
  }
  await move(2,{hp:5,round:3,use:3,actions:2});
  await move(3,{hp:5,round:3,use:3,actions:1});
  if(multi){
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await peer.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero&&!!ascRoomTurn33618.state()?.passed?.Veyra);
   await claim(room,'Lyra');
  }
  await finishRound(room);
  if(multi)await claim(room,hero);
  await move(2,{hp:4,round:4,use:4});
  await evidence(info,room,{sourceCells:['Equipment!A136:M136','Heroes!A69:K70','Enemies!A15:O15'],
   wearer:hero,card,opening,afterFirst,afterNextRound:await read(owner)});
 }finally{await room.close()}
});

for(const multi of [false,true])test((multi?'Room':'Solo')+': EQ134 Perfect Sequence repeats the paid Attack with the same melee Daggers',async({browser},info)=>{
 const hero='Kael',item='EQ134',round=3;
 const room=await setup(browser,{party:[hero,'Aldric'],round,turnActions:{Kael:3},heroLevels:{Kael:15},heroXp:{Kael:11900},
  equipped:{Kael:{Weapon:item}},equippedInstances:{Kael:{Weapon:{id:item,instanceId:'eq134-native-sequence'}}},
  searchCard:'SD001',tiles:{'0,0':{id:'L007',name:'Kael’s paid Search',searchLimit:1,searchCount:0},
   '1,0':{id:'L001',name:'Sequence Local Target'},'2,0':{id:'L001',name:'Sequence Distant Target'}},
  enemies:[{id:'E001',patch:{name:'Paid Opener',hp:1,max:1,armor:0}},
   {id:'E001',key:'1,0',patch:{name:'Repeat Target',hp:40,max:40,armor:3}},
   {id:'E001',key:'2,0',patch:{name:'Out of Range',hp:40,max:40,armor:3}}]},multi);
 const [owner]=room.pages;
 const abilities=owner.locator('#heroAbilities3360 [data-lv3360="15"]');
 const view=page=>page.evaluate(()=>({
  actions:heroActionCount('Kael'),tile:ascEnemyWorld1074.key(heroPos('Kael')),
  target:g.tiles['1,0'].enemies[0].hp,distant:g.tiles['2,0'].enemies[0].hp,
  openingCut:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.Kael?.EQ134??null,
  sequence:ascKaelPerfectSequence1061.receipt(g),
 }));
 const history=()=>owner.evaluate(hosted=>hosted?ascRoomTurn33618.state()?.kaelSequenceActions1061||[]:
  ascKaelPerfectSequence1061.types(g),multi);
 try{
  expect(await history()).toEqual([]);
  await owner.locator('#attack').click();
  await expect.poll(history).toEqual(['Attack']);
  await expect.poll(()=>view(owner)).toMatchObject({actions:2,tile:'0,0',openingCut:null,sequence:null});
  await owner.locator('#search').click();
  await owner.locator('#resolveSearch').click();
  await expect.poll(history).toEqual(['Attack','Search']);
  await owner.locator('.tile[data-key="1,0"] .tname').click();
  await expect.poll(history).toEqual(['Attack','Search','Move']);
  await expect.poll(()=>view(owner)).toMatchObject({actions:0,tile:'1,0',target:40,distant:40,openingCut:null,sequence:null});
  const before=await view(owner);
  const plain=await owner.evaluate(()=>{
   const trial=structuredClone(g),target=trial.tiles['1,0'].enemies[0];
   ascEnemyWorld1074.recordStarterAttackBonuses(trial,'Kael',['EQ134'],'control-before-repeat');
   return ascEnemyHeroAttack1074.resolve(trial,'Kael',{key:'1,0'},{primaryWeaponOnly:true,enemy:target}).attackValue;
  });
  await expect(abilities).toBeEnabled();
  await abilities.evaluate(button=>button.click());
  await owner.getByRole('dialog',{name:'Perfect Sequence',exact:true}).getByRole('button',{name:'Repeat Attack',exact:true}).click();
  const expected={...before,target:40-(plain-2+1),openingCut:{round,eventId:null},
   sequence:{round,weaponId:item,copy:'EQ134:copy:eq134-native-sequence',hpBefore:40,hpAfter:40-(plain-2+1),armor:2,damage:plain-2+1}};
  for(const page of room.pages)await expect.poll(()=>view(page)).toMatchObject(expected);
  await reload(room);
  await expect.poll(()=>view(owner)).toMatchObject(expected);
  await info.attach('balanced-daggers-perfect-sequence',{body:JSON.stringify({before,ordinaryAttack:plain,after:await view(owner)}),
   contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`EN085 native ${multi?'hosted Loot':'solo Gold'} follows the real Wreckers’ Beach First Visit and defeat`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q050',party:multi?['Aldric','Lyra']:['Aldric'],
  equipped:{Aldric:{Weapon:'EQ026'}},turnActions:{Aldric:6},encounterCard:'EN085',encounterFixedSeverity:2,
  tiles:{'1,0':{id:'L173',name:'Wreckers’ Beach',terrain:'Coast',traits:['Storm Coast','Wreck'],enc:true,
   visited:false,firstVisitUsed:false,firstVisitTriggered:false}}},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const row=Object.values(g[ascEncounterEffects1070.beastRewardKey]||{}).find(entry=>entry.cardId==='EN085');
  const enemies=g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0);
  const lootCounts={};
  for(const entry of ascMasterworksDowntime1061.lootStock(g)){
   const id=typeof entry==='string'?entry:entry.id;
   lootCounts[id]=(lootCounts[id]||0)+ascMasterworksDowntime1061.lootCopyCount(entry,id);
  }
  return {actions:g.actions,gold:g.gold,stage:row?.stage??null,reward:row?.reward??null,
   enemy:enemies[0]?{id:enemyId322(enemies[0]),hp:enemies[0].hp}:null,
   lootCounts,inventory:g.inventory.Aldric,discard:g.encDiscard.filter(card=>card.id==='EN085').length};
 });
 try{
  const initial=await read(owner),panel=owner.locator('#beastEncounterReward1061');
  await owner.evaluate(()=>move(1,0));
  await expect(owner.locator('#encName')).toHaveText('Tempest Herald');
  await owner.locator('#resolveEnc').click();
  await expect.poll(()=>read(owner)).toMatchObject({stage:'combat',discard:0,enemy:{id:'E104',hp:19}});
  await expect(panel.getByRole('button',{name:'Gain 45 Gold',exact:true})).toHaveCount(0);
  for(let attacks=0;attacks<5;attacks++){
   const before=await read(owner);
   if(!before.enemy)break;
   await owner.locator('#attack').click();
   await expect.poll(async()=>(await read(owner)).enemy?.hp??0).toBeLessThan(before.enemy.hp);
  }
  await expect.poll(()=>read(owner)).toMatchObject({stage:'ready',discard:0,enemy:null,gold:initial.gold});
  if(peer)await expect(peer.locator('#beastEncounterReward1061').getByRole('button')).toHaveCount(0);
  await reload(room,0,{claimTurn:false});
  const beforeDecline=await read(owner);
  const castawaysKit=owner.locator('#firstVisitDialog1061[data-first-visit-feature1061="L173"]');
  await expect(castawaysKit.getByRole('heading',{name:'Castaway’s Kit',exact:true})).toBeVisible();
  await castawaysKit.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  await expect(castawaysKit).toHaveCount(0);
  await expect.poll(()=>read(owner)).toEqual(beforeDecline);
  await panel.getByRole('button',{name:multi?'Draw one source-matched Loot card':'Gain 45 Gold',exact:true}).click();
  const spent={stage:'resolved',discard:1,gold:initial.gold+(multi?0:45),reward:{choice:multi?'loot':'gold'}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(spent);
  const after=await read(owner);
  if(multi){
   expect(after.reward.lootIds).toHaveLength(1);
   const [id]=after.reward.lootIds;
   expect(after.lootCounts[id]||0).toBe(initial.lootCounts[id]-1);
   expect(after.inventory).toEqual(expect.arrayContaining([expect.objectContaining({id,kind:'loot',qty:1})]));
  }else expect(after.lootCounts).toEqual(initial.lootCounts);
  await reload(room,0,{claimTurn:false});
  expect(await read(owner)).toEqual(after);
  await info.attach('tempest-herald-physical-choice',{body:JSON.stringify({initial,after}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const {multi,choice} of [{multi:false,choice:'Forest Path'},{multi:true,choice:'Forest Path'},{multi:true,choice:'Stay here'}]){
 test(`EQ108 ${multi?'hosted':'solo'} native Cloak of Vanishing offers ${choice} after an ordinary Goblin Raider hit`,async({browser},info)=>{
  const room=await setup(browser,{party:multi?['Aldric','Lyra']:['Lyra'],actor:multi?'Aldric':'Lyra',
   heroes:{Lyra:{hp:24,maxHp:24},...(multi?{Aldric:{key:'-2,0'}}:{})},
   equipped:{Lyra:{Accessory:['EQ108']}},cards:{Lyra:[],...(multi?{Aldric:[]}:{})},
   deckCards:{Lyra:['H002-001','H002-002','H002-003']},
   tiles:{'1,0':{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true},'-1,0':{sealed:true}},
   enemies:[{id:'E001',key:'0,0',patch:{move:0}}]},multi);
  const worker=room.pages[0],wearer=room.pages[multi?1:0],dialogs=[];
  for(const page of room.pages)page.on('dialog',dialog=>dialogs.push(dialog.message()));
  const read=page=>page.evaluate(()=>({round:g.round,hp:g.lyra.hp,x:g.lyra.x,hidden:ascStatusRules33627.has(g.lyra,'Hidden'),
   uses:g.cloakVanish1061?.uses?.Lyra?.length||0,worn:g.equipped.Lyra.Accessory}));
  let advance;
  try{
   const before=await read(wearer);
   expect(before).toMatchObject({hp:24,x:0,hidden:false,uses:0,worn:['EQ108']});
   advance=finishRound(room);advance.catch(()=>{});
   const picker=wearer.getByRole('dialog').filter({hasText:'Cloak of Vanishing'});
   await expect(picker.getByRole('button',{name:'Forest Path',exact:true})).toBeVisible();
   await expect(picker.getByRole('button',{name:'Stay here',exact:true})).toBeVisible();
   if(multi)await expect(worker.getByRole('dialog').filter({hasText:'Cloak of Vanishing'})).toHaveCount(0);
   await picker.getByRole('button',{name:choice,exact:true}).click();
   await advance;
   const after=await read(wearer);
   expect(after.hp).toBeLessThan(before.hp);
   expect(after).toMatchObject({round:before.round+1,x:choice==='Stay here'?0:1,hidden:true,uses:1,worn:['EQ108']});
   expect(dialogs.filter(message=>/Cloak of Vanishing|Vanish: choose/.test(message))).toEqual([]);
   if(multi){
    const offers=await wearer.evaluate(()=>enemyAudit1074.packets.filter(packet=>packet.type==='ENEMY_CHOICE_OFFER1074'&&packet.data.ability==='EQ108.Vanish')
     .map(packet=>({hero:packet.data.hero,options:packet.data.options.map(option=>option.label)})));
    expect(offers).toEqual([{hero:'Lyra',options:['Stay here','Forest Path']}]);
    await reload(room,1,{claimTurn:false});
   }
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
   await info.attach('cloak-of-vanishing-native',{contentType:'application/json',body:JSON.stringify({before,after,choice})});
  }finally{
   await advance?.catch(()=>{});
   await room.close();
  }
 });
}

for(const {accept,prevented=false} of [{accept:false},{accept:true},{accept:true,prevented:true}])test(
 `EQ041 hosted Mira can ${accept?'take':'decline'} the saved Precision Bolt Twin Strike after rejoin${prevented?' with Ethereal Form prevention':''}`,async({browser},info)=>{
 const hero='Mira',cardId='H010-001',targetHp=prevented?3:8;
 const room=await setup(browser,{party:[hero,'Aldric'],actor:hero,turnActions:{[hero]:1},
  equipped:{[hero]:{Weapon:'EQ041'}},cards:{[hero]:[cardId]},enemies:[
   {id:prevented?'E031':'E001',key:'0,0',patch:{name:'Chosen Bolt Raider',hp:targetHp,max:targetHp,armor:0}},
   {id:'E001',key:'1,0',patch:{name:'Distant Bolt Raider',hp:24,max:24,armor:0}},
  ]},true);
 const [owner,peer]=room.pages,dialogs=[],wire=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>({
  actions:heroActionCount('Mira'),turn:g.roomAuthority3300.turnHero,paid:runtimeHeroState('Mira').miraAttack1069?.card.uid??null,
  discard:runtimeHeroState('Mira').discard.filter(card=>card.id==='H010-001').map(card=>card.uid),
  offer:ascTwinfangFlurry1061.precisionOffer(g,'Mira'),flurry:ascTwinfangFlurry1061.offer(g,'Mira'),
  origin:g.tiles['0,0'].enemies.map(enemy=>enemy.hp),distant:g.tiles['1,0'].enemies.map(enemy=>enemy.hp),
 }));
 const twin=owner.getByRole('button',{name:'Twin Strike → Chosen Bolt Raider · 0 Actions',exact:true});
 const decline=owner.getByRole('button',{name:'Decline Twin Strike',exact:true});
 const finish=owner.getByRole('button',{name:'Finish Flurry',exact:true});
 const commands=page=>page.evaluate(()=>enemyAudit1074.commands.map(entry=>entry.message));
 const saved=()=>JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
 try{
  const before=await read(owner),card=owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Precision Bolt\b/}).first();
  expect(before).toMatchObject({actions:1,turn:hero,paid:null,discard:[],offer:null,flurry:null,origin:[targetHp],distant:[24]});
  if(prevented){
   await card.click();
   await owner.getByRole('dialog',{name:'Precision Bolt: choose an Enemy',exact:true}).getByRole('button',{name:'Cancel',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await expect(twin).toHaveCount(0);
  }
  await card.click();
  await chooseAttackTarget(owner,'Precision Bolt: choose an Enemy','Chosen Bolt Raider');
  await expect(twin).toBeEnabled();
  await expect(decline).toBeEnabled();
  await expect(peer.getByRole('button',{name:/Decline Twin Strike|Twin Strike →/})).toHaveCount(0);
  await expect(owner.getByRole('button',{name:/Twin Strike → Distant/})).toHaveCount(0);
  await expect(finish).toHaveCount(0);
  const pending=await read(owner),first= (await commands(owner)).find(packet=>packet.data.weaponAttack33621?.twinfangPrecisionBolt1061);
  expect(first?.data.enemyEvents1074).toHaveLength(1);
  const [hit]=first.data.enemyEvents1074;
  wire.push(first);
  expect(pending).toMatchObject({actions:0,turn:hero,paid:null,discard:[pending.offer.cardUid],flurry:null,
   offer:{eventId:hit.attack.eventId,enemyId:hit.enemyId,receiptId:first.data.weaponAttack33621.grandInventionId},
   origin:[targetHp-hit.afterDamage],distant:[24]});
  expect(pending.origin[0]).toBeGreaterThan(0);
  if(prevented){
   expect(hit.incoming).toBeGreaterThan(0);
   expect(hit.afterDamage).toBe(0);
   const persisted=saved();
   expect(persisted.tiles['0,0'].enemies[0].enemyState1074.receipts.EtherealForm).toBe(String(persisted.round));
  }else expect(pending.origin[0]).toBeLessThan(targetHp);
  await expect.poll(()=>read(peer)).toEqual(pending);
  expect(saved().enemyRules1074.twinfangPrecisionBolt1061.Mira).toEqual(pending.offer);
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(pending);
  await expect(twin).toBeEnabled();
  await (accept?twin:decline).click();
  await expect(twin).toHaveCount(0);
  const expected={actions:0,paid:null,discard:[pending.offer.cardUid],offer:null,origin:accept?[]:pending.origin,distant:[24]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  if(accept){
   const second=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.acceptTwinfangPrecision1061);
   expect(second?.data.weaponAttack33621.acceptTwinfangPrecision1061).toEqual({
    receiptId:pending.offer.receiptId,eventId:pending.offer.eventId,enemyId:pending.offer.enemyId});
   expect(second.data.enemyEvents1074).toBeUndefined();
   wire.push(second);
   await expect(finish).toBeEnabled();
   await finish.click();
   await expect(finish).toHaveCount(0);
  }else await expect(finish).toHaveCount(0);
  expect(saved().heroRuntimeStates.Mira.discard.map(card=>card.uid)).toEqual([pending.offer.cardUid]);
  expect(saved().roomAuthority3300.actions.Mira).toBe(0);
  expect(dialogs).toEqual([]);
 }finally{
  await info.attach('canonical-precision-twin-strike',{body:JSON.stringify({wire,dialogs,final:await read(owner)}),contentType:'application/json'});
  await room.close();
 }
});

for(const {multi,prevented=false,decline=false} of [
 {multi:false},{multi:false,prevented:true},{multi:true},{multi:true,prevented:true},{multi:true,decline:true},
])test(`EQ041 native ${multi?'hosted':'solo'} Lyra Quick Strike ${decline?'keeps the card on Cancel and can decline Twin Strike':prevented?'opens Twin Strike after an Ethereal Form hit':'opens Twin Strike after the paid hit'}`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-001',targetHp=prevented?3:12;
 const room=await setup(browser,{round:3,party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:1},
  equipped:{[hero]:{Weapon:'EQ041'}},cards:{[hero]:[cardId,cardId]},deckCards:{[hero]:['H002-002','H002-004']},
  tiles:{'1,0':{name:'Flurry Road',visited:true,revealed:true}},enemies:[
   {id:prevented?'E031':'E001',key:'0,0',patch:{name:'Chosen Quick Strike Enemy',hp:targetHp,max:targetHp,armor:0,activatedRound:3}},
   ...(decline?[{id:'E001',key:'0,0',patch:{name:'Other Local Raider',hp:24,max:24,armor:0,activatedRound:3}}]:[]),
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:24,max:24,armor:0,activatedRound:3}},
  ]},multi);
 const [owner,peer]=room.pages,dialogs=[],wire=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>({
  turn:g.roomAuthority3300?.turnHero??g.activeHero,actions:heroActionCount('Lyra'),x:g.lyra.x,
  hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
  offer:ascTwinfangFlurry1061.cardOffer(g,'Lyra'),flurry:ascTwinfangFlurry1061.offer(g,'Lyra'),
  health:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp]))),
 }));
 const hand=owner.locator('#lyraHand').getByRole('button',{name:/^Quick Strike/}).first();
 const twin=owner.getByRole('button',{name:'Twin Strike → Chosen Quick Strike Enemy · 0 Actions',exact:true});
 const dismiss=owner.getByRole('button',{name:'Decline Twin Strike',exact:true});
 const flurry=owner.getByRole('button',{name:'Flurry → Flurry Road · 0 Actions',exact:true});
 const commands=page=>page.evaluate(()=>enemyAudit1074.commands.map(entry=>entry.message));
 try{
  const before=await read(owner),uid=before.hand[0];
  expect(before).toMatchObject({turn:hero,actions:1,x:0,discard:[],offer:null,flurry:null});
  if(decline){
   const chooser=owner.getByRole('dialog',{name:'Quick Strike: Choose an Enemy',exact:true});
   await hand.click();await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await expect(twin).toHaveCount(0);
   await hand.click();await chooser.getByRole('button',{name:'Chosen Quick Strike Enemy',exact:true}).click();
  }else await hand.click();
  await expect(twin).toBeEnabled();await expect(dismiss).toBeEnabled();
  await expect(flurry).toHaveCount(0);
  if(peer)await expect(peer.getByRole('button',{name:/Twin Strike →|Decline Twin Strike/})).toHaveCount(0);
  const pending=await read(owner);
  expect(pending).toMatchObject({turn:hero,actions:0,x:0,hand:before.hand.slice(1),deck:before.deck,discard:[uid],
   offer:{cardUid:uid},flurry:null,health:{'Distant Raider':24}});
  expect(pending.health['Chosen Quick Strike Enemy']).toBeGreaterThan(0);
  if(prevented){
   expect(pending.health['Chosen Quick Strike Enemy']).toBe(targetHp);
   const record=await owner.evaluate(()=>({round:String(g.round),receipt:g.tiles['0,0'].enemies[0].enemyState1074.receipts.EtherealForm}));
   expect(record.receipt).toBe(record.round);
  }else expect(pending.health['Chosen Quick Strike Enemy']).toBeLessThan(targetHp);
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(pending);
   const first=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.twinfangQuickStrike1061);
   expect(first?.data.weaponAttack33621.twinfangQuickStrike1061).toEqual({cardUid:uid});
   expect(first.data.enemyEvents1074).toHaveLength(1);
   const [hit]=first.data.enemyEvents1074;
   expect(hit.attack.quickStrikeCard1061.cardUid).toBe(uid);
   expect(pending.offer.eventId).toBe(hit.attack.eventId);
   expect(pending.offer.enemyId).toBe(hit.enemyId);
   wire.push(first);
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(pending);
  await (decline?dismiss:twin).click();
  await expect(twin).toHaveCount(0);
  const outcome={actions:0,hand:pending.hand,deck:pending.deck,discard:pending.discard,offer:null,health:{...pending.health}};
  if(!decline)delete outcome.health['Chosen Quick Strike Enemy'];
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(outcome);
  if(!decline){
   expect((await read(owner)).health).toEqual(outcome.health);
   await expect(flurry).toBeEnabled();
   if(peer){
    const second=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.acceptTwinfangQuickStrike1061);
    expect(second?.data.weaponAttack33621.acceptTwinfangQuickStrike1061).toEqual({
     receiptId:pending.offer.receiptId,eventId:pending.offer.eventId,enemyId:pending.offer.enemyId});
    expect(second.data.enemyEvents1074).toBeUndefined();wire.push(second);
   }
   await flurry.click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:1,offer:null,flurry:null});
  }else await expect(flurry).toHaveCount(0);
  expect(dialogs).toEqual([]);
 }finally{
  await info.attach('lyra-quick-strike-twinfang',{body:JSON.stringify({wire,dialogs,final:await read(owner)}),contentType:'application/json'});
  await room.close();
 }
});

for(const {multi,prevented=false,decline=false} of [
 {multi:false},{multi:false,prevented:true},{multi:true},{multi:true,prevented:true},{multi:true,decline:true},
])test(`EQ041 native ${multi?'hosted':'solo'} Lyra Expose Weakness ${decline?'keeps Exposed when declining Twin Strike':prevented?'offers Twin Strike without Exposed after an Ethereal Form hit':'consumes Exposed on the exact named Twin Strike'}`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-003';
 const room=await setup(browser,{round:3,party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:2},
  equipped:{[hero]:{Weapon:'EQ041'}},cards:{[hero]:[cardId,cardId]},deckCards:{[hero]:['H002-002','H002-004']},enemies:[
   {id:prevented?'E031':'E001',key:'0,0',patch:{name:'Chosen Expose Weakness Enemy',hp:24,max:24,armor:0,activatedRound:3}},
   ...(decline?[{id:'E001',key:'0,0',patch:{name:'Other Local Raider',hp:24,max:24,armor:0,activatedRound:3}}]:[]),
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:24,max:24,armor:0,activatedRound:3}},
  ]},multi);
 const [owner,peer]=room.pages,dialogs=[],wire=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const enemy=g.tiles['0,0'].enemies.find(enemy=>enemy.name==='Chosen Expose Weakness Enemy');
  return {turn:g.roomAuthority3300?.turnHero??g.activeHero,actions:heroActionCount('Lyra'),round:String(g.round),
   hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
   offer:ascTwinfangFlurry1061.cardOffer(g,'Lyra'),flurry:ascTwinfangFlurry1061.offer(g,'Lyra'),
   exposed:ascStatusRules33627.has(enemy,'Exposed'),exposeReceipt:Object.values(enemy?.statusDurations33628||{}).find(meta=>meta.source==='H002-003')??null,
   ethereal:enemy?.enemyState1074?.receipts?.EtherealForm??null,
   health:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(enemy=>[enemy.name,enemy.hp])))};
 });
 const play=owner.locator('#lyraHand').getByRole('button',{name:/^Expose Weakness/}).first();
 const twin=owner.getByRole('button',{name:'Twin Strike → Chosen Expose Weakness Enemy · 0 Actions',exact:true});
 const dismiss=owner.getByRole('button',{name:'Decline Twin Strike',exact:true});
 const commands=page=>page.evaluate(()=>enemyAudit1074.commands.map(entry=>entry.message));
 try{
  const before=await read(owner),uid=before.hand[0];
  expect(before).toMatchObject({turn:hero,actions:2,discard:[],offer:null,flurry:null,exposed:false,exposeReceipt:null});
  if(decline){
   const chooser=owner.getByRole('dialog',{name:'Expose Weakness: Choose an Enemy',exact:true});
   await play.click();await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await play.click();await chooser.getByRole('button',{name:'Chosen Expose Weakness Enemy',exact:true}).click();
  }else await play.click();
  await expect(twin).toBeEnabled();await expect(dismiss).toBeEnabled();
  if(peer)await expect(peer.getByRole('button',{name:/Twin Strike →|Decline Twin Strike/})).toHaveCount(0);
  const pending=await read(owner);
  expect(pending).toMatchObject({turn:hero,actions:1,hand:before.hand.slice(1),deck:before.deck,discard:[uid],
   offer:{cardId,cardUid:uid},flurry:null,exposed:!prevented,health:{...before.health,'Chosen Expose Weakness Enemy':prevented?24:16}});
  if(prevented){
   expect(pending.ethereal).toBe(pending.round);
   expect(pending.exposeReceipt).toBeNull();
  }else expect(pending.exposeReceipt).toMatchObject({source:cardId});
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(pending);
   const first=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.twinfangExposeWeakness1061);
   expect(first?.data.weaponAttack33621.twinfangExposeWeakness1061).toEqual({cardUid:uid});
   expect(first.data.enemyEvents1074).toHaveLength(1);
   const [hit]=first.data.enemyEvents1074;
   expect(hit.attack.exposeWeaknessCard1061).toEqual({cardUid:uid,selectedEnemyId:pending.offer.enemyId});
   expect(pending.offer.eventId).toBe(hit.attack.eventId);wire.push(first);
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(pending);
  await (decline?dismiss:twin).click();
  await expect(twin).toHaveCount(0);
  const expected={...pending,offer:null,exposed:decline,exposeReceipt:decline?pending.exposeReceipt:null,
   health:{...pending.health,'Chosen Expose Weakness Enemy':decline?16:prevented?17:8}};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
  if(peer&&!decline){
   const command=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.acceptTwinfangExposeWeakness1061);
   expect(command?.data.weaponAttack33621.acceptTwinfangExposeWeakness1061).toEqual({
    receiptId:pending.offer.receiptId,eventId:pending.offer.eventId,enemyId:pending.offer.enemyId});
   expect(command.data.enemyEvents1074).toBeUndefined();wire.push(command);
  }
  expect(dialogs).toEqual([]);
 }finally{
  await info.attach('lyra-expose-weakness-twinfang',{body:JSON.stringify({wire,dialogs,final:await read(owner)}),contentType:'application/json'});
  await room.close();
 }
});

for(const {multi,ethereal=false,decline=false} of [
 {multi:false},{multi:false,ethereal:true},{multi:true},{multi:true,ethereal:true},{multi:true,decline:true},
])test(`EQ041 native ${multi?'hosted':'solo'} Lyra Backstab ${decline?'keeps Stealth on Keep Card and can decline Twin Strike':ethereal?'can follow a Stealth hit prevented by Ethereal Form':'uses Stealth on the initial Attack only'}`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-002',health=ethereal?7:24,actions=ethereal?1:2;
 const room=await setup(browser,{round:3,party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:actions},
  heroes:{[hero]:{conditions:['Stealth'],stealth:true}},equipped:{[hero]:{Weapon:'EQ041'}},cards:{[hero]:[cardId,cardId]},
  deckCards:{[hero]:['H002-001','H002-004']},tiles:{'1,0':{name:'Flurry Road',visited:true,revealed:true}},enemies:[
   {id:ethereal?'E031':'E001',key:'0,0',patch:{name:'Chosen Backstab Enemy',hp:health,max:health,armor:0,activatedRound:3}},
   ...(decline?[{id:'E001',key:'0,0',patch:{name:'Other Local Raider',hp:24,max:24,armor:0,activatedRound:3}}]:[]),
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:24,max:24,armor:0,activatedRound:3}},
  ]},multi);
 const [owner,peer]=room.pages,dialogs=[],wire=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const enemy=g.tiles['0,0'].enemies.find(row=>row.name==='Chosen Backstab Enemy');
  return {turn:g.roomAuthority3300?.turnHero??g.activeHero,round:String(g.round),actions:heroActionCount('Lyra'),x:g.lyra.x,
   concealed:ascStatusRules33627.isConcealed(g.lyra),hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.map(card=>card.uid),
   discard:g.lyraDiscard.map(card=>card.uid),offer:ascTwinfangFlurry1061.cardOffer(g,'Lyra'),flurry:ascTwinfangFlurry1061.offer(g,'Lyra'),
   ethereal:enemy?.enemyState1074?.receipts?.EtherealForm??null,
   health:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(row=>[row.name,row.hp])))};
 });
 const play=owner.locator('#lyraHand').getByRole('button',{name:/^Backstab/}).first();
 const twin=owner.getByRole('button',{name:'Twin Strike → Chosen Backstab Enemy · 0 Actions',exact:true});
 const dismiss=owner.getByRole('button',{name:'Decline Twin Strike',exact:true});
 const flurry=owner.getByRole('button',{name:'Flurry → Flurry Road · 0 Actions',exact:true});
 const commands=page=>page.evaluate(()=>enemyAudit1074.commands.map(entry=>entry.message));
 try{
  const before=await read(owner),uid=before.hand[0];
  expect(before).toMatchObject({turn:hero,actions,x:0,concealed:true,discard:[],offer:null,flurry:null});
  if(decline){
   const chooser=owner.getByRole('dialog',{name:'Backstab: Choose an Enemy',exact:true});
   await play.click();await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();
   expect(await read(owner)).toEqual(before);
   await play.click();await chooser.getByRole('button',{name:'Chosen Backstab Enemy',exact:true}).click();
  }else await play.click();
  await expect(twin).toBeEnabled();await expect(dismiss).toBeEnabled();
  const pending=await read(owner);
  expect(pending).toMatchObject({turn:hero,actions:actions-1,concealed:false,hand:before.hand.slice(1),deck:before.deck,discard:[uid],
   offer:{cardId,cardUid:uid},flurry:null,health:{...before.health,'Chosen Backstab Enemy':ethereal?health:14}});
  if(ethereal)expect(pending.ethereal).toBe(pending.round);
  if(peer){
   await expect(peer.getByRole('button',{name:/Twin Strike →|Decline Twin Strike/})).toHaveCount(0);
   await expect.poll(()=>read(peer)).toEqual(pending);
   const first=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.twinfangBackstab1061);
   expect(first?.data.weaponAttack33621.twinfangBackstab1061).toEqual({cardUid:uid});
   expect(first.data.enemyEvents1074).toHaveLength(1);
   const [hit]=first.data.enemyEvents1074;
   expect(hit).toMatchObject({incoming:10,attack:{eventId:pending.offer.eventId,backstabCard1061:{cardUid:uid,selectedEnemyId:pending.offer.enemyId}}});
   wire.push(first);
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(pending);
  await (decline?dismiss:twin).click();
  await expect(twin).toHaveCount(0);
  const expectedHealth={...pending.health};
  if(ethereal)delete expectedHealth['Chosen Backstab Enemy'];
  else if(!decline)expectedHealth['Chosen Backstab Enemy']=7;
  const expected={...pending,offer:null,ethereal:null,health:expectedHealth};
  if(ethereal)delete expected.flurry;
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  expect((await read(owner)).health).toEqual(expectedHealth);
  if(peer&&!decline){
   const second=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.acceptTwinfangBackstab1061);
   expect(second?.data.weaponAttack33621.acceptTwinfangBackstab1061).toEqual({
    receiptId:pending.offer.receiptId,eventId:pending.offer.eventId,enemyId:pending.offer.enemyId});
   expect(second.data.enemyEvents1074).toBeUndefined();wire.push(second);
  }
  if(ethereal){
   await expect(flurry).toBeEnabled();await flurry.click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:1,offer:null,flurry:null});
  }else await expect(flurry).toHaveCount(0);
  expect(dialogs).toEqual([]);
 }finally{
  await info.attach('lyra-backstab-twinfang',{body:JSON.stringify({wire,dialogs,final:await read(owner)}),contentType:'application/json'});
  await room.close();
 }
});

for(const multi of [false,true])test(`EN065 native ${multi?'hosted':'solo'} Pacify after the Rot Spirit is a named choice at zero Actions`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q043',party:['Aldric','Lyra'],turnActions:{Aldric:5,Lyra:2},
  heroes:{Aldric:{key:'1,0'}},equipped:{Aldric:{Weapon:'EQ026'}},encounterCard:'EN065',encounterFixedSeverity:5,
  tiles:{'1,0':{id:'L150',name:'Ancient Canopy',terrain:'Ancient Forest',traits:['Verdant Reach','Ancient Forest']},
   '0,0':{id:'L147',name:'Hollow Grove Edge',terrain:'Ancient Forest',traits:['Verdant Reach','Hollow Grove'],enc:true,
    revealed:true,revealResolved:true,visited:false,firstVisitUsed:false,firstVisitTriggered:false}}},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>({actions:g.actions,round:g.round,active:g.activeHero,
  reputation:Number(g.campaign.factionReputation3342?.spiritCourt||0),lore:ascPartyResources1058.balances(g).lore,
  enemies:g.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemyId322(enemy),hp:enemy.hp})),
  discarded:g.encDiscard.filter(card=>card.id==='EN065').length}));
 try{
  const initial=await read(owner),launcher=owner.locator('#boundSpiritPacify1061');
  await owner.evaluate(()=>move(0,0));
  await expect(owner.locator('#encName')).toHaveText('Bound Spirit');
  const arrival=owner.locator('#firstVisitDialog1061[data-first-visit-feature1061="L147"]');
  const declineArrival=async()=>{
   await expect(arrival).toBeVisible();
   await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(arrival).toBeHidden();
  };
  if(multi)await expect(arrival).toBeHidden();
  else await declineArrival();
  await owner.locator('#resolveEnc').click();
  await expect.poll(async()=>(await read(owner)).enemies.map(enemy=>enemy.id)).toEqual(['E081','E083']);
  if(multi)await declineArrival();
  await expect(launcher).toHaveCount(0);
  for(let strike=0;strike<4;strike++){
   const before=(await read(owner)).enemies.find(enemy=>enemy.id==='E083');
   if(!before)break;
   await owner.locator('#attack').click();
   await chooseAttackTarget(owner,'Choose attack target','Rot Spirit');
   await expect.poll(async()=>(await read(owner)).enemies.find(enemy=>enemy.id==='E083')?.hp||0).toBeLessThan(before.hp);
  }
  await expect.poll(()=>read(owner)).toMatchObject({actions:0,round:initial.round,active:'Aldric',
   enemies:[{id:'E081',hp:14}],lore:initial.lore,reputation:initial.reputation,discarded:0});
  if(peer)await expect(peer.locator('#boundSpiritPacify1061')).toBeDisabled();
  await expect(launcher).toHaveText('Pacify Bound Dryad');
  await launcher.click();
  await owner.getByRole('dialog',{name:'Choose a Bound Dryad to pacify',exact:true}).getByRole('button',{name:/^Bound Dryad\b/}).click();
  const expected={actions:0,round:initial.round,enemies:[],reputation:initial.reputation+1,lore:initial.lore+1,discarded:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  await expect(launcher).toHaveCount(0);
  await info.attach('bound-spirit-free-pacify-after-defeat',{body:JSON.stringify({initial,after:await read(owner)}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const scenario of ['weapon defeat','Ethereal Form','card defeat'])test(
 `EQ041 native ${multi?'hosted':'solo'} Lyra Shadow Ambush keeps the exact defeat Move (${scenario})`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-005',ethereal=scenario==='Ethereal Form',cardDefeat=scenario==='card defeat';
 const health=ethereal?7:cardDefeat?9:16;
 const room=await setup(browser,{round:3,party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:2},
  heroes:{[hero]:{conditions:['Stealth'],stealth:true}},equipped:{[hero]:{Weapon:'EQ041'}},
  cards:{[hero]:[cardId,'H002-001','H002-003','H002-006','H002-012']},
  deckCards:{[hero]:['H002-002','H002-004','H002-010','H002-011']},tiles:{'1,0':{name:'Ambush Road',visited:true,revealed:true}},enemies:[
   {id:ethereal?'E031':'E001',key:'0,0',patch:{name:'Chosen Shadow Ambush Enemy',hp:health,max:health,armor:0,activatedRound:3}},
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:24,max:24,armor:0,activatedRound:3}},
  ]},multi);
 const [owner,peer]=room.pages,dialogs=[],wire=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(()=>{
  const enemy=g.tiles['0,0'].enemies.find(row=>row.name==='Chosen Shadow Ambush Enemy');
  return {turn:g.roomAuthority3300?.turnHero??g.activeHero,round:String(g.round),actions:heroActionCount('Lyra'),x:g.lyra.x,
   concealed:ascStatusRules33627.isConcealed(g.lyra),hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.map(card=>card.uid),
   discard:g.lyraDiscard.map(card=>card.uid),offer:ascTwinfangFlurry1061.cardOffer(g,'Lyra'),flurry:ascTwinfangFlurry1061.offer(g,'Lyra'),
   cardMove:ascHealingSummonsRules33627.passiveChoices(g,'Lyra').find(row=>row.cardId==='H002-005')?.id??null,
   ethereal:enemy?.enemyState1074?.receipts?.EtherealForm??null,
   health:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(row=>[row.name,row.hp])))};
 });
 const twin=owner.getByRole('button',{name:'Twin Strike → Chosen Shadow Ambush Enemy · 0 Actions',exact:true});
 const cardMove=owner.getByRole('button',{name:'Resolve Shadow Ambush',exact:true});
 const flurry=owner.getByRole('button',{name:'Flurry → Ambush Road · 0 Actions',exact:true});
 const commands=page=>page.evaluate(()=>enemyAudit1074.commands.map(entry=>entry.message));
 try{
  const before=await read(owner),uid=before.hand[0];
  expect(before).toMatchObject({turn:hero,actions:2,x:0,concealed:true,discard:[],offer:null,cardMove:null,flurry:null});
  expect(before.deck[0]).toBeTruthy();
  await owner.locator('#lyraHand').getByRole('button',{name:/^Shadow Ambush/}).click();
  await expect(cardDefeat?cardMove:twin).toBeEnabled();
  await expect(cardDefeat?twin:cardMove).toHaveCount(0);
  await expect(flurry).toHaveCount(0);
  const pending=await read(owner);
  expect(pending).toMatchObject({turn:hero,actions:0,concealed:false,discard:[uid],flurry:null,
   cardMove:cardDefeat?expect.any(String):null,offer:cardDefeat?null:{cardId,cardUid:uid},
   hand:cardDefeat?[...before.hand.slice(1),before.deck[0]]:before.hand.slice(1),deck:cardDefeat?before.deck.slice(1):before.deck});
  const expectedHealth={...before.health};
  if(cardDefeat)delete expectedHealth['Chosen Shadow Ambush Enemy'];
  else if(!ethereal)expectedHealth['Chosen Shadow Ambush Enemy']=5;
  expect(pending.health).toEqual(expectedHealth);
  if(ethereal)expect(pending.ethereal).toBe(pending.round);
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(pending);
   const first=(await commands(owner)).find(packet=>packet.data.enemyEvents1074?.some(hit=>hit.attack?.shadowAmbushCard1061));
   const [hit]=first?.data.enemyEvents1074??[];
   expect(hit).toMatchObject({incoming:11,attack:{shadowAmbushCard1061:{cardUid:uid}}});
   if(cardDefeat)expect(first.data.weaponAttack33621.twinfangShadowAmbush1061).toBeUndefined();
   else expect(first.data.weaponAttack33621.twinfangShadowAmbush1061).toEqual({cardUid:uid});
   wire.push(first);
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(pending);
  if(cardDefeat){
   await cardMove.click();
   const chooser=owner.getByRole('dialog',{name:'Shadow Ambush: choose a connected revealed Location',exact:true});
   await chooser.getByRole('button',{name:'Ambush Road',exact:true}).click();
  }else{
   await twin.click();
   await expect(flurry).toBeEnabled();
   await expect(cardMove).toHaveCount(0);
   const struck=await read(owner);delete expectedHealth['Chosen Shadow Ambush Enemy'];
   expect(struck).toMatchObject({actions:0,offer:null,cardMove:null,hand:before.hand.slice(1),deck:before.deck,discard:[uid]});
   expect(struck.health).toEqual(expectedHealth);
   if(peer){
    await expect.poll(()=>read(peer)).toEqual(struck);
    const second=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.acceptTwinfangShadowAmbush1061);
    expect(second?.data.weaponAttack33621.acceptTwinfangShadowAmbush1061).toEqual({
     receiptId:pending.offer.receiptId,eventId:pending.offer.eventId,enemyId:pending.offer.enemyId});
    expect(second.data.enemyEvents1074).toBeUndefined();wire.push(second);
   }
   await flurry.click();
  }
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:1,cardMove:null,offer:null,flurry:null});
  expect(dialogs).toEqual([]);
 }finally{
  await info.attach('lyra-shadow-ambush-twinfang',{body:JSON.stringify({wire,dialogs,final:await read(owner)}),contentType:'application/json'});
  await room.close();
 }
});


for(const multi of [false,true])test(`EN054 native ${multi?'hosted material':'solo Gold'} follows Outer Mine First Visit and paid victory`,async({browser},info)=>{
 const party=multi?['Aldric','Lyra']:['Aldric'];
 // Q027 also includes these two Locations and leaves Epic stock intact before the fixture equips the Hammer.
 const room=await setup(browser,{quest:multi?'Q027':'Q025',party,turnActions:{Aldric:6},equipped:{Aldric:{Weapon:'EQ026'}},
  encounterCard:'EN054',encounterFixedSeverity:2,
  tiles:{'0,0':{id:'L094',name:'Stonegate Pass',terrain:'Mountain',traits:['Ironspine','Mountain']},
   '1,0':{id:'L095',name:'Outer Mine',terrain:'Mine',traits:['Ironspine','Mine','Industrial'],enc:true,
    revealed:true,revealResolved:true,visited:false,firstVisitUsed:false,firstVisitTriggered:false}}},multi);
 const [owner,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const battle=Object.values(g[ascEncounterEffects1070.beastRewardKey]||{}).find(entry=>entry.cardId==='EN054');
  const enemy=g.tiles['1,0'].enemies.find(unit=>unit.hp>0);
  const stock={};
  for(const entry of ascMasterworksDowntime1061.lootStock(g)){
   const id=typeof entry==='string'?entry:entry.id;
   stock[id]=(stock[id]||0)+ascMasterworksDowntime1061.lootCopyCount(entry,id);
  }
  return {gold:g.gold,actions:g.actions,weapon:g.equipped.Aldric.Weapon,hammerInStock:g.equipmentDecks.Epic.includes('EQ026'),
   stage:battle?.stage??null,held:battle?.card?.id??null,reward:battle?.reward??null,
   enemy:enemy?{id:enemyId322(enemy),hp:enemy.hp}:null,stock,lyra:g.inventory.Lyra,
   discard:g.encDiscard.filter(card=>card.id==='EN054').length};
 });
 try{
  const initial=await read(owner),panel=owner.locator('#beastEncounterReward1061');
  expect(initial).toMatchObject({weapon:'EQ026',hammerInStock:false});
  await owner.evaluate(()=>move(1,0));
  await expect(owner.locator('#encName')).toHaveText('Compact Roadblock');
  await owner.locator('#resolveEnc').click();
  await expect.poll(()=>read(owner)).toMatchObject({stage:'combat',discard:0,held:'EN054',enemy:{id:'E059',hp:17}});
  await expect(panel.getByRole('button',{name:'Gain 30 Gold',exact:true})).toHaveCount(0);
  for(let attacks=0;attacks<5;attacks++){
   const before=await read(owner);
   if(!before.enemy)break;
   await owner.locator('#attack').click();
   await expect.poll(async()=>(await read(owner)).enemy?.hp??0).toBeLessThan(before.enemy.hp);
  }
  await expect.poll(()=>read(owner)).toMatchObject({stage:'ready',discard:0,held:'EN054',enemy:null,gold:initial.gold});
  if(peer)await expect(peer.locator('#beastEncounterReward1061').getByRole('button')).toHaveCount(0);
  await reload(room,0,{claimTurn:false});
  const nodule=owner.locator('#firstVisitDialog1061[data-first-visit-feature1061="L095"]');
  if(await nodule.isVisible())await nodule.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  const beforeClaim=await read(owner);
  if(multi){
   const material=panel.getByRole('button',{name:'Draw one source-matched Crafting Material',exact:true});
   const recipient=owner.getByRole('dialog',{name:'Compact Roadblock',exact:true});
   await material.click();
   await recipient.getByRole('button',{name:'Cancel',exact:true}).click();
   await expect(recipient).toBeHidden();
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(beforeClaim);
   await material.click();
   await recipient.getByRole('button',{name:/^Lyra\b/}).click();
  }else await panel.getByRole('button',{name:'Gain 30 Gold',exact:true}).click();
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({stage:'resolved',held:null,discard:1,
   gold:initial.gold+(multi?0:30),reward:{choice:multi?'loot':'gold',...(multi?{recipient:'Lyra'}:{})}});
  const after=await read(owner);
  assertNoDuplicateReward(after,beforeClaim);
  await info.attach('compact-roadblock-physical-reward',{body:JSON.stringify({initial,beforeClaim,after}),contentType:'application/json'});
 }finally{await room.close()}
 function assertNoDuplicateReward(after,before){
  expect(after.actions).toBe(before.actions);
  if(!multi){expect(after.stock).toEqual(before.stock);return;}
  expect(after.reward.lootIds).toHaveLength(1);
  const [id]=after.reward.lootIds;
  expect(after.stock[id]||0).toBe(before.stock[id]-1);
  expect(after.lyra).toEqual(expect.arrayContaining([expect.objectContaining({id,kind:'loot',qty:1})]));
 }
});

for(const multi of [false,true])test(`EQ030 ${multi?'hosted':'solo'} native Steel Spear names and resolves separate Enemy entries in one Round`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:['Lyra','Aldric'],actor:multi?'Lyra':'Aldric',
  heroes:{Lyra:{key:'-2,0'},Aldric:{key:'1,0'}},turnActions:{Lyra:2,Aldric:0},
  equipped:{Aldric:{Weapon:'EQ030'}},cards:{Aldric:['H001-010']},
  enemies:[
   {id:'E001',key:'2,0',patch:{name:'First Steel Spear Raider',hp:18,max:18,armor:1,move:1,range:0,attack:0}},
   {id:'E001',key:'2,0',patch:{name:'Second Steel Spear Raider',hp:1,max:18,armor:2,move:1,range:0,attack:0}},
  ]},multi);
 const [worker,owner=worker]=room.pages,dialogs=[];
 for(const page of room.pages){
  page.removeAllListeners('dialog');
  page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
 }
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,enemy=id=>{
   const row=W.find(g,id,false);
   return row?{key:row.key,hp:row.en.hp,id:row.en.roomEnemyId3301??null}:null;
  };
  return {round:g.round,actions:heroActionCount('Aldric'),weapon:g.equipped.Aldric.Weapon,
   first:enemy('fixture-E001-0'),second:enemy('fixture-E001-1'),defeats:g.heroKills3259?.Aldric||0,
   hand:g.heroHand.filter(c=>c.id==='H001-010').map(c=>c.uid),discard:g.heroDiscard.filter(c=>c.id==='H001-010').map(c=>c.uid)};
 });
 const picker=owner.getByRole('dialog',{name:'Steel Spear — Brace',exact:true});
 const second=picker.getByRole('button',{name:'Brace against Second Steel Spear Raider',exact:true});
 let finished;
 try{
  const before=await read(owner);
  expect(before).toMatchObject({actions:multi?0:3,weapon:'EQ030',first:{key:'2,0',hp:18},second:{key:'2,0',hp:1},defeats:0,discard:[]});
  expect(before.hand).toHaveLength(1);
  finished=finishRound(room);finished.catch(()=>{});
  await expect(picker.getByRole('button',{name:'Brace against First Steel Spear Raider',exact:true})).toBeVisible();
  if(multi)await expect(worker.getByRole('dialog',{name:'Steel Spear — Brace',exact:true})).toHaveCount(0);
  await picker.getByRole('button',{name:'Decline Brace',exact:true}).click();
  // With no payable room defense the phase worker can show the existing
  // Attack confirmation after the owner has declined the separate Brace.
  const defenses=room.pages.map(page=>page.locator('#reactionOverlay:visible #declineReaction'));
  await expect.poll(async()=>await second.isVisible()||
   (await Promise.all(defenses.map(button=>button.isVisible()))).some(Boolean)).toBe(true);
  if(!await second.isVisible())for(const defense of defenses){
   if(await defense.isVisible()){await defense.click();break;}
  }
  await expect(second).toBeVisible();
  expect(await read(owner)).toMatchObject({round:before.round,actions:before.actions,hand:before.hand,discard:[]});
  await second.click();
  const round=await finished;
  const after={round,weapon:'EQ030',first:{key:'1,0',hp:18},second:null,defeats:1,hand:before.hand,discard:[]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject(after);
  let receipt=null;
  if(multi){
   receipt=await worker.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&
    packet.data?.steelSpearBrace1061)?.data);
   expect(receipt).toMatchObject({answeredBy:'Aldric',optionId:'brace',
    steelSpearBrace1061:{hero:'Aldric',copy:'EQ030',enemyId:before.second.id,hpBefore:1,hpAfter:0,defeated:true}});
  }
  expect(dialogs).toEqual([]);
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toMatchObject(after);
  await info.attach('steel-spear-native-entry',{contentType:'application/json',body:JSON.stringify({before,after,receipt})});
 }finally{await room.close();await finished?.catch(()=>{})}
});

for(const multi of [false,true])test(`EQ030 ${multi?'hosted':'solo'} native Steel Spear answers an Enemy-phase Spiked Shield Push`,async({browser},info)=>{
 const room=await setup(browser,{party:['Aldric','Lyra'],actor:'Aldric',
  heroes:{Aldric:{hp:7,conditions:['Protected','Barrier']},Lyra:{key:'1,0'}},
  equipped:{Aldric:{Shield:'EQ080',Armor:'EQ093',Accessory:['EQ102']},Lyra:{Weapon:'EQ030'}},cards:{Lyra:['H002-001']},
  tiles:{'0,0':{edges:{E:1}},'1,0':{name:'Steel Spear Crossing'}},enemies:[{id:'E040',key:'0,0',
   patch:{name:'Shield-Pushed Soldier',hp:2,max:2,maxHp:2}}]},multi);
 const [worker,wearer=worker]=room.pages,native=[];
 for(const page of room.pages){page.removeAllListeners('dialog');page.on('dialog',dialog=>{native.push(dialog.message());return dialog.dismiss()})}
 const read=page=>page.evaluate(()=>({round:g.round,hp:g.hp,lyraKills:g.heroKills3259?.Lyra||0,
  enemy:ascEnemyWorld1074.find(g,'fixture-E040-0',false)?.key??null,
  retained:g.lyraHand.find(card=>card.id==='H002-001')?.uid??null,discard:g.lyraDiscard.map(card=>card.uid)}));
 const push=worker.getByRole('dialog',{name:/^Enemy decision/}).filter({hasText:'Brutal Counter'});
 const brace=wearer.getByRole('dialog',{name:'Steel Spear — Brace',exact:true});
 let finished;
 try{
  const before=await read(wearer);
  expect(before).toMatchObject({hp:7,enemy:'0,0',lyraKills:0,retained:expect.any(String),discard:[]});
  finished=finishRound(room);finished.catch(()=>{});
  const defenses=worker.locator('#reactionOverlay:visible #declineReaction');
  await expect.poll(async()=>await push.isVisible()||await defenses.isVisible()).toBe(true);
  if(!await push.isVisible())await defenses.click();
  await push.getByRole('button',{name:/Steel Spear Crossing/}).click();
  const attack=brace.getByRole('button',{name:'Brace against Shield-Pushed Soldier',exact:true});
  await expect(attack).toBeVisible();
  if(multi)await expect(worker.getByRole('dialog',{name:'Steel Spear — Brace',exact:true})).toHaveCount(0);
  await attack.click();
  const after={...before,round:await finished,enemy:null,lyraKills:1};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  let packets;
  if(multi){
   packets=await worker.evaluate(()=>enemyAudit1074.packets.filter(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'));
   expect(packets.find(packet=>packet.data?.steelSpearBrace1061)?.data).toMatchObject({answeredBy:'Lyra',optionId:'brace',
    steelSpearBrace1061:{hero:'Lyra',copy:'EQ030',hpBefore:1,hpAfter:0,defeated:true}});
   await reload(room,1,{claimTurn:false});
   await expect.poll(()=>read(wearer)).toEqual(after);
  }
  expect(native).toEqual([]);
  await info.attach('steel-spear-spiked-shield-entry',{body:JSON.stringify({before,after,packets}),contentType:'application/json'});
 }catch(error){
  const checkpoint=await worker.evaluate(()=>({round:g.round,phase:g.phase,log:g.adventureLog.slice(-15),
   decisions:enemyAudit1074.packets.filter(packet=>/^ENEMY_CHOICE/.test(packet.type)).slice(-8)}));
  await info.attach('steel-spear-shield-checkpoint',{body:JSON.stringify({checkpoint,native}),contentType:'application/json'});
  throw error;
 }finally{await room.close();await finished?.catch(()=>{})}
});

for(const multi of [false,true])for(const source of ['Earthbreaker','Shield Charge']){
 test(`EQ030 ${multi?'hosted':'solo'} native Steel Spear answers a real ${source} Push`,async({browser},info)=>{
  const shield=source==='Shield Charge',pusher='Aldric',wearer='Lyra',target='Pushed Steel Spear Raider';
  const room=await setup(browser,{quest:'Q003',party:[pusher,wearer],actor:pusher,turnActions:{Aldric:3,Lyra:0},
   heroes:{Aldric:{key:'0,0'},Lyra:{key:shield?'2,0':'1,0'}},
   cards:shield?{Aldric:['H001-006'],Lyra:['H002-001']}:{Lyra:['H002-001']},
   equipped:{Aldric:{Weapon:shield?'EQ003':'EQ023'},Lyra:{Weapon:'EQ030'}},
   enemies:[{id:'E001',key:shield?'1,0':'0,0',patch:{name:target,hp:30,max:30,armor:0,move:0,range:0}}]},multi);
  const [actor,owner=actor]=room.pages,dialogs=[];
  for(const page of room.pages){
   page.removeAllListeners('dialog');
   page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});
  }
  const read=page=>page.evaluate(()=>{
   const W=ascEnemyWorld1074,enemy=W.find(g,'fixture-E001-0',false),pending=W.steelSpearForcedPending1061(g);
   return {round:g.round,owner:g.roomAuthority3300?.turnHero??g.activeHero,
    enemy:enemy?{key:enemy.key,hp:enemy.en.hp}:null,pending:pending?.wearer?.hero??null,
    wearerActions:g.lyra.actions,pusherActions:g.actions,pusherLocation:W.key(heroPos('Aldric')),
    card:g.lyraHand.find(row=>row.id==='H002-001')?.uid??null,cardDiscard:g.lyraDiscard.map(row=>row.uid),
    attack:enemy?ascEnemyHeroAttack1074.resolve(g,'Lyra',{key:enemy.key},{primaryWeaponOnly:true}).attackValue:null};
  });
  const chooser=owner.getByRole('group',{name:'Steel Spear — Brace',exact:true});
  const accept=chooser.getByRole('button',{name:`Brace against ${target}`,exact:true});
  try{
   const before=await read(owner);
   expect(before).toMatchObject({owner:pusher,wearerActions:0,pusherActions:3,pending:null,card:expect.any(String)});
   if(shield){
    await actor.locator('#hand').getByRole('button',{name:/^Shield Charge/}).click();
    await actor.getByRole('dialog',{name:'Shield Charge: Choose a connected Location',exact:true})
     .getByRole('button',{name:'Enemy rules road 1',exact:true}).click();
    await actor.getByRole('dialog',{name:'Shield Charge: Choose a Location to push the Enemy',exact:true})
     .getByRole('button',{name:'Enemy rules road 2',exact:true}).click();
   }else{
    await actor.locator('#attack').click();
    await actor.getByRole('group',{name:'Earthbreaker choice'}).getByRole('button',{name:'Push to Enemy rules road 1',exact:true}).click();
   }
   await expect(accept).toBeVisible();
   if(multi)await expect(actor.getByRole('group',{name:'Steel Spear — Brace',exact:true})).toContainText('Waiting for Lyra');
   const arrived=await read(owner);
   expect(arrived).toMatchObject({round:before.round,owner:pusher,pending:wearer,wearerActions:0,pusherActions:shield?1:2,
    pusherLocation:shield?'1,0':'0,0',enemy:{key:shield?'2,0':'1,0'}});
   expect(arrived.enemy.hp).toBeGreaterThan(arrived.attack);
   expect(arrived.enemy.hp).toBeLessThan(30);
   await reload(room,multi?1:0,{claimTurn:false});
   await expect(accept).toBeVisible();
   expect(await read(owner)).toEqual(arrived);
   if(shield)await chooser.getByRole('button',{name:'Decline Brace',exact:true}).click();else await accept.click();
   const after={...arrived,pending:null,enemy:{...arrived.enemy,hp:arrived.enemy.hp-(shield?0:arrived.attack)}};
   for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
   expect(dialogs).toEqual([]);
   if(multi){
    const receipt=await owner.evaluate(()=>enemyAudit1074.packets.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
     packet.data?.result?.sourceHero==='Aldric')?.data.result);
    expect(receipt).toMatchObject({declined:shield,...(shield?{}:{steelSpearBrace1061:{hero:wearer,copy:'EQ030',hpBefore:arrived.enemy.hp,hpAfter:after.enemy.hp}})});
   }
   await info.attach('steel-spear-native-forced-entry',{contentType:'application/json',body:JSON.stringify({source,before,arrived,after})});
  }finally{await room.close()}
 });
}

for(const multi of [false,true])test(`EQ030 ${multi?'hosted':'solo'} native Steel Spear Reach pays one Action and strikes through one connection`,async({browser},info)=>{
 const room=await setup(browser,{quest:'Q003',party:['Aldric','Lyra'],actor:'Aldric',turnActions:{Aldric:3},
  equipped:{Aldric:{Weapon:'EQ030'}},enemies:[
   {id:'E001',key:'1,0',patch:{name:'Reach Raider',hp:25,max:25,armor:1,move:0}},
   {id:'E001',key:'2,0',patch:{name:'Outside Reach Raider',hp:25,max:25,armor:1,move:0}},
  ]},multi);
 const [owner,peer=owner]=room.pages;
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,target=W.find(g,'fixture-E001-0',false),distant=W.find(g,'fixture-E001-1',false);
  return {hp:target.en.hp,distantHp:distant.en.hp,position:W.key(heroPos('Aldric')),actions:g.actions,
   damage:Math.max(1,ascEnemyHeroAttack1074.preview(g,'Aldric',{key:target.key}).attackValue-effArmor(target.en))};
 });
 try{
  const before=await read(owner);
  expect(before).toMatchObject({hp:25,distantHp:25,position:'0,0',actions:3});
  await owner.locator('#attack').click();
  const after={...before,hp:25-before.damage,actions:2};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  if(multi){
   const attack=await owner.evaluate(()=>enemyAudit1074.commands.flatMap(({message})=>message.data?.enemyEvents1074||[])
    .find(event=>event.attack?.equipmentBasic1061==='EQ030')?.attack);
   expect(attack).toMatchObject({equipmentBasic1061:'EQ030',melee:true,ranged:false});
  }
  await reload(room,multi?1:0,{claimTurn:false});
  await expect.poll(()=>read(peer)).toEqual(after);
  await info.attach('steel-spear-native-reach',{contentType:'application/json',body:JSON.stringify({before,after})});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const scenario of ['Exposed opening','Ethereal opening','original card defeat'])test(
 `EQ041 native ${multi?'hosted':'solo'} Lyra Death from the Shadows separates its own rewards from Twin Strike (${scenario})`,async({browser},info)=>{
 const hero='Lyra',cardId='H002-020',ethereal=scenario==='Ethereal opening',cardDefeat=scenario==='original card defeat';
 const targetName='Chosen Signature Enemy',hp=ethereal?7:cardDefeat?9:28,actions=ethereal?2:3;
 const room=await setup(browser,{round:3,party:multi?[hero,'Aldric']:[hero],actor:hero,turnActions:{[hero]:actions},
  heroes:{[hero]:{conditions:['Hidden','Stealth'],stealth:true}},equipped:{[hero]:{Weapon:'EQ041'}},
  cards:{[hero]:[cardId,'H002-001','H002-003','H002-006','H002-012']},
  deckCards:{[hero]:['H002-002','H002-004','H002-010','H002-011']},
  tiles:{'1,0':{name:'Signature Road',visited:true,revealed:true}},enemies:[
   {id:ethereal?'E031':'E001',key:'0,0',patch:{name:targetName,hp,max:hp,armor:0,conditions:cardDefeat?[]:['Exposed'],activatedRound:3}},
   ...(!ethereal?[{id:'E001',key:'0,0',patch:{name:'Other Local Raider',hp:24,max:24,armor:0,activatedRound:3}}]:[]),
   {id:'E001',key:'2,0',patch:{name:'Distant Raider',hp:24,max:24,armor:0,activatedRound:3}},
  ]},multi);
 const [owner,peer]=room.pages,prompts=[],wire=[];
 owner.removeAllListeners('dialog');owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 const read=page=>page.evaluate(name=>{
  const status=ascStatusRules33627,enemy=g.tiles['0,0'].enemies.find(row=>row.name===name);
  return {turn:g.roomAuthority3300?.turnHero??g.activeHero,round:String(g.round),actions:heroActionCount('Lyra'),x:g.lyra.x,
   hidden:status.has(g.lyra,'Hidden'),stealth:!!g.lyra.stealth||status.has(g.lyra,'Stealth'),exposed:status.has(enemy,'Exposed'),
   hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
   offer:ascTwinfangFlurry1061.cardOffer(g,'Lyra'),flurry:ascTwinfangFlurry1061.offer(g,'Lyra'),
   signatureMove:ascHealingSummonsRules33627.passiveChoices(g,'Lyra').find(row=>row.cardId==='H002-020')?.id??null,
   ethereal:enemy?.enemyState1074?.receipts?.EtherealForm??null,
   health:Object.fromEntries(Object.values(g.tiles).flatMap(tile=>tile.enemies.map(row=>[row.name,row.hp])))};
 },targetName);
 const play=owner.locator('#lyraHand').getByRole('button',{name:/^Death from the Shadows/});
 const targetChooser=owner.getByRole('dialog',{name:'Death from the Shadows: Choose an Enemy',exact:true});
 const twin=owner.getByRole('button',{name:`Twin Strike → ${targetName} · 0 Actions`,exact:true});
 const signatureMove=owner.getByRole('button',{name:'Resolve Death from the Shadows',exact:true});
 const flurry=owner.getByRole('button',{name:'Flurry → Signature Road · 0 Actions',exact:true});
 const commands=page=>page.evaluate(()=>enemyAudit1074.commands.map(entry=>entry.message));
 try{
  const before=await read(owner),uid=before.hand[0],held=before.hand.slice(1);
  expect(before).toMatchObject({turn:hero,actions,x:0,hidden:true,stealth:true,exposed:!cardDefeat,
   discard:[],offer:null,signatureMove:null,flurry:null});
  expect(uid).toMatch(/^H002-020-/);
  expect(before.deck[0]).toBeTruthy();
  await play.click();
  if(!ethereal){
   await expect(targetChooser.getByRole('button',{name:'Other Local Raider',exact:true})).toBeEnabled();
   if(!cardDefeat){
    await targetChooser.getByRole('button',{name:'Keep Card',exact:true}).click();
    expect(await read(owner)).toEqual(before);
    await play.click();
   }
   await targetChooser.getByRole('button',{name:targetName,exact:true}).click();
  }
  await expect(cardDefeat?signatureMove:twin).toBeEnabled();
  await expect(cardDefeat?twin:signatureMove).toHaveCount(0);
  await expect(flurry).toHaveCount(0);
  const pending=await read(owner),firstHealth={...before.health};
  if(cardDefeat)delete firstHealth[targetName];
  else if(!ethereal)firstHealth[targetName]=14;
  expect(pending).toMatchObject({turn:hero,actions:actions-2,hidden:false,stealth:cardDefeat,exposed:false,discard:[uid],flurry:null,
   signatureMove:cardDefeat?expect.any(String):null,offer:cardDefeat?null:{cardId,cardUid:uid},
   hand:cardDefeat?[...held,before.deck[0]]:held,deck:cardDefeat?before.deck.slice(1):before.deck});
  expect(pending.health).toEqual(firstHealth);
  if(ethereal)expect(pending.ethereal).toBe(pending.round);
  if(peer){
   await expect.poll(()=>read(peer)).toEqual(pending);
   await expect(peer.getByRole('button',{name:/^Twin Strike →|^Resolve Death from the Shadows$/})).toHaveCount(0);
   const first=(await commands(owner)).find(packet=>packet.data.enemyEvents1074?.some(hit=>hit.attack?.deathFromShadowsCard1061));
   const [hit]=first?.data.enemyEvents1074??[];
   expect(hit).toMatchObject({incoming:cardDefeat?12:14,attack:{deathFromShadowsCard1061:{cardUid:uid}}});
   if(cardDefeat)expect(first.data.weaponAttack33621?.twinfangDeathFromShadows1061).toBeUndefined();
   else{
    expect(first.data.weaponAttack33621.twinfangDeathFromShadows1061).toEqual({cardUid:uid});
    expect(hit.enemyId).toEqual(pending.offer.enemyId);
   }
   wire.push(first);
  }
  await reload(room,0,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(pending);
  if(cardDefeat){
   await signatureMove.click();
   const destination=owner.getByRole('dialog',{name:'Death from the Shadows: choose a connected revealed Location',exact:true});
   await destination.getByRole('button',{name:'Signature Road',exact:true}).click();
   for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:1,actions:1,stealth:true,
    hand:pending.hand,deck:pending.deck,signatureMove:null,flurry:null,offer:null,health:firstHealth});
  }else{
   await twin.click();await expect(twin).toHaveCount(0);
   await expect(signatureMove).toHaveCount(0);
   const struckHealth={...firstHealth};
   if(ethereal)delete struckHealth[targetName];
   else struckHealth[targetName]=7;
   for(const page of room.pages){
    await expect.poll(()=>read(page)).toMatchObject({actions:actions-2,hidden:false,stealth:false,exposed:false,offer:null,
     signatureMove:null,hand:held,deck:before.deck,discard:[uid]});
    expect((await read(page)).health).toEqual(struckHealth);
   }
   if(peer){
    const second=(await commands(owner)).find(packet=>packet.data.weaponAttack33621?.acceptTwinfangDeathFromShadows1061);
    expect(second?.data.weaponAttack33621.acceptTwinfangDeathFromShadows1061).toEqual({
     receiptId:pending.offer.receiptId,eventId:pending.offer.eventId,enemyId:pending.offer.enemyId});
    expect(second.data.enemyEvents1074).toBeUndefined();wire.push(second);
   }
   if(ethereal){
    await expect(flurry).toBeEnabled();await flurry.click();
    for(const page of room.pages)await expect.poll(()=>read(page)).toMatchObject({x:1,signatureMove:null,offer:null,flurry:null});
   }else await expect(flurry).toHaveCount(0);
  }
  expect(prompts).toEqual([]);
 }finally{
  await info.attach('lyra-death-from-the-shadows-twinfang',{body:JSON.stringify({wire,prompts,final:await read(owner)}),contentType:'application/json'});
  await room.close();
 }
});

test('H005-018 hosted Q051 native Dodge Roll guards Rowan’s one paid final Bell Lock Attack',async({browser},info)=>{
 const room=await setup(browser,{quest:'Q051',party:['Lyra','Rowan'],actor:'Lyra',turnActions:{Lyra:2,Rowan:0},
  cards:{Rowan:['H005-018']},heroes:{Lyra:{hp:50,maxHp:50},Rowan:{hp:25,maxHp:25}},keepStartingEquipment:'Rowan',
  tiles:{'0,0':{id:'L176',name:'Drowned Bell Vault',revealed:true}},enemies:[{id:'E097'}],
  questState:{activeEvent:'WE017',questStatus:{Q051:'Available'},c56Quest:{id:'Q051',resolved:false,counters:{},
   flags:{revealed:{L176:true},optional:{}},objectives:{'L176#0':{loc:'L176',hp:0,max:2},
    'L176#1':{loc:'L176',hp:0,max:2},'L176#2':{loc:'L176',hp:1,max:2}}}}},true);
 const [actor,owner]=room.pages;
 const read=page=>page.evaluate(()=>{
  const unit=ascStatusRules33627.body(g,'Rowan');
  const copies=rows=>rows.filter(card=>card.id==='H005-018').map(card=>card.uid);
  return {round:g.round,lock:g.campaign.c56Quest.objectives['L176#2'].hp,hp:unit.hp,armor:heroArmorValue('Rowan'),
   guarded:ascStatusRules33627.has(unit,'Guarded'),temporary:ascDodgeRoll1061.active(unit),
   actions:unit.actions,lyraHp:g.lyra.hp,lyraActions:g.lyra.actions,held:copies(unit.hand),discard:copies(unit.discard)};
 });
 const button=owner.getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true});
 try{
  const before=await read(owner),[card]=before.held;
  expect(before).toMatchObject({hp:25,actions:0,lyraHp:50,lyraActions:2,lock:1,guarded:false,temporary:false,discard:[]});
  expect(card).toEqual(expect.any(String));
  await actor.locator('#questObjectiveStatus').getByRole('button',{name:/Quest Interaction/}).click();
  await expect(button).toBeVisible();
  await expect(actor.getByRole('button',{name:'Play Dodge Roll (0 Actions)',exact:true})).toHaveCount(0);
  expect(await read(owner)).toMatchObject({lock:0,lyraActions:1,hp:before.hp,actions:0,held:[card],discard:[]});
  await reload(room,1,{claimTurn:false});
  await expect(button).toBeVisible();
  await button.click();
  const result={...before,lock:0,lyraActions:1,held:[],discard:[card]};
  delete result.hp;
  await expect.poll(()=>read(owner)).toMatchObject(result);
  const after=await read(owner);
  expect(after.hp).toBeLessThan(before.hp);
  const awarded=await actor.evaluate(()=>enemyAudit1074.packets.filter(message=>message.type==='ENEMY_CHOICE_RESULT1074'&&
   message.data?.dodgeRoll1061).map(message=>message.data.dodgeRoll1061));
  expect(awarded).toEqual([expect.objectContaining({cardUid:card,hitId:expect.stringMatching(/\/1$/)})]);
  const actual=await canonical(owner);
  expect(actual.campaign.c56Quest.objectives['L176#2'].hp).toBe(0);
  expect(actual.heroRuntimeStates.Rowan).toMatchObject({hp:after.hp,actions:0,discard:[expect.objectContaining({uid:card})]});
  await reload(room,1,{claimTurn:false});
  await expect.poll(()=>read(owner)).toEqual(after);
  await info.attach('rowan-dodge-roll-paid-final-bell-lock',{contentType:'application/json',body:JSON.stringify({before,after,awarded})});
 }finally{await room.close()}
});
