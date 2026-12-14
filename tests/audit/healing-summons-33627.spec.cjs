const {test,expect}=require('@playwright/test');

async function open(page){
 page.healSummonErrors=[];page.on('pageerror',e=>page.healSummonErrors.push(e.message));
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascHealingSummons33627);
}
function prepare({hero,id}){
 const origin=g.tiles['0,0'];origin.enemies=[];origin.edges={N:true,E:true,S:true,W:true};
 origin.visited=true;origin.enc=false;origin.firstVisitTriggered=true;origin.firstVisitUsed=true;origin.reveal='None.';origin.ongoing='None.';origin.special='None.';origin.traits=[];
 const tile=structuredClone(origin);tile.id='L006';tile.name='Healing Summons Test Glade';tile.enemies=[];g.tiles['1,0']=tile;
 const b=runtimeHeroState(hero);b.actions=3;b.hp=5;b.maxHp=10;b.x=0;b.y=0;b.conditions=[];b.discard=[];
 b.hand=[{...HERO_RUNTIME_CARDS[hero].find(c=>c.id===id),uid:'healing-summon-card'}];b.deck=b.deck.filter(c=>c.id!==id);
 g.equipped[hero]={Weapon:null,Armor:null,Accessory:[]};
 if(g.partyHeroes.includes('Aldric')){g.hp=5;g.hero.x=0;g.hero.y=0;g.conditions=[];g.equipped.Aldric={Weapon:null,Armor:null,Accessory:[]}}
 if(hero==='Thorne'){const en=encounterEnemy320('E001');en.name='Spirit Wolf Test Enemy';en.hp=6;en.maxHp=6;en.armor=9;origin.enemies=[en]}
 render();lobbyClose();
}
async function solo(page,hero,id,party=[hero,'Aldric']){
 await open(page);await page.evaluate(({hero,id,party,prepare})=>{init('Q003',party);(0,eval)('('+prepare+')')({hero,id})},{hero,id,party,prepare:prepare.toString()});
}
async function play(page){return page.evaluate(async()=>playExtraCard(runtimeHeroState(controlledHero()).hand.find(c=>c.uid==='healing-summon-card')))}
function prepareWildGrowthCard(settings){
 if(settings?.solo){g.round=3;g.activeHero='Thorne';}
 g.tiles['0,0'].enemies=[];g.hero.x=0;g.hero.y=0;g.hp=4;g.conditions=[];g.levels.Thorne=1;g.xp.Thorne=0;render();
}
for(const hosted of [false,true])test(`H007-010 Wild Growth pays and expires after the chosen Hero’s next turn in ${hosted?'two clients':'solo'}`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,'Thorne','H007-010',prepareWildGrowthCard):null;
 if(!room){await solo(page,'Thorne','H007-010');await page.evaluate(prepareWildGrowthCard,{solo:true});}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const view=()=>{
  const actor=runtimeHeroState('Thorne'),sources=g.statusDurations33628?.Regenerating?.sources||[];
  return {actions:actor.actions,hand:actor.hand.map(card=>card.uid),discard:actor.discard.map(card=>card.uid),
   hp:g.hp,conditions:g.conditions,ownerConditions:actor.conditions,innateUsed:g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']??null,
   grant:sources.find(entry=>entry.source==='H007-010:healing-summon-card')??null};
 };
 const check=(client,snapshot)=>expect.poll(()=>client.evaluate(view)).toEqual(snapshot);
 const action=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Wild Growth/});
 const choice=owner.getByRole('dialog',{name:'Wild Growth: choose one Hero in Thorne’s Location'});
 try{
  const initial=await owner.evaluate(view);
  expect(initial).toMatchObject({actions:3,hp:4,conditions:[],grant:null,innateUsed:null});
  if(!hosted)expect(await owner.evaluate(()=>({hero:controlledHero(),recipientStarted:g.statusHeroes33627?.started?.Aldric===true})))
   .toEqual({hero:'Thorne',recipientStarted:false});
  await action.click();await choice.getByRole('button',{name:'Cancel',exact:true}).click();await check(owner,initial);
  await action.click();await choice.getByRole('button',{name:/Aldric/}).click();
  await expect.poll(async()=>((await owner.evaluate(view)).grant?.duration)).toBe('Until the end of your next turn.');
  const paid={...initial,actions:2,hand:initial.hand.filter(uid=>uid!=='healing-summon-card'),
   discard:[...initial.discard,'healing-summon-card'],conditions:['Regenerating'],grant:(await owner.evaluate(view)).grant};
  for(const client of pages)await check(client,paid);
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
   await check(peer,paid);
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await peer.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }else{
   await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});await check(owner,paid);
   await owner.evaluate(()=>{passHero32521();switchHero('Aldric')});
   await expect.poll(()=>owner.evaluate(()=>g.statusHeroes33627?.tokens?.Aldric)).toEqual(expect.any(String));
   expect(await owner.evaluate(()=>g.statusHeroes33627.tokens.Aldric)).not.toBe(paid.grant.appliedToken);
  }
  const started={...paid,hp:5};for(const client of pages)await check(client,started);
  if(peer)await peer.evaluate(()=>ascRoomTurn33618.end());
  else await owner.evaluate(()=>passHero32521());
  for(const client of pages)await expect.poll(()=>client.evaluate(view)).toMatchObject({hp:5,conditions:[],grant:null,innateUsed:null});
  for(const client of pages)expect(client.healSummonErrors).toEqual([]);
  await info.attach('wild-growth-card',{
   body:JSON.stringify({hosted,initial,paid,started,expired:await (peer??owner).evaluate(view)}),contentType:'application/json'});
 }finally{await room?.close()}
});
function prepareInspiringBalladCard({independent}){
 g.round=3;g.levels.Cassian=1;g.xp.Cassian=0;g.hero.x=0;g.hero.y=0;g.tiles['0,0'].enemies=[];
 g.conditions=independent?['Inspired']:[];g.inspired=independent;
 if(independent)ascStatusRules33627.recordApplication(g,'Inspired',{source:'existing-inspiration'});
 render();
}
for(const hosted of [false,true])test(`H008-009 Inspiring Ballad lasts until Cassian’s next start in ${hosted?'two clients':'solo'}`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const settings={independent:hosted};
 const room=hosted?await nativeRoom(browser,'Cassian','H008-009',prepareInspiringBalladCard,settings):null;
 if(!room){await solo(page,'Cassian','H008-009');await page.evaluate(prepareInspiringBalladCard,settings);}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const view=()=>{
  const actor=runtimeHeroState('Cassian'),read=unit=>{
   const status=unit.statusDurations33628?.Inspired;
   return {inspired:ascStatusRules33627.has(unit,'Inspired'),sources:status?(status.sources??[status]).map(entry=>entry.source).filter(Boolean):[]};
  };
  return {round:g.round,actions:actor.actions,hand:actor.hand.map(card=>card.uid),discard:actor.discard.map(card=>card.uid),
   singer:read(actor),ally:read(g)};
 };
 const check=(client,snapshot)=>expect.poll(()=>client.evaluate(view)).toEqual(snapshot);
 try{
  const initial=await owner.evaluate(view),prior=hosted?['existing-inspiration']:[];
  expect(initial).toMatchObject({round:3,actions:3,singer:{inspired:false,sources:[]},ally:{inspired:hosted,sources:prior}});
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Inspiring Ballad/}).click();
  await owner.getByRole('dialog',{name:'Rousing Verse: choose another Hero in Cassian’s Location'})
   .getByRole('button',{name:/Aldric/}).click();
  const paid={...initial,actions:2,hand:initial.hand.filter(uid=>uid!=='healing-summon-card'),
   discard:[...initial.discard,'healing-summon-card'],singer:{inspired:true,sources:['H008-009']},
   ally:{inspired:true,sources:[...prior,'H008-009','Rousing Verse:healing-summon-card']}};
  for(const client of pages)await check(client,paid);
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
   await check(peer,paid);
   await owner.evaluate(()=>ascRoomTurn33618.end());await peer.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
   await peer.evaluate(()=>ascRoomTurn33618.claim());await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }else{
   await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});await check(owner,paid);
   await owner.evaluate(()=>{passHero32521();switchHero('Aldric')});
  }
  for(const client of pages)await expect.poll(()=>client.evaluate(view)).toMatchObject({singer:paid.singer,ally:paid.ally});
  if(peer)await peer.evaluate(()=>ascRoomTurn33618.end());
  else await owner.evaluate(()=>passHero32521());
  await owner.waitForFunction(round=>g.round>round&&g.phase==='Hero Phase',initial.round);
  if(peer){
   await owner.waitForFunction(previous=>{
    const turn=ascRoomTurn33618.state();
    return turn?.round===g.round&&turn.round>previous&&turn.phase==='Hero Phase'&&!turn.resolving&&
     !turn.passed?.Cassian&&(!turn.turnHero||turn.turnHero==='Cassian');
   },initial.round);
   if(await owner.evaluate(()=>ascRoomTurn33618.state()?.turnHero!=='Cassian'))
    expect(await owner.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Cassian');
  }else await owner.evaluate(()=>switchHero('Cassian'));
  const expired={singer:{inspired:false,sources:[]},ally:{inspired:hosted,sources:prior}};
  for(const client of pages)await expect.poll(()=>client.evaluate(view)).toMatchObject(expired);
  for(const client of pages)expect(client.healSummonErrors).toEqual([]);
  await info.attach('inspiring-ballad-card',{
   body:JSON.stringify({hosted,initial,paid,expired:await (peer??owner).evaluate(view)}),contentType:'application/json'});
 }finally{await room?.close()}
});
for(const recipient of ['Elara','Aldric'])test(`Shepherd the Faithful: acting Elara chooses ${recipient} for the exact 1 Health after moving both Heroes`,async({page},info)=>{
 await solo(page,'Elara','H003-016');const prompts=[];
 page.on('dialog',d=>{prompts.push(d.message());return d.accept(d.message().includes('recovers 1 Health')?(recipient==='Elara'?'1':'2'):'1')});
 const result=await play(page);expect(result?.error).toBeFalsy();
 const actual=await page.evaluate(()=>({elara:{x:runtimeHeroState('Elara').x,y:runtimeHeroState('Elara').y,hp:runtimeHeroState('Elara').hp,actions:runtimeHeroState('Elara').actions},aldric:{...g.hero,hp:g.hp},discard:runtimeHeroState('Elara').discard.filter(c=>c.uid==='healing-summon-card').length,hand:runtimeHeroState('Elara').hand.some(c=>c.uid==='healing-summon-card')}));
 await info.attach('authored-shepherd-effects',{body:JSON.stringify({recipient,result,actual,prompts}),contentType:'application/json'});
 expect(actual.elara).toEqual({x:1,y:0,hp:recipient==='Elara'?6:5,actions:2});expect(actual.aldric.x).toBe(1);expect(actual.aldric.y).toBe(0);expect(actual.aldric.hp).toBe(recipient==='Aldric'?6:5);expect(actual.discard).toBe(1);expect(actual.hand).toBe(false);
 expect(prompts.filter(p=>p.includes('recovers 1 Health'))).toHaveLength(1);expect(page.healSummonErrors).toEqual([]);
});
test('Shepherd the Faithful: canceling the healing choice preserves positions, Health, Actions and card',async({page})=>{
 await solo(page,'Elara','H003-016');page.on('dialog',d=>d.message().includes('recovers 1 Health')?d.dismiss():d.accept('1'));
 const before=await page.evaluate(()=>JSON.stringify({elara:runtimeHeroState('Elara'),hero:g.hero,hp:g.hp}));const result=await play(page);
 expect(result).toEqual({cancelled:true});expect(await page.evaluate(()=>JSON.stringify({elara:runtimeHeroState('Elara'),hero:g.hero,hp:g.hp}))).toBe(before);expect(page.healSummonErrors).toEqual([]);
});
test('Shepherd the Faithful: a one-Hero party has no legal ally and spends nothing',async({page})=>{
 await solo(page,'Elara','H003-016',['Elara']);const before=await page.evaluate(()=>JSON.stringify(runtimeHeroState('Elara')));const result=await play(page);
 expect(result.error).toBeTruthy();expect(await page.evaluate(()=>JSON.stringify(runtimeHeroState('Elara')))).toBe(before);
});
for(const blocked of ['Elara','Aldric'])test(`Shepherd the Faithful: Rooted ${blocked} prevents both moves and spending`,async({page})=>{
 await solo(page,'Elara','H003-016');page.on('dialog',d=>d.accept('1'));await page.evaluate(blocked=>{g.round=2;(blocked==='Aldric'?g.conditions:runtimeHeroState(blocked).conditions).push('Rooted');render()},blocked);
 const snapshot=()=>({actions:runtimeHeroState('Elara').actions,x:runtimeHeroState('Elara').x,allyX:g.hero.x,hp:runtimeHeroState('Elara').hp,allyHp:g.hp,hand:runtimeHeroState('Elara').hand.map(c=>c.uid),discard:runtimeHeroState('Elara').discard.map(c=>c.uid)}),before=await page.evaluate(snapshot);
 const result=await play(page);expect(result.error).toContain('cannot Move');expect(await page.evaluate(snapshot)).toEqual(before);expect(before.actions).toBe(3);expect(before.x).toBe(0);expect(before.allyX).toBe(0);
});
test('Spirit Wolf: direct 2 damage, exact cost, one discarded card and visible token after migration',async({page},info)=>{
 await solo(page,'Thorne','H007-006');expect(await page.evaluate(()=>g.heroCreatedPiecesMigrated3294)).toBe(true);
 const result=await play(page);expect(result?.error).toBeFalsy();
 const actual=await page.evaluate(()=>({actions:runtimeHeroState('Thorne').actions,enemyHp:g.tiles['0,0'].enemies[0].hp,discard:runtimeHeroState('Thorne').discard.filter(c=>c.uid==='healing-summon-card').length,pieces:g.heroCreatedPieces3294.filter(p=>p.type==='wolf').map(p=>({owner:p.owner,locationKey:p.locationKey,hp:p.hp}))}));
 expect(actual).toEqual({actions:1,enemyHp:4,discard:1,pieces:[{owner:'Thorne',locationKey:'0,0',hp:3}]});await expect(page.locator('.ascSpiritWolfMarker33627 svg')).toHaveCount(1);await expect(page.locator('.ascSpiritWolfMarker33627')).toBeVisible();
 await info.attach('spirit-wolf-effects',{body:JSON.stringify({expectedDamage:2,actual,result}),contentType:'application/json'});expect(page.healSummonErrors).toEqual([]);
});
test('Spirit Wolf: remains at its placed Location through owner movement, renders and local save/load until defeated',async({page})=>{
 await solo(page,'Thorne','H007-006');await play(page);
 await page.evaluate(()=>{enterHeroLocation('Thorne',1,0,'Audit owner move');render();render();const saved=serializableGameState();applySerializedGameState(saved);render()});
 expect(await page.evaluate(()=>({ownerX:runtimeHeroState('Thorne').x,pieces:g.heroCreatedPieces3294.filter(p=>p.type==='wolf').map(p=>p.locationKey)}))).toEqual({ownerX:1,pieces:['0,0']});await expect(page.locator('.ascSpiritWolfMarker33627')).toHaveCount(1);
 await page.locator('#defeatSpiritWolf33627').click();await expect(page.locator('.ascSpiritWolfMarker33627')).toHaveCount(0);
 await page.evaluate(()=>{const saved=serializableGameState();applySerializedGameState(saved);render();render()});
 expect(await page.evaluate(()=>({legacy:!!runtimeHeroState('Thorne').spiritWolf32526,pieces:g.heroCreatedPieces3294.filter(p=>p.type==='wolf').length}))).toEqual({legacy:false,pieces:0});expect(page.healSummonErrors).toEqual([]);
});
async function nativeRoom(browser,hero,id,configure=null,configuration=null,guests=['Aldric']){
 const contexts=await Promise.all([hero,...guests].map(()=>browser.newContext())),pages=await Promise.all(contexts.map(c=>c.newPage())),code='HEALSUMMON'+Date.now()+Math.floor(Math.random()*10000);
 for(const p of pages)await open(p);
 await pages[0].evaluate(({code,hero,id,prepare,configure,configuration})=>{const old=init;init=function(){const result=old.apply(this,arguments);(0,eval)('('+prepare+')')({hero,id});if(configure)(0,eval)('('+configure+')')(configuration);return result};init('Q003',[hero]);lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=true;mpConnect()},{code,hero,id,prepare:prepare.toString(),configure:configure?.toString()||null,configuration});
 await pages[0].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===mpRole));
 for(const [index,guest] of guests.entries()){
  const page=pages[index+1];
  await page.evaluate(({code,guest})=>{lobbySetMultiplayerControls('remote',code,guest);mpConnect()},{code,guest});
  await page.waitForFunction(guest=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===guest),guest);
 }
 for(const p of pages)await p.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
 await expect.poll(()=>pages[0].evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(pages.length);
 await pages[0].evaluate(()=>partyStart32716());await pages[0].waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
 await pages[0].evaluate(()=>ascRoomTurn33618.claim());await pages[0].waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 return {pages,code,close:()=>Promise.allSettled(contexts.map(c=>c.close()))};
}
function holyInsightFixture(holy){
 const actor=runtimeHeroState('Elara'),deck=buildHeroRuntimeDeck('Elara'),copies=deck.filter(card=>card.id==='H003-018');
 if(copies.length!==1)throw Error('Holy Insight needs its one authored copy.');
 actor.hand=copies;actor.deck=deck.filter(card=>card.id!=='H003-018');actor.discard=[];
 const site=g.tiles['0,0'];site.revealed=true;site.tokens=[{id:'covered-local-token',faceDown:true},{id:'revealed-local-token',faceDown:false}];
 site.searchTokens=[{id:'covered-search-token',faceDown:true}];site.faceDownTokens=[{id:'covered-stored-token',faceDown:true}];
 g.tiles['1,0'].tokens=[{id:'adjacent-token',faceDown:true}];
 if(holy)site.consecratedUntilRound=g.round;else delete site.consecratedUntilRound;
 render();
}
function holyInsightView(){
 const actor=runtimeHeroState('Elara'),here=g.tiles['0,0'],away=g.tiles['1,0'];
 const tokens=(tile=>['tokens','searchTokens','faceDownTokens'].flatMap(field=>(tile[field]||[]).map(token=>[token.id,token.faceDown])));
 return {actions:heroActionCount('Elara'),hand:actor.hand.map(card=>card.uid),deck:actor.deck.map(card=>card.uid),
  discard:actor.discard.map(card=>card.uid),insight:g.objectiveInsight??0,evidence:ascPartyResources1058.balances(g).evidence,
  local:tokens(here),adjacent:tokens(away)};
}
for(const hosted of [false,true])test(`H003-018 Holy Insight ${hosted?'hosted Objective Insight and Consecrated draw':'solo local token reveal'} uses the named choice and saves the physical card`,async({browser,page})=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,'Elara','H003-018',holyInsightFixture,true):null;
 if(!room){await solo(page,'Elara','H003-018');await page.evaluate(holyInsightFixture,false)}
 const players=room?.pages??[page],[elara,ally]=players,native=[];
 for(const player of players)player.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const card=elara.locator('#runtimeHeroHand').getByRole('button',{name:/^Holy Insight\b/}),dialog=elara.getByRole('dialog',{name:'Holy Insight',exact:true});
 try{
  const before=await elara.evaluate(holyInsightView);
  expect(before.hand).toContain('H003-018-0');
  if(hosted)expect(before.deck.length).toBeGreaterThan(0);
  await card.click();await expect(dialog.getByRole('button',{name:'Reveal face-down tokens',exact:true})).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Gain 2 Insight toward the Objective',exact:true})).toBeVisible();
  if(ally)await expect(ally.getByRole('dialog',{name:'Holy Insight',exact:true})).toHaveCount(0);
  await dialog.getByRole('button',{name:'Keep Card',exact:true}).click();
  expect(await elara.evaluate(holyInsightView)).toEqual(before);
  await card.click();await dialog.getByRole('button',{
   name:hosted?'Gain 2 Insight toward the Objective':'Reveal face-down tokens',exact:true}).click();
  const after={...before,actions:before.actions-1,hand:before.hand.filter(uid=>uid!=='H003-018-0'),discard:['H003-018-0']};
  if(hosted)Object.assign(after,{insight:before.insight+2,hand:[...after.hand,before.deck[0]],deck:before.deck.slice(1)});
  else after.local=before.local.map(([id])=>[id,false]);
  for(const player of players)await expect.poll(()=>player.evaluate(holyInsightView)).toEqual(after);
  if(ally){await reconnectRestorationRecipient(ally);await expect.poll(()=>ally.evaluate(holyInsightView)).toEqual(after)}
  else{
   const saved=await elara.evaluate(()=>buildSaveFile('Holy Insight resolved'));
   await elara.reload({waitUntil:'domcontentloaded'});await elara.waitForFunction(()=>window.ascHealingSummons33627);
   await elara.evaluate(save=>{lobbyClose();applyLoadedSave(save)},saved);
   await expect.poll(()=>elara.evaluate(holyInsightView)).toEqual(after);
  }
  expect(native).toEqual([]);
 }finally{await room?.close()}
});

function purificationFixture(options){
 const consecrated=options===true||options?.consecrated===true;
 const actor=runtimeHeroState('Elara'),deck=buildHeroRuntimeDeck('Elara'),copies=deck.filter(card=>card.id==='H003-019');
 if(copies.length!==1)throw Error('Rite of Purification needs its one authored copy.');
 actor.hand=copies;actor.deck=deck.filter(card=>card.id!=='H003-019');actor.discard=[];
 const tile=g.tiles['0,0'];tile.revealed=true;
 tile.traps=2;tile.miraTrap=1;tile.negativeEffect={name:'Lingering Miasma'};
 tile.locationEffect={name:'Shelter',negative:false};
 g.tiles['1,0'].traps=1;
 if(consecrated)tile.consecratedUntilRound=g.round;
 else if(!options?.enemyHazards){
  delete tile.consecratedUntilRound;
  g.campaign.activeEvent='WE014';tile.blightPatches33624=2;
 }
 if(options?.enemyHazards){
  const W=ascEnemyWorld1074,firestarter=encounterEnemy320('E014'),trapper=encounterEnemy320('E012');
  tile.enemies=[firestarter,trapper];
  actor.hp=8;actor.conditions=['Burning'];
  const target=W.normalHero(g,'Elara');
  for(const key of ['0,0','1,0'])W.run(g,firestarter,'actionPlan',[target],{choices:{FireBomb:key}});
  W.run(g,trapper,'actionPlan',[target],{choices:{SetSnare:'0,0'}});
 }
 render();
}
function purificationView(){
 const actor=runtimeHeroState('Elara'),tile=g.tiles['0,0'];
 return {actions:heroActionCount('Elara'),hand:actor.hand.map(card=>card.uid),discard:actor.discard.map(card=>card.uid),
  insight:g.objectiveInsight??0,trap:tile.traps,mechanical:tile.miraTrap,negative:tile.negativeEffect?.name??null,
  positive:tile.locationEffect?.name??null,adjacentTrap:g.tiles['1,0'].traps,blight:tile.blightPatches33624??0,
  hp:actor.hp,burning:ascEnemyWorld1074.S.has(actor,'Burning'),
  pieces:(g.enemyRules1074?.pieces||[]).map(({id,key,kind,ability})=>({id,key,kind,ability}))};
}
for(const hosted of [false,true])test(`H003-019 Rite of Purification ${hosted?'hosted Consecrated two named benefits':'solo one named Location Effect'}`,async({browser,page})=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,'Elara','H003-019',purificationFixture,true):null;
 if(!room){await solo(page,'Elara','H003-019');await page.evaluate(purificationFixture,false)}
 const players=room?.pages??[page],[elara,ally]=players,native=[];
 for(const player of players)player.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const card=elara.locator('#runtimeHeroHand').getByRole('button',{name:/^Rite of Purification\b/});
 const first=elara.getByRole('dialog',{name:'Rite of Purification: choose a benefit',exact:true});
 const second=elara.getByRole('dialog',{name:'Rite of Purification: choose a second benefit',exact:true});
 try{
  const before=await elara.evaluate(purificationView);
  expect(before).toMatchObject({negative:'Lingering Miasma',positive:'Shelter',trap:2,mechanical:1,adjacentTrap:1});
  expect(before.hand).toContain('H003-019-0');
  await card.click();await expect(first.getByRole('button',{name:'Remove Shelter',exact:true})).toHaveCount(0);
  await first.getByRole('button',{name:'Keep card',exact:true}).click();
  expect(await elara.evaluate(purificationView)).toEqual(before);
  await card.click();
  await first.getByRole('button',{name:hosted?'Remove Hunting Trap':'Remove Blight Patch',exact:true}).click();
  if(hosted){
   await expect(second.getByRole('button',{name:'Remove Mechanical Trap',exact:true})).toHaveCount(0);
   await second.getByRole('button',{name:'Gain 2 Insight toward the Objective',exact:true}).click();
  }
  const after={...before,actions:before.actions-1,hand:before.hand.filter(uid=>uid!=='H003-019-0'),discard:['H003-019-0'],
   ...(hosted?{trap:1,insight:before.insight+2}:{blight:1})};
  for(const player of players)await expect.poll(()=>player.evaluate(purificationView)).toEqual(after);
  if(ally){await reconnectRestorationRecipient(ally);await expect.poll(()=>ally.evaluate(purificationView)).toEqual(after)}
  else await expect(second).toBeHidden();
  expect(native).toEqual([]);
 }finally{await room?.close()}
});

for(const hosted of [false,true])test(`H003-019 Rite of Purification removes the local Fire Bomb by name ${hosted?'in two clients':'in solo'}`,async({browser,page},info)=>{
 test.setTimeout(65000);
 const options={consecrated:hosted,enemyHazards:true};
 const room=hosted?await nativeRoom(browser,'Elara','H003-019',purificationFixture,options):null;
 if(!room){await solo(page,'Elara','H003-019');await page.evaluate(purificationFixture,options)}
 const players=room?.pages??[page],[elara,ally]=players,native=[];
 for(const player of players)player.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const card=elara.locator('#runtimeHeroHand').getByRole('button',{name:/^Rite of Purification\b/});
 const first=elara.getByRole('dialog',{name:'Rite of Purification: choose a benefit',exact:true});
 const second=elara.getByRole('dialog',{name:'Rite of Purification: choose a second benefit',exact:true});
 try{
  const before=await elara.evaluate(purificationView);
  expect(before.burning).toBe(true);
  expect(before.pieces.map(({key,kind,ability})=>[key,kind,ability])).toEqual([
   ['0,0','Fire','E014.FireBomb'],['1,0','Fire','E014.FireBomb'],['0,0','Snare','E012.SetSnare'],
  ]);
  await card.click();
  const fire=first.getByRole('button',{name:'Remove Fire Token',exact:true});
  await expect(fire).toBeVisible();await expect(fire).toHaveCount(1);
  await expect(first.getByRole('button',{name:'Remove Goblin Snare',exact:true})).toBeVisible();
  if(ally)await expect(ally.getByRole('dialog',{name:'Rite of Purification: choose a benefit',exact:true})).toBeHidden();
  await first.getByRole('button',{name:'Keep card',exact:true}).click();
  expect(await elara.evaluate(purificationView)).toEqual(before);
  await card.click();await fire.click();
  if(hosted){
   await expect(second.getByRole('button',{name:'Remove Goblin Snare',exact:true})).toHaveCount(0);
   await second.getByRole('button',{name:'Gain 2 Insight toward the Objective',exact:true}).click();
  }
  const settled={...before,actions:before.actions-1,hand:before.hand.filter(uid=>uid!=='H003-019-0'),discard:['H003-019-0'],
   pieces:before.pieces.slice(1),insight:before.insight+(hosted?2:0)};
  for(const player of players)await expect.poll(()=>player.evaluate(purificationView)).toEqual(settled);
  if(ally){await reconnectRestorationRecipient(ally);await expect.poll(()=>ally.evaluate(purificationView)).toEqual(settled)}
  else{
   await expect(second).toBeHidden();
   const saved=await elara.evaluate(()=>buildSaveFile('Purified Fire Bomb'));
   await elara.reload({waitUntil:'domcontentloaded'});await elara.waitForFunction(()=>window.ascHealingSummons33627);
   await elara.evaluate(save=>{lobbyClose();applyLoadedSave(save)},saved);
   await expect.poll(()=>elara.evaluate(purificationView)).toEqual(settled);
  }
  expect(native).toEqual([]);
  await info.attach('rite-fire-bomb-physical-piece-receipt',{contentType:'application/json',body:JSON.stringify({hosted,before,settled,native})});
 }finally{await room?.close()}
});

function distractingTuneFixture(){
 const actor=runtimeHeroState('Cassian'),copies=buildHeroRuntimeDeck('Cassian').filter(card=>card.id==='H008-010').sort((a,b)=>a.uid.localeCompare(b.uid));
 if(copies.length!==2||new Set(copies.map(card=>card.uid)).size!==2)throw Error('Distracting Tune requires both physical authored copies.');
 actor.hand=copies;actor.deck=[];actor.discard=[];delete actor.supportInnateRound;
 g.levels.Cassian=1;g.xp.Cassian=0;g.conditions=[];g.inspired=false;
 const concealed=encounterEnemy320('E004');concealed.conditions=['Hidden'];
 g.tiles['0,0'].enemies=[encounterEnemy320('E001'),encounterEnemy320('E002'),concealed];
 g.tiles['1,0'].enemies=[encounterEnemy320('E003')];
 render();
}
function distractingTuneView(){
 const actor=runtimeHeroState('Cassian');
 return {actions:heroActionCount('Cassian'),held:actor.hand.map(card=>card.uid),spent:actor.discard.map(card=>card.uid),inspired:heroHasCondition('Aldric','Inspired'),
  enemies:Object.entries(g.tiles).flatMap(([key,tile])=>(tile.enemies||[]).map(enemy=>({key,name:enemy.name,hp:enemy.hp,
   weakened:ascStatusRules33627.has(enemy,'Weakened'),duration:enemy.statusDurations33628?.Weakened?.sources?.find(source=>source.source==='H008-010')?.duration??null})))};
}
for(const hosted of [false,true])test(`H008-010 Distracting Tune ${hosted?'hosted two clients':'solo'} selects named local Enemies with both physical copies`,async({browser,page})=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,'Cassian','H008-010',distractingTuneFixture):null;
 if(!room){await solo(page,'Cassian','H008-010');await page.evaluate(distractingTuneFixture)}
 const players=room?.pages??[page],[cassian,aldric]=players,native=[];
 for(const player of players)player.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const tune=cassian.locator('#runtimeHeroHand').getByRole('button',{name:/^Distracting Tune\b/});
 const enemy=cassian.getByRole('dialog',{name:'Distracting Tune: choose an Enemy in Cassian’s Location',exact:true});
 const verse=cassian.getByRole('dialog',{name:'Rousing Verse: choose another Hero in Cassian’s Location',exact:true});
 try{
  const before=await cassian.evaluate(distractingTuneView);
  expect(before.held).toEqual(['H008-010-0','H008-010-1']);
  await tune.last().click();
  await expect(enemy.getByRole('button',{name:/Goblin Raider/})).toBeVisible();
  await expect(enemy.getByRole('button',{name:/Goblin Archer/})).toBeVisible();
  await expect(enemy.getByRole('button',{name:/Goblin Spearman|Goblin Scout/})).toHaveCount(0);
  if(aldric)await expect(aldric.getByRole('dialog',{name:/Distracting Tune/})).toHaveCount(0);
  await enemy.getByRole('button',{name:'Keep Card',exact:true}).click();
  expect(await cassian.evaluate(distractingTuneView)).toEqual(before);
  await tune.last().click();await enemy.getByRole('button',{name:/Goblin Archer/}).click();
  await verse.getByRole('button',{name:'Keep Card',exact:true}).click();
  expect(await cassian.evaluate(distractingTuneView)).toEqual(before);
  await tune.last().click();await enemy.getByRole('button',{name:/Goblin Archer/}).click();
  await verse.getByRole('button',{name:/Aldric/}).click();
  const mark=(base,names)=>base.enemies.map(row=>names.includes(row.name)?{...row,weakened:true,duration:'Until the end of its next activation.'}:row);
  const first={...before,actions:before.actions-1,held:[before.held[0]],spent:[before.held[1]],inspired:true,enemies:mark(before,['Goblin Archer'])};
  for(const player of players)await expect.poll(()=>player.evaluate(distractingTuneView)).toEqual(first);
  await tune.click();await enemy.getByRole('button',{name:/Goblin Raider/}).click();
  await expect(verse).toBeHidden();
  const final={...first,actions:before.actions-2,held:[],spent:[before.held[1],before.held[0]],enemies:mark(first,['Goblin Raider'])};
  for(const player of players)await expect.poll(()=>player.evaluate(distractingTuneView)).toEqual(final);
  if(aldric){await reconnectRestorationRecipient(aldric);await expect.poll(()=>aldric.evaluate(distractingTuneView)).toEqual(final)}
  expect(native).toEqual([]);
 }finally{await room?.close()}
});

function rousingVerseFixture(){
 const cassian=runtimeHeroState('Cassian'),copies=buildHeroRuntimeDeck('Cassian').filter(card=>card.id==='H008-012');
 if(copies.length!==2||new Set(copies.map(card=>card.uid)).size!==2)throw Error('Song of Rest requires both authored copies.');
 cassian.hand=copies;cassian.deck=[];cassian.discard=[];delete cassian.supportInnateRound;
 g.levels.Cassian=3;g.xp.Cassian=HERO_LEVEL_XP[2];g.hp=5;g.conditions=[];g.inspired=false;
 const cards=buildAldricDeck().sort((left,right)=>left.uid.localeCompare(right.uid));
 const firstCopies=cards.filter(card=>card.uid.endsWith('-0'));
 g.heroHand=firstCopies.slice(0,5);
 g.heroDeck=[...firstCopies.slice(5),...cards.filter(card=>!card.uid.endsWith('-0'))];g.heroDiscard=[];
 render();
}
function rousingVerseView(){
 const cassian=runtimeHeroState('Cassian'),offer=ascHealingSummonsRules33627.currentRousingVerse1061(g);
 return {actions:heroActionCount('Cassian'),cassianHp:cassian.hp,aldricHp:g.hp,held:cassian.hand.map(card=>card.uid),
  played:cassian.discard.map(card=>card.uid),hand:g.heroHand.map(card=>card.uid),deck:g.heroDeck.map(card=>({uid:card.uid,name:card.name})),
  discarded:g.heroDiscard.map(card=>card.uid),inspired:heroHasCondition('Aldric','Inspired'),stage:offer?.stage??null};
}
test('H008-012 Song of Rest gives the named Improved Rousing Verse draw and physical discard only to the recipient client',async({browser})=>{
 test.setTimeout(60000);
 const room=await nativeRoom(browser,'Cassian','H008-012',rousingVerseFixture),[cassian,aldric]=room.pages;
 const native=[];for(const page of room.pages)page.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const song=cassian.locator('#runtimeHeroHand').getByRole('button',{name:/^Song of Rest\b/});
 const choose=cassian.getByRole('dialog',{name:'Rousing Verse: choose another Hero in Cassian’s Location',exact:true});
 try{
  const before=await cassian.evaluate(rousingVerseView),[firstCopy,secondCopy]=before.held;
  expect(before.deck.length,'Aldric has at least two authored cards after the opening hand draws').toBeGreaterThanOrEqual(2);
  const [firstDraw,secondDraw,...remaining]=before.deck;
  await song.first().click();await choose.getByRole('button',{name:'Keep Card',exact:true}).click();
  expect(await cassian.evaluate(rousingVerseView)).toEqual(before);
  await song.first().click();await choose.getByRole('button',{name:/Aldric/}).click();
  const paid={...before,actions:before.actions-1,cassianHp:before.cassianHp+1,aldricHp:before.aldricHp+1,
   held:[secondCopy],played:[firstCopy],inspired:true,stage:'offer'};
  for(const player of room.pages)await expect.poll(()=>player.evaluate(rousingVerseView)).toEqual(paid);
  await expect(cassian.locator('#rousingVerseAnswer1061')).toHaveCount(0);
  await expect(cassian.getByRole('status').filter({hasText:'Improved Rousing Verse: waiting for Sir Aldric.'})).toBeVisible();
  await aldric.getByRole('button',{name:'Answer Improved Rousing Verse',exact:true}).click();
  await aldric.getByRole('dialog',{name:/^Improved Rousing Verse — Sir Aldric/}).getByRole('button',{
   name:'Draw 2 cards and discard 1 card',exact:true}).click();
  const drawn={...paid,hand:[...before.hand,firstDraw.uid,secondDraw.uid],deck:remaining,stage:'discard'};
  for(const player of room.pages)await expect.poll(()=>player.evaluate(rousingVerseView)).toEqual(drawn);
  const discard=aldric.getByRole('dialog',{name:'Improved Rousing Verse: choose a card to discard',exact:true});
  await expect(cassian.getByRole('dialog',{name:'Improved Rousing Verse: choose a card to discard',exact:true})).toHaveCount(0);
  await discard.getByRole('button',{name:secondDraw.name,exact:true}).click();
  const settled={...drawn,hand:[...before.hand,firstDraw.uid],discarded:[secondDraw.uid],stage:null};
  for(const player of room.pages)await expect.poll(()=>player.evaluate(rousingVerseView)).toEqual(settled);
  await reconnectRestorationRecipient(aldric);
  await expect.poll(()=>aldric.evaluate(rousingVerseView)).toEqual(settled);
  await song.click();await expect(choose).toBeHidden();
  const final={...settled,actions:before.actions-2,cassianHp:before.cassianHp+2,aldricHp:before.aldricHp+2,held:[],played:[firstCopy,secondCopy]};
  for(const player of room.pages)await expect.poll(()=>player.evaluate(rousingVerseView)).toEqual(final);
  expect(native).toEqual([]);
 }finally{await room.close()}
});

function blessFixture(holy){
 const elara=runtimeHeroState('Elara'),all=buildHeroRuntimeDeck('Elara');
 const copies=all.filter(card=>card.id==='H003-012');
 if(copies.length!==2||new Set(copies.map(card=>card.uid)).size!==2)throw Error('Bless requires two physical authored cards.');
 elara.hand=copies;elara.deck=all.filter(card=>card.id!=='H003-012');elara.discard=[];
 delete elara.supportInnateRound;
 g.levels.Elara=1;g.xp.Elara=0;g.tiles['0,0'].consecratedUntilRound=holy?g.round:0;
 Object.assign(g.lyra,{x:0,y:0,hp:5,conditions:[],inspired:false});
 render();
}

function blessView(){
 const elara=runtimeHeroState('Elara'),party=['Elara','Aldric','Lyra'],uids=rows=>rows.map(card=>card.uid);
 return {actions:heroActionCount('Elara'),held:uids(elara.hand),deck:uids(elara.deck),spent:uids(elara.discard),
  hp:party.map(hero=>ascStatusRules33627.body(g,hero).hp),inspired:party.map(hero=>heroHasCondition(hero,'Inspired')),
  divineGrace:elara.supportInnateRound??null,round:g.round,
  copies:uids([...elara.hand,...elara.discard].filter(card=>card.id==='H003-012'))};
}

for(const hosted of [false,true])test(`H003-012 ${hosted?'three clients Consecrated':'solo ordinary ground'} Blessed allies, exact paid copies and Divine Grace persist`,async({browser,page})=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,'Elara','H003-012',blessFixture,true,['Aldric','Lyra']):null;
 if(!room){await solo(page,'Elara','H003-012',['Elara','Aldric','Lyra']);await page.evaluate(blessFixture,false)}
 const [elara,peer]=room?.pages??[page],players=room?.pages??[page],native=[];
 for(const client of players)client.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const card=elara.locator('#runtimeHeroHand').getByRole('button',{name:/^Bless\b/});
 const choose=elara.getByRole('dialog',{name:'Bless: Choose allied Heroes',exact:true});
 const second=elara.getByRole('dialog',{name:'Bless: Choose a second ally',exact:true});
 const grace=elara.getByRole('dialog',{name:'Divine Grace: Choose a Hero here to recover Health',exact:true});
 try{
  for(const client of players)await expect.poll(()=>client.evaluate(()=>[...g.partyHeroes].sort())).toEqual(['Aldric','Elara','Lyra']);
  const before=await elara.evaluate(blessView),[firstCopy,secondCopy]=before.copies;
  expect(before.copies).toHaveLength(2);
  await card.first().click();
  await expect(choose.getByRole('button',{name:/Elara/})).toHaveCount(0);
  for(const ally of players.slice(1))await expect(ally.locator('dialog.asc-game-choice')).toHaveCount(0);
  await choose.getByRole('button',{name:/Aldric/}).click();
  await expect(second.getByRole('button',{name:/Aldric/})).toHaveCount(0);
  await second.getByRole('button',{name:'Keep Card',exact:true}).click();
  await expect(second).toBeHidden();
  expect(await elara.evaluate(blessView)).toEqual(before);

  await card.first().click();
  await choose.getByRole('button',{name:/Aldric/}).click();
  await second.getByRole('button',{name:peer?/Lyra/:'Bless the selected Hero'}).click();
  await grace.getByRole('button',{name:peer?/Elara/:/Lyra/}).click();
  const committed={actions:before.actions-1,divineGrace:before.round,spent:[firstCopy],
   hp:peer?[before.hp[0]+2,before.hp[1],before.hp[2]]:[before.hp[0],before.hp[1],before.hp[2]+1],
   inspired:[false,true,!!peer],held:[...before.held.filter(uid=>uid!==firstCopy),...(peer?[before.deck[0]]:[])],
   deck:peer?before.deck.slice(1):before.deck};
  for(const client of players)await expect.poll(()=>client.evaluate(blessView)).toMatchObject(committed);

  await card.click();
  await choose.getByRole('button',{name:'Bless without choosing a Hero',exact:true}).click();
  const settled={...committed,actions:before.actions-2,spent:[firstCopy,secondCopy],
   held:[...committed.held.filter(uid=>uid!==secondCopy),...(peer?[committed.deck[0]]:[])],
   deck:peer?committed.deck.slice(1):committed.deck};
  for(const client of players)await expect.poll(()=>client.evaluate(blessView)).toMatchObject(settled);
  if(peer){await reconnectRestorationRecipient(peer);await expect.poll(()=>peer.evaluate(blessView)).toMatchObject(settled)}
  else{
   const save=await elara.evaluate(()=>buildSaveFile('Both Bless copies played'));
   await elara.reload({waitUntil:'domcontentloaded'});
   await elara.waitForFunction(()=>window.ascHealingSummons33627);
   await elara.evaluate(save=>{lobbyClose();applyLoadedSave(save)},save);
   await expect.poll(()=>elara.evaluate(blessView)).toMatchObject(settled);
  }
  expect(native).toEqual([]);
 }finally{await room?.close()}
});

test('Shepherd the Faithful: two native clients share only the acting Hero’s chosen recipient, movement, cost and discard',async({browser},info)=>{
 test.setTimeout(45000);const room=await nativeRoom(browser,'Elara','H003-016'),[a,b]=room.pages,actingPrompts=[],otherPrompts=[];
 a.on('dialog',d=>{actingPrompts.push(d.message());return d.accept(d.message().includes('recovers 1 Health')?'2':'1')});b.on('dialog',d=>{otherPrompts.push(d.message());return d.dismiss()});
 try{const result=await play(a);expect(result?.error).toBeFalsy();for(const page of room.pages){await expect.poll(()=>page.evaluate(()=>({elaraX:runtimeHeroState('Elara').x,allyX:g.hero.x,elaraHp:runtimeHeroState('Elara').hp,allyHp:g.hp,actions:heroActionCount('Elara'),discard:runtimeHeroState('Elara').discard.filter(c=>c.uid==='healing-summon-card').length}))).toEqual({elaraX:1,allyX:1,elaraHp:5,allyHp:6,actions:2,discard:1});expect(page.healSummonErrors).toEqual([])}expect(otherPrompts).toEqual([]);expect(actingPrompts.some(p=>p.includes('recovers 1 Health'))).toBe(true);await info.attach('two-client-healing',{body:JSON.stringify({result,actingPrompts,otherPrompts}),contentType:'application/json'})}finally{await room.close()}
});
function preparePrayerSearch(symbolOnly=false){
 if(!symbolOnly){
  const tile=g.tiles['1,0'];
  Object.assign(tile,{id:'L005',name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',traits:['Outdoor','Ruins'],searchLimit:1,searchCount:0});
  g.searchDeck=[{...SEARCH.find(card=>card.id==='SD051')}];
 }
 ensureLootState();
 const stock=g.equipmentDecks.Common,index=stock.indexOf('EQ142');
 if(index<0)throw Error('The fixture needs the stocked Pilgrim’s Holy Symbol.');
 stock.splice(index,1);
 addInventoryItem('Elara','EQ142','equipment',1);
 equipInventoryItem('Elara','equipment:EQ142');
 if(!g.equipped.Elara.Accessory.includes('EQ142'))throw Error('Elara could not equip the physical Holy Symbol.');
 render();
}
for(const hosted of [false,true])test(`${hosted?'Two clients':'Solo'}: EQ142 Steadfast Prayer protects only the healed ally from Falling Debris`,async({browser,page},info)=>{
 test.setTimeout(60000);
 let room;
 if(hosted)room=await nativeRoom(browser,'Elara','H003-016',preparePrayerSearch);
 else{
  await solo(page,'Elara','H003-016');
  await page.evaluate(preparePrayerSearch);
 }
 const [owner,peer]=room?.pages??[page],pages=room?.pages??[page];
 owner.on('dialog',dialog=>dialog.accept(dialog.message().includes('recovers 1 Health')?'2':'1'));
 peer?.on('dialog',dialog=>dialog.dismiss());
 const snapshot=()=>({aldric:g.hp,elara:runtimeHeroState('Elara').hp,
  defense:g.equipmentLoot33612?.steadfastPrayerRound??null,
  symbolUse:runtimeHeroState('Elara').equipmentLoot33612?.['eq142:round']??null,
  searchCount:g.tiles['1,0'].searchCount});
 async function reopen(){
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
 }
 try{
  const healed=await play(owner);expect(healed.error).toBeFalsy();
  const armed={aldric:6,elara:5,defense:1,symbolUse:1,searchCount:0};
  for(const member of pages)await expect.poll(()=>member.evaluate(snapshot)).toEqual(armed);
  await reopen();
  if(hosted){
   await owner.evaluate(()=>ascRoomTurn33618.adjust(-1,{reason:'prayer-search-last-action'}));
   await expect.poll(()=>owner.evaluate(()=>heroActionCount('Elara'))).toBe(1);
  }
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD051');
  await owner.locator('#resolveSearch').click();
  await owner.waitForFunction(()=>!pSearch);
  const settled={aldric:6,elara:4,defense:null,symbolUse:1,searchCount:1};
  for(const member of pages)await expect.poll(()=>member.evaluate(snapshot)).toEqual(settled);
  await reopen();
  for(const member of pages){
   await expect.poll(()=>member.evaluate(snapshot)).toEqual(settled);
   expect(member.healSummonErrors).toEqual([]);
  }
  await info.attach('physical-symbol-protection',{body:JSON.stringify({hosted,armed,settled}),contentType:'application/json'});
 }finally{await room?.close()}
});
test('Spirit Wolf: two native clients share placement and exact damage, and removal cannot revive after save/load',async({browser},info)=>{
 test.setTimeout(45000);const room=await nativeRoom(browser,'Thorne','H007-006'),[a,b]=room.pages;
 try{const result=await play(a);expect(result?.error).toBeFalsy();for(const page of room.pages){await expect(page.locator('.ascSpiritWolfMarker33627')).toHaveCount(1);await expect.poll(()=>page.evaluate(()=>({hp:g.tiles['0,0'].enemies[0].hp,actions:heroActionCount('Thorne'),pieces:g.heroCreatedPieces3294.filter(p=>p.type==='wolf').length}))).toEqual({hp:4,actions:1,pieces:1})}await a.locator('#defeatSpiritWolf33627').click();for(const page of room.pages){await expect(page.locator('.ascSpiritWolfMarker33627')).toHaveCount(0);await page.evaluate(()=>{applySerializedGameState(serializableGameState());render()});expect(await page.evaluate(()=>!!runtimeHeroState('Thorne').spiritWolf32526)).toBe(false);expect(page.healSummonErrors).toEqual([])}await info.attach('two-client-wolf',{body:JSON.stringify(result),contentType:'application/json'})}finally{await room.close()}
});
test('Shepherd: final Action queues one actor-owned First Visit, preserves both Heroes through peer reconnect, then commits one Encounter reward',async({browser},info)=>{
 test.setTimeout(60000);
 const configure=()=>{const t=g.tiles['1,0'];t.visited=false;t.enc=true;t.encounterLevel=1;g.encDeck=[{...ENCS.find(c=>c.id==='EN009'),fixedSeverity:1}];g.encDiscard=[]};
 const room=await nativeRoom(browser,'Elara','H003-016',configure),[a,b]=room.pages;
 a.on('dialog',d=>d.accept(d.message().includes('recovers 1 Health')?'2':'1'));b.on('dialog',d=>d.dismiss());
 try{
  await a.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'entry-final-action-test'}));for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>heroActionCount('Elara'))).toBe(1);
  const beforeGold=await a.evaluate(()=>g.gold),result=await play(a);expect(result.error).toBeFalsy();
  await a.waitForFunction(()=>pEnc?.roomAuthority3305&&pEnc.card?.id==='EN009');
   expect(await a.evaluate(()=>Number(pEnc.severity??pEnc.roll))).toBe(1);
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({actorX:runtimeHeroState('Elara').x,allyX:g.hero.x,allyHp:g.hp,actions:heroActionCount('Elara'),round:g.round}))).toEqual({actorX:1,allyX:1,allyHp:6,actions:0,round:1});
  expect(await a.evaluate(()=>({hero:pEnc.roomHero3300,tile:pEnc.firstVisitTileKey,visited:g.tiles['1,0'].visited,deck:g.encDeck.filter(c=>c.id==='EN009').length}))).toEqual({hero:'Elara',tile:'1,0',visited:false,deck:0});
  await b.evaluate(()=>mpSocket.close());await b.waitForFunction(()=>!mpConnected());await b.evaluate(()=>mpConnect());await b.waitForFunction(()=>mpJoinReady&&mpConnected());
  await expect.poll(()=>b.evaluate(()=>({actorX:runtimeHeroState('Elara').x,allyX:g.hero.x,allyHp:g.hp,round:g.round}))).toEqual({actorX:1,allyX:1,allyHp:6,round:1});
  await a.locator('#resolveEnc').click();
  for(const page of room.pages){await expect.poll(()=>page.evaluate(()=>({gold:g.gold,visited:g.tiles['1,0'].visited,count:g.encDiscard.filter(c=>c.id==='EN009').length,entry:!!g.healingEntries33627?.Elara}))).toEqual({gold:beforeGold+10,visited:true,count:1,entry:false});expect(page.healSummonErrors).toEqual([])}
  expect(await a.evaluate(()=>triggerFirstVisitIfEligible(g.tiles['1,0'],1,0,'Elara'))).toBe(false);
  expect(await a.evaluate(()=>g.gold)).toBe(beforeGold+10);expect(await a.evaluate(()=>g.encDiscard.filter(c=>c.id==='EN009').length)).toBe(1);
   for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.goldLedger1067?.entries.filter(e=>e.cardId==='EN009'&&e.delta===10).length)).toBe(1);
  await info.attach('canonical-card-entry',{body:JSON.stringify({result,final:await a.evaluate(()=>({round:g.round,visited:g.tiles['1,0'].visited,gold:g.gold,encounters:g.encDiscard.filter(c=>c.id==='EN009').length}))}),contentType:'application/json'});
 }finally{await room.close()}
});
test('Prayer of Restoration: exactly two eligible Heroes both receive their own healing choice',async({page})=>{
 await solo(page,'Elara','H003-013');await page.evaluate(()=>runtimeHeroState('Elara').supportInnateRound=g.round);page.on('dialog',d=>d.accept('1'));
 const result=await play(page);expect(result.error).toBeFalsy();expect(await page.evaluate(()=>({elara:runtimeHeroState('Elara').hp,aldric:g.hp,actions:heroActionCount('Elara'),discard:runtimeHeroState('Elara').discard.filter(c=>c.uid==='healing-summon-card').length}))).toEqual({elara:6,aldric:6,actions:2,discard:1});
});
test('Prayer of Restoration: Consecrated ground allows one chosen Hero both recovery and one selected Condition removal',async({page})=>{
 await solo(page,'Elara','H003-013');await page.evaluate(()=>{runtimeHeroState('Elara').supportInnateRound=g.round;runtimeHeroState('Elara').conditions=['Bleeding','Poisoned'];g.tiles['0,0'].consecratedUntilRound=g.round+1});
 page.on('dialog',d=>d.type()==='confirm'?d.accept():d.accept('1'));const result=await play(page);expect(result.error).toBeFalsy();
 expect(await page.evaluate(()=>({elara:runtimeHeroState('Elara').hp,aldric:g.hp,conditions:runtimeHeroState('Elara').conditions,actions:heroActionCount('Elara')}))).toEqual({elara:7,aldric:7,conditions:['Poisoned'],actions:2});
});
test('Divine Communion: every Hero chooses two distinct options on Consecrated ground',async({page})=>{
 await solo(page,'Elara','H003-014');await page.evaluate(()=>{runtimeHeroState('Elara').supportInnateRound=g.round;g.tiles['0,0'].consecratedUntilRound=g.round+1});
 page.on('dialog',d=>d.accept(d.message().includes('second different')?'2':'1'));const result=await play(page);expect(result.error).toBeFalsy();
 expect(await page.evaluate(()=>({elara:runtimeHeroState('Elara').hp,aldric:g.hp,elaraInspired:runtimeHeroState('Elara').conditions.includes('Inspired'),allyInspired:g.conditions.includes('Inspired'),actions:heroActionCount('Elara')}))).toEqual({elara:8,aldric:8,elaraInspired:true,allyInspired:true,actions:1});
});
test('Guided Path: movement, one chosen Condition removal and Consecrated card draw all resolve',async({page})=>{
 await solo(page,'Elara','H003-015');await page.evaluate(()=>{const h=runtimeHeroState('Elara');h.conditions=['Bleeding','Poisoned'];h.deck=[{id:'H003-001',uid:'guided-draw',name:'Radiant Strike',cost:1,speed:'Action',category:'Attack'}];g.tiles['1,0'].consecratedUntilRound=g.round+1});
 page.on('dialog',d=>d.accept(d.message().includes('effect after moving')?'2':'1'));const result=await play(page);expect(result.error).toBeFalsy();
 expect(await page.evaluate(()=>({x:runtimeHeroState('Elara').x,hp:runtimeHeroState('Elara').hp,conditions:runtimeHeroState('Elara').conditions,drawn:runtimeHeroState('Elara').hand.some(c=>c.uid==='guided-draw'),actions:heroActionCount('Elara')}))).toEqual({x:1,hp:5,conditions:['Poisoned'],drawn:true,actions:2});
});
for(const id of ['H003-015','H003-017'])test(`${id}: canceled movement preserves the card, Actions and all later effects`,async({page})=>{
 await solo(page,'Elara',id);page.on('dialog',d=>d.dismiss());const before=await page.evaluate(()=>JSON.stringify({state:runtimeHeroState('Elara'),tiles:g.tiles,hp:g.hp}));expect(await play(page)).toEqual({cancelled:true});expect(await page.evaluate(()=>JSON.stringify({state:runtimeHeroState('Elara'),tiles:g.tiles,hp:g.hp}))).toBe(before);
});
test('Wings of Mercy: ignores Engagement, heals the selected destination ally and Consecrates the destination',async({page})=>{
 await solo(page,'Elara','H003-017');await page.evaluate(()=>{g.hero.x=1;g.tiles['0,0'].enemies=[encounterEnemy320('E001')]});page.on('dialog',d=>d.accept('1'));const result=await play(page);expect(result.error).toBeFalsy();
 expect(await page.evaluate(()=>({x:runtimeHeroState('Elara').x,hp:runtimeHeroState('Elara').hp,allyHp:g.hp,holy:g.tiles['1,0'].consecratedUntilRound,actions:heroActionCount('Elara')}))).toEqual({x:1,hp:5,allyHp:7,holy:2,actions:1});
});

test('Turret: actual Deploy control, Health/Armor and once-per-turn Fire control',async({page})=>{
 await solo(page,'Mira','H010-009');page.on('dialog',d=>d.accept('1'));
 await page.evaluate(()=>{const e=encounterEnemy320('E001');e.hp=8;e.armor=99;g.tiles['0,0'].enemies=[e]});
 const out=await play(page);expect(out?.error).toBeFalsy();
 expect(await page.evaluate(()=>({hp:g.heroCreatedPieces3294.find(p=>p.type==='turret').hp,armor:g.heroCreatedPieces3294.find(p=>p.type==='turret').armor,actions:heroActionCount('Mira')}))).toEqual({hp:4,armor:1,actions:1});
 await page.locator('#fireTurret33628').click();expect(await page.evaluate(()=>g.tiles['0,0'].enemies[0].hp)).toBe(6);await expect(page.locator('#fireTurret33628')).toBeDisabled();expect(page.healSummonErrors).toEqual([]);
});
test('Turret: two native clients share deployment and one canonical shot',async({browser})=>{
 test.setTimeout(60000);const room=await nativeRoom(browser,'Mira','H010-009',()=>{const e=encounterEnemy320('E001');e.hp=8;e.armor=99;g.tiles['0,0'].enemies=[e]}),[a,b]=room.pages;
 a.on('dialog',d=>d.accept('1'));b.on('dialog',d=>d.dismiss());
 try{const out=await play(a);expect(out?.error).toBeFalsy();for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({pieces:g.heroCreatedPieces3294.filter(p=>p.type==='turret').length,hp:g.heroCreatedPieces3294.find(p=>p.type==='turret')?.hp,actions:heroActionCount('Mira')}))).toEqual({pieces:1,hp:4,actions:1});
 await a.locator('#fireTurret33628').click();for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>g.tiles['0,0'].enemies[0].hp)).toBe(6);
 await expect(a.locator('#fireTurret33628')).toBeDisabled();for(const page of room.pages)expect(page.healSummonErrors).toEqual([]);
 }finally{await room.close()}
});

async function summonRoomSave(page,timeout){
 const at=await page.evaluate(()=>{
  if(!window.summonSavePackets){
   window.summonSavePackets=[];
   const receive=mpHandleMessage;
   mpHandleMessage=function(message){if(message.type==='ROOM_STATE')summonSavePackets.push(message);return receive.apply(this,arguments)};
  }
  const at=summonSavePackets.length;
  mpSend('REQUEST_STATE',{});
  return at;
 });
 await page.waitForFunction(at=>summonSavePackets.length>at,at,{timeout});
 return page.evaluate(at=>summonSavePackets[at].data.game,at);
}

for(const {hero,id} of [{hero:'Kael',id:'H009-009'},{hero:'Mira',id:'H010-014'}]){
 test(`${id}: two native clients see two drawn cards followed by one chosen discard`,async({browser})=>{
  test.setTimeout(120000);
  const room=await test.step('Start the room and claim the acting Hero',()=>nativeRoom(browser,hero,id,()=>{
   const actor=g.partyHeroes[0],body=runtimeHeroState(actor);
   const cards=HERO_RUNTIME_CARDS[actor].filter(card=>card.id!==body.hand[0].id);
   body.hand.push(...cards.slice(0,4).map((card,index)=>({...card,uid:`room-held-${index+1}`})));
   body.deck=cards.slice(4,9).map((card,index)=>({...card,uid:`room-draw-${index+1}`}));
  }));
  const [actor,peer]=room.pages;
  const prompts=[],peerPrompts=[];
  peer.on('dialog',dialog=>{peerPrompts.push(dialog.message());return dialog.dismiss()});
  const projection=body=>({actions:body.actions,hp:body.hp,deck:body.deck.map(card=>card.uid),
   hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)});
  try{
   const before=(await summonRoomSave(actor,25000)).heroRuntimeStates[hero];
   const existing=before.hand.filter(card=>card.uid!=='healing-summon-card');
   expect(before.hand.filter(card=>card.uid==='healing-summon-card')).toHaveLength(1);
   expect(before.deck.length).toBeGreaterThanOrEqual(2);
   expect(before.discard).toEqual([]);
   const options=[...existing,...before.deck.slice(0,2)].map((card,index)=>`${index+1}. ${card.name}`);
   actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.accept(String(options.length))});
   await test.step('Play the card and choose the new discard',()=>play(actor));
   const expected={actions:before.actions-1,hp:before.hp,deck:before.deck.slice(2).map(card=>card.uid),
    hand:[...existing.map(card=>card.uid),before.deck[0].uid],discard:[before.deck[1].uid,'healing-summon-card']};
   // REQUEST_STATE reloads the save into the room. Wait for normal synchronization
   // before reading that save so a stale snapshot cannot interrupt the card commit.
   await Promise.all(room.pages.map(page=>expect.poll(async()=>{
    return projection(await page.evaluate(hero=>runtimeHeroState(hero),hero));
   },{timeout:25000}).toEqual(expected)));
   const saved=await summonRoomSave(peer,25000);
   expect(projection(saved.heroRuntimeStates[hero])).toEqual(expected);
   expect(prompts).toContain(['Choose a card to discard',...options].join('\n'));
   expect(peerPrompts).toEqual([]);
  }finally{await room.close()}
 });
}

for(const {hero,card,name,type} of [
 {hero:'Mira',card:'H010-009',name:'Deploy Turret',type:'turret'},
 {hero:'Thorne',card:'H007-006',name:'Spirit Wolf',type:'wolf'},
])test(`${type==='turret'?'Turret: remains':'Spirit Wolf: expires'} when a real Encounter closes and its reward is claimed`,async({browser},info)=>{
 test.setTimeout(150000);
 const room=await nativeRoom(browser,hero,card,()=>{
  g.encDeck=[structuredClone(ENCS.find(card=>card.id==='EN001'))];
  g.encDiscard=[];
  g.tiles['0,0'].enemies=[];
  g.gold=40;
  g.equipped[partyHeroes().find(hero=>hero==='Mira'||hero==='Thorne')].Weapon='EQ005';
 });
 const [actor,peer]=room.pages;
 actor.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 peer.on('dialog',dialog=>dialog.dismiss());
 const piece=game=>game.heroCreatedPieces3294?.find(p=>p.type===type&&p.owner===hero);
 const remotePiece=page=>page.evaluate(({type,hero})=>g.heroCreatedPieces3294?.find(p=>p.type===type&&p.owner===hero),{type,hero});
 try{
  await actor.evaluate(hero=>startEncounter('Search Card',{x:0,y:0,hero,fixedSeverity:1}),hero);
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN001'&&pEnc.roomAuthority3305);
  await actor.locator('#resolveEnc').click();
  await expect.poll(()=>peer.evaluate(()=>({id:g.activeEncounter320?.id,hp:g.tiles['0,0'].enemies.map(enemy=>enemy.hp)}))).toEqual({id:'EN001',hp:[6]});
  const started=await summonRoomSave(peer),token=started.activeEncounter320.token,claimedGold=started.gold+15;
  const enemyId=started.tiles['0,0'].enemies[0].roomEnemyId3301;
  expect(enemyId).toBeTruthy();

  await actor.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(name)}).click();
  await expect.poll(()=>remotePiece(actor)).toMatchObject({owner:hero,locationKey:'0,0',hp:type==='turret'?4:3});
  if(type==='turret')await actor.locator('#fireTurret33628').click();
  await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>enemy.hp))).toEqual([4]);
  const beforeClose=await remotePiece(peer);
  expect(beforeClose.id).toBeTruthy();
  if(type==='turret')expect(beforeClose.data.firedToken).toBeTruthy();
  else expect(beforeClose.data.encounterToken).toBe(token);

  await expect(actor.locator('#attack')).toBeEnabled();
  await actor.locator('#attack').click();
  await expect.poll(()=>peer.evaluate(()=>({active:g.activeEncounter320,remaining:g.tiles['0,0'].enemies.length,gold:g.gold}))).toEqual({active:null,remaining:0,gold:claimedGold});
  const closed=await summonRoomSave(peer);
  expect(closed.encounterCompletionAuthority33627.closed[token]).toMatchObject({id:'EN001',token,actor:hero,enemyIds:[enemyId]});
  const expected=type==='turret'?beforeClose:undefined;
  expect(piece(closed)).toEqual(expected);
  for(const page of room.pages)await expect.poll(()=>remotePiece(page)).toEqual(expected);

  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascHealingSummons33627);
  await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
  await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  const restored=await summonRoomSave(peer);
  expect(restored.activeEncounter320).toBeNull();
  expect(restored.gold).toBe(claimedGold);
  expect(piece(restored)).toEqual(expected);
  await expect.poll(()=>remotePiece(peer)).toEqual(expected);
  if(type==='turret')expect(restored.heroRuntimeStates.Mira.turret.pieceId33628).toBe(beforeClose.id);
  else expect(restored.heroRuntimeStates.Thorne.spiritWolf32526).toBeUndefined();
  for(const page of room.pages)expect(page.healSummonErrors).toEqual([]);
  await info.attach('authored-encounter-summon-lifetime',{body:JSON.stringify({token,beforeClose,closed:piece(closed),restored:piece(restored),gold:restored.gold}),contentType:'application/json'});
 }finally{await room.close()}
});

test('Rocket Boots: two native clients share two connected moves, one final Action and one discard',async({browser})=>{
 test.setTimeout(45000);
 const configure=()=>{const t=structuredClone(g.tiles['1,0']);t.name='Rocket Boots End';t.id='L007';g.tiles['2,0']=t;};
 const room=await nativeRoom(browser,'Mira','H010-016',configure),[a,b]=room.pages,other=[];
 a.on('dialog',d=>d.type()==='confirm'?d.accept():d.accept(d.message().includes('second connected')?'3':'2'));b.on('dialog',d=>{other.push(d.message());return d.dismiss()});
 try{
  await a.evaluate(()=>ascRoomTurn33618.adjust(-2,{reason:'rocket-final-action-test'}));
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>heroActionCount('Mira'))).toBe(1);
  expect((await play(a)).error).toBeFalsy();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({x:runtimeHeroState('Mira').x,actions:heroActionCount('Mira'),pending:!!runtimeHeroState('Mira').rocketBootsMove1068,discard:runtimeHeroState('Mira').discard.filter(c=>c.uid==='healing-summon-card').length}))).toEqual({x:1,actions:0,pending:true,discard:1});
  await expect(a.locator('#rocketBootsContinue1068')).toBeEnabled();await a.locator('#rocketBootsContinue1068').click();
  for(const page of room.pages){await expect.poll(()=>page.evaluate(()=>({x:runtimeHeroState('Mira').x,actions:heroActionCount('Mira'),pending:!!runtimeHeroState('Mira').rocketBootsMove1068,discard:runtimeHeroState('Mira').discard.filter(c=>c.uid==='healing-summon-card').length}))).toEqual({x:2,actions:0,pending:false,discard:1});expect(page.healSummonErrors).toEqual([])}expect(other).toEqual([]);
 }finally{await room.close()}
});
test('Grand Invention: two native clients receive canonical Turret and Burning even if Armor prevents damage',async({browser})=>{
 test.setTimeout(45000);
 const configure=()=>{const a=encounterEnemy320('E001'),b=encounterEnemy320('E002');Object.assign(a,{name:'Grand Invention Armored',hp:30,maxHp:30,armor:99,conditions:[]});Object.assign(b,{name:'Grand Invention Exposed',hp:30,maxHp:30,armor:0,conditions:[]});g.tiles['0,0'].enemies=[a,b]};
 const room=await nativeRoom(browser,'Mira','H010-020',configure),[a,b]=room.pages;const other=[];
 b.on('dialog',d=>{other.push(d.message());return d.dismiss()});a.on('dialog',d=>d.dismiss());
 try{
  const result=await play(a);expect(result?.error).toBeFalsy();
  for(const page of room.pages){await expect.poll(()=>page.evaluate(()=>({turrets:g.heroCreatedPieces3294.filter(p=>p.type==='turret'&&p.owner==='Mira').length,actions:heroActionCount('Mira'),discard:runtimeHeroState('Mira').discard.filter(c=>c.uid==='healing-summon-card').length,pending:!!runtimeHeroState('Mira').grandInvention1068,burning:g.tiles['0,0'].enemies.filter(e=>ascStatusRules33627.has(e,'Burning')).length,armored:g.tiles['0,0'].enemies.find(e=>e.name==='Grand Invention Armored')?.hp}))).toEqual({turrets:1,actions:0,discard:1,pending:false,burning:2,armored:30});expect(await page.evaluate(()=>g.tiles['0,0'].enemies.find(e=>e.name==='Grand Invention Exposed').hp)).toBeLessThan(30);expect(page.healSummonErrors).toEqual([])}expect(other).toEqual([]);
 }finally{await room.close()}
});

for(const severity of [1,2,3,5])test('EN009 solo: printed severity '+severity+' only awards qualifying Gold and records one local ledger entry',async({page})=>{
 await open(page);await page.waitForFunction(()=>window.ascHotfix1067&&window.ascEncounterDeck33624);
 page.on('dialog',d=>d.type()==='prompt'?d.accept('1'):d.accept());
 const actual=await page.evaluate(async severity=>{
  init('Q003',['Aldric']);lobbySetMultiplayerControls('local','EN009-SOLO','Aldric');lobbyClose();
  const path=LOCS.find(tile=>tile.id==='L001');
  g.tiles['0,0']={...path,revealed:true,visited:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!==path.id);
  g.gold=100;g.encDeck=[{...ENCS.find(c=>c.id==='EN009'),fixedSeverity:severity}];g.encDiscard=[];render();const before=g.gold;
  startEncounter('EN009 severity verification',{x:0,y:0,hero:'Aldric',fixedSeverity:severity});
  const actualSeverity=Number(pEnc?.severity??pEnc?.roll);await resolveEnc();await resolveEnc();
  return {actualSeverity,gold:g.gold-before,discard:g.encDiscard.filter(c=>c.id==='EN009').length,ledger:g.goldLedger1067?.entries.filter(e=>e.cardId==='EN009'&&e.delta===10).length};
 },severity);
 expect(actual).toEqual({actualSeverity:severity,gold:severity<=2?10:0,discard:1,ledger:severity<=2?1:0});expect(page.healSummonErrors).toEqual([]);
});
function configureMiraAttack(){
 const id=runtimeHeroState('Mira').hand.find(c=>c.uid==='healing-summon-card')?.id;
 const make=(eid,name,armor=0,conditions=[])=>({...encounterEnemy320(eid),name,hp:50,max:50,maxHp:50,armor,conditions});
 const a=make('E001','Mira test primary',id==='H010-006'?3:id==='H010-008'?99:0,id==='H010-001'?['Inspired']:id==='H010-008'?['Burning']:[]);
 const b=make('E002','Mira test secondary',id==='H010-007'?99:0,[]);
 g.tiles['0,0'].enemies=[a,b];g.tiles['1,0'].enemies=[make('E003','Mira test adjacent')];
 const m=runtimeHeroState('Mira');if(id==='H010-002'){m.hand.push({...HERO_RUNTIME_CARDS.Mira[0],uid:'mira-cycle-card'});m.deck=[1,2,3,4].map(i=>({...HERO_RUNTIME_CARDS.Mira[0],uid:'mira-draw-'+i}))}
 render();
}
async function miraResult(page){return page.evaluate(()=>{const m=runtimeHeroState('Mira'),e=name=>Object.values(g.tiles).flatMap(t=>t.enemies||[]).find(e=>e.name===name);const first=e('Mira test primary'),second=e('Mira test secondary'),adj=e('Mira test adjacent');return {base:extraAttack('Mira'),actions:heroActionCount('Mira'),x:m.x,discard:m.discard.filter(c=>c.uid==='healing-summon-card').length,cycle:m.discard.some(c=>c.uid==='mira-cycle-card'),discardUids:m.discard.map(c=>c.uid),hand:m.hand.map(c=>c.uid),pending:!!ascHealingSummonsRules33627.grandReceipt(g,'Mira'),primaryHp:first?.hp,secondaryHp:second?.hp,adjacentHp:adj?.hp,primaryConditions:first?.conditions.map(ascStatusRules33627.name)||[],secondaryConditions:second?.conditions.map(ascStatusRules33627.name)||[]}})}
for(const mode of ['solo','multiplayer'])for(const id of ['H010-001','H010-002','H010-003','H010-004','H010-005','H010-006','H010-007','H010-008','H010-015'])test('Mira '+mode+' '+id+': printed damage, target scope, movement and one discard',async({browser,page})=>{
 test.setTimeout(60000);let room=null,actor=page,pages=[page],otherPrompts=[];
 try{
  if(mode==='multiplayer'){room=await nativeRoom(browser,'Mira',id,configureMiraAttack);pages=room.pages;actor=pages[0];pages[1].on('dialog',d=>{otherPrompts.push(d.message());return d.dismiss()})}
  else{await solo(page,'Mira',id);await page.evaluate(configureMiraAttack)}
  const before=await actor.evaluate(()=>({base:extraAttack('Mira'),actions:heroActionCount('Mira'),cost:runtimeHeroState('Mira').hand.find(c=>c.uid==='healing-summon-card').cost,next:runtimeHeroState('Mira').deck[0]?.uid,hand:runtimeHeroState('Mira').hand.map(c=>({id:c.id,uid:c.uid,name:c.name}))}));
  const cycleOptions=before.hand.filter(c=>c.uid!=='healing-summon-card'),cycleIndex=cycleOptions.findIndex(c=>c.uid==='mira-cycle-card');
  if(id==='H010-002')expect(cycleIndex).toBeGreaterThanOrEqual(0);
  const actorPrompts=[];actor.on('dialog',d=>{actorPrompts.push({type:d.type(),message:d.message()});if(d.type()==='confirm')return d.accept();if(d.message().startsWith('Repeating Shot: choose card to discard'))return d.accept(String(cycleIndex+1));return d.accept('1')});
  let result;
  if(id==='H010-002'){
   await actor.locator('#runtimeHeroHand').getByRole('button',{name:/^Repeating Shot/}).click();
   await actor.getByRole('dialog',{name:'Repeating Shot: choose an Enemy'})
    .getByRole('button',{name:/Mira test primary/}).click();
   await actor.getByRole('dialog',{name:'Repeating Shot: discard one card to draw one'})
    .getByRole('button',{name:cycleOptions[cycleIndex].name,exact:true})
    .nth(cycleOptions.slice(0,cycleIndex).filter(card=>card.name===cycleOptions[cycleIndex].name).length).click();
  }else{result=await play(actor);expect(result?.error).toBeFalsy();}
  const base=before.base,expected=id==='H010-001'?[50-base-1,50]:id==='H010-002'||id==='H010-003'?[50-base,50]:id==='H010-004'?[50-base,50-base]:id==='H010-005'?[50-base-2,50]:id==='H010-006'?[50-base,50]:id==='H010-007'?[50-base-2,48]:id==='H010-008'?[48,50-base-3]:[50,50];
  for(const p of pages){
   await expect.poll(async()=>{const v=await miraResult(p);return {pending:v.pending,actions:v.actions,discard:v.discard,x:v.x,hp:[v.primaryHp,v.secondaryHp],adjacent:v.adjacentHp}}).toEqual({pending:false,actions:before.actions-before.cost,discard:1,x:id==='H010-015'?1:0,hp:expected,adjacent:50});
   const v=await miraResult(p);
   if(id==='H010-003')expect(v.primaryConditions).toContain('Shocked');
   if(id==='H010-005')expect(v.primaryConditions).toContain('Burning');
   if(id==='H010-008'){expect(v.primaryConditions).toContain('Burning');expect(v.secondaryConditions).not.toContain('Burning')}
   if(id==='H010-002'){
    const hand=[...before.hand.filter(c=>!['healing-summon-card','mira-cycle-card'].includes(c.uid)).map(c=>c.uid),before.next];
    await expect.poll(async()=>{
     const {cycle,discardUids,hand:actualHand}=await miraResult(p);
     return {cycle,discardUids,hand:actualHand};
    }).toEqual({cycle:true,discardUids:['healing-summon-card','mira-cycle-card'],hand});
    expect(actorPrompts).toEqual([]);
   }
   expect(p.healSummonErrors).toEqual([]);
  }
  expect(otherPrompts).toEqual([]);
 }finally{await room?.close()}
});
test('H010-008 room applies its one Burning Attack bonus before prevention with a stocked Sunhammer',async({browser})=>{
 const configure=()=>{
  const make=(id,armor,conditions)=>({...encounterEnemy320(id),hp:20,max:20,maxHp:20,armor,conditions});
  g.tiles['0,0'].enemies=[make('E031',0,['Burning','Guarded']),make('E002',99,['Burning','Protected','Guarded']),
   make('E001',99,['Guarded'])];
  g.tiles['1,0'].enemies=[make('E003',0,['Burning'])];
  const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ115');
  if(index<0)throw Error('Expected one stocked Sunhammer.');
  stock.splice(index,1);g.equipped.Mira.Weapon='EQ115';
 };
 const room=await nativeRoom(browser,'Mira','H010-008',configure),[actor,peer]=room.pages;
 try{
  await actor.evaluate(()=>{
   window.reactorEvents=[];
   const send=mpSocket.send;
   mpSocket.send=function(payload){
    const message=JSON.parse(payload);
    if(message.type==='COMBAT_COMMAND')reactorEvents.push(...(message.data.enemyEvents1074||[]));
    return send.apply(this,arguments);
   };
  });
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Overloaded Reactor/}).click();
  await expect.poll(()=>peer.evaluate(()=>g.tiles['0,0'].enemies.map(enemy=>[enemy.hp,enemy.conditions]))).toEqual([
   [20,['Burning','Guarded']],[19,['Burning']],[19,['Guarded']],
  ]);
  const events=await actor.evaluate(()=>reactorEvents);
  expect(events.map(event=>event.afterDamage)).toEqual([0,1,1]);
  for(const event of events)expect(event.attack).toMatchObject({equipmentCard1061:'H010-008',isAttack:true,
   overloadedReactor1061:{cardUid:'healing-summon-card',selectedEnemyId:event.enemyId}});
  const saved=await summonRoomSave(peer);
  expect(saved.tiles['1,0'].enemies[0].hp).toBe(20);
  expect(saved.heroRuntimeStates.Mira.discard.filter(card=>card.uid==='healing-summon-card')).toHaveLength(1);
  expect(saved.enemyRules1074.receipts.radiantImpact1061.Mira).toEqual({round:saved.round,eventId:events[1].attack.eventId});
 }finally{await room.close()}
});
test('Rocket Boots single-player: two connected moves on final Action and one discard',async({page})=>{
 await solo(page,'Mira','H010-016');await page.evaluate(()=>{const t=structuredClone(g.tiles['1,0']);t.name='Rocket Boots End';g.tiles['2,0']=t;runtimeHeroState('Mira').actions=1;render()});
 page.on('dialog',d=>d.type()==='confirm'?d.accept():d.accept(d.message().includes('second connected')?'3':'2'));
 expect((await play(page)).error).toBeFalsy();await expect(page.locator('#rocketBootsContinue1068')).toBeEnabled();await page.locator('#rocketBootsContinue1068').click();
 await expect.poll(()=>page.evaluate(()=>({x:runtimeHeroState('Mira').x,actions:heroActionCount('Mira'),discard:runtimeHeroState('Mira').discard.filter(c=>c.uid==='healing-summon-card').length}))).toEqual({x:2,actions:0,discard:1});
});
test('Grand Invention single-player: canonical turret and Burning even when Armor prevents damage',async({page})=>{
 await solo(page,'Mira','H010-020');await page.evaluate(()=>{const a=encounterEnemy320('E001'),b=encounterEnemy320('E002');Object.assign(a,{hp:30,maxHp:30,armor:99,conditions:[]});Object.assign(b,{hp:30,maxHp:30,armor:0,conditions:[]});g.tiles['0,0'].enemies=[a,b];render()});
 expect((await play(page)).error).toBeFalsy();expect(await page.evaluate(()=>({turrets:g.heroCreatedPieces3294.filter(p=>p.type==='turret'&&p.owner==='Mira').length,actions:heroActionCount('Mira'),discard:runtimeHeroState('Mira').discard.filter(c=>c.uid==='healing-summon-card').length,burning:g.tiles['0,0'].enemies.filter(e=>ascStatusRules33627.has(e,'Burning')).length,armored:g.tiles['0,0'].enemies[0].hp}))).toEqual({turrets:1,actions:0,discard:1,burning:2,armored:30});
});

test('Encounter batch: deterministic RNG and clock cannot collapse two identical Goblin spawns in a native room',async({browser})=>{
 test.setTimeout(60000);
 const room=await nativeRoom(browser,'Elara','H003-016',()=>{g.encDeck=[{...ENCS.find(c=>c.id==='EN001'),fixedSeverity:5}];g.encDiscard=[];g.gold=100;g.tiles['0,0'].enemies=[]}),[a,b]=room.pages;
 try{
  await a.evaluate(()=>startEncounter('Batch identity test',{x:0,y:0,hero:'Elara',fixedSeverity:5}));
  await a.waitForFunction(()=>pEnc?.card?.id==='EN001'&&pEnc.roomAuthority3305);
  await a.evaluate(()=>{const now=Date.now();const oldNow=Date.now,oldRandom=Math.random;Date.now=()=>now;Math.random=()=>0.31;return Promise.resolve(resolveEnc()).finally(()=>{Date.now=oldNow;Math.random=oldRandom})});
  for(const p of [a,b])await expect.poll(()=>p.evaluate(()=>({enemies:g.tiles['0,0'].enemies.map(e=>e.workbookId||e.enemyId||e.type).sort(),unique:new Set(g.tiles['0,0'].enemies.map(e=>e.roomEnemyId3301)).size,discard:g.encDiscard.filter(c=>c.id==='EN001').length}))).toEqual({enemies:['E001','E001','E003'],unique:3,discard:1});
 }finally{await room.close()}
});

for(const weapon of ['EQ006','EQ019','EQ115'])test(`${weapon} room applies its effect to Mira’s actual Arc Cannon secondary damage after an absorbed primary Attack`,async({browser})=>{
 test.setTimeout(75000);
 const bloodletter=weapon==='EQ019',sunhammer=weapon==='EQ115',damage=weapon==='EQ006'?3:2;
 const configure=weapon=>{
  const primary=encounterEnemy320('E031'),secondary=encounterEnemy320('E002');
  Object.assign(primary,{name:'Arc Cannon protected primary',hp:20,maxHp:20,armor:0});
  Object.assign(secondary,{name:'Arc Cannon secondary',hp:10,maxHp:10,armor:0});
  if(weapon==='EQ115'){
   primary.conditions=['Guarded'];secondary.conditions=['Guarded'];
   const stock=g.equipmentDecks.Rare,index=stock.indexOf(weapon);
   if(index<0)throw Error('Expected one stocked Sunhammer.');
   stock.splice(index,1);
  }else g.equipmentDecks.Epic=g.equipmentDecks.Epic.filter(id=>id!==weapon);
  g.tiles['0,0'].enemies=[primary,secondary];
  g.equipped.Mira.Weapon=weapon;
 };
 const room=await nativeRoom(browser,'Mira','H010-007',configure,weapon),[actor,peer]=room.pages;
 actor.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 peer.on('dialog',dialog=>dialog.dismiss());
 try{
  await actor.evaluate(()=>{
   window.arcCannonCombatEvents=[];
   const send=mpSocket.send;
   mpSocket.send=function(payload){
    const message=JSON.parse(payload);
    if(message.type==='COMBAT_COMMAND')arcCannonCombatEvents.push(...(message.data.enemyEvents1074||[]));
    return send.apply(this,arguments);
   };
  });
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Arc Cannon/}).click();
  await expect.poll(()=>peer.evaluate(()=>({
   hp:g.tiles['0,0'].enemies.map(enemy=>enemy.hp),
   burning:g.tiles['0,0'].enemies.some(enemy=>ascStatusRules33627.has(enemy,'Burning')),
   actions:heroActionCount('Mira'),conditions:g.tiles['0,0'].enemies.map(enemy=>enemy.conditions),
  }))).toEqual({hp:[20,10-damage],burning:false,actions:1,conditions:[sunhammer?['Guarded']:[],bloodletter?['Bleeding']:[]]});
  const events=await actor.evaluate(()=>arcCannonCombatEvents);
  expect(events).toContainEqual(expect.objectContaining({incoming:2,afterDamage:damage,attack:expect.objectContaining({
   attackerId:'Mira',attackerKind:'hero',isAttack:false,weaponAttack:false,
  })}));
  const canonical=await summonRoomSave(peer);
  if(bloodletter)expect(canonical.tiles['0,0'].enemies[1].statusDurations33628.Bleeding.duration).toBe('Until removed.');
  else if(sunhammer){
   const secondary=canonical.tiles['0,0'].enemies[1],unit=canonical.heroRuntimeStates.Mira;
   const receipt=events.find(event=>event.attack.miraArcCannon1061);
   expect(receipt).toMatchObject({enemyId:secondary.roomEnemyId3301,incoming:2,afterDamage:2,
    attack:{equipmentCard1061:'H010-007',miraArcCannon1061:{receiptId:expect.any(String),cardUid:'healing-summon-card'}}});
   expect(unit.miraAttack1069).toBeUndefined();
   expect(unit.discard.filter(card=>card.uid==='healing-summon-card')).toHaveLength(1);
   expect(canonical.enemyRules1074.receipts.radiantImpact1061.Mira).toEqual({round:canonical.round,eventId:receipt.attack.eventId});
  }
  else expect(canonical.enemyRules1074.receipts.flamingLongsword1061).toMatchObject({blazing:['EQ006'],ignite:{}});
 }finally{await room.close()}
});

for(const lethal of [false,true])test(`EQ115 Arc Cannon keeps its chosen different Enemy after ${lethal?'lethal':'surviving'} Bodyguard interception`,async({browser},info)=>{
 const room=await nativeRoom(browser,'Mira','H010-007',lethal=>{
  const leader=encounterEnemy320('E032'),guard=encounterEnemy320('E018'),second=encounterEnemy320('E002');
  Object.assign(leader,{name:'Arc Cannon original leader',hp:25,max:25,maxHp:25});
  Object.assign(guard,{name:'Arc Cannon actual interceptor',hp:lethal?1:25,max:25,maxHp:25,conditions:['Guarded']});
  Object.assign(second,{name:'Arc Cannon chosen secondary',hp:10,max:10,maxHp:10,conditions:['Guarded']});
  g.tiles['0,0'].enemies=[leader,guard,second];
  const deck=g.equipmentDecks.Rare,index=deck.indexOf('EQ115');
  if(index<0)throw new Error('Sunhammer stock missing.');
  deck.splice(index,1);addInventoryItem('Mira','EQ115','equipment',1);equipInventoryItem('Mira','equipment:EQ115');
 },lethal),[actor,peer]=room.pages;
 actor.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const target=dialog.message().includes('second Enemy')?'Arc Cannon chosen secondary':'Arc Cannon original leader';
  const option=dialog.message().split(/\r?\n|\\n/).find(line=>/^\s*\d+\./.test(line)&&line.includes(target));
  return option?dialog.accept(option.match(/^\s*(\d+)/)[1]):dialog.dismiss();
 });
 peer.on('dialog',dialog=>dialog.dismiss());
 const read=async()=>{
  const game=await summonRoomSave(peer),unit=game.heroRuntimeStates.Mira;
  return {enemies:Object.fromEntries(game.tiles['0,0'].enemies.map(enemy=>[enemy.name,{hp:enemy.hp,conditions:enemy.conditions}])),
   discard:unit.discard.filter(card=>card.uid==='healing-summon-card').length,actions:unit.actions,pending:unit.miraAttack1069??null};
 };
 try{
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Arc Cannon/}).click();
  await expect.poll(read).toMatchObject({actions:1,discard:1,pending:null,enemies:{
   'Arc Cannon original leader':{hp:25,conditions:[]},'Arc Cannon chosen secondary':{hp:8,conditions:['Guarded']},
  }});
  const result=await read(),guard=result.enemies['Arc Cannon actual interceptor'];
  if(lethal)expect(guard).toBeUndefined();
  else{expect(guard.hp).toBeLessThan(25);expect(guard.conditions).toEqual([]);}
  await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
  await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpConnected()&&mpJoinReady);
  await expect.poll(read).toEqual(result);
  await info.attach('arc-cannon-bodyguard-outcome',{body:JSON.stringify({lethal,result},null,2),contentType:'application/json'});
 }finally{await room.close()}
});

async function chooseArcaneMissileTargets(page,primary,secondary){
 await page.getByRole('dialog',{name:'Arcane Missile: choose an Enemy'}).getByRole('button',{name:primary,exact:true}).click();
 await page.getByRole('dialog',{name:'Arcane Missile: choose a different Enemy for 1 damage'})
  .getByRole('button',{name:secondary,exact:true}).click();
}

test('EQ006 solo Blazing Strike can follow Arcane Missile’s direct second hit',async({page})=>{
 await solo(page,'Vaelis','H004-002',['Vaelis']);
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.evaluate(()=>{
  const primary=encounterEnemy320('E031'),secondary=encounterEnemy320('E002');
  Object.assign(primary,{name:'Arcane Missile protected primary',hp:20,maxHp:20,armor:0});
  Object.assign(secondary,{name:'Arcane Missile secondary',hp:10,maxHp:10,armor:0});
  Object.assign(g.tiles['0,0'],{enemies:[],arcaneUntilRound:g.round});
  g.tiles['1,0'].enemies=[primary,secondary];
  g.equipped.Vaelis.Weapon='EQ006';
  g.equipmentDecks.Epic=g.equipmentDecks.Epic.filter(id=>id!=='EQ006');
  render();
 });
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Missile/}).click();
 await chooseArcaneMissileTargets(page,'Arcane Missile protected primary','Arcane Missile secondary');
 await expect.poll(()=>page.evaluate(()=>({
  hp:g.tiles['1,0'].enemies.map(enemy=>enemy.hp),
  burning:g.tiles['1,0'].enemies.some(enemy=>ascStatusRules33627.has(enemy,'Burning')),
  receipt:g.enemyRules1074.receipts.flamingLongsword1061,
 }))).toMatchObject({hp:[20,8],burning:false,receipt:{blazing:['EQ006'],ignite:{}}});

});


test('EQ019 room Arcane Missile wounds the distinct surviving Enemy after the primary Attack is absorbed',async({browser})=>{
 test.setTimeout(45000);
 const configure=()=>{
  const primary=encounterEnemy320('E031'),secondary=encounterEnemy320('E002');
  Object.assign(primary,{name:'Arcane Missile protected primary',hp:20,maxHp:20,armor:0});
  Object.assign(secondary,{name:'Arcane Missile secondary',hp:10,maxHp:10,armor:0});
  Object.assign(g.tiles['0,0'],{enemies:[],arcaneUntilRound:g.round});
  g.tiles['1,0'].enemies=[primary,secondary];
  const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ019');
  if(index<0)throw Error('Bloodletter Axe stock missing.');
  deck.splice(index,1);addInventoryItem('Vaelis','EQ019','equipment',1);equipInventoryItem('Vaelis','equipment:EQ019');
 };
 const room=await nativeRoom(browser,'Vaelis','H004-002',configure),[actor,peer]=room.pages;
 actor.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 peer.on('dialog',dialog=>dialog.dismiss());
 try{
  await actor.evaluate(()=>{
   window.missileCombatProof=[];
   const send=mpSocket.send;
   mpSocket.send=function(payload){
    const message=JSON.parse(payload);
    if(message.type==='COMBAT_COMMAND')missileCombatProof.push({events:message.data.enemyEvents1074,claim:message.data.weaponAttack33621?.arcaneMissile1061});
    return send.apply(this,arguments);
   };
  });
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Missile/}).click();
  await chooseArcaneMissileTargets(actor,'Arcane Missile protected primary','Arcane Missile secondary');
  await expect.poll(()=>peer.evaluate(()=>({
   hp:g.tiles['1,0'].enemies.map(enemy=>enemy.hp),conditions:g.tiles['1,0'].enemies.map(enemy=>enemy.conditions),
   discard:runtimeHeroState('Vaelis').discard.filter(card=>card.uid==='healing-summon-card').length,
  }))).toEqual({hp:[20,9],conditions:[[],['Bleeding']],discard:1});
  const history=await actor.evaluate(()=>missileCombatProof);
  const paid=history.find(entry=>entry.claim);
  expect(paid?.events).toEqual(expect.arrayContaining([
   expect.objectContaining({afterDamage:0,attack:expect.objectContaining({eventId:paid?.claim.primaryEventId,isAttack:true})}),
   expect.objectContaining({incoming:1,afterDamage:1,attack:expect.objectContaining({
    eventId:paid?.claim.secondaryEventId,attackerId:'Vaelis',isAttack:false,arcaneMissileSecond1061:true})}),
  ]));
  const canonical=await summonRoomSave(peer);
  expect(canonical.tiles['1,0'].enemies[1].statusDurations33628.Bleeding.duration).toBe('Until removed.');
 }finally{await room.close()}
});

const sunhammerSecondaries=[
 {hero:'Vaelis',card:'H004-002',name:'Arcane Missile'},
 {hero:'Vaelis',card:'H004-004',name:'Arcane Surge'},
 {hero:'Malachar',card:'H011-009',name:'Combustion'},
];
for(const {hero,card,name} of sunhammerSecondaries)test(`EQ115 Sunhammer attributes the native ${name} secondary in a hosted room`,async({browser},info)=>{
 const missile=card==='H004-002',combustion=card==='H011-009';
 const room=await nativeRoom(browser,hero,card,({hero,missile,combustion})=>{
  const primary=encounterEnemy320(missile?'E031':'E001'),secondary=encounterEnemy320('E002');
  Object.assign(primary,{name:'Sunhammer primary',hp:combustion?1:20,max:20,maxHp:20,armor:0});
  Object.assign(secondary,{name:'Sunhammer secondary',hp:10,max:10,maxHp:10,armor:0,conditions:['Guarded']});
  const other=encounterEnemy320('E002');Object.assign(other,{name:'Sunhammer other Location',hp:10,max:10,maxHp:10});
  Object.assign(g.tiles['0,0'],{enemies:[other],arcaneUntilRound:combustion?0:g.round,consecratedUntilRound:g.round+1});
  g.tiles['1,0'].enemies=[primary,secondary];
  const deck=g.equipmentDecks.Rare,index=deck.indexOf('EQ115');
  if(index<0)throw Error('Sunhammer stock missing.');
  deck.splice(index,1);addInventoryItem(hero,'EQ115','equipment',1);equipInventoryItem(hero,'equipment:EQ115');
 },{hero,missile,combustion}),[actor,peer]=room.pages;
 actor.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const target=dialog.message().includes('another Enemy')?'Sunhammer secondary':'Sunhammer primary';
  const option=dialog.message().split(/\r?\n|\\n/).find(line=>/^\s*\d+\./.test(line)&&line.includes(target));
  return option?dialog.accept(option.match(/^\s*(\d+)/)[1]):dialog.dismiss();
 });
 peer.on('dialog',dialog=>dialog.dismiss());
 try{
  await actor.evaluate(()=>{
   window.sunhammerDirectEvents=[];
   const send=mpSocket.send;
   mpSocket.send=function(payload){
    const message=JSON.parse(payload);
    if(message.type==='COMBAT_COMMAND')sunhammerDirectEvents.push(...(message.data.enemyEvents1074||[]));
    return send.apply(this,arguments);
   };
  });
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(name)}).click();
  if(missile)await chooseArcaneMissileTargets(actor,'Sunhammer primary','Sunhammer secondary');
  const result=async()=>{
   const game=await summonRoomSave(peer),body=game.heroRuntimeStates[hero];
   return {actions:body.actions,discard:body.discard.filter(card=>card.uid==='healing-summon-card').length,
    hp:game.tiles['1,0'].enemies.map(enemy=>[enemy.name,enemy.hp,enemy.conditions]),other:game.tiles['0,0'].enemies[0].hp,
    used:game.enemyRules1074.receipts.radiantImpact1061?.[hero]?.eventId};
  };
  const survivors=combustion?[['Sunhammer secondary',7,['Guarded']]]:
   [['Sunhammer primary',missile?20:expect.any(Number),[]],['Sunhammer secondary',8,missile?[]:['Guarded']]];
  await expect.poll(result).toMatchObject({actions:combustion?1:2,discard:1,other:10,used:expect.any(String),hp:survivors});
  const measured=await result(),events=await actor.evaluate(()=>sunhammerDirectEvents);
  const primary=events.find(event=>event.attack?.isAttack),secondary=events.find(event=>event.attack?.isAttack===false);
  expect(secondary).toMatchObject({incoming:combustion?2:1,afterDamage:combustion?3:2,attack:{attackerId:hero,isAttack:false,weaponAttack:false}});
  expect(measured.used).toBe(missile?secondary.attack.eventId:primary.attack.eventId);
  await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
  await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpConnected()&&mpJoinReady);
  await expect.poll(result).toEqual(measured);
  await info.attach('sunhammer-direct-hero-card-source',{body:JSON.stringify({hero,card,measured,primary,secondary},null,2),contentType:'application/json'});
 }finally{
  const wire=await actor.evaluate(()=>window.sunhammerDirectEvents||[]);
  await info.attach('sunhammer-owned-wire-damage',{body:JSON.stringify(wire),contentType:'application/json'});
  await room.close();
 }
});

function prepareSharedCaveInMovement(settings){
 const rocket=settings?.rocket===true;
 const mine=structuredClone(LOCS.find(tile=>tile.id==='L018'));
 const cavern=structuredClone(LOCS.find(tile=>tile.id==='L026'));
 const echo=rocket?structuredClone(LOCS.find(tile=>tile.id==='L034')):null;
 const route=echo?[mine,cavern,echo]:[mine,cavern];
 for(const tile of route)Object.assign(tile,{revealed:true,visited:true,enc:false,enemies:[],
  revealResolved:true,firstVisitTriggered:true,firstVisitUsed:true,searchCount:0,searchLimit:1});
 Object.assign(mine,{rubble1058:true,rubbleIntroducedDifficultTerrain1058:true,
  traits:[...mine.traits,'Difficult Terrain']});
 g.tiles=Object.fromEntries(route.map((tile,index)=>[`${index},0`,tile]));
 g.pool=g.pool.filter(tile=>!route.some(placed=>placed.id===tile.id));
 g.round=10;
 Object.assign(g.campaign,{currentQuest:'Q009',activeEvent:'WE003',questStatus:{Q009:'Available'}});
 g.searchDeck=[{...SEARCH.find(card=>card.id==='SD058'),uid:'movement-shared-cave-in'}];
 g.partySearchDiscard1058=[];
 if(settings?.wings){
  mine.rubbleSearch=true;mine.searchCount=1;mine.enemies=[encounterEnemy320('E001')];
  g.partySearchDiscard1058=g.searchDeck.splice(0);
  g.hero.x=1;g.hero.y=0;g.hp=4;g.conditions=['Bleeding','Poisoned'];
 }
 if(!ascEnemyWorld1074.openRevealedConnection(g,'0,0','1,0'))throw Error('Abandoned Mine must connect to Crystal Cavern.');
 if(echo&&!ascEnemyWorld1074.openRevealedConnection(g,'1,0','2,0'))throw Error('Crystal Cavern must connect to Echoing Chamber.');
 render();
}
function sharedCaveInMovementView(actor){
 const hero=runtimeHeroState(actor),mine=g.tiles['0,0'];
 return {quest:g.campaign.currentQuest,position:[hero.x,hero.y],hp:hero.hp,actions:hero.actions,
  hand:hero.hand.map(card=>card.uid),discard:hero.discard.map(card=>card.uid),
  weak:!!mine.rubble1058,rubble:mine.rubbleSearch===true,traits:mine.traits,searches:mine.searchCount,
  searchDiscard:(g.partySearchDiscard1058||[]).map(card=>card.id),rocketBonus:!!hero.rocketBootsBonus1068,
  rocketPending:!!hero.rocketBootsMove1068};
}
async function chooseGuidedPath(page,destination){
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Guided Path/}).click();
 await page.getByRole('dialog',{name:/Guided Path: choose connected Location/}).getByRole('button',{name:destination,exact:true}).click();
 await page.getByRole('dialog',{name:'Guided Path: choose the effect after moving'}).getByRole('button',{name:'Recover Health',exact:true}).click();
}
async function chooseGrappleLauncher(page,destination){
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Grapple Launcher/}).click();
 await page.getByRole('dialog',{name:'Grapple Launcher: choose connected revealed Location'})
  .getByRole('button',{name:destination,exact:true}).click();
}
for(const {actor,id,name,choose,recovery,attachment} of [
 {actor:'Elara',id:'H003-015',name:'Guided Path',choose:chooseGuidedPath,recovery:1,attachment:'guided-path-shared-rubble'},
 {actor:'Mira',id:'H010-015',name:'Grapple Launcher',choose:chooseGrappleLauncher,recovery:0,attachment:'grapple-launcher-shared-rubble'},
])for(const hosted of [false,true])test(`${id} ${name} clears SD058 shared Rubble after a paid Search in ${hosted?'two clients':'solo'}`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,actor,id,prepareSharedCaveInMovement):null;
 if(!room){await solo(page,actor,id);await page.evaluate(prepareSharedCaveInMovement);}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const check=(client,snapshot)=>expect.poll(()=>client.evaluate(sharedCaveInMovementView,actor)).toEqual(snapshot);
 try{
  const initial=await owner.evaluate(sharedCaveInMovementView,actor);
  expect(initial).toMatchObject({quest:'Q009',position:[0,0],actions:3,weak:true,rubble:false,searches:0,searchDiscard:[],rocketBonus:false});
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD058');
  await owner.locator('#resolveSearch').click();
  const staged={...initial,actions:2,rubble:true,searches:1,searchDiscard:['SD058']};
  for(const client of pages)await check(client,staged);
  await choose(owner,'Crystal Cavern');
  const settled={...staged,position:[1,0],actions:0,hp:initial.hp+recovery,weak:false,rubble:false,
   traits:initial.traits.filter(trait=>trait!=='Difficult Terrain'),
   hand:initial.hand.filter(uid=>uid!=='healing-summon-card'),discard:[...initial.discard,'healing-summon-card']};
  for(const client of pages)await check(client,settled);
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await check(peer??owner,settled);
  for(const client of pages)expect(client.healSummonErrors).toEqual([]);
  await info.attach(attachment,{body:JSON.stringify({actor,hosted,initial,staged,settled}),contentType:'application/json'});
 }finally{await room?.close()}
});

for(const hosted of [false,true])test(`H010-016 Rocket Boots pays SD058 shared Rubble once and completes both steps in ${hosted?'two clients':'solo'}`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const settings={rocket:true};
 const room=hosted?await nativeRoom(browser,'Mira','H010-016',prepareSharedCaveInMovement,settings):null;
 if(!room){await solo(page,'Mira','H010-016');await page.evaluate(prepareSharedCaveInMovement,settings);}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const read=client=>client.evaluate(sharedCaveInMovementView,'Mira');
 const check=(client,snapshot)=>expect.poll(()=>read(client)).toEqual(snapshot);
 try{
  const initial=await read(owner);
  expect(initial).toMatchObject({quest:'Q009',position:[0,0],actions:3,weak:true,rubble:false,rocketBonus:false,rocketPending:false});
  await owner.locator('#search').click();
  await owner.waitForFunction(()=>pSearch?.card?.id==='SD058');
  await owner.locator('#resolveSearch').click();
  const armed={...initial,actions:2,rubble:true,searches:1,searchDiscard:['SD058']};
  for(const client of pages)await check(client,armed);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Rocket Boots/}).click();
  await owner.getByRole('dialog',{name:/Rocket Boots: choose your first connected Location/})
   .getByRole('button',{name:'Crystal Cavern',exact:true}).click();
  await owner.getByRole('dialog',{name:'Rocket Boots',exact:true})
   .getByRole('button',{name:'Offer a second Move after entry',exact:true}).click();
  const first={...armed,position:[1,0],actions:0,weak:false,rubble:false,rocketBonus:true,rocketPending:true,
   traits:initial.traits.filter(trait=>trait!=='Difficult Terrain'),
   hand:initial.hand.filter(uid=>uid!=='healing-summon-card'),discard:[...initial.discard,'healing-summon-card']};
  for(const client of pages)await check(client,first);
  await owner.locator('#rocketBootsContinue1068').click();
  await owner.getByRole('dialog',{name:'Rocket Boots: choose your second connected Location'})
   .getByRole('button',{name:'Echoing Chamber',exact:true}).click();
  if(peer)await expect.poll(()=>owner.evaluate(()=>ascRoomTurn33618.state()?.passed?.Mira)).toBe(true);
  const {rocketBonus,...firstMovement}=first;
  const settled={...firstMovement,position:[2,0],rocketPending:false};
  for(const client of pages)await expect.poll(()=>read(client)).toMatchObject(settled);
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>read(peer??owner)).toMatchObject(settled);
  for(const client of pages)expect(client.healSummonErrors).toEqual([]);
  await info.attach('rocket-boots-shared-rubble',{body:JSON.stringify({hosted,initial,armed,first,settled}),contentType:'application/json'});
 }finally{await room?.close()}
});

test('H003-015 Guided Path heals Elara and does not draw on ordinary ground in a rejoined room',async({browser})=>{
 const room=await nativeRoom(browser,'Elara','H003-015',()=>{
  const actor=g.heroRuntimeStates.Elara;
  actor.hp=4;
  actor.deck=HERO_RUNTIME_CARDS.Elara.slice(0,4).map((card,index)=>({...card,uid:'guided-unholy-draw-'+index}));
 });
 const [actor,peer]=room.pages;
 try{
  const view=()=>{const h=runtimeHeroState('Elara');return {x:h.x,hp:h.hp,actions:h.actions,hand:h.hand.map(card=>card.uid),
   deck:h.deck.map(card=>card.uid),discard:h.discard.map(card=>card.uid)}};
  const before=await actor.evaluate(view);
  expect(before.deck.length).toBeGreaterThan(0);
  await chooseGuidedPath(actor,'Healing Summons Test Glade');
  const expected={...before,x:1,hp:before.hp+1,actions:before.actions-1,
   hand:before.hand.filter(uid=>uid!=='healing-summon-card'),discard:[...before.discard,'healing-summon-card']};
  for(const page of room.pages)await expect.poll(()=>page.evaluate(view)).toEqual(expected);
  await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
  await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
  await expect.poll(()=>peer.evaluate(view)).toEqual(expected);
 }finally{await room.close()}
});

for(const hosted of [false,true])test(`H003-017 Wings of Mercy clears saved SD058 shared Rubble while Engaged in ${hosted?'two clients':'solo'}`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const settings={wings:true};
 const room=hosted?await nativeRoom(browser,'Elara','H003-017',prepareSharedCaveInMovement,settings):null;
 if(!room){await solo(page,'Elara','H003-017');await page.evaluate(prepareSharedCaveInMovement,settings);}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const view=()=>{
  const hero=runtimeHeroState('Elara'),mine=g.tiles['0,0'],ground=g.tiles['1,0'].consecratedAuthority33627;
  return {position:[hero.x,hero.y],actions:hero.actions,hp:hero.hp,hand:hero.hand.map(card=>card.uid),discard:hero.discard.map(card=>card.uid),
   allyHealth:g.hp,allyConditions:g.conditions,allyPosition:[g.hero.x,g.hero.y],
   weak:!!mine.rubble1058,rubble:!!mine.rubbleSearch,traits:mine.traits,hostile:mine.enemies[0]?.hp,
   searches:mine.searchCount,searchDiscard:g.partySearchDiscard1058.map(card=>card.id),holy:ground?.active===true};
 };
 const check=(client,expected)=>expect.poll(()=>client.evaluate(view)).toEqual(expected);
 try{
  const initial=await owner.evaluate(view);
  expect(initial).toMatchObject({position:[0,0],actions:3,allyPosition:[1,0],allyHealth:4,weak:true,rubble:true,
   hostile:expect.any(Number),searches:1,searchDiscard:['SD058'],holy:false});
  expect(initial.hostile).toBeGreaterThan(0);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/Wings of Mercy/}).click();
  await owner.getByRole('dialog',{name:/^Wings of Mercy: choose connected Location/})
   .getByRole('button',{name:'Crystal Cavern',exact:true}).click();
  await owner.getByRole('dialog',{name:'Wings of Mercy: choose the effect after moving'})
   .getByRole('button',{name:hosted?'Recover Health':'Remove Condition',exact:true}).click();
  if(hosted)await owner.getByRole('dialog',{name:/^Wings of Mercy: choose allied Hero in the destination/})
   .getByRole('button',{name:/Aldric/}).click();
  else await owner.getByRole('dialog',{name:/^Wings of Mercy: choose Condition on/})
   .getByRole('button',{name:'Remove Poisoned',exact:true}).click();
  const effects=hosted?{allyHealth:6}:{allyConditions:['Bleeding']};
  const settled={...initial,position:[1,0],actions:0,weak:false,rubble:false,holy:true,...effects,
   traits:initial.traits.filter(trait=>trait!=='Difficult Terrain'),
   hand:initial.hand.filter(uid=>uid!=='healing-summon-card'),discard:[...initial.discard,'healing-summon-card']};
  for(const client of pages)await check(client,settled);
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await check(peer??owner,settled);
  for(const client of pages)expect(client.healSummonErrors).toEqual([]);
  await info.attach('wings-of-mercy-shared-rubble',{body:JSON.stringify({hosted,initial,settled}),contentType:'application/json'});
 }finally{await room?.close()}
});

test('H003-017 Wings of Mercy cleanses every eligible destination ally and consecrates until Elara’s next turn',async({page})=>{
 await solo(page,'Elara','H003-017',['Elara','Aldric','Lyra','Thorne']);
 await page.evaluate(()=>{
  g.hero.x=1;g.conditions=['Bleeding','Poisoned'];g.lyra.x=1;g.lyra.conditions=['Burning','Rooted'];
  g.heroRuntimeStates.Thorne.conditions=['Poisoned'];
  g.tiles['0,0'].enemies=[encounterEnemy320('E001')];
 });
 page.on('dialog',dialog=>dialog.accept(dialog.message().includes('effect after moving')?'2':'1'));
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Wings of Mercy/}).click();
 await expect.poll(()=>page.evaluate(()=>({
  x:runtimeHeroState('Elara').x,actions:runtimeHeroState('Elara').actions,
  discard:runtimeHeroState('Elara').discard.map(card=>card.uid),aldric:g.conditions,lyra:g.lyra.conditions,
  other:g.heroRuntimeStates.Thorne.conditions,holy:g.tiles['1,0'].consecratedAuthority33627,
 }))).toMatchObject({x:1,actions:1,discard:['healing-summon-card'],aldric:['Poisoned'],lyra:['Rooted'],
  other:['Poisoned'],holy:{owner:'Elara',cardId:'H003-017',active:true}});
});

test('H007-006 Spirit Wolf replaces an existing Wolf and only hits the chosen Enemy in Thorne’s Location',async({page})=>{
 await solo(page,'Thorne','H007-006');
 await page.evaluate(()=>{
  const creature=g.tiles['0,0'].enemies[0],other=encounterEnemy320('E002');
  Object.assign(other,{name:'Selected goblin',hp:10,maxHp:10,armor:99});
  g.tiles['0,0'].enemies.push(other);
  g.tiles['1,0'].enemies=[{...structuredClone(creature),name:'Remote goblin'}];
  const old={id:'previous-wolf',type:'wolf',name:'Spirit Wolf',owner:'Thorne',locationKey:'1,0',hp:1,maxHp:3,armor:0,data:{}};
  g.heroCreatedPieces3294=[old];
  const body=runtimeHeroState('Thorne');
  body.spiritWolf32526={x:1,y:0,hp:1,damage:2,pieceId33627:old.id};
  render();
 });
 page.on('dialog',dialog=>dialog.accept('2'));
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Spirit Wolf/}).click();
 const after=await page.evaluate(()=>({wolf:g.heroCreatedPieces3294.filter(piece=>piece.type==='wolf'),
  enemyHp:g.tiles['0,0'].enemies.map(enemy=>enemy.hp),remote:g.tiles['1,0'].enemies[0].hp,
  discard:runtimeHeroState('Thorne').discard.map(card=>card.uid),actions:runtimeHeroState('Thorne').actions}));
 expect(after).toMatchObject({wolf:[{owner:'Thorne',locationKey:'0,0',hp:3,maxHp:3,armor:0}],
  enemyHp:[6,8],remote:6,discard:['healing-summon-card'],actions:1});
 expect(after.wolf[0].id).not.toBe('previous-wolf');
});

test('H010-009 cannot deploy a second Turret, and the existing Turret fires on a same-Round extra turn',async({browser})=>{
 const room=await nativeRoom(browser,'Mira','H010-009',()=>{
  const e=encounterEnemy320('E001');
  Object.assign(e,{hp:14,maxHp:14,armor:99});g.tiles['0,0'].enemies=[e];
  const actor=g.heroRuntimeStates.Mira,held=actor.hand[0];
  actor.hand.push({...held,uid:'second-physical-turret'});
  addInventoryItem('Mira','LT150');
 });
 const [actor,peer]=room.pages;
 actor.on('dialog',dialog=>dialog.accept('1'));
 try{
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Deploy Turret/}).first().click();
  await expect(actor.locator('#fireTurret33628')).toBeEnabled();await actor.locator('#fireTurret33628').click();
  await expect(actor.locator('#fireTurret33628')).toBeDisabled();
  const snapshot=()=>({round:g.round,hp:g.tiles['0,0'].enemies[0].hp,actor:runtimeHeroState('Mira').actions,
   turret:g.heroCreatedPieces3294.filter(piece=>piece.type==='turret').map(piece=>piece.id),
   token:g.heroCreatedPieces3294.find(piece=>piece.type==='turret')?.data.firedToken,
   second:runtimeHeroState('Mira').hand.some(card=>card.uid==='second-physical-turret')});
  await expect.poll(()=>peer.evaluate(snapshot)).toMatchObject({hp:12,actor:1,second:true});
  const initial=await peer.evaluate(snapshot);
  await actor.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
  await expect.poll(()=>peer.evaluate(snapshot)).toMatchObject({round:initial.round,hp:12,actor:3,turret:initial.turret,second:true});
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Deploy Turret/}).first().click();
  await expect.poll(()=>actor.evaluate(snapshot)).toMatchObject({hp:12,actor:3,turret:initial.turret,second:true});
  await expect(actor.locator('#fireTurret33628')).toBeEnabled();await actor.locator('#fireTurret33628').click();
  await expect.poll(()=>peer.evaluate(snapshot)).toMatchObject({round:initial.round,hp:10,actor:3,turret:initial.turret,second:true});
  expect((await peer.evaluate(snapshot)).token).not.toBe(initial.token);
 }finally{await room.close()}
});

for(const hosted of [false,true])test(`H010-011 Emergency Repair restores exactly two Health to only the selected ${hosted?'room Construct':'solo Hero'}`,async({browser,page})=>{
 let room,actor=page;
 const configure=()=>{
  g.hp=3;
  const turret={id:'repair-turret',type:'turret',owner:'Mira',name:'Repairable Turret',locationKey:'0,0',hp:1,maxHp:4,armor:1,data:{}};
  g.heroCreatedPieces3294=[turret];
  g.heroRuntimeStates.Mira.turret={x:0,y:0,hp:1,damage:2,pieceId33628:turret.id};
  render();
 };
 if(hosted){room=await nativeRoom(browser,'Mira','H010-011',configure);[actor]=room.pages}
 else{await solo(actor,'Mira','H010-011');await actor.evaluate(configure)}
 try{
  const options=[];
  actor.on('dialog',dialog=>{
   options.push(dialog.message());
   const line=dialog.message().split('\n').find(choice=>choice.includes(hosted?'Repairable Turret':'Aldric'));
   return dialog.accept(line?.match(/^\s*(\d+)/)?.[1]||'0');
  });
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Emergency Repair/}).click();
  const result=()=>({actions:runtimeHeroState('Mira').actions,hero:g.hp,ownHp:runtimeHeroState('Mira').hp,
   turret:g.heroCreatedPieces3294.find(piece=>piece.id==='repair-turret')?.hp,discard:runtimeHeroState('Mira').discard.map(card=>card.uid)});
  for(const observer of room?.pages||[actor])await expect.poll(()=>observer.evaluate(result)).toEqual({
   actions:2,hero:hosted?3:5,ownHp:5,turret:hosted?3:1,discard:['healing-summon-card']
  });
  expect(options).toHaveLength(1);
 }finally{await room?.close()}
});

function restorationView(){
 const elara=runtimeHeroState('Elara');
 return {actions:elara.actions,elaraHp:elara.hp,elaraConditions:elara.conditions,allyHp:g.hp,allyConditions:g.conditions,
  held:elara.hand.some(card=>card.uid==='healing-summon-card'),
  discarded:elara.discard.filter(card=>card.uid==='healing-summon-card').length,draft:g.restorationChoice1061??null};
}
function consecratedRestorationFixture(){
 const elara=g.heroRuntimeStates.Elara;
 elara.supportInnateRound=g.round;
 elara.conditions=['Poisoned'];
 g.conditions=['Bleeding','Burning'];
 g.tiles['0,0'].consecratedUntilRound=g.round+1;
}
async function reconnectRestorationRecipient(page){
 await page.evaluate(()=>mpSocket.close());await page.waitForFunction(()=>!mpConnected());
 await page.evaluate(()=>mpConnect());
 await page.waitForFunction(()=>mpJoinReady&&mpConnected());
}

function restorationSymbolFixture(equip){
 (0,eval)('('+equip+')')(true);
 runtimeHeroState('Elara').supportInnateRound=g.round;
 render();
}
function restorationSymbolView(){
 const elara=runtimeHeroState('Elara');
 return {round:g.round,actions:heroActionCount('Elara'),elaraHp:elara.hp,allyHp:g.hp,
  symbolUses:elara.equipmentLoot33612?.['eq142:round']??null,
  elaraProtection:elara.equipmentLoot33612?.steadfastPrayerRound??null,
  allyProtection:g.equipmentLoot33612?.steadfastPrayerRound??null,
  equipped:g.equipped.Elara.Accessory.filter(id=>id==='EQ142').length,
  held:elara.hand.filter(card=>card.uid==='healing-summon-card').length,
  discarded:elara.discard.filter(card=>card.uid==='healing-summon-card').length};
}
for(const hosted of [false,true])test(`${hosted?'Two clients':'Solo'}: EQ142 Prayer of Restoration gives Steadfast Prayer to the other Hero only`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const equip=preparePrayerSearch.toString();
 const room=hosted?await nativeRoom(browser,'Elara','H003-013',restorationSymbolFixture,equip):null;
 if(!room){
  await solo(page,'Elara','H003-013');
  await page.evaluate(restorationSymbolFixture,equip);
 }
 const [elara,aldric]=room?.pages??[page],pages=room?.pages??[page];
 const benefit=member=>member.getByRole('dialog').getByRole('button',{name:'Recover Health',exact:true});
 async function recipient(member,name){
  await member.getByRole('dialog').getByRole('button',{name:new RegExp(name)}).click();
 }
 try{
  const initial=await elara.evaluate(restorationSymbolView);
  expect(initial).toMatchObject({elaraHp:5,allyHp:5,symbolUses:null,elaraProtection:null,allyProtection:null,equipped:1,held:1,discarded:0});
  await elara.locator('#runtimeHeroHand').getByRole('button',{name:/Prayer of Restoration/}).click();
  await recipient(elara,'Elara');
  await recipient(elara,'Aldric');
  if(aldric)await elara.locator('#restorationAnswer1061').click();
  await benefit(elara).click();
  if(aldric){
   await expect(aldric.locator('#restorationAnswer1061')).toBeVisible();
   for(const member of pages)expect(await member.evaluate(restorationSymbolView)).toEqual(initial);
   await aldric.locator('#restorationAnswer1061').click();
  }
  await benefit(aldric??elara).click();
  const expected={...initial,actions:initial.actions-1,elaraHp:6,allyHp:6,
   symbolUses:initial.round,allyProtection:initial.round,held:0,discarded:1};
  for(const member of pages){
   await expect.poll(()=>member.evaluate(restorationSymbolView)).toEqual(expected);
   expect(member.healSummonErrors).toEqual([]);
  }
  if(aldric){
   await reconnectRestorationRecipient(aldric);
   await expect.poll(()=>aldric.evaluate(restorationSymbolView)).toEqual(expected);
  }
  await info.attach('pilgrim-symbol-restoration-receipt',{body:JSON.stringify({hosted,initial,after:await elara.evaluate(restorationSymbolView)}),contentType:'application/json'});
 }finally{await room?.close()}
});

test('H003-013 Prayer of Restoration waits for a disconnected recipient and lets only one owner select both benefits',async({browser})=>{
 const room=await nativeRoom(browser,'Elara','H003-013',consecratedRestorationFixture),[elara,aldric]=room.pages;
 const prompts={Elara:[],Aldric:[]};
 let elaraCombined=false;
 elara.on('dialog',dialog=>{
  const message=dialog.message();prompts.Elara.push(message);
  if(message.includes('choose Hero 1'))return dialog.accept('2');
  if(message.includes('choose Hero 2'))return dialog.accept('1');
  if(message.includes('second different')){elaraCombined=true;return dialog.accept('0')}
  return dialog.accept('1');
 });
 aldric.on('dialog',dialog=>{
  const message=dialog.message();prompts.Aldric.push(message);
  return dialog.accept(message.includes('choose Condition')?'2':'1');
 });
 try{
  const initial=await elara.evaluate(restorationView);
  await aldric.evaluate(()=>mpSocket.close());await aldric.waitForFunction(()=>!mpConnected());
  await elara.locator('#runtimeHeroHand').getByRole('button',{name:/Prayer of Restoration/}).click();
  await expect(elara.getByRole('status').filter({hasText:/Prayer of Restoration: waiting for .*Aldric/})).toBeVisible();
  const first=await elara.evaluate(restorationView);
  expect(first).toEqual({...initial,draft:expect.objectContaining({recipients:['Aldric','Elara'],selections:[]})});
  await expect(elara.locator('#restorationAnswer1061')).toHaveCount(0);
  await aldric.evaluate(()=>mpConnect());
  await aldric.waitForFunction(()=>mpJoinReady&&mpConnected());
  await aldric.locator('#restorationAnswer1061').click();
  await expect(elara.locator('#restorationAnswer1061')).toBeVisible();
  expect(await aldric.evaluate(restorationView)).toEqual({
   ...initial,draft:expect.objectContaining({selections:[{hero:'Aldric',options:['heal','cleanse'],condition:'Burning'}]})
  });
  await elara.locator('#restorationAnswer1061').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(restorationView)).toEqual({
   ...initial,actions:initial.actions-1,elaraHp:initial.elaraHp+2,allyHp:initial.allyHp+2,allyConditions:['Bleeding'],
   held:false,discarded:1,draft:null
  });
  expect(prompts.Aldric.every(message=>!message.includes('Elara'))).toBe(true);
  expect(elaraCombined).toBe(false);
 }finally{await room.close()}
});

test('H003-014 Divine Communion survives rejoin with one answer and pays once after both Hero owners choose',async({browser})=>{
 const room=await nativeRoom(browser,'Elara','H003-014',consecratedRestorationFixture),[elara,aldric]=room.pages;
 elara.on('dialog',dialog=>dialog.accept(dialog.message().includes('second different')?'2':'1'));
 aldric.on('dialog',dialog=>dialog.accept('2'));
 try{
  const initial=await elara.evaluate(restorationView);
  const card=elara.locator('#runtimeHeroHand').getByRole('button',{name:/Divine Communion/});
  await card.click();
  await expect(elara.locator('#restorationAnswer1061')).toBeVisible();
  await elara.locator('#restorationCancel1061').click();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(restorationView)).toEqual(initial);
  await card.click();
  await elara.locator('#restorationAnswer1061').click();
  await expect(aldric.locator('#restorationAnswer1061')).toBeVisible();
  const staged=await aldric.evaluate(restorationView);
  expect(staged).toEqual({...initial,draft:expect.objectContaining({selections:[{hero:'Elara',options:['heal','inspired']}]})});
  await reconnectRestorationRecipient(aldric);
  await expect.poll(()=>aldric.evaluate(restorationView)).toEqual(staged);
  await elara.evaluate(()=>mpSocket.close());await elara.waitForFunction(()=>!mpConnected());
  await expect.poll(()=>aldric.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Elara');
  await aldric.locator('#restorationAnswer1061').click();
  const final={...initial,actions:initial.actions-2,elaraHp:initial.elaraHp+3,elaraConditions:['Poisoned','Inspired'],
   allyConditions:['Bleeding','Inspired'],held:false,discarded:1,draft:null};
  await expect.poll(()=>aldric.evaluate(restorationView)).toEqual(final);
  await elara.evaluate(()=>mpConnect());await elara.waitForFunction(()=>mpJoinReady&&mpConnected());
  await expect.poll(()=>elara.evaluate(restorationView)).toEqual(final);
  await reconnectRestorationRecipient(aldric);
  await expect.poll(()=>aldric.evaluate(restorationView)).toEqual(final);
 }finally{await room.close()}
});

function configureWolfEnemyPhase(){
 const origin=g.tiles['0,0'],other=g.tiles['1,0'];
 origin.enemies[0].hp=2;
 other.revealed=true;
 other.edges={W:true};
 other.enemies=[encounterEnemy320('E003')];
 runtimeHeroState('Thorne').conditions=['Hidden'];
 if(g.partyHeroes.includes('Aldric'))g.conditions=['Hidden'];
 render();
}
for(const hosted of [false,true])test(`H007-006 Spirit Wolf takes the legal Enemy Reach Attack in ${hosted?'multiplayer':'solo play'}`,async({browser,page},info)=>{
 test.setTimeout(60000);
 let room,pages=[page],actor=page;
 if(hosted){
  room=await nativeRoom(browser,'Thorne','H007-006',configureWolfEnemyPhase);
  pages=room.pages;
  [actor]=pages;
 }else{
  await solo(page,'Thorne','H007-006',['Thorne']);
  await page.evaluate(configureWolfEnemyPhase);
 }
 const state=()=>({
  round:g.round,phase:g.phase,
  wolf:g.heroCreatedPieces3294.filter(piece=>piece.type==='wolf'),
  legacy:!!runtimeHeroState('Thorne').spiritWolf32526,
  heroes:partyHeroes().map(hero=>[hero,ascStatusRules33627.body(g,hero).hp]),
  spearmen:g.tiles['1,0'].enemies.filter(enemy=>enemyId322(enemy)==='E003').length,
  hit:document.querySelector('#log')?.textContent.includes('attacks Spirit Wolf: 3 damage'),
 });
 try{
  const result=await play(actor);
  expect(result?.error).toBeFalsy();
  await expect(actor.locator('.ascSpiritWolfMarker33627')).toHaveCount(1);
  const before=await actor.evaluate(state);
  expect(before.wolf).toMatchObject([{owner:'Thorne',locationKey:'0,0',hp:3,armor:0}]);
  expect(before.spearmen).toBe(1);
  if(hosted){
   const peer=pages[1];
   await expect.poll(()=>peer.evaluate(state)).toMatchObject({wolf:before.wolf});
   await actor.evaluate(()=>ascRoomTurn33618.end());
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await peer.evaluate(()=>ascRoomTurn33618.end());
  }else await actor.evaluate(()=>endTurn());

  const after={round:before.round+1,phase:'Hero Phase',wolf:[],legacy:false,spearmen:1,heroes:before.heroes};
  for(const client of pages){
   await expect.poll(()=>client.evaluate(state),{timeout:20000}).toMatchObject(after);
   await expect(client.locator('.ascSpiritWolfMarker33627')).toHaveCount(0);
   expect(client.healSummonErrors).toEqual([]);
  }
  expect((await actor.evaluate(state)).hit).toBe(true);
  if(hosted){
   const peer=pages[1];
   await peer.evaluate(()=>mpSocket.close());
   await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());
   await peer.waitForFunction(()=>mpJoinReady&&mpConnected());
   await expect.poll(()=>peer.evaluate(state)).toMatchObject(after);
  }else{
   await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   expect(await actor.evaluate(state)).toMatchObject(after);
  }
  await info.attach('spirit-wolf-printed-targeting',{body:JSON.stringify({hosted,before,after:await actor.evaluate(state)}),contentType:'application/json'});
 }finally{if(room)await room.close()}
});
function configureMiraBallista(cannon){
 const primary=encounterEnemy320('E004');
 Object.assign(primary,{name:'Armored Ballista target',hp:40,maxHp:40,armor:8,conditions:['Barrier']});
 const origin=g.tiles['0,0'];origin.enemies=[];origin.edges={E:true};
 const road=g.tiles['1,0'];road.edges={W:true,E:true};road.enemies=[];
 g.tiles['2,0']={...structuredClone(road),name:'Far Road',edges:{W:true,E:true}};
 g.tiles['3,0']={...structuredClone(road),name:'Cannon Range',edges:{W:true},enemies:[primary]};
 if(cannon){
  const secondary=encounterEnemy320('E002');
  Object.assign(secondary,{name:'Arc Cannon direct target',hp:40,maxHp:40,armor:8,conditions:[{name:'Barrier',remaining:1}]});
  g.tiles['3,0'].enemies.push(secondary);
  if(cannon==='bodyguard'||cannon==='lethal-bodyguard'){
   const leader=encounterEnemy320('E006'),guard=encounterEnemy320('E018');
   Object.assign(leader,{name:'Cannon selected leader',hp:40,maxHp:40,armor:8,conditions:['Barrier']});
   Object.assign(guard,{name:'Cannon intercepting Bodyguard',hp:40,maxHp:40,armor:8,conditions:['Barrier']});
   g.tiles['3,0'].enemies[0]=leader;
   if(cannon==='lethal-bodyguard'){guard.hp=1;g.tiles['3,0'].enemies[1]=guard}
   else g.tiles['3,0'].enemies.push(guard);
  }
 }
 g.equipped.Mira.Weapon='EQ058';
 g.equipmentDecks.Epic=g.equipmentDecks.Epic.filter(id=>id!=='EQ058');
 const unit=runtimeHeroState('Mira');
 unit.hand.push({...HERO_RUNTIME_CARDS.Mira.find(card=>card.id==='H010-003'),uid:'exhausted-mira-ballista-control'});
 unit.deck=unit.deck.filter(card=>card.id!=='H010-003');
}
async function miraBallistaBrowserState(page){
 return page.evaluate(()=>({hp:g.tiles['3,0'].enemies.map(enemy=>enemy.hp),conditions:g.tiles['3,0'].enemies.map(enemy=>enemy.conditions),
  actions:heroActionCount('Mira'),exhausted:g.arcaneBallistaExhausted1061,pending:!!runtimeHeroState('Mira').miraAttack1069,
  discards:runtimeHeroState('Mira').discard.filter(card=>card.uid==='healing-summon-card').length}));
}
for(const [id,title,price,bonus] of [['H010-001','Precision Bolt',1,1],['H010-002','Repeating Shot',1,0],['H010-007','Arc Cannon',2,2]]){
 test(`EQ058 Mira ${title} uses the native paid card and one physical shot in a room`,async({browser})=>{
  test.setTimeout(55000);
  const cannon=id==='H010-007';
  const room=await nativeRoom(browser,'Mira',id,configureMiraBallista,cannon),[actor,peer]=room.pages;
  actor.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
  peer.on('dialog',dialog=>dialog.dismiss());
  try{
   const before=await miraBallistaBrowserState(peer),baseAttack=await actor.evaluate(()=>extraAttack('Mira'));
   await actor.evaluate(()=>{
    window.miraBallistaCommands=[];
    const send=mpSocket.send;
    mpSocket.send=function(payload){
     const message=JSON.parse(payload);
     if(['COMBAT_COMMAND','MECHANICS_COMMAND','TURN_COMMAND'].includes(message.type))miraBallistaCommands.push(message);
     return send.apply(this,arguments);
    };
   });
   await actor.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(title)}).click();
   if(id==='H010-002'){
    await actor.getByRole('dialog',{name:'Repeating Shot: choose an Enemy'})
     .getByRole('button',{name:/Armored Ballista target/}).click();
    await actor.getByRole('dialog',{name:'Repeating Shot: discard one card to draw one'})
     .getByRole('button',{name:'Keep hand',exact:true}).click();
   }
   const expected={hp:[40-baseAttack-bonus,...(cannon?[39]:[])],conditions:[['Barrier'],...(cannon?[[]]:[])],
    actions:before.actions-price,exhausted:{EQ058:true},pending:false,discards:1};
   await expect.poll(()=>miraBallistaBrowserState(peer)).toEqual(expected);
   const sent=await actor.evaluate(()=>miraBallistaCommands);
   const paid=sent.find(message=>message.type==='MECHANICS_COMMAND'&&message.data.op==='PLAY_HEAL_SUMMON');
   expect(paid?.data).toMatchObject({cardId:id,cardUid:'healing-summon-card'});
   expect(sent.filter(message=>message.type==='TURN_COMMAND'&&message.data.reason==='arcane-ballista-attack-payment')).toHaveLength(0);
   const combat=sent.find(message=>message.type==='COMBAT_COMMAND');
   expect(combat?.data.weaponAttack33621.grandInventionId).toBe(paid.data.id);
   const [primary,secondary]=combat.data.enemyEvents1074;
   expect(primary.attack).toMatchObject({isAttack:true,weaponId:'EQ058',weaponAttack:true,damageType:'Force',
    arcaneBallista1061:{copy:'EQ058',cardUid:'healing-summon-card'}});
   if(cannon){
    expect(secondary).toMatchObject({incoming:2,afterDamage:1,attack:{attackerId:'Mira',isAttack:false,weaponAttack:false,
     arcCannonSecondary1061:paid.data.id}});
    expect(secondary.attack.arcaneBallista1061).toBeUndefined();
   }else expect(secondary).toBeUndefined();
   const canonical=await summonRoomSave(peer);
   expect(canonical.arcaneBallistaExhausted1061).toEqual({EQ058:true});
   expect(canonical.heroRuntimeStates.Mira.miraAttack1069).toBeUndefined();
   expect(actor.healSummonErrors).toEqual([]);expect(peer.healSummonErrors).toEqual([]);
  }finally{await room.close()}
 });
}

test('EQ058 solo Arc Cannon fires once, resolves its direct rider, and persists the exhausted copy',async({page})=>{
 await solo(page,'Mira','H010-007',['Mira']);
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.evaluate(source=>(0,eval)('('+source+')')(true),configureMiraBallista.toString());
 const before=await miraBallistaBrowserState(page),baseAttack=await page.evaluate(()=>extraAttack('Mira'));
 await page.locator('#runtimeHeroHand').getByRole('button',{name:/Arc Cannon/}).click();
 const expected={hp:[40-baseAttack-2,39],conditions:[['Barrier'],[]],actions:before.actions-2,exhausted:{EQ058:true},pending:false,discards:1};
 await expect.poll(()=>miraBallistaBrowserState(page)).toEqual(expected);
 await page.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
 expect(await miraBallistaBrowserState(page)).toEqual(expected);
 expect(page.healSummonErrors).toEqual([]);
});


for(const lethal of [false,true])test(`EQ058 native Arc Cannon follows Bodyguard interception and ${lethal?'skips the defeated secondary':'damages the selected second Enemy'}`,async({browser})=>{
 test.setTimeout(55000);
 const room=await nativeRoom(browser,'Mira','H010-007',configureMiraBallista,lethal?'lethal-bodyguard':'bodyguard'),[actor,peer]=room.pages;
 actor.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 peer.on('dialog',dialog=>dialog.dismiss());
 try{
  const before=await miraBallistaBrowserState(peer),baseAttack=await actor.evaluate(()=>extraAttack('Mira'));
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:/Arc Cannon/}).click();
  await expect.poll(()=>miraBallistaBrowserState(peer)).toEqual({hp:lethal?[40]:[40,39,40-baseAttack-2],
   conditions:lethal?[['Barrier']]:[['Barrier'],[],['Barrier']],
   actions:before.actions-2,exhausted:{EQ058:true},pending:false,discards:1});
  expect(actor.healSummonErrors).toEqual([]);expect(peer.healSummonErrors).toEqual([]);
 }finally{await room.close()}
});

function prepareExactMiraAttack(shot,room=false){
 const actor=runtimeHeroState('Mira'),full=buildHeroRuntimeDeck('Mira'),id=shot?'H010-002':'H010-020';
 const held=full.filter(card=>card.id===id);if(held.length!==1)throw Error('Expected one printed physical '+id);
 const cycle=full.find(card=>card.id==='H010-009');
 actor.hand=shot?[...held,cycle]:held;
 actor.deck=full.filter(card=>card.id!==id&&(!shot||card.uid!==cycle.uid));actor.discard=[];
 if(!room){g.round=3;g.activeHero='Mira';actor.actions=shot?1:3;}
 const location=g.tiles['0,0'];
 const make=(id,name,hp,armor)=>({...encounterEnemy320(id),name,hp,max:hp,maxHp:hp,armor,conditions:[]});
 if(shot){
  location.edges={E:true};
  for(const [x,id,name] of [[1,'L004','River Crossing'],[2,'L009','Rocky Pass'],[3,'L001','Forest Path'],[4,'L006','Goblin Lookout']]){
   const tile=structuredClone(location);
   Object.assign(tile,{id,name,revealed:true,visited:true,traits:[],edges:{W:true,E:x<4},enemies:[]});
   g.tiles[x+',0']=tile;
   g.pool=g.pool.filter(candidate=>candidate.id!==id);
  }
  g.tiles['3,0'].enemies=[make('E001','Three connections',18,1)];
  g.tiles['4,0'].enemies=[make('E002','Four connections',18,1)];
 }else{
  location.enemies=[make('E001','Armored survivor',20,99),make('E002','Exposed survivor',20,0),make('E003','Defeated lookout',1,0)];
  g.tiles['1,0'].enemies=[make('E004','Separate site',20,0)];
  if(!room){
   const id='authored-prior-deploy-turret';
   g.heroCreatedPieces3294=[{id,type:'turret',name:'Turret',owner:'Mira',locationKey:'1,0',hp:3,maxHp:4,armor:1,data:{cardId:'H010-009'}}];
   actor.turret={x:1,y:0,hp:3,maxHp:4,armor:1,damage:2,pieceId33628:id};
  }
 }
 render();
}
function exactMiraAttackView(shot){
 const actor=runtimeHeroState('Mira'),statuses=ascStatusRules33627;
 const enemies=x=>(g.tiles[x+',0'].enemies||[]).filter(enemy=>enemy.hp>0)
  .map(enemy=>[enemy.name,enemy.hp,statuses.has(enemy,'Burning')]).sort((a,b)=>a[0].localeCompare(b[0]));
 return {actions:heroActionCount('Mira'),hand:actor.hand.map(card=>[card.id,card.uid]),
  deck:actor.deck.map(card=>[card.id,card.uid]),discard:actor.discard.map(card=>[card.id,card.uid]),
  attack:actor.miraAttack1069?.id??actor.grandInvention1068?.id??null,
  offer:ascHealingSummonsRules33627.passiveChoices(g,'Mira')[0]?.id??null,
  enemies:[enemies(shot?3:0),enemies(shot?4:1)],
  turrets:(g.heroCreatedPieces3294||[]).filter(piece=>piece.type==='turret'&&piece.owner==='Mira').map(piece=>[piece.id,piece.locationKey,piece.hp])};
}
for(const hosted of [false,true])test('H010-002 actual Repeating Shot pays the three-connection Attack then '+(hosted?'cycles one physical card in room':'keeps hand solo'),async({browser,page},info)=>{
 test.setTimeout(45000);
 const room=hosted?await nativeRoom(browser,'Mira','H010-002',source=>(0,eval)('('+source+')')(true,true),prepareExactMiraAttack.toString()):null;
 if(!room){await solo(page,'Mira','H010-002');await page.evaluate(source=>(0,eval)('('+source+')')(true),prepareExactMiraAttack.toString())}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const view=client=>client.evaluate(exactMiraAttackView,true);
 const chooser=owner.getByRole('dialog',{name:'Repeating Shot: choose an Enemy'});
 const offerName='Repeating Shot: discard one card to draw one';
 const offer=owner.getByRole('dialog',{name:offerName});
 try{
  const before=await view(owner),copy=before.hand.find(([id])=>id==='H010-002');
  const base=await owner.evaluate(()=>extraAttack('Mira'));
  expect(before.actions).toBe(hosted?3:1);expect(copy[1]).not.toBe('healing-summon-card');
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Repeating Shot/}).click();
  await expect(chooser.getByRole('button',{name:/Four connections/})).toHaveCount(0);
  await expect(offer).toHaveCount(0);
  await chooser.getByRole('button',{name:/Three connections/}).click();
  await expect(offer).toBeVisible();
  if(peer)await expect(peer.getByRole('dialog',{name:offerName})).toHaveCount(0);
  const held=await view(owner);
  expect(held.offer).toBeTruthy();
  const afterHit={...before,actions:before.actions-1,hand:before.hand.filter(card=>card[1]!==copy[1]),
   discard:[...before.discard,copy],offer:held.offer,enemies:[[['Three connections',18-Math.max(1,base-1),false]],before.enemies[1]]};
  for(const client of pages)await expect.poll(()=>view(client)).toEqual(afterHit);
  const choice=hosted?held.hand.find(([id])=>id==='H010-009'):null;
  const answer=offer.getByRole('button',{name:hosted?'Deploy Turret':'Keep hand',exact:true});
  // Option order matches the held hand. The first Deploy Turret may have a same-named copy.
  await (hosted?answer.first():answer).click();
  const expected=hosted?{...held,offer:null,hand:[...held.hand.filter(card=>card[1]!==choice[1]),held.deck[0]],
   deck:held.deck.slice(1),discard:[...held.discard,choice]}:{...held,offer:null};
  for(const client of pages){await expect.poll(()=>view(client)).toEqual(expected);expect(client.healSummonErrors).toEqual([])}
  if(peer){const saved=await summonRoomSave(peer);expect(saved.heroRuntimeStates.Mira.discard.map(card=>card.uid)).toEqual(expected.discard.map(card=>card[1]));}
  await info.attach('mira-repeating-shot',{body:JSON.stringify({hosted,before,held,settled:expected}),contentType:'application/json'});
 }finally{await room?.close()}
});
for(const hosted of [false,true])test('H010-020 actual Grand Invention pays three, resolves all local Attacks, and '+(hosted?'places one Turret in room':'keeps a distant Turret solo'),async({browser,page},info)=>{
 test.setTimeout(45000);
 const room=hosted?await nativeRoom(browser,'Mira','H010-020',source=>(0,eval)('('+source+')')(false,true),prepareExactMiraAttack.toString()):null;
 if(!room){await solo(page,'Mira','H010-020');await page.evaluate(source=>(0,eval)('('+source+')')(false),prepareExactMiraAttack.toString())}
 const pages=room?.pages??[page],[owner,peer]=pages;
 const view=client=>client.evaluate(exactMiraAttackView,false);
 try{
  const before=await view(owner),copy=before.hand.find(([id])=>id==='H010-020');
  const base=await owner.evaluate(()=>extraAttack('Mira'));
  expect(before.actions).toBe(3);expect(copy[1]).not.toBe('healing-summon-card');
  expect(before.turrets).toEqual(hosted?[]:[['authored-prior-deploy-turret','1,0',3]]);
  await owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Grand Invention/}).click();
  for(const client of pages){
   await expect.poll(async()=>{const after=await view(client);return {...after,turrets:after.turrets.map(piece=>piece.slice(1))}}).toEqual({
    ...before,actions:0,hand:before.hand.filter(card=>card[1]!==copy[1]),discard:[...before.discard,copy],
    enemies:[[['Armored survivor',20,true],['Exposed survivor',20-base-2,true]],before.enemies[1]],turrets:hosted?[['0,0',4]]:[['1,0',3]]});
   expect(client.healSummonErrors).toEqual([]);
  }
  const after=await view(owner);
  if(!hosted)expect(after.turrets).toEqual(before.turrets);
  if(peer){
   const saved=await summonRoomSave(peer);
   expect(saved.heroRuntimeStates.Mira.discard.map(card=>card.uid)).toEqual(after.discard.map(card=>card[1]));
   expect(saved.heroCreatedPieces3294.filter(piece=>piece.type==='turret').map(piece=>piece.id)).toEqual(after.turrets.map(piece=>piece[0]));
  }
  await info.attach('mira-grand-invention',{body:JSON.stringify({hosted,base,before,after}),contentType:'application/json'});
 }finally{await room?.close()}
});

function mechanicalTrapNativeFixture(){
 const id='H010-010',actor=runtimeHeroState('Mira'),deck=buildHeroRuntimeDeck('Mira');
 const copies=deck.filter(card=>card.id===id);
 if(copies.length!==2)throw Error('Mechanical Trap requires the two authored physical copies.');
 actor.hand=copies;actor.deck=deck.filter(card=>card.id!==id);actor.discard=[];
 g.round=3;g.activeHero='Mira';
 const origin=g.tiles['0,0'],site=g.tiles['1,0'];
 Object.assign(origin,{id:'L001',name:'Forest Path',edges:{E:true},enemies:[]});
 Object.assign(site,{id:'L004',name:'River Crossing',revealed:true,edges:{W:true,E:true},enemies:[]});
 const enemy=encounterEnemy320('E001');
 g.tiles['2,0']={...structuredClone(site),id:'L009',name:'Rocky Pass',edges:{W:true},enemies:[enemy]};
 g.pool=g.pool.filter(tile=>!['L001','L004','L009'].includes(tile.id));
 render();
}

function mechanicalTrapNativeView(){
 const actor=runtimeHeroState('Mira'),W=ascEnemyWorld1074,enemy=W.all(g,false).find(row=>enemyId322(row.en)==='E001');
 return {round:g.round,phase:g.phase,actions:heroActionCount('Mira'),position:[actor.x,actor.y],
  hand:actor.hand.filter(card=>card.id==='H010-010').map(card=>card.uid),
  discard:actor.discard.filter(card=>card.id==='H010-010').map(card=>card.uid),
  marker:g.tiles['1,0'].miraTrap||0,
  enemy:enemy?{location:enemy.key,hp:enemy.en.hp,rooted:W.S.has(enemy.en,'Rooted'),
   duration:enemy.en.statusDurations33628?.Rooted?.duration??null}:null};
}

for(const hosted of [false,true])test(`H010-010 Mechanical Trap ${hosted?'hosted':'solo'} pays the exact copy and stops actual Goblin Raider entry`,async({browser,page},info)=>{
 test.setTimeout(60000);
 const room=hosted?await nativeRoom(browser,'Mira','H010-010',mechanicalTrapNativeFixture):null;
 if(!room){await solo(page,'Mira','H010-010',['Mira']);await page.evaluate(mechanicalTrapNativeFixture)}
 const pages=room?.pages??[page],[owner,peer]=pages,native=[];
 for(const client of pages)client.on('dialog',dialog=>{native.push(dialog.message());void dialog.dismiss()});
 const cards=owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Mechanical Trap/});
 const chooser=owner.getByRole('dialog',{name:'Mechanical Trap: choose a connected revealed Location',exact:true});
 const view=client=>client.evaluate(mechanicalTrapNativeView);
 try{
  await expect(cards).toHaveCount(2);
  const before=await view(owner);
  expect(before).toMatchObject({actions:3,position:[0,0],marker:0,discard:[],
   enemy:{location:'2,0',hp:6,rooted:false,duration:null}});
  await cards.last().click();
  await expect(chooser.getByRole('button',{name:'Rocky Pass',exact:true})).toHaveCount(0);
  await chooser.getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await view(owner)).toEqual(before);

  await cards.last().click();
  await chooser.getByRole('button',{name:'River Crossing',exact:true}).click();
  const paid={...before,actions:2,hand:[before.hand[0]],discard:[before.hand[1]],marker:1};
  for(const client of pages)await expect.poll(()=>view(client)).toEqual(paid);
  if(peer){
   await peer.evaluate(()=>mpSocket.close());await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpConnected()&&mpJoinReady);
   await expect.poll(()=>view(peer)).toEqual(paid);
   await owner.evaluate(()=>ascRoomTurn33618.end());
   await peer.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
   await peer.evaluate(()=>ascRoomTurn33618.claim());
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
   await peer.evaluate(()=>ascRoomTurn33618.end());
  }else{
   await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   expect(await view(owner)).toEqual(paid);
   await owner.evaluate(()=>endTurn());
  }
  const after={round:before.round+1,phase:'Hero Phase',marker:0,
   enemy:{location:'1,0',hp:4,rooted:true,duration:'Until removed.'}};
  for(const client of pages){
   await expect.poll(()=>view(client),{timeout:20000}).toMatchObject(after);
   expect(client.healSummonErrors).toEqual([]);
  }
  if(peer){
   const saved=await summonRoomSave(peer);
   expect(saved.tiles['1,0'].miraTrap).toBe(0);
   expect(saved.tiles['1,0'].enemies[0].statusDurations33628.Rooted).toMatchObject({source:'H010-010',duration:'Until removed.'});
  }
  expect(native).toEqual([]);
  await info.attach('mechanical-trap-paid-entry',{
   body:JSON.stringify({hosted,before,paid,after:await view(peer??owner)}),contentType:'application/json',
  });
 }finally{await room?.close()}
});

for(const hosted of [false,true])for(const downed of [false,true])test(`H003-021 ${hosted?'hosted':'solo'} Light of Ascendance ${downed?'revives a Downed ally without granting Actions':'gives each allied Hero all three printed benefits'}`,async({browser,page},info)=>{
 test.setTimeout(75000);
 const configure=(downed)=>{
  g.levels.Elara=1;
  runtimeHeroState('Elara').conditions=['Weakened'];
  g.conditions=['Guarded','Poisoned'];
  if(downed){
   g.hp=0;g.actions=0;
   (g.campaign.heroFates??={}).Aldric={status:'Downed',quest:g.campaign.currentQuest,day:g.campaign.day};
  }
  if(g.partyHeroes.includes('Thorne'))Object.assign(runtimeHeroState('Thorne'),{x:0,y:0,hp:4,conditions:[]});
  delete g.tiles['0,0'].consecratedUntilRound;
  render();
 };
 const room=hosted?await nativeRoom(browser,'Elara','H003-021',configure,downed):null;
 if(!room){await solo(page,'Elara','H003-021',['Elara','Aldric','Thorne']);await page.evaluate(configure,downed)}
 const [elara,aldric=elara]=room?.pages??[page],pages=room?.pages??[page];
 const read=client=>client.evaluate(()=>{
  const caster=runtimeHeroState('Elara'),thorne=runtimeHeroState('Thorne');
  const hasThorne=g.partyHeroes.includes('Thorne');
  return {actions:caster.actions,ownHp:caster.hp,ownConditions:caster.conditions,allyHp:g.hp,allyConditions:g.conditions,
   allyActions:g.actions,fate:g.campaign.heroFates?.Aldric?.status??null,
   thorne:hasThorne?{hp:thorne.hp,conditions:thorne.conditions}:null,held:caster.hand.filter(c=>c.uid==='healing-summon-card').length,
   discard:caster.discard.filter(c=>c.uid==='healing-summon-card').length,
   waiting:!!g.restorationChoice1061};
 });
 const card=elara.locator('#runtimeHeroHand').getByRole('button',{name:/^Light of Ascendance/});
 const dialog=aldric.getByRole('dialog',{name:/Light of Ascendance.*choose Condition/});
 try{
  const initial=await read(elara);
  expect(initial).toMatchObject({actions:3,held:1,discard:0,allyConditions:['Guarded','Poisoned']});
  if(downed){
   expect(initial).toMatchObject({allyHp:0,allyActions:0,fate:'Downed'});
   await card.click();
   if(hosted){
    await expect(aldric.locator('#restorationAnswer1061')).toBeVisible();
    await expect.poll(()=>read(aldric)).toEqual({...initial,waiting:true});
    await elara.locator('#restorationCancel1061').click();
   }else{
    await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
   }
   for(const client of pages)await expect.poll(()=>read(client)).toEqual(initial);
  }
  await card.click();
  if(hosted){
   await expect(aldric.locator('#restorationAnswer1061')).toBeVisible();
   for(const client of pages)await expect.poll(()=>read(client)).toEqual({...initial,waiting:true});
   await reconnectRestorationRecipient(aldric);
   await aldric.locator('#restorationAnswer1061').click();
  }
  await expect(dialog.getByRole('button',{name:'Remove Poisoned',exact:true})).toBeVisible();
  if(downed)await expect(dialog.getByRole('button',{name:'Remove Downed',exact:true})).toHaveCount(0);
  await dialog.getByRole('button',{name:'Remove Guarded',exact:true}).click();
  const settled={...initial,actions:1,allyHp:initial.allyHp+2,allyConditions:['Poisoned','Inspired'],fate:downed?'Active':initial.fate,
   thorne:initial.thorne?{hp:initial.thorne.hp+2,conditions:['Inspired']}:null,held:0,discard:1,waiting:false};
  for(const client of pages)await expect.poll(()=>read(client)).toEqual(settled);
  await info.attach('Light of Ascendance physical card, owner choice, and exact Hero changes',{
   contentType:'application/json',body:JSON.stringify({hosted,downed,initial,settled},null,2),
  });
 }finally{await room?.close()}
});
