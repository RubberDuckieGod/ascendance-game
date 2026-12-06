'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const gameTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-warden-hazards-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-7000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(output);
   try{return (await fetch(url+'health')).ok}catch(_){return false}
  }).toBe(true);
  await use({url,dir});
 }finally{
  if(child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
  fs.rmSync(dir,{force:true,recursive:true});
 }
}});

async function open(page,server){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEncounterEffectsRuntime1070?.ready());
}
function setup({id,severity,online=false,rope=false,followUp=false}){
 init(id==='EN007'?'Q001':'Q002',['Aldric','Lyra']);
 lobbyClose();
 const source=id==='EN007'?'L047':'L004';
 const origin=structuredClone(LOCS.find(row=>row.id===source));
 const other=structuredClone(LOCS.find(row=>row.id==='L001'));
 if(!origin||!other)throw Error('Missing the authored River or Road Location.');
 Object.assign(origin,{enemies:[],visited:true,revealed:true,revealResolved:true,enc:false});
 Object.assign(other,{enemies:[],visited:true,revealed:true,revealResolved:true,enc:false});
 const settlement=g.tiles['0,0'];
 g.tiles={'0,0':origin,'0,-1':other,'0,-2':settlement};
 g.pool=g.pool.filter(tile=>!['L001',source].includes(tile.id));
 g.hero={x:0,y:0};
 Object.assign(g.lyra,{x:0,y:followUp?0:-1,hp:8,actions:0,conditions:[]});
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:'Aldric',actions:3,hp:10,conditions:[],gold:30,adventureStarted32723:true});
 g.campaign.instanceId32537='wardens-hide-encounter-'+id;
 const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ085');
 if(index<0)throw Error('Missing the physical Warden’s Hide.');
 deck.splice(index,1);
 if(g.equipped.Aldric.Armor)addInventoryItem('Aldric',g.equipped.Aldric.Armor,'equipment',1);
 g.equipped.Aldric.Armor='EQ085';
 if(id==='EN007'||followUp){
  const weapon=followUp?'EQ008':'EQ005',stock=g.equipmentDecks[followUp?'Legendary':'Rare'];
  const weaponIndex=stock.indexOf(weapon);
  if(weaponIndex<0)throw Error('Missing the physical fixture Weapon.');
  stock.splice(weaponIndex,1);
  if(g.equipped.Aldric.Weapon)addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
  g.equipped.Aldric.Weapon=weapon;
 }
 if(followUp){
  // This encounter exercises the round boundary without an unrelated randomly dealt Reaction.
  g.heroDeck.unshift(...g.heroHand.splice(0));
  g.lyraDeck.unshift(...g.lyraHand.splice(0));
 }
 const card=ENCS.find(row=>row.id===id);
 if(!card)throw Error('Missing authored '+id+'.');
 g.encDeck=[{...structuredClone(card),fixedSeverity:severity}];
 if(followUp)g.encDeck.push(structuredClone(ENCS.find(row=>row.id==='EN020')));
 g.encDiscard=[];
 g.lootDeck=['LT012'];g.lootDiscard=[];
 if(rope)addInventoryItem('Lyra','LT025','loot',1);
 if(!online)lobbySetMultiplayerControls('local','LOCAL-WARDEN-HAZARD','Aldric');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function room(browser,server,fixture,use){
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='WARDEN'+fixture.id+Date.now(),file=path.join(server.dir,code+'.json');
 const packets=[],replies=[];
 owner.on('websocket',socket=>{
  socket.on('framesent',({payload})=>{const m=JSON.parse(String(payload));if(m.type==='EXPLORATION_COMMAND')packets.push(m.data)});
  socket.on('framereceived',({payload})=>{const m=JSON.parse(String(payload));if(m.type.startsWith('EXPLORATION_COMMAND_'))replies.push(m)});
 });
 try{
  await Promise.all([open(owner,server),open(peer,server)]);
  const state=await owner.evaluate(setup,{...fixture,online:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await claim(owner,'Aldric');
  await expect.poll(()=>peer.evaluate(()=>g.actions)).toBe(3);
  await use(owner,peer,{code,file,packets,replies});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
}
async function claim(page,name){
 await expect.poll(async()=>{
  await page.evaluate(()=>{if(!ascRoomTurn33618.state()?.turnHero)ascRoomTurn33618.claim()});
  return page.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
 },{timeout:15000}).toBe(name);
}
async function draw(page,name,severity){
 await page.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
 await expect(page.locator('#encName')).toHaveText(name,{timeout:12000});
 await expect(page.locator('#severity')).toContainText(`${severity} (Fixed`);
}
function choose(dialog,pattern){
 const options=dialog.message().split('\n').map(line=>line.match(/^(\d+)\. (.*)$/)).filter(Boolean);
 const choice=options.find(option=>pattern.test(option[2]));
 return choice?dialog.accept(choice[1]):dialog.dismiss();
}
const lyraChoice=page=>page.evaluate(()=>ascHazardEncounterPending1070().find(p=>p.hero==='Aldric')?.hazardChoices1070?.Lyra);

function prepareMagmaVent({online,severity}){
 init('Q029',['Aldric','Lyra']);
 const crystal=g.pool.find(tile=>tile.id==='L106'),shrine=g.pool.find(tile=>tile.id==='L107');
 if(!crystal||!shrine||g.tiles['0,0'].id!=='L104')throw Error('Expected Q029’s authored Crystal Fault and Forge-Shrine.');
 const vent=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN056');
 if(!vent||vent.a!=='Active Hero suffers 1 damage'||vent.b!=='Each Hero here suffers 1 damage'||
    !vent.d.startsWith('Each Hero here suffers 2 damage'))throw Error('Expected the printed Magma Vent damage bands.');
 const stock=g.lootDeck.indexOf('LT157');
 if(stock<0)throw Error('Expected the printed Phoenix Heart in the fixture supply.');
 g.lootDeck.splice(stock,1);
 addInventoryItem('Lyra','LT157','loot',1);
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0']={...crystal,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.tiles['2,0']={...shrine,revealed:true,revealResolved:true,visited:false,enemies:[]};
 g.pool=g.pool.filter(tile=>!['L106','L107'].includes(tile.id));
 g.hero={x:1,y:0};
 const group=severity>1;
 Object.assign(g.lyra,{x:group?2:1,y:0,hp:group?(severity===7?2:1):8,actions:0,conditions:[]});
 Object.assign(g,{round:1,phase:'Hero Phase',activeHero:'Aldric',actions:3,hp:1,conditions:['Weakened'],
  encDeck:[{...vent,fixedSeverity:severity}],encDiscard:[],forceNextEncounterSeverity320:severity,adventureStarted32723:true});
 g.campaign.instanceId32537='magma-vent-phoenix-heart-native';
 if(!online)lobbySetMultiplayerControls('local','PHOENIX-MAGMA-VENT','Aldric');
 lobbyClose();
 render();
 const saved=serializableGameState();saved.adventureStarted32723=true;return saved;
}

function phoenixHeartState(game=g){
 return {hp:game.hp,max:window.ascStatusRules33627.maxHp(game,'Aldric'),actions:game.actions,
  weakened:window.ascStatusRules33627.has(game,'Weakened'),spent:game.campaign.phoenixHeartSpent33612===true,
  held:(game.inventory.Lyra||[]).filter(row=>row.id==='LT157').reduce((sum,row)=>sum+Number(row.qty),0),
  lyraHp:window.ascStatusRules33627.body(game,'Lyra')?.hp,
  elementals:game.tiles['2,0'].enemies.filter(row=>row.workbookId==='E061').length,
  receipt:game.campaign.magmaVentPhoenixHeart1061||null,discard:game.encDiscard.filter(row=>row.id==='EN056').length};
}

async function enterMagmaVent(page,severity){
 await page.locator('.tile[data-key="2,0"] .tname').click();
 await expect(page.locator('#encName')).toHaveText('Magma Vent');
 await expect(page.locator('#severity')).toContainText(`${severity} (Fixed`);
}

for(const severity of [1,3])gameTest(`LT157 solo Magma Vent offers the carried Phoenix Heart before Defeat and saves the full recovery at severity ${severity}`,async({page,server})=>{
 await open(page,server);
 const prompts=[];
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt'||!dialog.message().includes('Phoenix Heart'))return dialog.dismiss();
  prompts.push(dialog.message());return choose(dialog,severity===1?/^Use Phoenix Heart$/:/^Use Phoenix Heart for Aldric$/);
 });
 await page.evaluate(prepareMagmaVent,{online:false,severity});
 await enterMagmaVent(page,severity);
 const before=await page.evaluate(phoenixHeartState);
 expect(before).toMatchObject({hp:1,actions:2,held:1,spent:false,weakened:true,discard:0});
 await page.locator('#resolveEnc').click();
 const expected={...before,hp:before.max,lyraHp:severity===1?before.lyraHp:0,spent:true,discard:1,
  receipt:expect.objectContaining({owner:'Lyra',target:'Aldric',cardId:'LT157',quest:'Q029',health:before.max})};
 await expect.poll(()=>page.evaluate(phoenixHeartState)).toMatchObject(expected);
 expect(prompts).toHaveLength(1);
 expect(prompts[0]).toContain(severity===1?'Lyra may prevent Aldric':'Lyra may prevent one Hero');
 if(severity>1)expect(prompts[0]).toContain('Use Phoenix Heart for Lyra');
 const saved=await page.evaluate(()=>buildSaveFile('Magma Vent Phoenix Heart'));
 await open(page,server);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
 await expect.poll(()=>page.evaluate(phoenixHeartState)).toMatchObject(expected);
});

for(const severity of [1,7])gameTest(`LT157 room Magma Vent offers the real holder’s choice and preserves it through rejoin before damage at severity ${severity}`,async({browser,server})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [target,holder]=await Promise.all(contexts.map(context=>context.newPage()));
 const code='PHOENIXVENT'+Date.now(),file=path.join(server.dir,code+'.json');
 try{
  for(const page of [target,holder])page.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([open(target,server),open(holder,server)]);
  const position=await target.evaluate(prepareMagmaVent,{online:true,severity});
  fs.writeFileSync(file,JSON.stringify({room:code,state:position}));
  await join(target,code,'Aldric');await join(holder,code,'Lyra');await claim(target,'Aldric');
  await enterMagmaVent(target,severity);
  const choice=severity===1?'use-phoenix-heart':'use-phoenix-heart:Aldric';
  const button=page=>page.getByRole('button',{name:severity===1?'Use Phoenix Heart':'Use Phoenix Heart for Aldric',exact:true});
  await expect(button(target)).toHaveCount(0);
  await expect(button(holder)).toBeEnabled();
  if(severity>1)await expect(holder.getByRole('button',{name:'Use Phoenix Heart for Lyra',exact:true})).toBeEnabled();
  const before=await target.evaluate(phoenixHeartState);
  expect(before).toMatchObject({hp:1,actions:2,held:1,spent:false,weakened:true,discard:0});
  await button(holder).click();
  await expect.poll(()=>lyraChoice(target)).toBe(choice);
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070.Lyra).toBe(choice);
  await open(holder,server);await join(holder,code,'Lyra');
  await expect(button(holder)).toBeDisabled();
  await expect.poll(()=>holder.evaluate(phoenixHeartState)).toEqual(before);
  await target.locator('#resolveEnc').click();
  const expected={...before,hp:before.max,lyraHp:severity===1?before.lyraHp:0,elementals:Number(severity===7),spent:true,discard:1,
   receipt:expect.objectContaining({owner:'Lyra',target:'Aldric',cardId:'LT157',quest:'Q029',health:before.max})};
  for(const page of [target,holder])await expect.poll(()=>page.evaluate(phoenixHeartState)).toMatchObject(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.campaign.magmaVentPhoenixHeart1061).toEqual(expected.receipt);
  expect(saved.hp).toBe(before.max);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function snapshot(game=g){
 return {hp:game.hp,lyraHp:game.lyra.hp,actions:game.actions,lyraActions:game.lyra.actions,gold:game.gold,
  heroTile:`${game.hero.x},${game.hero.y}`,lyraTile:`${game.lyra.x},${game.lyra.y}`,
  warden:game.equipmentLoot33612?.eq085Enc||null,lyraWarden:game.lyra.equipmentLoot33612?.eq085Enc||null,
  penalty:game.encounterNextActionPenalty1070||0,lyraPenalty:game.lyra.encounterNextActionPenalty1070||0,
  rope:(game.inventory.Lyra||[]).filter(row=>row.id==='LT025').reduce((total,row)=>total+Number(row.qty),0),
  ropeDiscard:game.lootDiscard.filter(item=>(item?.id||item)==='LT025').length,
  discard:game.encDiscard.map(card=>card.id),active:game.activeEncounter320?.id||null};
}

gameTest('EN010 solo Broken Bridge honors each Hero choice and keeps a canceled resolution pending',async({page,server})=>{
 await open(page,server);await page.evaluate(setup,{id:'EN010',severity:3});
 let cancel=true,seen=[];
 page.on('dialog',async dialog=>{
  const askingLyra=/Lyra/i.test(dialog.message());
  seen.push(askingLyra?'Lyra':'Aldric');
  if(askingLyra&&cancel){await dialog.dismiss();return}
  await choose(dialog,askingLyra?/spend.*action|lose.*action/i:/damage/i);
 });
 await draw(page,'Broken Bridge',3);
 const before=await page.evaluate(snapshot);
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>seen).toEqual(['Aldric','Lyra']);
 await expect.poll(()=>page.evaluate(snapshot)).toEqual(before);
 await expect(page.locator('#encPanel')).toBeVisible();
 cancel=false;seen=[];
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(snapshot)).toEqual({...before,discard:['EN010'],lyraPenalty:1,
  warden:expect.stringMatching(/^ENC1070-/)});
 expect(seen).toEqual(['Aldric','Lyra']);
 await expect(page.locator('#encPanel')).toBeHidden();
});

gameTest('EN010 room Broken Bridge commits the ally’s own choice without spending either Hero’s current Action',async({browser,server})=>{
 test.setTimeout(80000);
 await room(browser,server,{id:'EN010',severity:3},async(owner,peer,{file})=>{
  owner.on('dialog',dialog=>choose(dialog,/damage/i));
  await draw(owner,'Broken Bridge',3);
  const before=await peer.evaluate(snapshot);
  const response=peer.locator('.hazard-owner-choice1070').getByRole('button',{name:/spend.*action/i});
  await expect(response).toBeVisible({timeout:12000});
  await response.click();
  await expect.poll(()=>lyraChoice(owner)).toBe('action');
  expect(await peer.evaluate(snapshot)).toEqual(before);
  await owner.locator('#resolveEnc').click();
  const expected={...before,discard:['EN010'],lyraPenalty:1,warden:expect.stringMatching(/^ENC1070-/)};
  for(const client of [owner,peer])await expect.poll(()=>client.evaluate(snapshot)).toEqual(expected);
  expect(snapshot(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
 });
});

for(const useRope of [true,false]){
 const pathName=useRope?'uses an authenticated ally’s exact Rope & Grapnel':'settles declined Rope & Grapnel as party damage';
 gameTest('EN021 room Flooded Crossing '+pathName+' and persists once',async({browser,server})=>{
  test.setTimeout(80000);
  await room(browser,server,{id:'EN021',severity:5,rope:true},async(owner,peer,{code,file,packets,replies})=>{
   const before=await peer.evaluate(snapshot);
   expect(before.rope).toBe(1);
   await draw(owner,'Flooded Crossing',5);
   if(useRope){
    const consent=peer.locator('.hazard-owner-choice1070').getByRole('button',{name:/offer Rope & Grapnel/i});
    await expect(consent).toBeVisible({timeout:12000});
    expect(await peer.evaluate(snapshot)).toEqual(before);
    await consent.click();
    await expect.poll(()=>lyraChoice(owner)).toBe('offer');
   }
   await owner.locator('#resolveEnc').click();
   const choice=owner.getByRole('dialog',{name:'Flooded Crossing',exact:true});
   const option=useRope?'Discard Lyra’s Rope & Grapnel':'Each Hero suffers 1 damage';
   await choice.getByRole('button',{name:option,exact:true}).click();
   const expected={...before,discard:['EN021'],...(useRope?{rope:0,ropeDiscard:1}:
    {lyraHp:before.lyraHp-1,warden:expect.stringMatching(/^ENC1070-/)})};
   for(const client of [owner,peer])await expect.poll(()=>client.evaluate(snapshot)).toEqual(expected);
   expect(snapshot(JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toEqual(expected);
   await open(owner,server);await join(owner,code,'Aldric');
   await expect.poll(()=>owner.evaluate(snapshot)).toEqual(expected);
   const command=packets.findLast(packet=>packet.op==='ENCOUNTER_RESOLVE');
   expect(command?.encounterSerial33621).toEqual(expect.any(Number));
   const beforeReplay=replies.length;
   await owner.evaluate(packet=>mpSend('EXPLORATION_COMMAND',packet),command);
   await expect.poll(()=>replies.slice(beforeReplay).some(message=>message.type==='EXPLORATION_COMMAND_ACK'&&
    message.data.id===command.id&&message.data.duplicate)).toBe(true);
   await expect.poll(()=>peer.evaluate(snapshot)).toEqual(expected);
  });
 });
}

for(const extinguish of [false,true]){
 const pathName=extinguish?'clears its exact Fire Token for one Action before the last Basic Attack':
  'applies residual Fire after the last Basic Attack and honors ordinary Trailwise';
 gameTest('EN007 room Burning Cart '+pathName,async({browser,server})=>{
  test.setTimeout(80000);
  await room(browser,server,{id:'EN007',severity:3},async(owner,peer,{code,file})=>{
   const before=await peer.evaluate(snapshot);
   await draw(owner,'Burning Cart',3);
   await owner.locator('#resolveEnc').click();
   await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>ascEnemyWorld1074.enemyId(enemy)))).toEqual(['E001']);
   const fireCount=()=>peer.evaluate(()=>ascEncounterEffects1070.hazardsAt(g,'0,0').filter(token=>token.kind==='cart-fire').length);
   await expect.poll(fireCount).toBe(1);
   expect(await peer.evaluate(snapshot)).toMatchObject({hp:before.hp,lyraHp:before.lyraHp,gold:before.gold,active:'EN007'});
   if(extinguish){
    await owner.getByRole('button',{name:/Extinguish Fire Token/}).click();
    await expect.poll(fireCount).toBe(0);
    await expect.poll(()=>peer.evaluate(()=>g.actions)).toBe(before.actions-1);
   }
   const count=()=>peer.evaluate(()=>g.tiles['0,0'].enemies.length);
   for(let attempt=0;attempt<2&&await count();attempt++){
    const prior=await peer.evaluate(()=>g.tiles['0,0'].enemies[0]?.hp);
    await owner.locator('#attack').click();
    await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies[0]?.hp||0)).toBeLessThan(prior);
   }
   await expect.poll(count).toBe(0);
   await expect.poll(()=>peer.evaluate(snapshot)).toMatchObject({hp:before.hp,lyraHp:before.lyraHp-(extinguish?0:1),
    warden:extinguish?null:expect.stringMatching(/^ENC1070-/),gold:before.gold+25,discard:['EN007'],active:null});
   await expect.poll(fireCount).toBe(0);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.lyra.hp).toBe(before.lyraHp-(extinguish?0:1));
   if(extinguish){
    expect(saved.lootDeck).not.toContain('LT012');
    expect(saved.inventory.Aldric.some(item=>item.id==='LT012')).toBe(true);
   }else expect(saved.lootDeck).toContain('LT012');
   const settled=await peer.evaluate(snapshot);
   await open(owner,server);await join(owner,code,'Aldric');
   await expect.poll(()=>owner.evaluate(snapshot)).toEqual(settled);
  });
 });
}

gameTest('EN021 room Flooded Crossing draws one follow-up only after the surviving Giant Snake is defeated',async({browser,server},info)=>{
 test.setTimeout(95000);
 await room(browser,server,{id:'EN021',severity:7,followUp:true},async(owner,peer,{code,file,packets})=>{
  for(const client of [owner,peer]){
   client.on('dialog',dialog=>dialog.dismiss());
   await client.evaluate(()=>setInterval(()=>{
    if(!document.querySelector('#reactionOverlay')?.classList.contains('hidden'))document.querySelector('#declineReaction')?.click();
   },40));
  }
  await draw(owner,'Flooded Crossing',7);
  await owner.locator('#resolveEnc').click();
  const crossing=()=>peer.evaluate(()=>({round:g.round,phase:g.phase,
   snake:Object.values(g.tiles).flatMap(tile=>tile.enemies).find(enemy=>ascEnemyWorld1074.enemyId(enemy)==='E027')?.hp||0,
   deck:g.encDeck.map(card=>card.id),discard:g.encDiscard.map(card=>card.id)}));
  await expect.poll(async()=>(await crossing()).snake).toBeGreaterThan(0);
  const before={round:1,phase:'Hero Phase',snake:expect.any(Number),deck:['EN020'],discard:[]};
  await expect.poll(crossing).toEqual(before);
  await expect(owner.locator('#encPanel')).toBeHidden();
  try{
   await owner.locator('#pass32521').click();
   await expect.poll(()=>owner.evaluate(()=>ascRoomTurn33618.state()?.passed?.Aldric)).toBe(true);
   await claim(peer,'Lyra');
   await peer.locator('#pass32521').click();
   await expect.poll(()=>peer.evaluate(()=>{
    const turn=ascRoomTurn33618.state();
    return !!turn&&(turn.round>1||turn.passed?.Lyra===true);
   })).toBe(true);
   await expect.poll(crossing,{timeout:25000}).toEqual({...before,round:2});
  }catch(error){
   const phase=await Promise.all([owner,peer].map(page=>page.evaluate(()=>({
    role:mpRole,round:g.round,phase:g.phase,turn:ascRoomTurn33618.state(),
    dialogs:[...document.querySelectorAll('dialog[open]')].map(dialog=>dialog.innerText.slice(0,400)),
    reaction:document.querySelector('#reactionOverlay:not(.hidden) #reactionText')?.textContent,
    log:g.adventureLog.slice(0,8),
   })).catch(()=>null)));
   await info.attach('flooded-crossing-round-transition',{contentType:'application/json',body:JSON.stringify(phase,null,2)});
   throw error;
  }
  expect((await crossing()).snake).toBeGreaterThan(0);
  await expect(owner.locator('#encPanel')).toBeHidden();
  await claim(owner,'Aldric');
  for(let attempt=0;attempt<3&&(await crossing()).snake>0;attempt++){
   const hp=(await crossing()).snake;
   await owner.locator('#attack').click();
   const normalAttack=owner.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike',exact:true})
    .getByRole('button',{name:'Keep normal Attack',exact:true});
   await expect.poll(async()=>await normalAttack.isVisible()||(await crossing()).snake<hp).toBe(true);
   if(await normalAttack.isVisible())await normalAttack.click();
   await expect.poll(async()=>(await crossing()).snake).toBeLessThan(hp);
  }
  await expect(owner.locator('#encName')).toHaveText('Forest Shrine',{timeout:15000});
  const pending=()=>owner.evaluate(()=>({id:pEnc?.card?.id,source:pEnc?.source,serial:pEnc?.encounterSerial33621,
   die:pEnc?.baseRoll,mode:pEnc?.severityMode}));
  const first=await pending();
  expect(first).toMatchObject({id:'EN020',source:'Flooded Crossing Follow-up',serial:expect.any(Number),mode:'rolled'});
  expect(first.die).toBeGreaterThanOrEqual(1);
  expect(first.die).toBeLessThanOrEqual(6);
  await expect.poll(crossing).toEqual({round:2,phase:'Hero Phase',snake:0,deck:[],discard:['EN021']});
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.encDiscard.map(card=>card.id)).toEqual(['EN021']);
  await open(owner,server);await join(owner,code,'Aldric');
  await expect.poll(pending).toEqual(first);
  expect(packets.filter(packet=>packet.origin?.crossingFollowUp1070)).toHaveLength(1);
 });
});
