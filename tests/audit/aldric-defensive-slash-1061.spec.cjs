const {expect,test}=require('@playwright/test');
const {cardTargetDialog}=require('./legacy-hand-choices.cjs');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-defensive-slash-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const processHandle=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','ignore','pipe']});
 let error='';processHandle.stderr.on('data',chunk=>error=(error+chunk).slice(-5000));
 host={dir,url:`http://127.0.0.1:${port}/`,processHandle};
 await expect.poll(async()=>{
  if(processHandle.exitCode!==null)throw Error(error);
  try{return (await fetch(host.url+'health')).ok}catch{return false}
 }).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 const cp=host.processHandle;
 if(cp.exitCode===null&&cp.signalCode===null){const finished=once(cp,'exit');cp.kill('SIGTERM');await finished;}
 fs.rmSync(host.dir,{recursive:true,force:true});
});
async function open(page,answer=dialog=>dialog.dismiss()){
 page.on('dialog',answer);
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
}
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',null,{timeout:20000});
}

function fixture({online=false,adjacent=false,multiple=false,hidden=false,cardId='H001-003',protectedHit=true}={}){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 g.adventureStarted32723=true;
 g.phase='Hero Phase';g.round=2;g.activeHero='Aldric';g.actions=online?1:3;g.armorBuff=2;
 g.equipped.Aldric={Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Offhand:null,Accessory:[]};
 const card=ALDRIC_CARDS.find(row=>row.id===cardId);
 g.heroHand=[{...card,uid:'own-defensive-slash'}];g.heroDeck=[];g.heroDiscard=[];
 if(online){g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];g.lyra.actions=3}
 const tile=g.tiles['0,0'];Object.assign(tile,{enemies:[],enc:false,edges:{N:1,E:1,S:1,W:1}});
 const enemy=encounterEnemy320('E001');
 Object.assign(enemy,{hp:6,max:6,armor:aldricBaseAttackValue()-1,conditions:hidden?['Hidden']:protectedHit?['Protected']:[]});
 if(adjacent)g.tiles['1,0']={...tile,id:'L001',name:'Forest Path',enemies:[enemy]};
 else tile.enemies.push(enemy);
 if(multiple)tile.enemies.push(encounterEnemy320('E001'));
 if(online){
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
   started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},actions:{Aldric:1,Lyra:3}};
  lobbyClose();const state=serializableGameState();state.adventureStarted32723=true;return state;
 }
 lobbySetMultiplayerControls('local','DEFENSIVE-SLASH-SOLO','Aldric');lobbyClose();render();
}
function view(){
 const enemy=g.tiles['0,0'].enemies[0]||g.tiles['1,0']?.enemies[0];
 return {hp:enemy?.hp,protected:ascStatusRules33627.has(enemy,'Protected'),
  stunned:ascStatusRules33627.has(enemy,'Stunned'),stunDuration:enemy?.statusDurations33628?.Stunned?.duration??null,
  oldArmor:g.armorBuff,slash:ascStatusRules33627.defensiveSlashArmor1061(g,'Aldric'),armor:aldricArmor(),
  actions:g.actions,round:g.round,turn:window.ascRoomTurn33618?.state()?.turnHero??null,
  hand:g.heroHand.filter(card=>card.uid==='own-defensive-slash').length,
  discard:g.heroDiscard.filter(card=>card.uid==='own-defensive-slash').length};
}
const clickSlash=page=>page.locator('#hand').getByRole('button',{name:/^Defensive Slash/}).click();
const look=page=>page.evaluate(view);
const check=(page,expected)=>expect.poll(()=>look(page),{timeout:15000}).toMatchObject(expected);
async function claim(page,hero,round){
 await page.waitForFunction(({hero,round})=>{
  const turn=ascRoomTurn33618.state();
  return turn?.round===round&&turn.phase==='Hero Phase'&&!turn.resolving&&(!turn.turnHero||turn.turnHero===hero)&&!turn.passed?.[hero];
 },{hero,round});
 expect(await page.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
 await check(page,{turn:hero,round});
}
async function closeTurn(page){
 expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
}

test('H001-003 grants additive Armor after a Protected zero-damage hit, survives a local save, and expires on Aldric’s real next turn',async({page})=>{
 test.setTimeout(60000);
 await open(page);await page.evaluate(fixture,{});
 const before=await look(page);
 await clickSlash(page);
 await check(page,{hp:6,protected:false,oldArmor:2,slash:1,armor:before.armor+1,actions:2,hand:0,discard:1});
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Defensive Slash')));
 await check(page,{hp:6,oldArmor:2,slash:1,armor:before.armor+1,actions:2,discard:1});
 await page.locator('#pass32521').click({timeout:8500});
 const decline=page.locator('#declineReaction');
 if(await decline.isVisible())await decline.click();
 await check(page,{round:3,slash:0});
});

for(const {label,values} of [
 {label:'canceling the local target choice',values:{multiple:true}},
 {label:'an Enemy in another Location',values:{adjacent:true}},
 {label:'a Hidden Enemy',values:{hidden:true}},
]){
 test(`H001-003 preserves the exact card, Action and Armor after ${label}`,async({page})=>{
  await open(page);await page.evaluate(fixture,values);
  const before=await look(page);
  await clickSlash(page);
  if(values.multiple)await cardTargetDialog(page,'Defensive Slash').getByRole('button',{name:'Keep Card',exact:true}).click();
  expect(await look(page)).toEqual(before);
  expect(before).toMatchObject({hand:1,actions:3,slash:0,oldArmor:2});
 });
}

test('H001-003 commits the exact last Action in two clients and expires only on Aldric’s next room turn',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  const frames=[];
  actor.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(payload.toString());
   if(packet.type.startsWith('COMBAT_COMMAND_'))frames.push(packet);
  }));
  await Promise.all([open(actor),open(peer)]);
  const room='DEFENSIVESLASH'+randomUUID().toUpperCase(),state=await actor.evaluate(fixture,{online:true});
  const file=path.join(host.dir,room+'.json');fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(actor,room,'Aldric');await connect(peer,room,'Lyra');
  await check(actor,{turn:'Aldric',actions:1,slash:0,oldArmor:2});
  const before=(await look(actor)).armor;
  await clickSlash(actor);
  const settled={hp:6,protected:false,slash:1,armor:before+1,actions:0,hand:0,discard:1};
  await check(actor,settled);await check(peer,settled);
  expect(frames.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data.applied?.some(row=>row.hpBefore===6&&row.hpAfter===6))).toBe(true);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.defensiveSlash1061?.attacks).toEqual([expect.objectContaining({cardUid:'own-defensive-slash'})]);
  await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');
  await check(peer,settled);
  await claim(peer,'Lyra',2);
  await check(actor,{slash:1,turn:'Lyra',round:2});
  await closeTurn(peer);
  await check(actor,{slash:1,round:3});
  await claim(peer,'Lyra',3);
  await check(actor,{slash:1,turn:'Lyra',round:3});
  await closeTurn(peer);
  await claim(actor,'Aldric',3);
  await check(actor,{slash:0,turn:'Aldric',round:3});
  await check(peer,{slash:0,turn:'Aldric',round:3});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function throwingKnifeFixture({online,lens,recurve}){
 const id='H002-006';
 init('Q003',online?['Lyra','Aldric']:['Lyra']);
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero='Lyra';g.turnHero='Lyra';
 Object.assign(g.lyra,{hp:8,maxHp:8,x:0,y:0,actions:3,opportunistUsedThisTurn:false,stealth:true,conditions:['Hidden','Stealth']});
 g.equipped.Lyra={Weapon:'EQ037',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 if(recurve){
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ048');
  if(index<0)throw Error('The fixture needs a physical Recurve Bow.');
  stock.splice(index,1);addInventoryItem('Lyra','EQ048','equipment',1);equipInventoryItem('Lyra','equipment:EQ048');
  if(g.equipped.Lyra.Weapon!=='EQ048')throw Error('Lyra must equip her Recurve Bow.');
 }
 const deck=buildLyraDeck();g.lyraHand=deck.filter(card=>card.id===id);g.lyraDeck=deck.filter(card=>card.id!==id);g.lyraDiscard=[];
 if(g.lyraHand.length!==1)throw Error('Expected one physical Throwing Knife.');
 const origin=g.tiles['0,0'];
 const enemy=(name,conditions=[])=>Object.assign(encounterEnemy320('E001'),{name,hp:24,max:24,armor:0,conditions,activatedRound:2});
 Object.assign(origin,{id:'L001',edges:{N:1,E:1},enc:false,visited:true,enemies:[enemy('Same Location')]});
 if(lens){
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ106');
  if(index<0)throw Error('The fixture needs a physical Arcane Lens.');
  stock.splice(index,1);addInventoryItem('Lyra','EQ106','equipment',1);equipInventoryItem('Lyra','equipment:EQ106');
  if(!g.equipped.Lyra.Accessory.includes('EQ106'))throw Error('Lyra must equip her Arcane Lens.');
 }
 g.tiles={'0,0':origin,
  '1,0':{...structuredClone(origin),id:'L001',name:'Open Path',edges:{W:1,E:1},enemies:[enemy('Ordinary Raider'),enemy('Exposed Raider',['Exposed']),enemy('Hidden Raider',['Hidden'])]},
  '2,0':{...structuredClone(origin),id:'L001',name:'Far Path',edges:{W:1},enemies:[enemy('Far Raider')]},
  '0,-1':{...structuredClone(origin),id:'L001',name:'Sealed Path',edges:{S:1},sealed:true,enemies:[enemy('Sealed Raider')]},
 };
 if(lens)origin.arcaneUntilRound=g.round;
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Lyra',seq:4,activationSeq:1,
  started:{Lyra:true,Aldric:false},startSeqByHero:{Lyra:1,Aldric:0},passed:{Lyra:false,Aldric:false},actions:{Lyra:3,Aldric:3}};
 else lobbySetMultiplayerControls('local','THROWING-KNIFE-SOLO','Lyra');
 lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function throwingKnifeState(){
 const S=ascStatusRules33627,targets=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {base:lyraAttackValue(),actions:g.lyra.actions,concealed:S.isConcealed(g.lyra),
  hand:g.lyraHand.map(c=>c.uid),discard:g.lyraDiscard.map(c=>c.uid),
  targets:Object.fromEntries(targets.map(enemy=>[enemy.name,{hp:enemy.hp,exposed:S.has(enemy,'Exposed')}]))};
}

function hitAndRunFixture({online,lethal,id='H002-016',caveIn=false}){
 const hitAndRun=id==='H002-016',death=id==='H002-020',actions=caveIn?3:hitAndRun?(online&&lethal?1:2):(online?2:3);
 init(caveIn?'Q009':'Q003',online?['Lyra','Aldric']:['Lyra']);
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero='Lyra';g.turnHero='Lyra';
 Object.assign(g.lyra,{hp:8,maxHp:8,x:0,y:0,actions,opportunistUsedThisTurn:false,stealth:true,conditions:['Hidden','Stealth']});
 g.equipped.Lyra={Weapon:'EQ037',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 const deck=buildLyraDeck();g.lyraHand=deck.filter(card=>card.id===id);g.lyraDeck=deck.filter(card=>card.id!==id);g.lyraDiscard=[];
 if(g.lyraHand.length!==1)throw Error('Expected one physical Lyra card.');
 const origin=g.tiles['0,0'];
 const enemy=(name,hp,conditions=[])=>Object.assign(encounterEnemy320('E001'),{name,hp,max:hp,armor:99,conditions,activatedRound:2});
 const chosen=hitAndRun?enemy('Chosen Raider',lethal?1:5,lethal?[]:['Protected']):
  Object.assign(enemy('Chosen Raider',lyraAttackValue()+(death?6:3),death?['Exposed']:[]),{armor:0});
 const local=hitAndRun||death?[chosen,enemy('Other local Raider',5)]:[chosen];
 Object.assign(origin,{id:'L001',edges:{N:1,E:1},enc:false,visited:true,
  enemies:local});
 g.tiles={'0,0':origin,
  '1,0':{...structuredClone(origin),id:'L001',name:'Legal Path',edges:{W:1,E:1},enemies:[]},
  '2,0':{...structuredClone(origin),id:'L001',name:'Far Path',edges:{W:1},enemies:[enemy('Remote Raider',5)]},
  '0,-1':{...structuredClone(origin),id:'L001',name:'Sealed Path',edges:{S:1},sealed:true,enemies:[]},
 };
 if(caveIn){
  // Prepare the next combat after a paid SD058 Search. Keep the one real Search card in discard.
  const placed=id=>{
   const tile=g.pool.find(tile=>tile.id===id);
   if(!tile)throw Error(`Expected ${id} in the fresh Q009 pool.`);
   return {...structuredClone(tile),revealed:true,visited:true,revealResolved:true,enemies:[]};
  };
  const mine=placed('L018'),cavern=placed('L026');
  if(!mine.edges.E||!cavern.edges.W)throw Error('Expected the printed Mine–Cave connection.');
  g.pool=g.pool.filter(tile=>tile.id!==mine.id&&tile.id!==cavern.id);
  const search=g.searchDeck.find(card=>card.id==='SD058');
  if(!search)throw Error('Expected the physical Cave-In card.');
  g.searchDeck=g.searchDeck.filter(card=>card!==search);
  (g.partySearchDiscard1058??=[]).push(search);
  Object.assign(mine,{searchCount:1,rubbleSearch:true,rubble1058:1,rubbleIntroducedDifficultTerrain1058:true,enemies:[chosen]});
  if(!mine.traits.includes('Difficult Terrain'))mine.traits.push('Difficult Terrain');
  g.tiles={'0,0':mine,'1,0':cavern};
 }
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Lyra',seq:4,activationSeq:1,
  started:{Lyra:true,Aldric:false},startSeqByHero:{Lyra:1,Aldric:0},passed:{Lyra:false,Aldric:false},actions:{Lyra:actions,Aldric:3}};
 else lobbySetMultiplayerControls('local','HIT-AND-RUN-SOLO','Lyra');
 lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function hitAndRunState(){
 const S=ascStatusRules33627,targets=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>enemy.hp>0);
 return {actions:g.lyra.actions,x:g.lyra.x,stealth:S.has(g.lyra,'Stealth'),hidden:S.has(g.lyra,'Hidden'),
  hand:g.lyraHand.map(c=>c.uid),discard:g.lyraDiscard.map(c=>c.uid),top:g.lyraDeck[0]?.uid,
  choice:ascHealingSummonsRules33627.passiveChoices(g,'Lyra').find(ascHealingSummonsRules33627.isLyraStrikeMove1061)?.id??null,
  targets:Object.fromEntries(targets.map(enemy=>[enemy.name,{hp:enemy.hp,protected:S.has(enemy,'Protected')}]))};
}
for(const [online,mode] of [[false,'move'],[true,'move'],[false,'decline'],[true,'survive']])test(`Native Hit and Run ${online?'room':'solo'} ${mode} resolves the paid Attack before movement`,async({browser},info)=>{
 test.setTimeout(60000);
 const lethal=mode!=='survive',room='HIT-AND-RUN-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const prompts=[],frames=[];let chooseTarget=false;
 const evidence=game=>({stealth:game?.lyra?.stealth,conditions:game?.lyra?.conditions,
  actions:game?.lyra?.actions,choices:game?.healingPassiveChoices33627?.Lyra?.map(row=>row.type)});
 for(const [browserPage,role] of [[page,'Lyra'],[peer,'Aldric']])if(browserPage)browserPage.on('websocket',socket=>{
  for(const event of ['framesent','framereceived'])socket.on(event,({payload})=>{
   let packet;try{packet=JSON.parse(payload)}catch{return}
   if(!/^(?:HERO_STATE|HERO_COMMAND|COMBAT_COMMAND|STATE|ROOM_STATE|RESOURCE_STATE)/.test(packet.type))return;
   const data=packet.data||{},actor=(data.heroState||data).heroes?.Lyra;
   const snapshot=data.game&&evidence(data.game),attack=data.enemyEvents1074?.find(row=>row.attack?.hitAndRunCard1061);
   const delta=packet.type==='HERO_COMMAND'&&data.changes?.filter(row=>row.hero==='Lyra');
   if(snapshot||actor||delta||attack)frames.push({role,event,type:packet.type,reason:data.reason,revision:packet.revision,seq:data.seq,
    snapshot,hero:actor&&{conditions:actor.conditions,stealth:actor.flags?.stealth},delta,
    attack:attack&&{incoming:attack.incoming,afterDamage:attack.afterDamage,hitAndRun:!!attack.attack.hitAndRunCard1061}});
  });
 });
 try{
  if(peer)await open(peer);
  await open(page,dialog=>{
   const message=dialog.message();prompts.push(message);
   if(chooseTarget&&message.startsWith('Hit and Run: choose Enemy'))return dialog.accept('1');
   if(mode==='move'&&message.startsWith('Hit and Run: choose a connected revealed Location'))return dialog.accept('1');
   return dialog.dismiss();
  });
  const seed=await page.evaluate(hitAndRunFixture,{online,lethal});
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,'Lyra');await connect(peer,room,'Aldric');
  }
  const play=()=>page.locator('#lyraHand').getByRole('button',{name:/^Hit and Run/}).click();
  const choice=actor=>actor.getByRole('button',{name:'Resolve Hit and Run',exact:true});
  const read=(actor=page)=>actor.evaluate(hitAndRunState);
  const check=(expected,actor=page)=>expect.poll(()=>read(actor)).toMatchObject(expected);
  const before=await read(),[uid]=before.hand;
  expect(before).toMatchObject({x:0,stealth:true,hidden:true,choice:null,hand:[expect.any(String)],discard:[]});
  await play();expect(await read()).toEqual(before);expect(prompts.at(-1)).not.toContain('Remote Raider');
  chooseTarget=true;await play();
  const targets={...before.targets};
  if(lethal)delete targets['Chosen Raider'];else targets['Chosen Raider']={hp:5,protected:false};
  const paid={actions:before.actions-1,x:0,stealth:lethal,hidden:false,hand:[],discard:[uid],targets,
   choice:lethal?expect.any(String):null};
  await check(paid);expect((await read()).targets).toEqual(targets);
  if(peer){await check(paid,peer);await expect(choice(peer)).toHaveCount(0)}
  if(lethal){
   const stage=(await read()).choice;
   if(peer){await page.reload({waitUntil:'domcontentloaded'});await connect(page,room,'Lyra')}
   else await page.evaluate(()=>applyLoadedSave(buildSaveFile('Hit and Run waiting')));
   await check({...paid,choice:stage});await expect(choice(page)).toBeEnabled();
   await choice(page).click();
   expect(prompts.at(-1)).toContain('Legal Path');expect(prompts.at(-1)).not.toMatch(/Far Path|Sealed Path/);
  }else await expect(choice(page)).toHaveCount(0);
  const final={...paid,choice:null,x:mode==='move'?1:0};
  await check(final);
  if(peer){
   await check(final,peer);await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');await check(final,peer);
   expect(frames.some(row=>row.delta&&row.delta.some(delta=>delta.removeConditions?.some(status=>['Hidden','Stealth'].includes(status))))).toBe(false);
  }else{await page.evaluate(()=>applyLoadedSave(buildSaveFile('Hit and Run resolved')));await check(final)}
  await info.attach('hit-and-run-receipt',{body:JSON.stringify({before,final:await read(),prompts}),contentType:'application/json'});
 }catch(error){
  let disk;try{disk=evidence(JSON.parse(fs.readFileSync(path.join(host.dir,room+'.json'),'utf8')).state.game)}catch{}
  const actors=await Promise.allSettled([page,peer].filter(Boolean).map(browserPage=>browserPage.evaluate(()=>({
   conditions:g.lyra.conditions,stealth:g.lyra.stealth,actions:g.lyra.actions,patches:window.ascendance3303?.().pendingDiff,
  }))));
  await info.attach('hit-and-run-transport',{body:JSON.stringify({disk,actors,frames:frames.slice(-60)}),contentType:'application/json'});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`SD058 ${online?'room':'solo'}: paid Hit and Run clears shared Cave-In Rubble after rejoin`,async({browser},info)=>{
 test.setTimeout(75000);
 const room='CAVE-IN-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const prompts=[],requests=[],receipts=[];
 owner.on('websocket',socket=>{
  socket.on('framesent',({payload})=>{
   const {type,data}=JSON.parse(payload);
   if(type==='MECHANICS_COMMAND'&&data?.op==='RESOLVE_HEAL_PASSIVE')requests.push(data);
  });
  socket.on('framereceived',({payload})=>{
   const {type,data}=JSON.parse(payload);
   if(type==='MECHANICS_COMMAND_ACK')receipts.push(data);
  });
 });
 const read=page=>page.evaluate(()=>{
  const mine=g.tiles['0,0'],unit=g.lyra;
  const rules=ascHealingSummonsRules33627;
  return {x:unit.x,actions:unit.actions,hand:g.lyraHand.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
   choice:rules.passiveChoices(g,'Lyra').find(rules.isLyraStrikeMove1061)?.id??null,
   rubble:[mine.rubbleSearch??null,mine.rubble1058??null],difficult:mine.traits.includes('Difficult Terrain'),
   enemies:mine.enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.name),
   searchCount:mine.searchCount,caveInCopies:[g.searchDeck,g.partySearchDiscard1058].map(cards=>
    (cards||[]).filter(card=>card.id==='SD058').length)};
 });
 const check=(page,expected)=>expect.poll(()=>read(page)).toMatchObject(expected);
 const resolver=page=>page.getByRole('button',{name:'Resolve Hit and Run',exact:true});
 const menu=page=>page.getByRole('dialog',{name:'Hit and Run: choose a connected revealed Location',exact:true});
 try{
  if(peer)await open(peer);
  await open(owner,dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  const seed=await owner.evaluate(hitAndRunFixture,{online,lethal:true,caveIn:true});
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(owner,room,'Lyra');await connect(peer,room,'Aldric');
  }
  const before=await read(owner),[uid]=before.hand;
  expect(before).toEqual({x:0,actions:3,hand:[expect.any(String)],discard:[],choice:null,
   rubble:[true,1],difficult:true,enemies:['Chosen Raider'],searchCount:1,caveInCopies:[0,1]});
  if(peer)await check(peer,before);
  await owner.locator('#lyraHand').getByRole('button',{name:/^Hit and Run/}).click();
  await check(owner,{...before,actions:2,hand:[],discard:[uid],enemies:[],choice:expect.any(String)});
  const paid=await read(owner);
  if(peer){
   await check(peer,paid);await expect(resolver(peer)).toHaveCount(0);
   await owner.reload({waitUntil:'domcontentloaded'});await connect(owner,room,'Lyra');
  }else await owner.evaluate(()=>applyLoadedSave(buildSaveFile('Paid Hit and Run at the Cave-In')));
  await check(owner,paid);
  await resolver(owner).click();
  await expect(menu(owner).getByRole('button',{name:'Stay here',exact:true})).toBeVisible();
  if(peer)await expect(menu(peer)).toHaveCount(0);
  await menu(owner).getByRole('button',{name:'Crystal Cavern · 1 extra Action',exact:true}).click();
  const settled={...paid,x:1,actions:1,choice:null,rubble:[null,null],difficult:false};
  await check(owner,settled);
  if(peer){
   await check(peer,settled);
   expect(requests).toEqual([expect.objectContaining({choiceId:paid.choice,tileKey:'1,0'})]);
   await expect.poll(()=>receipts.find(receipt=>receipt.id===requests[0].id)?.result).toMatchObject({cost:1,tileKey:'1,0'});
   await owner.reload({waitUntil:'domcontentloaded'});await connect(owner,room,'Lyra');
   await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');
   await check(peer,settled);
  }else await owner.evaluate(()=>applyLoadedSave(buildSaveFile('Resolved Hit and Run at the Cave-In')));
  await check(owner,settled);
  await expect(resolver(owner)).toHaveCount(0);
  expect(prompts).toEqual([]);
  await info.attach('sd058-hit-and-run-cave-in',{contentType:'application/json',
   body:JSON.stringify({hosted:online,before,paid,settled:await read(owner),requests,receipts})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const [id,name] of [['H002-005','Shadow Ambush'],['H002-020','Death from the Shadows']])
for(const online of [false,true])test(`Native ${name} ${online?'room':'solo'} pays two Actions, takes its defeat draw and resolves only its own extra Move`,async({browser},info)=>{
 test.setTimeout(60000);
 const death=id==='H002-020',accept=online||death,room='LYRA-STEALTH-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const prompts=[],attacks=[];
 page.on('websocket',socket=>socket.on('framesent',({payload})=>{
  const message=JSON.parse(payload);
  if(message.type==='COMBAT_COMMAND')attacks.push(...(message.data.enemyEvents1074||[]));
 }));
 try{
  if(peer)await open(peer);
  await open(page,dialog=>{
   const text=dialog.message();prompts.push(text);
   if(text.startsWith(name+': choose Enemy')||accept&&text.startsWith(name+': choose a connected revealed Location'))return dialog.accept('1');
   return dialog.dismiss();
  });
  const seed=await page.evaluate(hitAndRunFixture,{online,lethal:true,id});
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,'Lyra');await connect(peer,room,'Aldric');
  }
  const chosen=actor=>actor.getByRole('button',{name:`Resolve ${name}`,exact:true});
  const read=(actor=page)=>actor.evaluate(hitAndRunState),check=(expected,actor=page)=>expect.poll(()=>read(actor)).toMatchObject(expected);
  const before=await read(),[uid]=before.hand;
  expect(before).toMatchObject({stealth:true,hidden:true,choice:null,discard:[],x:0});
  expect(before.top).toBeTruthy();
  await page.locator('#lyraHand').getByRole('button',{name:new RegExp('^'+name)}).click();
  const targets={...before.targets};delete targets['Chosen Raider'];
  const settled={actions:before.actions-2,x:0,stealth:death,hidden:false,hand:[before.top],discard:[uid],targets,choice:expect.any(String)};
  await check(settled);expect((await read()).targets).toEqual(targets);
  if(peer){
   await check(settled,peer);await expect(chosen(peer)).toHaveCount(0);
   expect(attacks.filter(event=>event.attack?.equipmentCard1061===id).map(event=>event.incoming)).toEqual([before.targets['Chosen Raider'].hp]);
  }else{
   const exact=await page.evaluate(({name,hp})=>g.adventureLog.some(line=>line.includes(`${name}: Lyra Attack ${hp} −`)),{name,hp:before.targets['Chosen Raider'].hp});
   expect(exact).toBe(true);
  }
  const receipt=(await read()).choice;
  if(peer){await page.reload({waitUntil:'domcontentloaded'});await connect(page,room,'Lyra')}
  else await page.evaluate(()=>applyLoadedSave(buildSaveFile('Lyra strike waiting')));
  await check({...settled,choice:receipt});await expect(chosen(page)).toBeEnabled();
  await chosen(page).click();
  expect(prompts.at(-1)).toContain('Legal Path');expect(prompts.at(-1)).not.toMatch(/Far Path|Sealed Path/);
  const end={...settled,x:accept?1:0,choice:null};await check(end);
  if(peer){await check(end,peer);await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');await check(end,peer)}
  else{await page.evaluate(()=>applyLoadedSave(buildSaveFile('Lyra strike resolved')));await check(end)}
  await info.attach('lyra-stealth-strike-receipt',{body:JSON.stringify({before,receipt,final:await read(),prompts}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
for(const [online,lens] of [[false,false],[true,false],[false,true],[true,true]])test(
 lens?`EQ106 Arcane Lens modifies Throwing Knife ${online?'room':'solo'} and saves the exact paid copy`:
  `Native Throwing Knife ${online?'room':'solo'} strikes one exposed Enemy on an open connection and preserves the paid copy`,async({browser},info)=>{
 test.setTimeout(60000);
 const room='THROWING-KNIFE-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const prompts=[];
 try{
  if(peer)await open(peer);
  await open(page,dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  const seed=await page.evaluate(throwingKnifeFixture,{online,lens});
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,'Lyra');await connect(peer,room,'Aldric');
  }
  const play=()=>page.locator('#lyraHand').getByRole('button',{name:/^Throwing Knife/}).click();
  const read=(actor=page)=>actor.evaluate(throwingKnifeState);
  const before=await read(),[uid]=before.hand;
  expect(before).toMatchObject({actions:3,concealed:true,hand:[expect.any(String)],discard:[]});
  await play();
  const chooser=cardTargetDialog(page,'Throwing Knife');
  await expect(chooser.getByRole('button',{name:/Ordinary Raider/})).toBeVisible();
  await expect(chooser.getByRole('button',{name:/Exposed Raider/})).toBeVisible();
  await expect(chooser.getByRole('button',{name:/Same Location|Hidden Raider|Far Raider|Sealed Raider/})).toHaveCount(0);
  await chooser.getByRole('button',{name:'Keep Card',exact:true}).click();expect(await read()).toEqual(before);
  await play();
  await chooser.getByRole('button',{name:/Exposed Raider/}).click();
  expect(prompts).toEqual([]);
  const expected={actions:2,concealed:false,hand:[],discard:[uid],
   targets:{...before.targets,'Exposed Raider':{hp:24-before.base-2-Number(lens),exposed:false}}};
  await expect.poll(()=>read()).toMatchObject(expected);
  if(peer){
   await expect.poll(()=>read(peer)).toMatchObject(expected);
   await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');
   await expect.poll(()=>read(peer)).toMatchObject(expected);
  }else{
   await page.evaluate(()=>applyLoadedSave(buildSaveFile('Throwing Knife')));
   await expect.poll(()=>read()).toMatchObject(expected);
  }
  await info.attach('throwing-knife-receipt',{body:JSON.stringify({before,final:await read(),prompts}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(`EQ048 paid Throwing Knife follows with a different named Rapid Shot (${online?'room':'solo'})`,async({browser},info)=>{
 const room='RECURVE-KNIFE-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage())),native=[],wire=[];
 page.on('websocket',socket=>socket.on('framesent',({payload})=>{
  try{const packet=JSON.parse(payload);if(packet.type==='COMBAT_COMMAND')wire.push(packet.data)}catch(_){}
 }));
 try{
  if(peer)await open(peer);
  await open(page,dialog=>{native.push(dialog.message());return dialog.dismiss()});
  const seed=await page.evaluate(throwingKnifeFixture,{online,recurve:true});
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,'Lyra');await connect(peer,room,'Aldric');
  }
  const read=(actor=page)=>actor.evaluate(throwingKnifeState),before=await read(),[uid]=before.hand;
  const card=page.locator('#lyraHand').getByRole('button',{name:/^Throwing Knife/});
  await card.click();
  await cardTargetDialog(page,'Throwing Knife').getByRole('button',{name:'Exposed Raider',exact:true}).click();
  const shot=page.getByRole('dialog',{name:'Recurve Bow — Rapid Shot',exact:true});
  await expect(shot.getByRole('button',{name:/Exposed Raider|Hidden Raider/})).toHaveCount(0);
  if(peer)expect(await read(peer)).toEqual(before);
  await shot.getByRole('button',{name:'Far Raider',exact:true}).click();
  const expected={actions:2,concealed:false,hand:[],discard:[uid],targets:{...before.targets,
   'Exposed Raider':{hp:24-before.base-2,exposed:false},'Far Raider':{hp:25-before.base,exposed:false}}};
  await expect.poll(()=>read()).toMatchObject(expected);
  if(peer){
   await expect.poll(()=>read(peer)).toMatchObject(expected);
   const paid=wire.find(packet=>packet.enemyEvents1074?.some(row=>row.attack?.rapidShot1061));
   expect(paid?.enemyEvents1074).toHaveLength(2);
   const [first,second]=paid.enemyEvents1074.map(row=>row.attack);
   expect(first.throwingKnifeCard1061.cardUid).toBe(uid);
   expect(second.rapidShot1061).toMatchObject({weaponId:'EQ048',priorEventId:first.eventId});
   await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');
  }else await page.evaluate(()=>applyLoadedSave(buildSaveFile('Recurve Bow after Throwing Knife')));
  await expect.poll(()=>read(peer||page)).toMatchObject(expected);
  expect(native).toEqual([]);
  await info.attach('recurve-throwing-knife',{body:JSON.stringify({before,after:await read(peer||page),wire,native}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

const clickPommel=page=>page.locator('#hand').getByRole('button',{name:/^Pommel Strike/}).click();
const pommelDuration='Until the end of its next activation.';

test('H001-004 native Pommel Strike applies and expires Stunned after one damaging local Attack',async({page})=>{
 await open(page);await page.evaluate(fixture,{cardId:'H001-004',protectedHit:false});
 await clickPommel(page);
 await check(page,{hp:5,stunned:true,stunDuration:pommelDuration,actions:2,hand:0,discard:1,oldArmor:2,slash:0});
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Pommel Strike')));
 await check(page,{hp:5,stunned:true,stunDuration:pommelDuration});
 await page.locator('#pass32521').click({timeout:8500});
 await check(page,{hp:5,stunned:false,round:3,stunDuration:null});
});

test('H001-004 native Pommel Strike consumes its one Action and exact card without Stunned when Protected prevents all damage',async({page})=>{
 await open(page);await page.evaluate(fixture,{cardId:'H001-004'});
 await clickPommel(page);
 await check(page,{hp:6,protected:false,stunned:false,stunDuration:null,actions:2,hand:0,discard:1,oldArmor:2,slash:0});
});

test('H001-004 native two-client last-Action Pommel Strike and its expiry agree after peer rejoin',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(actor),open(peer)]);
  const room='POMMELSTRIKE'+randomUUID().toUpperCase();
  const state=await actor.evaluate(fixture,{online:true,cardId:'H001-004',protectedHit:false});
  const file=path.join(host.dir,room+'.json');fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(actor,room,'Aldric');await connect(peer,room,'Lyra');
  await check(actor,{turn:'Aldric',actions:1,stunned:false});
  await clickPommel(actor);
  const committed={hp:5,stunned:true,stunDuration:pommelDuration,actions:0,hand:0,discard:1,slash:0};
  await check(actor,committed);await check(peer,committed);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.tiles['0,0'].enemies[0].statusDurations33628.Stunned.duration).toBe(pommelDuration);
  await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');
  await check(peer,committed);
  await claim(peer,'Lyra',2);
  await closeTurn(peer);
  for(const page of [actor,peer])await check(page,{hp:5,stunned:false,round:3,stunDuration:null});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function drivingFixture({online=false,blocked=false,protectedHit=false,tempo=null,secondHero=false}={}){
 init('Q003',online||secondHero?['Aldric','Lyra']:['Aldric']);
 lobbyClose();
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero='Aldric';g.actions=2;
 g.heroHand=[{...ALDRIC_CARDS.find(row=>row.id==='H001-005'),uid:'physical-driving-assault'}];g.heroDeck=[];g.heroDiscard=[];
 if(tempo){
  const stock=g.equipmentDecks.Common,index=stock.indexOf('EQ143');
  if(index<0)throw Error('Expected the physical Common Duelist’s Token.');
  stock.splice(index,1);
  if(tempo==='worn')g.equipped.Aldric.Accessory.push('EQ143');
  else addInventoryItem('Aldric','EQ143','equipment',1);
 }
 const base=g.tiles['0,0'];
 const origin={...base,enemies:[],enc:false,visited:true,edges:{E:blocked?{blocked:true}:1}};
 const enemy=encounterEnemy320('E001');
 Object.assign(enemy,{hp:6,max:6,armor:aldricBaseAttackValue()-1,conditions:protectedHit?['Protected']:[]});
 g.tiles={'0,0':origin,'1,0':{...origin,id:'L001',name:'Forest Path',enemies:[enemy],edges:{W:1,E:1}},
  '2,0':{...origin,id:'L003',name:'Woodland Clearing',enemies:[],edges:{W:1}}};
 if(online){
  g.lyra.actions=3;
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
   started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},actions:{Aldric:2,Lyra:3}};
  return serializableGameState();
 }
 lobbySetMultiplayerControls('local','DRIVING-ASSAULT-SOLO','Aldric');render();
}
function drivingView(){
 const targets=['1,0','2,0'].map(key=>g.tiles[key].enemies.find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E001')?.hp??null);
 return {targets,position:`${g.hero.x},${g.hero.y}`,actions:g.actions,round:g.round,
  hand:g.heroHand.some(card=>card.uid==='physical-driving-assault'),discard:g.heroDiscard.filter(card=>card.uid==='physical-driving-assault').length,
  stage:ascAldricDrivingAssault1061.receipt(g)?.stage??null,turn:window.ascRoomTurn33618?.state()?.turnHero??null};
}
const drivingHand=page=>page.locator('#hand').getByRole('button',{name:/^Driving Assault/});
const drivingPanel=page=>page.getByRole('group',{name:'Driving Assault',exact:true});
const drivingCheck=(page,state)=>expect.poll(()=>page.evaluate(drivingView),{timeout:15000}).toMatchObject(state);
const drivingDestination=page=>page.getByRole('dialog',{name:'Driving Assault: Choose a destination',exact:true});
async function enterDriving(page){
 await drivingHand(page).click();
 await drivingDestination(page).getByRole('button',{name:'Forest Path',exact:true}).click();
}

test('H001-005 canceled and blocked Driving Assault keeps the actual card and both Actions',async({page})=>{
 await open(page);await page.evaluate(drivingFixture);
 const before=await page.evaluate(drivingView);
 await drivingHand(page).click();
 await drivingDestination(page).getByRole('button',{name:'Cancel',exact:true}).click();
 await drivingCheck(page,before);
 await page.evaluate(drivingFixture,{blocked:true});
 await drivingHand(page).click();
 await expect(drivingDestination(page)).toHaveCount(0);
 await drivingCheck(page,before);
});

test('H001-005 Driving Assault survives a local save before the Attack and moves only the damaged Enemy',async({page})=>{
 await open(page);await page.evaluate(drivingFixture);
 await enterDriving(page);
 const entered={targets:[6,null],position:'1,0',actions:0,round:2,hand:false,discard:1,stage:'attack'};
 await drivingCheck(page,entered);
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Driving Assault')));
 await drivingCheck(page,entered);
 await drivingPanel(page).getByRole('button',{name:'Attack Goblin Raider · 6 Health',exact:true}).click();
 await drivingCheck(page,{...entered,targets:[5,null],stage:'enemyMove'});
 await drivingPanel(page).getByRole('button',{name:'Move Enemy to Woodland Clearing'}).click();
 await drivingCheck(page,{...entered,targets:[null,5],stage:'finished'});
 await expect(drivingPanel(page)).toHaveCount(0);
});

test('H001-005 two room clients verify the last-Action Attack and its optional Enemy Move after owner rejoin',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(actor),open(peer)]);
  const room='DRIVINGASSAULT'+randomUUID().toUpperCase();
  const state=await actor.evaluate(drivingFixture,{online:true});
  const file=path.join(host.dir,room+'.json');fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(actor,room,'Aldric');await connect(peer,room,'Lyra');
  await drivingCheck(actor,{turn:'Aldric',actions:2});
  await enterDriving(actor);
  const entered={targets:[6,null],position:'1,0',actions:0,round:2,hand:false,discard:1,stage:'attack',turn:'Aldric'};
  await drivingCheck(actor,entered);await drivingCheck(peer,entered);
  await expect(drivingPanel(peer)).toHaveCount(0);
  await actor.reload({waitUntil:'domcontentloaded'});await connect(actor,room,'Aldric');
  await drivingCheck(actor,entered);
  await drivingPanel(actor).getByRole('button',{name:'Attack Goblin Raider · 6 Health',exact:true}).click();
  for(const page of [actor,peer])await drivingCheck(page,{...entered,targets:[5,null],stage:'enemyMove'});
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.drivingAssault1061.stage).toBe('enemyMove');
  await drivingPanel(actor).getByRole('button',{name:'Move Enemy to Woodland Clearing'}).click();
  for(const page of [actor,peer])await drivingCheck(page,{...entered,targets:[null,5],stage:'finished',turn:null});
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.drivingAssault1061.stage).toBe('finished');
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function drivingTempoView(game=g){
 const W=ascEnemyWorld1074;
 return {worn:game.equipped.Aldric.Accessory.includes('EQ143'),
  carried:game.inventory.Aldric.filter(entry=>entry.id==='EQ143').reduce((sum,entry)=>sum+entry.qty,0),
  receipt:game.enemyRules1074?.receipts?.starterAttackBonuses1061?.Aldric?.EQ143??null,
  ready:W.starterAttackBonuses(game,'Aldric',game.tiles['1,0'].enemies[0],{isAttack:true,melee:true}).includes('EQ143')};
}
async function playDrivingAssaultTempo(browser,online,worn){
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room='DRIVINGTEMPO'+randomUUID().toUpperCase(),file=path.join(host.dir,room+'.json'),packets=[];
 actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
  try{const wire=JSON.parse(String(payload));if(wire.type==='COMBAT_COMMAND')packets.push(wire)}catch{}
 }));
 const read=page=>page.evaluate(drivingTempoView);
 try{
  await Promise.all([actor,peer].filter(Boolean).map(page=>open(page)));
  const state=await actor.evaluate(drivingFixture,{online,tempo:worn?'worn':'carried'});
  if(online){
   fs.writeFileSync(file,JSON.stringify({room,state}));
   await connect(actor,room,'Aldric');await connect(peer,room,'Lyra');
  }
  const before=await read(actor);
  expect(before).toEqual({worn,carried:Number(!worn),receipt:null,ready:false});
  await enterDriving(actor);
  const entered={targets:[6,null],position:'1,0',actions:0,round:2,hand:false,discard:1,stage:'attack'};
  await drivingCheck(actor,entered);
  if(peer){
   await drivingCheck(peer,entered);await expect(drivingPanel(peer)).toHaveCount(0);
   await actor.reload({waitUntil:'domcontentloaded'});await connect(actor,room,'Aldric');
  }else await actor.evaluate(()=>applyLoadedSave(buildSaveFile('Driving Assault Tempo')));
  await drivingCheck(actor,entered);
  await expect.poll(()=>read(actor)).toEqual({...before,ready:worn});
  await drivingPanel(actor).getByRole('button',{name:'Attack Goblin Raider · 6 Health',exact:true}).click();
  await drivingCheck(actor,{stage:'enemyMove'});
  const hit=await actor.evaluate(drivingView),after=await read(actor),damage=6-hit.targets[0];
  expect(damage).toBeGreaterThan(0);
  for(const page of [actor,peer].filter(Boolean))
   await drivingCheck(page,{...entered,targets:[6-damage,null],stage:'enemyMove'});
  if(!peer){
   await actor.evaluate(()=>applyLoadedSave(buildSaveFile('Driving Assault Tempo after the Attack')));
   await drivingCheck(actor,{...entered,targets:[6-damage,null],stage:'enemyMove'});
   expect(await read(actor)).toEqual(after);
  }
  await drivingPanel(actor).getByRole('button',{name:'Move Enemy to Woodland Clearing'}).click();
  for(const page of [actor,peer].filter(Boolean))
   await drivingCheck(page,{...entered,targets:[null,6-damage],stage:'finished'});
  const settled=await read(actor);
  expect(settled.receipt).toEqual(after.receipt);
  if(peer){
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(disk.drivingAssault1061.stage).toBe('finished');
   expect(await actor.evaluate(drivingTempoView,disk)).toEqual(settled);
   await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');
   await drivingCheck(peer,{...entered,targets:[null,6-damage],stage:'finished'});
   expect(await read(peer)).toEqual(settled);
  }
  const events=packets.flatMap(packet=>packet.data.enemyEvents1074??[]).filter(row=>row.attack?.drivingAssault1061);
  if(online)expect(events).toMatchObject([{incoming:damage,afterDamage:damage,attack:{attackerId:'Aldric',equipmentCard1061:'H001-005'}}]);
  return {before,entered,hit,after,settled,damage,events};
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
}
for(const online of [false,true])test(`EQ143 ${online?'hosted':'solo'} Driving Assault uses Tempo on the paid last-Action Attack`,async({browser},info)=>{
 test.setTimeout(90000);
 const carried=await playDrivingAssaultTempo(browser,online,false);
 const worn=await playDrivingAssaultTempo(browser,online,true);
 await info.attach('driving-assault-tempo-equipment-control',{contentType:'application/json',body:JSON.stringify({carried,worn})});
 expect(worn.damage).toBe(carried.damage+1);
 expect(carried.after.receipt).toBeNull();
 expect(worn.after.receipt).toMatchObject({round:2,eventId:expect.any(String)});
});


function drivingSavedEnemyView(game=g){
 const W=ascEnemyWorld1074;
 return {round:game.round,actions:game.actions,phase:game.phase,hero:W.key(game.hero),stage:game.drivingAssault1061,
  party:game.partyHeroes,lyraActions:game.lyra?.actions,lyraPassed:!!game.passedHeroes32521?.Lyra,
  enemy:W.all(game,false).map(({key,en})=>({key,id:W.enemyId(en),uid:en.enemyUid1074,hp:en.hp,
   activation:en.enemyState1074?.activationToken??null})),log:game.adventureLog.slice(0,8)};
}
for(const secondHero of [true,false])test(
 `H001-005 final solo Driving Assault save ${secondHero?'retains the Push while Lyra can act':'resumes the Enemy Phase after the last Hero'}`,async({page},info)=>{
 await open(page);await page.evaluate(drivingFixture,{secondHero});
 await enterDriving(page);
 await drivingCheck(page,{position:'1,0',actions:0,stage:'attack',targets:[6,null]});
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Driving Assault held Attack')));
 await drivingPanel(page).getByRole('button',{name:'Attack Goblin Raider · 6 Health',exact:true}).click();
 await drivingCheck(page,{position:'1,0',actions:0,stage:'enemyMove',targets:[5,null]});
 await drivingPanel(page).getByRole('button',{name:'Move Enemy to Woodland Clearing',exact:true}).click();
 await drivingCheck(page,{position:'1,0',actions:0,stage:'finished',targets:[null,5]});
 const before=await page.evaluate(drivingSavedEnemyView);
 const file=await page.evaluate(()=>buildSaveFile('Finished Driving Assault'));
 const serialized=await page.evaluate(drivingSavedEnemyView,file.state.game);
 await page.evaluate(saved=>applyLoadedSave(saved),file);
 const restored=await page.evaluate(drivingSavedEnemyView);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(saved=>{lobbySetMultiplayerControls('local','DRIVING-ASSAULT-SOLO','Aldric');lobbyClose();applyLoadedSave(saved)},file);
 const fresh=await page.evaluate(drivingSavedEnemyView);
 await info.attach('driving-assault-solo-push-save-phases',{contentType:'application/json',body:JSON.stringify({
  secondHero,before,serialized,restored,fresh,
 })});
 const id=before.enemy[0].uid,expected={id:'E001',uid:id,hp:5};
 for(const state of [before,serialized,restored,fresh]){
  expect(state.enemy).toMatchObject([expected]);
  expect(state.stage).toMatchObject({stage:'finished',enemyId:id});
 }
 for(const state of [before,serialized])expect(state.enemy).toEqual([{...expected,key:'2,0',activation:null}]);
 for(const loaded of [restored,fresh]){
  if(secondHero){
   expect(loaded).toMatchObject({phase:'Hero Phase',round:2,lyraPassed:false,enemy:[{key:'2,0',activation:null}]});
   expect(loaded.lyraActions).toBeGreaterThan(0);
  }else{
   expect(loaded.phase).toMatch(/^(Enemy|World) Phase$/);
   expect(loaded.enemy[0]).toMatchObject({key:'1,0',activation:expect.stringContaining(':Enemy:'+id+':')});
   expect(loaded.log.filter(line=>line==='Goblin Raider moves to Forest Path.')).toHaveLength(1);
  }
 }
});

function moveCardFixture({online,hero,cardId}){
 const peer=hero==='Aldric'?'Lyra':'Aldric';
 init('Q003',online?[hero,peer]:[hero]);
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero=hero;g.turnHero=hero;
 g.actions=3;g.lyra.actions=3;g.lyra.stealth=false;g.lyra.conditions=[];
 const deck=hero==='Aldric'?buildAldricDeck():buildLyraDeck(),prefix=hero==='Aldric'?'hero':'lyra';
 g[prefix+'Hand']=deck.filter(card=>card.id===cardId).sort((a,b)=>a.uid.localeCompare(b.uid));
 if(g[prefix+'Hand'].length!==2)throw Error('Expected two physical copies of '+cardId);
 g[prefix+'Deck']=deck.filter(card=>card.id!==cardId).slice(0,2);g[prefix+'Discard']=[];
 const origin=g.tiles['0,0'];Object.assign(origin,{name:'Stonebrook',edges:{N:1,E:1,S:1},enc:false,visited:true,enemies:[]});
 g.tiles={'0,0':origin,
  '1,0':{...structuredClone(origin),id:'L001',name:'Forest Path',edges:{W:1},revealed:true},
  '0,1':{...structuredClone(origin),id:'L004',name:'Unrevealed Location',edges:{N:1},revealed:false},
  '0,-1':{...structuredClone(origin),id:'L007',name:'Disconnected Location',edges:{},revealed:true}};
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:hero,seq:4,activationSeq:1,
  started:{[hero]:true,[peer]:false},startSeqByHero:{[hero]:1,[peer]:0},passed:{[hero]:false,[peer]:false},actions:{[hero]:3,[peer]:3}};
 else lobbySetMultiplayerControls('local','PAID-MOVE-CARD',hero);
 lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function moveCardView({hero,cardId}){
 const R=ascHealingSummonsRules33627,S=ascStatusRules33627,prefix=hero==='Aldric'?'hero':'lyra';
 const pending=R.passiveChoices(g,hero).find(choice=>choice.type==='moveCardBenefit');
 return {position:S.position(g,hero).x,actions:R.body(g,hero).actions,round:g.round,
  hand:g[prefix+'Hand'].filter(card=>card.id===cardId).map(card=>card.uid),
  otherHeld:g[prefix+'Hand'].filter(card=>card.id!==cardId).map(card=>card.uid),
  discard:g[prefix+'Discard'].filter(card=>card.id===cardId).map(card=>card.uid),
  top:g[prefix+'Deck'][0]?.uid||null,choice:pending?{id:pending.id,card:pending.card.uid}:null,
  armor:S.tacticalAdvanceArmor1061(g,'Aldric'),totalArmor:aldricArmor(),stealth:S.has(g.lyra,'Stealth'),
  targetable:S.canEnemyTarget(g,hero),turn:ascRoomTurn33618.state()?.turnHero||null};
}
for(const [hero,cardId,name] of [['Aldric','H001-015','Tactical Advance'],['Lyra','H002-015','Shadowstep']])
for(const online of [false,true])test(`Native move card ${name} ${online?'room':'solo'} settles two exact choices across reload`,async({browser},info)=>{
 test.setTimeout(60000);
 const room='MOVE-'+randomUUID().slice(0,8).toUpperCase(),contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const params={online,hero,cardId},observer=hero==='Aldric'?'Lyra':'Aldric',prompts=[];
 let destination=null,benefit=null;
 const onDialog=dialog=>{
  const prompt=dialog.message();prompts.push(prompt);
  const answer=prompt.startsWith(`${name}: choose a connected`)?destination:prompt.startsWith(`${name} — choose one`)?benefit:null;
  return answer===null?dialog.dismiss():dialog.accept(answer);
 };
 const read=(actor=page)=>actor.evaluate(moveCardView,params);
 const check=(expected,actor=page)=>expect.poll(()=>read(actor)).toMatchObject(expected);
 const play=()=>page.locator(hero==='Aldric'?'#hand':'#lyraHand').getByRole('button',{name:new RegExp('^'+name)}).first().click();
 const resolve=page.getByRole('button',{name:'Resolve '+name,exact:true});
 try{
  if(peer)await open(peer);
  await open(page,onDialog);
  await page.waitForFunction(()=>window.ascHealingSummons33627&&window.ascRoomTurn33618);
  const seed=await page.evaluate(moveCardFixture,params);
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,hero);await connect(peer,room,observer);
  }
  const start=await read(),[first,second]=start.hand;
  expect(start).toMatchObject({position:0,actions:3,choice:null,armor:0,stealth:false,otherHeld:[],discard:[]});
  await play();
  expect(await read()).toEqual(start);
  expect(prompts.at(-1)).toContain('Forest Path');
  expect(prompts.at(-1)).not.toMatch(/Unrevealed Location|Disconnected Location/);
  destination='1';await play();
  await check({position:1,actions:2,hand:[second],choice:{card:first},armor:0,stealth:false,discard:[]});
  const staged=await read();
  await expect(resolve).toBeVisible();
  if(peer){
   await check({position:1,actions:2,choice:staged.choice},peer);
   await expect(peer.getByRole('button',{name:'Resolve '+name,exact:true})).toHaveCount(0);
   await page.reload({waitUntil:'domcontentloaded'});await connect(page,room,hero);
   await expect.poll(()=>read()).toEqual({...staged,turn:null});
   await expect(resolve).toBeDisabled();
   await page.locator('#startTurn33618').click();
  }else await page.evaluate(()=>applyLoadedSave(buildSaveFile('Prepared movement card choice')));
  await expect.poll(()=>read()).toEqual(staged);
  benefit='1';await resolve.click();
  const gained={position:1,actions:2,hand:[second],otherHeld:[],choice:null,discard:[first],
   armor:hero==='Aldric'?1:0,totalArmor:start.totalArmor+(hero==='Aldric'?1:0),stealth:hero==='Lyra'};
  await check(gained);
  if(hero==='Lyra')await check({targetable:false});
  benefit='2';await play();
  const completed={...gained,position:0,actions:1,hand:[],discard:[first,second],otherHeld:[start.top]};
  await check(completed);
  if(peer)await check(completed,peer);
  const result=await read();
  if(hero==='Aldric'){
   if(peer){await closeTurn(page);await claim(peer,'Lyra',2);await check({armor:1});await closeTurn(peer);await claim(page,'Aldric',3)}
   else await page.locator('#pass32521').click();
   await check({round:3,armor:0});
  }
  await info.attach('paid-move-card-receipt',{body:JSON.stringify({start,staged,result,prompts,afterTurn:await read()}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function shieldEscortFixture(online){
 const heroes=online?['Aldric','Lyra']:['Aldric','Lyra','Rowan'];
 init('Q003',heroes);
 Object.assign(g,{adventureStarted32723:true,phase:'Hero Phase',round:2,activeHero:'Aldric',turnHero:'Aldric',actions:3});
 const deck=buildAldricDeck(),held=deck.find(card=>card.id==='H001-016');
 g.heroHand=[held];g.heroDeck=deck.filter(card=>card!==held);g.heroDiscard=[];
 Object.assign(g.hero,{x:0,y:0});Object.assign(g.lyra,{x:0,y:0,actions:3});
 if(!online)Object.assign(ascStatusRules33627.body(g,'Rowan'),{x:0,y:0,actions:3});
 const origin=g.tiles['0,0'];Object.assign(origin,{name:'Stonebrook',edges:{E:1,S:1},enc:false,visited:true,enemies:[]});
 g.tiles={'0,0':origin,
  '1,0':{...structuredClone(origin),id:'L001',name:'Forest Path',edges:{W:1},revealed:true},
  '0,1':{...structuredClone(origin),id:'L004',name:'Unrevealed Location',edges:{N:1},revealed:false}};
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
  started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},actions:{Aldric:3,Lyra:3}};
 else lobbySetMultiplayerControls('local','SHIELD-ESCORT','Aldric');
 lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function shieldEscortView(){
 const S=ascStatusRules33627,W=ascEnemyWorld1074;
 return {round:g.round,actions:g.actions,hand:g.heroHand.filter(card=>card.id==='H001-016').map(card=>card.uid),
  discard:g.heroDiscard.filter(card=>card.id==='H001-016').map(card=>card.uid),
  positions:Object.fromEntries(g.partyHeroes.map(hero=>[hero,W.key(S.position(g,hero))])),
  bonus:Object.fromEntries(g.partyHeroes.map(hero=>[hero,S.shieldEscortArmor1061(g,hero)])),
  totalArmor:Object.fromEntries(g.partyHeroes.map(hero=>[hero,heroArmorValue(hero)]))};
}
for(const online of [false,true])test(`H001-016 Shield Escort names an ally and destination in ${online?'two clients':'solo'}`,async({browser},info)=>{
 test.setTimeout(60000);
 const room='ESCORT-'+randomUUID().slice(0,8).toUpperCase(),context=await browser.newContext(),page=await context.newPage();
 const peerContext=online?await browser.newContext():null,peer=peerContext?await peerContext.newPage():null;
 const prompts=[],target=online?'Lyra':'Rowan',targetName=online?'Lyra Nightshade':'Rowan Greenward';
 const play=()=>page.locator('#hand').getByRole('button',{name:/^Shield Escort/}).click();
 const ally=page.getByRole('dialog',{name:'Shield Escort: choose an allied Hero',exact:true});
 const destination=page.getByRole('dialog',{name:'Shield Escort: choose a connected Location',exact:true});
 const read=(actor=page)=>actor.evaluate(shieldEscortView);
 const check=(expected,actor=page)=>expect.poll(()=>read(actor)).toMatchObject(expected);
 try{
  await open(page,dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
  await page.waitForFunction(()=>window.ascHealingSummons33627&&window.ascRoomTurn33618);
  const seed=await page.evaluate(shieldEscortFixture,online);
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await open(peer);await connect(page,room,'Aldric');await connect(peer,room,'Lyra');
  }
  const before=await read(),[uid]=before.hand;
  expect(before).toMatchObject({round:2,actions:3,positions:{Aldric:'0,0',[target]:'0,0'},bonus:{Aldric:0,[target]:0}});
  await play();await ally.getByRole('button',{name:targetName,exact:true}).click();
  await expect(destination.getByRole('button',{name:'Unrevealed Location'})).toHaveCount(0);
  await destination.getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await read()).toEqual(before);
  await play();await ally.getByRole('button',{name:targetName,exact:true}).click();
  await destination.getByRole('button',{name:'Forest Path',exact:true}).click();
  const moved={...before,actions:2,hand:[],discard:[uid],positions:{...before.positions,Aldric:'1,0',[target]:'1,0'},
   bonus:{...before.bonus,[target]:1},totalArmor:{...before.totalArmor,[target]:before.totalArmor[target]+1}};
  await check(moved);
  if(peer){
   await check(moved,peer);
   await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');await check(moved,peer);
   await closeTurn(page);await claim(peer,'Lyra',2);await check({bonus:moved.bonus},peer);
   await closeTurn(peer);await claim(page,'Aldric',3);
   await check({round:3,positions:moved.positions,bonus:before.bonus,totalArmor:before.totalArmor});
  }else{
   await page.evaluate(()=>applyLoadedSave(buildSaveFile('Shield Escort')));await check(moved);
  }
  expect(prompts).toEqual([]);
  await info.attach('shield-escort-named-receipt',{body:JSON.stringify({before,moved,after:await read(),prompts}),contentType:'application/json'});
 }finally{await Promise.allSettled([context.close(),peerContext?.close()]);}
});

function rallyFixture(online){
 init('Q003',['Aldric','Lyra']);
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero='Aldric';g.turnHero='Aldric';
 g.actions=3;g.lyra.actions=3;g.lyra.conditions=['Stunned'];g.lyra.inspired=false;g.conditions=[];g.inspired=false;
 ascStatusRules33627.recordApplication(g.lyra,'Stunned',{source:'Rally fixture',round:2});
 g.hero.x=0;g.hero.y=0;g.lyra.x=0;g.lyra.y=0;
 const deck=buildAldricDeck();
 g.heroHand=deck.filter(card=>card.id==='H001-012').sort((a,b)=>a.uid.localeCompare(b.uid));
 if(g.heroHand.length!==2)throw Error('Expected Rally’s two physical copies.');
 g.heroDeck=deck.filter(card=>card.id!=='H001-012');g.heroDiscard=[];
 for(const tile of Object.values(g.tiles))tile.enemies=[];
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
  started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},actions:{Aldric:3,Lyra:3}};
 else lobbySetMultiplayerControls('local','NATIVE-RALLY','Aldric');
 lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function rallyState(){
 const S=ascStatusRules33627;
 return {round:g.round,actions:g.actions,stunned:S.has(g.lyra,'Stunned'),stunReceipt:!!g.lyra.statusDurations33628?.Stunned,
  lyraInspired:S.has(g.lyra,'Inspired'),aldricInspired:S.has(g,'Inspired'),
  aldricAttackBonus:heroAttackDisplay('Aldric')-aldricBaseAttackValue(),
  hand:g.heroHand.filter(c=>c.id==='H001-012').map(c=>c.uid),discard:g.heroDiscard.filter(c=>c.id==='H001-012').map(c=>c.uid)};
}
for(const online of [false,true])test(`Native Rally ${online?'room':'solo'} pays for two then one chosen Hero and expires its own Inspired on Aldric’s next turn`,async({browser},info)=>{
 test.setTimeout(60000);
 const room='NATIVE-RALLY-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const prompts=[];let selection=[];
 try{
  if(peer)await open(peer);
  await open(page,dialog=>{
   const message=dialog.message();prompts.push(message);
   const answer=message.startsWith('Rally:')?selection.shift():null;
   return answer==null?dialog.dismiss():dialog.accept(answer);
  });
  await page.waitForFunction(()=>window.ascHealingSummons33627);
  const seed=await page.evaluate(rallyFixture,online);
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,'Aldric');await connect(peer,room,'Lyra');
  }
  const play=()=>page.locator('#hand').getByRole('button',{name:/^Rally/}).first().click();
  const read=(actor=page)=>actor.evaluate(rallyState),check=(expected,actor=page)=>expect.poll(()=>read(actor)).toMatchObject(expected);
  const before=await read(),[first,second]=before.hand;
  expect(before).toMatchObject({actions:3,stunned:true,stunReceipt:true,lyraInspired:false,aldricInspired:false,discard:[]});
  await play();expect(await read()).toEqual(before);
  selection=['2','1'];await play();
  const cleansed={...before,actions:2,stunned:false,stunReceipt:false,aldricInspired:true,aldricAttackBonus:1,hand:[second],discard:[first]};
  await check(cleansed);
  if(peer){await check(cleansed,peer);await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');await check(cleansed,peer)}
  else {await page.evaluate(()=>applyLoadedSave(buildSaveFile('Rally cleansed')));await check(cleansed)}
  selection=['2'];await play();
  const applied={...cleansed,actions:1,lyraInspired:true,hand:[],discard:[first,second]};
  await check(applied);
  if(peer){
   await check(applied,peer);await closeTurn(page);await claim(peer,'Lyra',2);
   await check({lyraInspired:true,aldricInspired:true},peer);
   await closeTurn(peer);await claim(peer,'Lyra',3);
   await check({round:3,lyraInspired:true,aldricInspired:true,aldricAttackBonus:1},peer);
   await closeTurn(peer);await claim(page,'Aldric',3);
  }else await page.evaluate(()=>endTurn());
  await check({round:3,stunned:false,lyraInspired:false,aldricInspired:false,aldricAttackBonus:0});
  await info.attach('rally-receipt',{body:JSON.stringify({before,cleansed,applied,afterTurn:await read(),prompts}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function lyraBasicCardFixture({online,id}){
 init('Q003',online?['Lyra','Aldric']:['Lyra']);
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero='Lyra';g.turnHero='Lyra';
 // Both Expose targets survive. Give Lyra enough Health to play two real enemy phases regardless of dice.
 const heroHp=id==='H002-003'?60:8;
 Object.assign(g.lyra,{hp:heroHp,maxHp:heroHp,x:0,y:0,actions:3,opportunistUsedThisTurn:false,stealth:false,conditions:[]});
 g.actions=3;g.hero={x:0,y:0};
 g.equipped.Lyra={Weapon:'EQ037',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 const deck=buildLyraDeck();g.lyraHand=deck.filter(card=>card.id===id).sort((a,b)=>a.uid.localeCompare(b.uid));
 if(g.lyraHand.length!==2)throw Error('Expected the two physical Lyra cards.');
 g.lyraDeck=deck.filter(card=>card.id!==id);g.lyraDiscard=[];
 const origin=g.tiles['0,0'];Object.assign(origin,{edges:{E:1},enc:false,visited:true});
 const hp=id==='H002-001'?1:5;
 const enemies=['Protected control','High Armor target','Unselected remote'].map((name,index)=>{
  const enemy=encounterEnemy320('E001');
  Object.assign(enemy,{name,hp,max:hp,armor:99,conditions:index===0?['Protected']:[],activatedRound:2});
  // Earlier Stuns let the room cross a genuine phase without unrelated enemy Attack choices.
  if(online&&id==='H002-003'){
   enemy.conditions.push('Stunned');
   ascStatusRules33627.recordTemporaryApplication(enemy,'Stunned',{source:'Fixture prior turn',duration:'Until the end of its next activation.',round:g.round});
  }
  return enemy;
 });
 origin.enemies=enemies.slice(0,2);
 g.tiles={'0,0':origin,'1,0':{...structuredClone(origin),id:'L001',name:'Forest Path',edges:{W:1},enemies:enemies.slice(2)}};
 if(online)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Lyra',seq:4,activationSeq:1,
  started:{Lyra:true,Aldric:false},startSeqByHero:{Lyra:1,Aldric:0},passed:{Lyra:false,Aldric:false},actions:{Lyra:3,Aldric:3}};
 else lobbySetMultiplayerControls('local','LYRA-CARD-SOLO','Lyra');
 lobbyClose();render();const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function lyraBasicCardState(id){
 const S=ascStatusRules33627,targets=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]);
 return {round:g.round,phase:g.phase,hp:g.lyra.hp,turn:ascRoomTurn33618.state()?.turnHero??null,
  actions:g.lyra.actions,hand:g.lyraHand.filter(c=>c.id===id).map(c=>c.uid),
  otherHeld:g.lyraHand.filter(c=>c.id!==id).map(c=>c.uid),discard:g.lyraDiscard.filter(c=>c.id===id).map(c=>c.uid),
  top:g.lyraDeck[0]?.uid||null,targets:Object.fromEntries(targets.map(enemy=>[enemy.name,{hp:enemy.hp,protected:S.has(enemy,'Protected'),exposed:S.has(enemy,'Exposed')}]))};
}
for(const [id,name,online,autoEnd] of [
 ['H002-001','Quick Strike',false,false],['H002-001','Quick Strike',true,false],
 ['H002-003','Expose Weakness',false,false],['H002-003','Expose Weakness',true,false],
 ['H002-003','Expose Weakness',true,true],
])test(`Native Lyra Basic ${name} ${online?'room':'solo'} distinguishes the Armor minimum from genuine prevention${autoEnd?' and expires after the final Action':''}`,async({browser},info)=>{
 test.setTimeout(60000);
 const room='LYRA-BASIC-'+randomUUID().slice(0,8).toUpperCase();
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [page,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const prompts=[],phaseEvents=[];let selection=null;
 for(const [actor,hero] of [[page,'Lyra'],[peer,'Aldric']])if(actor){
  actor.on('pageerror',error=>phaseEvents.push({hero,error:error.message}));
  actor.on('websocket',socket=>{
   for(const event of ['framereceived','framesent'])socket.on(event,({payload})=>{
    let packet;try{packet=JSON.parse(payload)}catch{return}
    if(!/^(?:ROUND_RESOLVE|TURN_COMMAND_REJECTED|PHASE_STATE)/.test(packet.type))return;
    phaseEvents.push({hero,event,type:packet.type,reason:packet.data?.reason,error:packet.data?.error,
     round:packet.data?.round??packet.data?.state?.game?.round,phase:packet.data?.phase??packet.data?.state?.game?.phase});
   });
  });
 }
 try{
  if(peer)await open(peer);
  await open(page,dialog=>{
   const message=dialog.message();prompts.push(message);
   if(autoEnd&&message.startsWith('Choose target:')){
    const target=message.match(/^(\d+)\. Protected control /m);
    if(target)return dialog.accept(target[1]);
   }
   return selection!==null&&message.startsWith(name+':')?dialog.accept(selection):dialog.dismiss();
  });
  const seed=await page.evaluate(lyraBasicCardFixture,{online,id});
  if(peer){
   fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({state:seed}));
   await connect(page,room,'Lyra');await connect(peer,room,'Aldric');
  }
  const play=()=>page.locator('#lyraHand').getByRole('button',{name:new RegExp('^'+name)}).first().click();
  const read=(actor=page)=>actor.evaluate(lyraBasicCardState,id),check=(expected,actor=page)=>expect.poll(()=>read(actor)).toMatchObject(expected);
  const before=await read(),[first,second]=before.hand;
  expect(before).toMatchObject({actions:3,otherHeld:[],discard:[]});
  await play();expect(await read()).toEqual(before);
  expect(prompts.at(-1)).toContain('High Armor target');expect(prompts.at(-1)).not.toContain('Unselected remote');
  selection='1';await play();
  const denied={...before,actions:2,hand:[second],discard:[first],targets:{...before.targets,
   'Protected control':{...before.targets['Protected control'],protected:false}}};
  await check(denied);if(peer)await check(denied,peer);
  selection='2';await play();
  const lasting={...denied.targets};
  if(id==='H002-001')delete lasting['High Armor target'];
  else lasting['High Armor target']={...lasting['High Armor target'],hp:4,exposed:true};
  const outcome={actions:1,hand:[],discard:[first,second],otherHeld:id==='H002-001'?[before.top]:[],targets:lasting};
  await check(outcome);if(peer)await check(outcome,peer);
  expect((await read()).targets).toEqual(lasting);
  if(peer){await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');await check(outcome,peer)}
  else{await page.evaluate(()=>applyLoadedSave(buildSaveFile('Lyra Basic Attack')));await check(outcome)}
  if(id==='H002-003'){
   if(peer){
    await closeTurn(page);await check({targets:{'High Armor target':{exposed:true}}},peer);
    await claim(peer,'Aldric',2);await closeTurn(peer);
    await check({round:3,phase:'Hero Phase',targets:{'High Armor target':{exposed:true}}});
    expect((await read()).hp).toBeGreaterThan(0);
    await claim(page,'Lyra',3);
    if(autoEnd){
     await check({actions:3,turn:'Lyra'},peer);
     for(let actions=2;actions>=0;actions--){
      await page.locator('#attack').click();
      await check({actions,turn:actions?'Lyra':null,targets:{
       'Protected control':{hp:2+actions},'High Armor target':{hp:4,exposed:actions>0},
      }},peer);
     }
    }else await closeTurn(page);
    await check({round:3,turn:null,targets:{'High Armor target':{exposed:false}}},peer);
    await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Aldric');
    await check({round:3,targets:{'High Armor target':{exposed:false}}},peer);
   }else{
    await page.evaluate(()=>endTurn());await check({round:3,phase:'Hero Phase',targets:{'High Armor target':{exposed:true}}});
    expect((await read()).hp).toBeGreaterThan(0);
    await page.evaluate(()=>endTurn());await check({round:4,phase:'Hero Phase',targets:{'High Armor target':{exposed:false}}});
    await page.evaluate(()=>applyLoadedSave(buildSaveFile('Expose Weakness expired')));
    await check({round:4,targets:{'High Armor target':{exposed:false}}});
   }
  }
  await info.attach('lyra-basic-receipt',{body:JSON.stringify({before,denied,outcome,final:await read(),prompts}),contentType:'application/json'});
 }catch(error){
  const states=await Promise.allSettled([page,peer].filter(Boolean).map(actor=>actor.evaluate(()=>({
   phase:g.phase,round:g.round,lyraHp:g.lyra.hp,turn:ascRoomTurn33618.state(),recent:g.adventureLog?.slice(0,8),
  }))));
  await info.attach('lyra-basic-phase-failure',{body:JSON.stringify({states,phaseEvents,prompts}),contentType:'application/json'});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
