'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const gameTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-regional-hazard-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',bytes=>{output=(output+bytes).slice(-6000)});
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
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{
  lobbySetMultiplayerControls('remote',room,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup({id,severity,online=false,third=false,track=3,phoenixHeart=false}){
 const coastal=['EN076','EN084'].includes(id),party=third?['Aldric','Lyra','Rowan']:['Aldric','Lyra'];
 init(coastal?'Q050':'Q062',party);lobbyClose();
 const source=id==='EN084'?'L181':coastal?'L173':'L208',other=coastal?'L172':'L207';
 const from=structuredClone(LOCS.find(row=>row.id===source)),to=structuredClone(LOCS.find(row=>row.id===other));
 if(!from||!to)throw Error('Missing the printed Encounter Location.');
 Object.assign(from,{edges:{E:true},enemies:[],visited:false,revealed:true,revealResolved:true,enc:true});
 Object.assign(to,{edges:{W:true},enemies:[],visited:true,revealed:true,revealResolved:true,enc:false});
 g.tiles={'0,0':from,'1,0':to};
 g.hero={x:0,y:0};g.lyra.x=1;g.lyra.y=0;
 if(third){const rowan=runtimeHeroState('Rowan');rowan.x=1;rowan.y=0;rowan.hp=8}
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:'Aldric',actions:3,hp:8,adventureStarted32723:true});
 g.lyra.hp=8;g.conditions=[];g.lyra.conditions=['Protected'];
 g.campaign.instanceId32537='regional-hazard-native';
 g.campaign[coastal?'c5Doomtide':'c6Sunfall']=track;
 if(phoenixHeart){
  const stock=g.lootDeck.indexOf('LT157');
  if(stock<0)throw Error('Missing the physical Phoenix Heart.');
  g.lootDeck.splice(stock,1);
  addInventoryItem('Lyra','LT157','loot',1);
  g.hp=1;g.conditions=['Weakened'];
 }else{
  const deck=g.equipmentDecks.Epic,index=deck.indexOf('EQ085');
  if(index<0)throw Error('Missing the physical Warden’s Hide.');
  deck.splice(index,1);
  if(g.equipped.Aldric.Armor)addInventoryItem('Aldric',g.equipped.Aldric.Armor,'equipment',1);
  g.equipped.Aldric.Armor='EQ085';
 }
 const card=ENCS.find(row=>row.id===id);
 if(!card)throw Error('Missing authored '+id+'.');
 g.encDeck=[structuredClone(card)];
 if(severity!=null)g.encDeck[0].fixedSeverity=severity;
 g.encDiscard=[];
 if(!online)lobbySetMultiplayerControls('local','LOCALHAZARD','Aldric');
 render();
 const state=serializableGameState();
 state.adventureStarted32723=true;
 return state;
}
function evidence(game=g){
 const origin=game.tiles['0,0'],conditions=game.lyra.conditions;
 return {
  hp:game.hp,lyra:game.lyra.hp,rowan:game.partyHeroes.includes('Rowan')?game.heroRuntimeStates.Rowan.hp:null,
  protected:conditions.includes('Protected'),actions:game.actions,position:game.hero.x,spent:game.equipmentLoot33612?.eq085Enc||null,
  gale:!!origin.c56Gale,heat:!!origin.c56Heat,visited:origin.visited,
  markers:(game.enemyRules1074?.pieces||[]).filter(row=>['EN076','EN104'].includes(row.sourceId))
   .map(row=>({kind:row.kind,key:row.key,source:row.sourceId})),
  discard:game.encDiscard.map(card=>card.id),
 };
}
async function draw(page,name,severity){
 await page.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
 await expect(page.locator('#encName')).toHaveText(name,{timeout:12000});
 if(severity!=null)await expect(page.locator('#severity')).toContainText(`${severity} (Fixed`);
}
async function resolve(page){
 await page.locator('#resolveEnc').click();
}
function encounterPicker(page,name){return page.getByRole('dialog',{name,exact:true})}
async function claim(page){
 await expect.poll(async()=>{
  await page.evaluate(()=>{if(!ascRoomTurn33618.state()?.turnHero)ascRoomTurn33618.claim()});
  return page.evaluate(()=>ascRoomTurn33618.state()?.turnHero);
 },{timeout:14000}).toBe('Aldric');
}

gameTest('EN094 two clients show the rejoined recipient their private Warden Patrol discard and settle one physical card',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,recipient]=await Promise.all(contexts.map(context=>context.newPage())),room='WARDENPATROL'+Date.now();
 try{
  await Promise.all([open(actor,server),open(recipient,server)]);
  const state=await actor.evaluate(()=>{
   init('Q061',['Aldric','Lyra']);lobbyClose();
   const tile=(id,edges,mirage=false)=>{
    const source=LOCS.find(entry=>entry.id===id);
    if(!source)throw Error('Missing Warden Patrol Location '+id);
    return {...structuredClone(source),edges,enemies:[],revealed:true,revealResolved:true,visited:true,c56Mirage:mirage};
   };
   const held=[...g.lyraHand,...g.lyraDeck],physical=id=>{
    const card=held.find(entry=>entry.id===id);
    if(!card)throw Error('Missing the Lyra Hero card '+id);
    return card;
   };
   const patrol=ascEncounterDeckRules33624.catalog(g).find(card=>card.id==='EN094');
   if(!patrol)throw Error('Missing the printed Warden Patrol.');
   g.tiles={'0,0':tile('L208',{E:1}),'1,0':tile('L209',{W:1,E:1},true),'2,0':tile('L214',{W:1},true)};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:1,y:0,actions:3});
   Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,encDeck:[{...patrol,fixedSeverity:7}],encDiscard:[],
    lyraHand:[physical('H002-001')],lyraDeck:['H002-002','H002-003','H002-004'].map(physical),lyraDiscard:[],adventureStarted32723:true});
   Object.assign(g.campaign,{activeEvent:'WE021',factionReputation3342:{duneWardens:0}});
   return serializableGameState();
  });
  const file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(recipient,room,'Lyra');await claim(actor);
  const custody=page=>page.evaluate(()=>({actions:g.actions,held:g.lyraHand.map(card=>card.id),stock:g.lyraDeck.map(card=>card.id),
   discarded:g.lyraDiscard.map(card=>card.id),encounter:g.encDiscard.map(card=>card.id),mirages:[1,2].map(x=>!!g.tiles[x+',0'].c56Mirage)}));
  await expect.poll(async()=>(await custody(recipient)).actions).toBe(3);
  const before=await custody(recipient);
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(actor.locator('#encName')).toHaveText('Warden Patrol');
  await resolve(actor);
  const picker=encounterPicker(actor,'Warden Patrol');
  await picker.getByRole('button',{name:'Whispering Dunes — Mirage',exact:true}).click();
  await picker.getByRole('button',{name:'Lyra',exact:true}).click();
  const ownerButton=page=>page.getByRole('button',{name:'Choose a card to discard',exact:true});
  await expect(ownerButton(recipient)).toBeVisible();
  await expect(ownerButton(actor)).toHaveCount(0);
  await expect(picker).toBeHidden();
  const projection=page=>page.evaluate(()=>{
   const row=ascHazardEncounterPending1070().find(pending=>pending.card.id==='EN094');
   const offer=row?.wardenPatrol1061;
   return offer?{recipient:offer.recipient,labels:offer[ascEncounterEffects1070.wardenPatrolPrivateKey]?.options.map(option=>option.label)??[]}:null;
  });
  expect(await projection(actor)).toEqual({recipient:'Lyra',labels:[]});
  expect(await custody(recipient)).toEqual(before);
  await open(recipient,server);await join(recipient,room,'Lyra');
  await expect(ownerButton(recipient)).toBeVisible();
  expect(await projection(recipient)).toEqual({recipient:'Lyra',labels:['Quick Strike','Backstab','Expose Weakness']});
  await ownerButton(recipient).click();
  await encounterPicker(recipient,'Warden Patrol').getByRole('button',{name:'Choose later',exact:true}).click();
  expect(await custody(recipient)).toEqual(before);
  await ownerButton(recipient).click();
  await encounterPicker(recipient,'Warden Patrol').getByRole('button',{name:'Backstab',exact:true}).click();
  const after={...before,held:['H002-001','H002-003'],stock:['H002-004'],discarded:['H002-002'],encounter:['EN094'],mirages:[true,false]};
  for(const page of [actor,recipient])await expect.poll(()=>custody(page)).toEqual(after);
  await expect(ownerButton(recipient)).toHaveCount(0);
  await expect(actor.locator('#encPanel')).toBeHidden();
  await info.attach('warden-patrol-recipient-custody',{contentType:'application/json',body:JSON.stringify({before,after})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN105 two clients choose their own Crown Whispers payments and settle one Lore after recipient rejoin',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,recipient]=await Promise.all(contexts.map(context=>context.newPage())),room='CROWNWHISPERS'+Date.now();
 try{
  await Promise.all([open(actor,server),open(recipient,server)]);
  const state=await actor.evaluate(()=>{
   init('Q070',['Aldric','Lyra']);lobbyClose();
   const stair=LOCS.find(tile=>tile.id==='L226'),card=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN105');
   const shield=[...g.heroHand,...g.heroDeck].find(held=>held.id==='H001-001');
   const strike=[...g.lyraHand,...g.lyraDeck].find(held=>held.id==='H002-001');
   if(!stair||!card||!shield||!strike)throw Error('Missing the printed Eclipse Stair, Encounter, or Hero card.');
   g.tiles={'0,0':{...stair,edges:{},enemies:[],revealed:true,revealResolved:true,visited:true}};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0,actions:3,conditions:['Inspired']});
   Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,conditions:['Inspired'],heroHand:[shield],
    heroDiscard:[],lyraHand:[strike],lyraDiscard:[],encDeck:[{...card,fixedSeverity:5}],encDiscard:[],adventureStarted32723:true});
   g.heroDeck=g.heroDeck.filter(held=>held.id!=='H001-001');
   g.lyraDeck=g.lyraDeck.filter(held=>held.uid!==strike.uid);
   Object.assign(g.campaign,{currentQuest:'Q070',activeEvent:'WE024',questStatus:{Q070:'Available'}});
   return serializableGameState();
  });
  const file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(recipient,room,'Lyra');await claim(actor);
  const read=page=>page.evaluate(()=>({actions:g.actions,aldric:g.heroHand.map(({id,uid})=>({id,uid})),lyra:g.lyraHand.map(card=>card.id),
   discarded:g.heroDiscard.map(({id,uid})=>({id,uid})),lyraDiscard:g.lyraDiscard.map(card=>card.id),encounter:g.encDiscard.map(card=>card.id),
   inspired:[g,g.lyra].map(body=>ascStatusRules33627.has(body,'Inspired')),lore:ascPartyResources1058.balances(g).lore}));
  await expect.poll(async()=>[(await read(actor)).actions,(await read(recipient)).actions]).toEqual([3,3]);
  const before=await read(actor);
  await expect.poll(()=>read(recipient)).toEqual(before);
  const shieldBash=before.aldric.find(card=>card.id==='H001-001');
  expect(shieldBash?.uid).toBeTruthy();
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(actor.locator('#encName')).toHaveText('The Crown Whispers');
  await resolve(actor);
  const actorPicker=encounterPicker(actor,'The Crown Whispers');
  await expect(actorPicker.getByRole('button',{name:'Quick Strike',exact:true})).toHaveCount(0);
  await actorPicker.getByRole('button',{name:'Shield Bash',exact:true}).click();
  const response=page=>page.getByRole('button',{name:'Answer Crown Whispers',exact:true});
  await expect(response(recipient)).toBeVisible();
  await expect(response(actor)).toHaveCount(0);
  const projection=page=>page.evaluate(()=>ascHazardEncounterPending1070().find(row=>row.card.id==='EN105')?.crownWhispers1061);
  const key='crownWhispersPrivate1061';
  expect((await projection(actor)).recipients.every(row=>!row[key])).toBe(true);
  expect(JSON.stringify(await projection(actor))).not.toContain('Shield Bash');
  expect(await read(recipient)).toEqual(before);
  await open(recipient,server);await join(recipient,room,'Lyra');
  await expect(response(recipient)).toBeVisible();
  const incoming=(await projection(recipient)).recipients.find(row=>row.hero==='Lyra');
  expect(incoming[key].options.map(option=>option.label)).toEqual(['Quick Strike','Lose Inspired']);
  await response(recipient).click();
  await encounterPicker(recipient,'The Crown Whispers').getByRole('button',{name:'Lose Inspired',exact:true}).click();
  const after={...before,aldric:before.aldric.filter(card=>card.uid!==shieldBash.uid),discarded:[...before.discarded,shieldBash],
   encounter:['EN105'],inspired:[true,false],lore:before.lore+1};
  for(const page of [actor,recipient])await expect.poll(()=>read(page)).toEqual(after);
  await expect(response(recipient)).toHaveCount(0);
  await expect(actor.locator('#encPanel')).toBeHidden();
  await info.attach('crown-whispers-private-payments',{body:JSON.stringify({before,after}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function setupFloodedPassage(hosted){
 init('Q019',['Aldric','Lyra']);lobbyClose();
 const sewer=LOCS.find(tile=>tile.id==='L076'),card=ENCS.find(row=>row.id==='EN037');
 if(!sewer||!card)throw Error('Missing authored Sewer Junction or Flooded Passage.');
 g.tiles={'0,0':{...structuredClone(sewer),edges:{},revealed:true,revealResolved:true,visited:true,enemies:[]}};
 Object.assign(g,{hero:{x:0,y:0},actions:3,hp:10,conditions:[],round:3,phase:'Hero Phase',activeHero:'Aldric',
  encDeck:[{...card,fixedSeverity:5}],encDiscard:[],lootDiscard:[],adventureStarted32723:true});
 Object.assign(g.lyra,{x:0,y:0,hp:8,actions:3,conditions:[]});
 Object.assign(g.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
 for(const [hero,id,qty] of [['Aldric','LT031',2],['Lyra','LT001',1]]){
  for(let copy=0;copy<qty;copy++){
   const at=g.lootDeck.indexOf(id);
   if(at<0)throw Error('Missing the stocked physical '+id);
   g.lootDeck.splice(at,1);
  }
  addInventoryItem(hero,id,'loot',qty);
 }
 if(!hosted)lobbySetMultiplayerControls('local','LOCAL-FLOODED-PASSAGE','Aldric');
 render();return serializableGameState();
}
function floodedCustody(game=g){
 const held=(hero,id)=>game.inventory[hero].filter(row=>row.id===id).reduce((sum,row)=>sum+Number(row.qty),0);
 return {ore:held('Aldric','LT031'),potion:held('Lyra','LT001'),hp:game.hp,lyraHp:game.lyra.hp,actions:game.actions,
  stock:game.lootDeck.slice(),lootDiscard:game.lootDiscard.slice(),encounter:game.encDiscard.map(row=>row.id)};
}
for(const hosted of [false,true])gameTest(`EN037 ${hosted?'room':'solo'} named Flooded Passage choices preserve physical custody through cancel and resume`,async({browser,server},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='FLOODEDCHOICES'+Date.now();
 try{
  await Promise.all([actor,peer].filter(Boolean).map(page=>open(page,server)));
  const state=await actor.evaluate(setupFloodedPassage,hosted);
  if(hosted){
   fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
   await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  }
  const read=page=>page.evaluate(floodedCustody);
  const response=page=>page.getByRole('button',{name:'Choose how to cross',exact:true});
  const picker=page=>encounterPicker(page,'Flooded Passage');
  const ore=picker(actor).getByRole('button',{name:'Discard Iron Ore',exact:true});
  const declineMaintenanceMask=async page=>{
   const arrival=page.locator('#firstVisitDialog1061[data-first-visit-feature1061="L076"]');
   if(!await arrival.isVisible())return;
   await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(arrival).toBeHidden();
  };
  for(const page of [actor,peer].filter(Boolean))await declineMaintenanceMask(page);
  const before=await read(actor);
  expect(before).toMatchObject({hp:10,lyraHp:8,actions:3,ore:2,potion:1,encounter:[],lootDiscard:[]});
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(actor.locator('#encName')).toHaveText('Flooded Passage');
  await declineMaintenanceMask(actor);
  await resolve(actor);
  if(hosted)await response(actor).click();
  await expect(picker(actor).getByRole('button',{name:'Discard Minor Healing Potion',exact:true})).toHaveCount(0);
  await ore.click();
  const chooser=peer||actor;
  if(hosted){await declineMaintenanceMask(chooser);await response(chooser).click();}
  await expect(picker(chooser).getByRole('button',{name:'Discard Minor Healing Potion',exact:true})).toBeVisible();
  await expect(picker(chooser).getByRole('button',{name:'Discard Iron Ore',exact:true})).toHaveCount(0);
  await picker(chooser).getByRole('button',{name:hosted?'Choose later':'Cancel',exact:true}).click();
  expect(await read(actor)).toEqual(before);
  if(hosted){
   await open(peer,server);await join(peer,room,'Lyra');
   await expect(response(actor)).toHaveCount(0);
   await response(peer).click();
  }else{await resolve(actor);await ore.click();}
  await picker(chooser).getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
  const after={...before,ore:1,lyraHp:7,lootDiscard:['LT031'],encounter:['EN037']};
  for(const page of [actor,peer].filter(Boolean))await expect.poll(()=>read(page)).toEqual(after);
  await expect(actor.locator('#encPanel')).toBeHidden();
  await info.attach('flooded-passage-custody',{body:JSON.stringify({before,after}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN076 actual solo Black Squall at Severity 4 uses ordinary Trailwise and places no Gale',async({page,server})=>{
 await open(page,server);await page.evaluate(setup,{id:'EN076',severity:4});
 const before=await page.evaluate(evidence);
 await draw(page,'Black Squall',4);await resolve(page);
 await expect.poll(()=>page.evaluate(evidence)).toEqual({
  ...before,spent:expect.stringMatching(/^ENC1070-/),visited:true,discard:['EN076'],
 });
});

function activeHeroHeartState(game=g){
 return {hp:game.hp,max:window.ascStatusRules33627.maxHp(game,'Aldric'),actions:game.actions,lyraHp:game.lyra.hp,
  weakened:window.ascStatusRules33627.has(game,'Weakened'),spent:game.campaign.phoenixHeartSpent33612===true,
  held:(game.inventory.Lyra||[]).filter(row=>row.id==='LT157').reduce((total,row)=>total+Number(row.qty),0),
  receipt:game.campaign.blackSquallPhoenixHeart1061||game.campaign.fallingStarfirePhoenixHeart1061||null,
  gale:!!game.tiles['0,0'].c56Gale,heat:!!game.tiles['0,0'].c56Heat,
  discard:game.encDiscard.map(row=>row.id)};
}

const activeHeroPhoenixHazards=[
 {id:'EN076',name:'Black Squall',severity:4,quest:'Q050',receipt:'blackSquallPhoenixHeart1061'},
 {id:'EN104',name:'Falling Starfire',severity:1,quest:'Q062',receipt:'fallingStarfirePhoenixHeart1061'},
];
for(const hazard of activeHeroPhoenixHazards)gameTest(`LT157 solo ${hazard.name} uses the carried Heart at Severity ${hazard.severity} and restores the saved Hero`,async({page,server})=>{
 await open(page,server);
 await page.evaluate(setup,{id:hazard.id,severity:hazard.severity,phoenixHeart:true});
 await draw(page,hazard.name,hazard.severity);
 const before=await page.evaluate(activeHeroHeartState);
 expect(before).toMatchObject({hp:1,held:1,weakened:true,spent:false,gale:false,heat:false,discard:[]});
 await resolve(page);
 const choice=encounterPicker(page,hazard.name);
 await expect(choice).toContainText('Lyra may prevent Aldric');
 await choice.getByRole('button',{name:'Use Phoenix Heart',exact:true}).click();
 const expected={...before,hp:before.max,spent:true,discard:[hazard.id],
  receipt:expect.objectContaining({owner:'Lyra',target:'Aldric',cardId:'LT157',quest:hazard.quest,health:before.max})};
 await expect.poll(()=>page.evaluate(activeHeroHeartState)).toEqual(expected);
 const saved=await page.evaluate(name=>buildSaveFile(name+' Phoenix Heart'),hazard.name);
 await open(page,server);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose()},saved);
 await expect.poll(()=>page.evaluate(activeHeroHeartState)).toEqual(expected);
});

for(const hazard of activeHeroPhoenixHazards)gameTest(`LT157 room ${hazard.name} restores the holder’s Severity ${hazard.severity} choice through rejoin and saves the Hero`,async({browser,server})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,holder]=await Promise.all(contexts.map(context=>context.newPage())),room=hazard.id+'HEART'+Date.now();
 const file=path.join(server.dir,room+'.json');
 try{
  for(const page of [actor,holder])page.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([open(actor,server),open(holder,server)]);
  const state=await actor.evaluate(setup,{id:hazard.id,severity:hazard.severity,online:true,phoenixHeart:true});
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(holder,room,'Lyra');await claim(actor);
  await draw(actor,hazard.name,hazard.severity);
  const button=page=>page.getByRole('button',{name:'Use Phoenix Heart',exact:true});
  await expect(button(actor)).toHaveCount(0);
  await expect(button(holder)).toBeEnabled();
  const before=await actor.evaluate(activeHeroHeartState);
  expect(before).toMatchObject({hp:1,held:1,weakened:true,spent:false,gale:false,heat:false,discard:[]});
  await button(holder).click();
  const holderChoice=page=>page.evaluate(()=>ascHazardEncounterPending1070().find(p=>p.hero==='Aldric')?.hazardChoices1070?.Lyra);
  await expect.poll(()=>holderChoice(actor)).toBe('use-phoenix-heart');
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.explorationAuthority3305.pendingByHero.Aldric.hazardChoices1070.Lyra).toBe('use-phoenix-heart');
  await open(holder,server);await join(holder,room,'Lyra');
  await expect(button(holder)).toBeDisabled();
  await expect.poll(()=>holder.evaluate(activeHeroHeartState)).toEqual(before);
  await resolve(actor);
  const expected={...before,hp:before.max,spent:true,discard:[hazard.id],
   receipt:expect.objectContaining({owner:'Lyra',target:'Aldric',cardId:'LT157',quest:hazard.quest,health:before.max})};
  for(const page of [actor,holder])await expect.poll(()=>page.evaluate(activeHeroHeartState)).toEqual(expected);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.campaign[hazard.receipt]).toEqual(expected.receipt);
  expect(saved.hp).toBe(before.max);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const [id,name,marker,field] of [['EN076','Black Squall','Gale','gale'],['EN104','Falling Starfire','Heat','heat']]){
 gameTest(id+' actual room Severity 7 reaches separated Heroes, bypasses Trailwise and restores its single route marker',async({browser,server})=>{
  test.setTimeout(65000);
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),room=id+Date.now();
  const file=path.join(server.dir,room+'.json');
  const packets=[], replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const m=JSON.parse(String(payload));if(m.type==='EXPLORATION_COMMAND')packets.push(m.data)});
   socket.on('framereceived',({payload})=>{const m=JSON.parse(String(payload));if(m.type.startsWith('EXPLORATION_COMMAND_'))replies.push(m)});
  });
  try{
   await Promise.all([open(owner,server),open(peer,server)]);
   const state=await owner.evaluate(setup,{id,severity:7,online:true});
   fs.writeFileSync(file,JSON.stringify({room,state}));
   await join(owner,room,'Aldric');await join(peer,room,'Lyra');await claim(owner);
   await expect.poll(()=>peer.evaluate(()=>g.actions)).toBe(3);
   const before=await peer.evaluate(evidence);
   await draw(owner,name,7);await resolve(owner);
   const expected={...before,hp:before.hp-1,lyra:before.lyra-1,[field]:true,visited:true,
    markers:[{kind:marker,key:'0,0',source:id}],discard:[id]};
   for(const page of [owner,peer])await expect.poll(()=>page.evaluate(evidence)).toEqual(expected);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(saved.enemyRules1074.pieces.filter(row=>row.sourceId===id)).toHaveLength(1);
   expect(saved.equipmentLoot33612?.eq085Enc).toBeUndefined();
   await open(owner,server);await join(owner,room,'Aldric');
   await expect.poll(()=>owner.evaluate(evidence)).toEqual(expected);
   const command=packets.find(p=>p.op==='ENCOUNTER_RESOLVE');
   expect(command?.encounterSerial33621).toEqual(expect.any(Number));
   await owner.evaluate(packet=>mpSend('EXPLORATION_COMMAND',packet),command);
   await expect.poll(()=>replies.some(m=>m.type==='EXPLORATION_COMMAND_ACK'&&m.data.id===command.id&&m.data.duplicate)).toBe(true);
   await expect.poll(()=>peer.evaluate(evidence)).toEqual(expected);
   await claim(owner);
   const feature=owner.locator('#firstVisitDialog1061[open]');
   if(id==='EN076')await expect(feature).toBeVisible();
   if(await feature.isVisible()){
    await feature.getByRole('button',{name:/Decline this feature|No eligible option — continue/}).click();
    await expect(feature).toHaveCount(0);
   }
   await owner.locator('.tile[data-key="1,0"] .tname').click({timeout:10000});
   await expect.poll(()=>peer.evaluate(evidence)).toEqual({...expected,position:1,actions:expected.actions-2});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

gameTest('EN104 actual room Severity 4 lets the acting player choose two distinct party Heroes at distant Locations',async({browser,server})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='STARFIRECHOICE'+Date.now();
 try{
  await Promise.all([open(owner,server),open(peer,server)]);
  const state=await owner.evaluate(setup,{id:'EN104',severity:4,online:true,third:true});
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');await claim(owner);
  await expect.poll(()=>peer.evaluate(()=>g.actions)).toBe(3);
  const before=await peer.evaluate(evidence);
  await draw(owner,'Falling Starfire',4);await resolve(owner);
  const choice=encounterPicker(owner,'Falling Starfire');
  await choice.getByRole('button',{name:'Rowan',exact:true}).click();
  await expect(choice.getByRole('button',{name:'Rowan',exact:true})).toHaveCount(0);
  await choice.getByRole('button',{name:'Lyra',exact:true}).click();
  const expected={...before,rowan:before.rowan-1,protected:false,visited:true,discard:['EN104']};
  await expect.poll(()=>peer.evaluate(evidence)).toEqual(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN084 native two-client Undertow moves both Heroes for no Actions and its selected Hazard damage uses Trailwise',async({browser,server})=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='UNDERTOW'+Date.now();
 try{
  await Promise.all([open(owner,server),open(peer,server)]);
  const state=await owner.evaluate(setup,{id:'EN084',severity:7,online:true,track:2});
  state.game.tiles['0,0'].visited=true;
  const file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');await claim(owner);
  await expect.poll(()=>peer.evaluate(()=>g.actions)).toBe(3);
  await owner.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(owner.locator('#encName')).toHaveText('Undertow');
  await owner.locator('#resolveEnc').click();
  const choice=encounterPicker(owner,'Undertow');
  await choice.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(owner.locator('#encName')).toHaveText('Undertow');
  expect(await peer.evaluate(()=>({x:g.hero.x,actions:g.actions,discard:g.encDiscard.length})))
   .toEqual({x:0,actions:3,discard:0});
  await owner.locator('#resolveEnc').click();
  await choice.getByRole('button',{name:'Aldric',exact:true}).click();
  const examine=page=>page.evaluate(()=>({owner:g.hero.x,peer:g.lyra.x,hp:g.hp,lyra:g.lyra.hp,
   actions:g.actions,peerActions:g.lyra.actions,spent:g.equipmentLoot33612?.eq085Enc,discard:g.encDiscard.map(c=>c.id)}));
  const expected={owner:1,peer:0,hp:8,lyra:8,actions:3,peerActions:0,spent:expect.stringMatching(/^ENC1070-/),discard:['EN084']};
  await expect.poll(()=>examine(peer)).toEqual(expected);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.hero.x).toBe(1);expect(disk.lyra.x).toBe(0);
  await open(owner,server);await join(owner,room,'Aldric');
  await expect.poll(()=>examine(owner)).toEqual(expected);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN084 native Undertow resolves the intermediate First Visit before resuming without spending Actions',async({page,server})=>{
 await open(page,server);
 await page.evaluate(setup,{id:'EN084',severity:1,track:6});
 await page.evaluate(()=>{
  g.tiles['0,0'].visited=true;
  const middle=g.tiles['1,0'];
  Object.assign(middle,{id:'L180',name:'Intermediate caves',visited:false,enc:true,edges:{W:true,E:true}});
  g.tiles['2,0']={...structuredClone(middle),id:'L173',name:'Final coast',visited:true,enc:false,edges:{W:true}};
  g.encDeck.push({...structuredClone(ENCS.find(row=>row.id==='EN080')),fixedSeverity:1});
  render();
  startEncounter('Travel',{x:0,y:0,hero:'Aldric'});
 });
 await expect(page.locator('#encName')).toHaveText('Undertow');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(()=>({x:g.hero.x,actions:g.actions,waiting:!!g.undertow1070,
  discard:g.encDiscard.map(c=>c.id),next:pEnc?.card.id}))).toEqual({x:1,actions:3,waiting:true,discard:[],next:'EN080'});
 const resume=page.getByRole('button',{name:'Continue Undertow',exact:true});
 await expect(resume).toBeDisabled();
 await page.locator('#resolveEnc').click();
 const feature=page.locator('#firstVisitDialog1061[open]');
 await expect.poll(async()=>await resume.isEnabled()||await feature.isVisible()).toBe(true);
 if(await feature.isVisible())await feature.getByRole('button',{name:/Decline this feature|No eligible option — continue/}).click();
 await expect(resume).toBeEnabled();
 await resume.click();
 await encounterPicker(page,'Undertow').getByRole('button',{name:'Final coast',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>({x:g.hero.x,actions:g.actions,waiting:!!g.undertow1070,
  discard:g.encDiscard.map(c=>c.id)}))).toEqual({x:2,actions:3,waiting:false,discard:['EN080','EN084']});
});

gameTest('EN084 room Undertow resumes after a separated Hero resolves the forced-entry Encounter',async({browser,server},info)=>{
 test.setTimeout(65000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='UNDERTOWENTRY'+Date.now();
 try{
  await Promise.all([open(owner,server),open(peer,server)]);
  const state=await owner.evaluate(setup,{id:'EN084',severity:7,online:true,track:2});
  const g=state.game;
  g.tiles['0,0'].visited=true;
  const middle=g.tiles['1,0'];
  middle.edges.E=true;
  g.tiles['2,0']={...structuredClone(middle),id:'L180',name:'Off-turn caves',visited:false,enc:true,edges:{W:true}};
  const next=await owner.evaluate(()=>({...structuredClone(ENCS.find(row=>row.id==='EN080')),fixedSeverity:1}));
  g.encDeck.push(next);
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');await claim(owner);
  await owner.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(owner.locator('#encName')).toHaveText('Undertow');
  await owner.locator('#resolveEnc').click();
  const choice=encounterPicker(owner,'Undertow');
  await choice.getByRole('button',{name:'Off-turn caves',exact:true}).click();
  await expect(peer.locator('#encName')).toHaveText('Ghost Signal',{timeout:15000});
  const nextMove=owner.getByRole('button',{name:'Continue Undertow',exact:true});
  await expect(nextMove).toBeDisabled();
  await open(owner,server);await join(owner,room,'Aldric');
  await expect(nextMove).toBeDisabled();
  await peer.locator('#resolveEnc').click();
  const feature=peer.locator('#firstVisitDialog1061[open]');
  await expect.poll(async()=>await feature.isVisible()||await nextMove.isEnabled()).toBe(true);
  if(await feature.isVisible())await feature.getByRole('button',{name:/Decline this feature|No eligible option — continue/}).click();
  await expect(nextMove).toBeEnabled();
  await nextMove.click();
  await choice.getByRole('button',{name:'Aldric',exact:true}).click();
  await expect.poll(()=>peer.evaluate(()=>({actor:g.hero.x,ally:g.lyra.x,actions:g.actions,undertow:!!g.undertow1070,
   discard:g.encDiscard.map(c=>c.id),spent:g.equipmentLoot33612?.eq085Enc}))).toEqual({
   actor:1,ally:2,actions:3,undertow:false,discard:['EN080','EN084'],spent:expect.stringMatching(/^ENC1070-/),
  });
 }catch(error){
  const views=await Promise.all([owner,peer].map(page=>page.evaluate(()=>({
   turn:ascRoomTurn33618.state(),encounter:pEnc?.card?.id,choice:document.querySelector('.asc-game-choice')?.textContent,
   entry:g.healingEntries33627,undertow:g.undertow1070,log:g.adventureLog.slice(0,12),
  })).catch(()=>null)));
  await info.attach('undertow-continuation',{body:JSON.stringify(views),contentType:'application/json'});
  throw error;
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN052 two clients choose named Causeway sites and see only the first valid Fracture ignored',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='FRACTUREDCAUSEWAY'+Date.now();
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  const state=await actor.evaluate(()=>{
   init('Q028',['Aldric','Lyra']);lobbyClose();
   const tile=id=>{
    const source=LOCS.find(row=>row.id===id);
    if(!source)throw Error('Missing Fractured Causeway Location '+id);
    return {...structuredClone(source),enemies:[],revealed:true,revealResolved:true,visited:true};
   };
   g.tiles={'0,0':tile('L103'),'0,-1':tile('L104'),'0,1':tile('L105'),'-1,0':tile('L102')};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:-1,y:0});
   const card=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN052');
   if(!card)throw Error('Missing Fractured Causeway.');
   Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,adventureStarted32723:true,
    encDeck:[{...card,uid:'native-fractured-causeway',fixedSeverity:7}],encDiscard:[]});
   Object.assign(g.campaign,{c3Instability:2,c3SurveyNetworkRestored:true,activeEvent:'WE010'});
   return serializableGameState();
  });
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  const inspect=page=>page.evaluate(()=>({quest:g.campaign.currentQuest,actions:g.actions,gold:g.gold,used:g.surveyFractureScope1061||null,
   physical:g.encDiscard.filter(card=>card.id==='EN052').map(card=>card.uid),
   markers:Object.values(g.encounterHazards1070||{}).flatMap(row=>row.tokens)
    .filter(token=>token.kind==='fracture').map(token=>g.tiles[token.tileKey]?.id).sort()}));
  const drawTravel=async()=>{
   await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
   await expect(actor.locator('#encName')).toHaveText('Fractured Causeway');
   await expect(actor.locator('#severity')).toContainText('7 (Fixed');
   await resolve(actor);
  };
  const picker=encounterPicker(actor,'Fractured Causeway');
  await expect.poll(async()=>(await inspect(peer)).actions).toBe(3);
  const before=await inspect(peer);
  expect(before).toMatchObject({quest:'Q028',used:null,physical:[],markers:[]});
  await drawTravel();
  await picker.getByRole('button',{name:'Abandoned Clan Hall',exact:true}).click();
  await picker.getByRole('button',{name:'Chasm Bridge',exact:true}).click();
  const afterFirst={...before,used:expect.stringMatching(/^Q028:/),physical:['native-fractured-causeway'],markers:['L105']};
  for(const page of [actor,peer])await expect.poll(()=>inspect(page)).toMatchObject(afterFirst);
  await expect(actor.locator('#encPanel')).toBeHidden();
  await open(peer,server);await join(peer,room,'Lyra');
  await expect.poll(()=>inspect(peer)).toMatchObject(afterFirst);
  await drawTravel();
  await expect(picker.getByRole('button',{name:'Chasm Bridge',exact:true})).toHaveCount(0);
  await picker.getByRole('button',{name:'Abandoned Clan Hall',exact:true}).click();
  const afterNext={...afterFirst,markers:['L102','L104','L105']};
  for(const page of [actor,peer])await expect.poll(()=>inspect(page)).toMatchObject(afterNext);
  await info.attach('fractured-causeway-physical-custody',{contentType:'application/json',
   body:JSON.stringify({before,after:await inspect(actor),peer:await inspect(peer)})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EQ108 EN052 solo native Vanish names the Chasm Bridge after actual damage and survives save load',async({page,server},info)=>{
 await open(page,server);
 await page.evaluate(()=>{
  init('Q028',['Aldric']);lobbyClose();
  lobbySetMultiplayerControls('local','LOCALCAUSEWAYCLOAK','Aldric');
  const tile=id=>{
   const authored=LOCS.find(row=>row.id===id);
   if(!authored)throw Error('Missing '+id);
   return {...structuredClone(authored),enemies:[],revealed:true,revealResolved:true,visited:true};
  };
  g.tiles={'0,0':tile('L103'),'0,1':tile('L105')};
  g.hero={x:0,y:0};
  const stock=g.equipmentDecks.Epic,index=stock.indexOf('EQ108');
  if(index<0)throw Error('Missing the physical Cloak of Vanishing');
  stock.splice(index,1);g.equipped.Aldric.Accessory=['EQ108'];
  (g.equippedInstances1061??={}).Aldric={'Accessory:0':{
   id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:'native-causeway-cloak',
  }};
  const card=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN052');
  if(!card)throw Error('Missing Fractured Causeway');
  Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,hp:8,conditions:[],heroHand:[],
   adventureStarted32723:true,encDeck:[{...card,uid:'native-vanish-causeway',fixedSeverity:3}],encDiscard:[]});
  Object.assign(g.campaign,{c3Instability:2,c3SurveyNetworkRestored:false,activeEvent:'WE010'});
  render();startEncounter('Travel',{x:0,y:0,hero:'Aldric'});
 });
 const read=()=>page.evaluate(()=>({
  health:g.hp,actions:g.actions,position:ascEnemyWorld1074.key(g.hero),hidden:ascStatusRules33627.has(g,'Hidden'),
  uses:g.cloakVanish1061?.uses?.Aldric?.length||0,copy:ascCloakVanish1061.copyId(g,'Aldric'),
  discard:g.encDiscard.map(card=>card.uid),markers:ascEncounterEffects1070.hazardsAt(g,'0,0').map(token=>token.kind),
 }));
 await expect(page.locator('#encName')).toHaveText('Fractured Causeway');
 await expect(page.locator('#severity')).toContainText('3 (Fixed');
 const opening={health:8,actions:3,position:'0,0',hidden:false,uses:0,copy:'native-causeway-cloak',discard:[],markers:[]};
 const choice=encounterPicker(page,'Fractured Causeway');
 await resolve(page);
 await expect(choice).toContainText('Cloak of Vanishing');
 await expect(choice.getByRole('button',{name:'Stay here',exact:true})).toBeVisible();
 await expect(choice.getByRole('button',{name:'Chasm Bridge',exact:true})).toBeVisible();
 await choice.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(choice).toBeHidden();
 await expect.poll(read).toEqual(opening);
 await resolve(page);
 await choice.getByRole('button',{name:'Chasm Bridge',exact:true}).click();
 const settled={...opening,health:7,actions:2,position:'0,1',hidden:true,uses:1,
  discard:['native-vanish-causeway'],markers:['fracture']};
 await expect.poll(read).toEqual(settled);
 const save=await page.evaluate(()=>buildSaveFile('Fractured Causeway Vanish'));
 await open(page,server);
 await page.evaluate(state=>{applyLoadedSave(state);lobbyClose()},save);
 await expect.poll(read).toEqual(settled);
 await info.attach('fractured-causeway-vanish',{body:JSON.stringify({opening,after:await read()}),contentType:'application/json'});
});

const regionalCacheVanishRoutes=[
 {id:'EN049',name:'Rich Ore Seam',site:'L095',severity:5,reward:'Uncommon material',item:'LT060',stock:['LT001','LT060','LT065'],
  remains:['LT001','LT065'],first:'reward',movement:'Stonegate Pass',position:'0,1'},
 {id:'EN059',name:'Lost Forge Cache',site:'L089',severity:7,reward:'Rare material',item:'LT065',stock:['LT037','LT065'],
  remains:['LT037'],first:'vanish',movement:'Stay here',position:'0,0'},
 {id:'EN072',name:'Rare Herb Cache',quest:'Q039',event:'WE013',track:'c4Blight',site:'L138',dest:'L136',severity:5,
  reward:'Uncommon material',item:'LT058',stock:['LT035','LT067','LT058'],remains:['LT035','LT067'],
  first:'vanish',movement:'Rootway Crossing',position:'0,1'},
 {id:'EN086',name:'Wreck Cache',quest:'Q050',event:'WE017',track:'c5Doomtide',site:'L173',dest:'L169',severity:5,
  reward:'Uncommon material',item:'LT039',stock:['LT001','LT065','LT039'],remains:['LT001','LT065'],
  first:'vanish',movement:'Breakwater',position:'0,1'},
 {id:'EN098',name:'Glasswright Cache',quest:'Q061',event:'WE021',track:'c6Sunfall',site:'L207',dest:'L208',severity:6,
  reward:'Uncommon material',item:'LT069',stock:['LT039','LT069','LT063'],remains:['LT039','LT063'],
  first:'vanish',movement:'Stay here',position:'0,0'},
];
for(const route of regionalCacheVanishRoutes)gameTest(`EQ108 ${route.id} solo native ${route.name} keeps its printed damage and reward order`,async({page,server},info)=>{
 await open(page,server);
 await page.evaluate(({id,site,severity,stock,quest='Q025',event='WE009',track='c3Instability',dest='L094'})=>{
  init(quest,['Aldric']);lobbyClose();
  lobbySetMultiplayerControls('local','LOCALCACHEVANISH','Aldric');
  const tile=code=>{
   const authored=LOCS.find(row=>row.id===code);
   if(!authored)throw Error('Missing '+code);
   return {...structuredClone(authored),enemies:[],revealed:true,revealResolved:true,visited:true};
  };
  g.tiles={'0,0':tile(site),'0,1':tile(dest)};
  g.hero={x:0,y:0};
  const epic=g.equipmentDecks.Epic,cloakIndex=epic.indexOf('EQ108');
  if(cloakIndex<0)throw Error('Missing the physical Cloak of Vanishing');
  epic.splice(cloakIndex,1);g.equipped.Aldric.Accessory=['EQ108'];
  (g.equippedInstances1061??={}).Aldric={'Accessory:0':{
   id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:'native-'+id+'-cloak',
  }};
  const card=ascEncounterDeckRules33624.catalog(g).find(row=>row.id===id);
  if(!card)throw Error('Missing '+id);
  Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,hp:8,conditions:[],adventureStarted32723:true,
   lootDeck:stock,encDeck:[{...card,uid:'native-'+id,fixedSeverity:severity}],encDiscard:[]});
  Object.assign(g.campaign,{[track]:6,activeEvent:event});
  render();startEncounter('Travel',{x:0,y:0,hero:'Aldric'});
 },route);
 const read=()=>page.evaluate(item=>({
  health:g.hp,actions:g.actions,position:ascEnemyWorld1074.key(g.hero),hidden:ascStatusRules33627.has(g,'Hidden'),
  uses:g.cloakVanish1061?.uses?.Aldric?.length||0,discard:g.encDiscard.map(card=>card.uid),
  stock:g.lootDeck,held:(g.inventory.Aldric||[]).filter(row=>row.id===item).reduce((total,row)=>total+row.qty,0),
 }),route.item);
 await expect(page.locator('#encName')).toHaveText(route.name);
 await expect(page.locator('#severity')).toContainText(`${route.severity} (Fixed`);
 const opening=await read();
 expect(opening).toEqual({health:8,actions:3,position:'0,0',hidden:false,uses:0,discard:[],stock:route.stock,held:0});
 const chooser=encounterPicker(page,route.name);
 const reward=chooser.getByRole('button',{name:route.reward,exact:true});
 const movement=chooser.getByRole('button',{name:route.movement,exact:true});
 const [first,second]=route.first==='reward'?[reward,movement]:[movement,reward];
 await resolve(page);
 await expect(first).toBeVisible();
 await expect(second).toHaveCount(0);
 await first.click();
 await expect(second).toBeVisible();
 await expect.poll(read).toEqual(opening);
 await second.click();
 const settled={health:7,actions:3,position:route.position,hidden:true,uses:1,
  discard:['native-'+route.id],stock:route.remains,held:1};
 await expect.poll(read).toEqual(settled);
 const save=await page.evaluate(name=>buildSaveFile(name),route.name);
 await open(page,server);
 await page.evaluate(state=>{applyLoadedSave(state);lobbyClose()},save);
 await expect.poll(read).toEqual(settled);
 await info.attach(route.id+'-damage-order',{body:JSON.stringify({opening,after:await read()}),contentType:'application/json'});
});

gameTest('EQ108 EN056 two-client native wearer answers Vanish after the Phoenix Heart and reconnects',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,wearer]=await Promise.all(contexts.map(context=>context.newPage())),room='MAGMAVANISH'+Date.now();
 try{
  await Promise.all([open(actor,server),open(wearer,server)]);
  const state=await actor.evaluate(()=>{
   init('Q029',['Aldric','Lyra']);lobbyClose();
   const tile=id=>{
    const row=LOCS.find(tile=>tile.id===id);
    if(!row)throw Error('Missing '+id);
    return {...structuredClone(row),revealed:true,revealResolved:true,visited:true,enemies:[]};
   };
   g.tiles={'0,0':tile('L106'),'1,0':tile('L107')};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0,hp:8,conditions:[]});
   const epic=g.equipmentDecks.Epic,copyIndex=epic.indexOf('EQ108');
   if(copyIndex<0)throw Error('Missing physical Cloak of Vanishing');
   epic.splice(copyIndex,1);g.equipped.Lyra.Accessory=['EQ108'];
   (g.equippedInstances1061??={}).Lyra={'Accessory:0':{
    id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:'magma-native-cloak',
   }};
   g.inventory.Lyra=[{id:'LT157',key:'loot:LT157',kind:'loot',qty:1}];
   g.inventory.Aldric=[];
   const vent=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN056');
   if(!vent)throw Error('Missing Magma Vent');
   Object.assign(g,{hp:1,activeHero:'Aldric',round:3,phase:'Hero Phase',adventureStarted32723:true,
    lootDeck:['LT031','LT034'],encDeck:[{...vent,uid:'native-magma-vent',fixedSeverity:7}],encDiscard:[]});
   Object.assign(g.campaign,{activeEvent:'WE010',c3Instability:2});
   return serializableGameState();
  });
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(wearer,room,'Lyra');await claim(actor);
  const read=page=>page.evaluate(()=>({
   hp:g.hp,max:ascStatusRules33627.maxHp(g,'Aldric'),lyra:g.lyra.hp,pos:g.lyra.x,
   hidden:ascStatusRules33627.has(g.lyra,'Hidden'),uses:g.cloakVanish1061?.uses?.Lyra?.length||0,
   heart:g.campaign.magmaVentPhoenixHeart1061?.target||null,
   fire:g.inventory.Aldric?.find(row=>row.id==='LT034')?.qty||0,
   enemy:g.tiles['0,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,
   discard:g.encDiscard.map(row=>row.uid),
  }));
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(actor.locator('#encName')).toHaveText('Magma Vent');
  await expect(actor.locator('#severity')).toContainText('7 (Fixed');
  const before=await read(wearer),button=(page,name)=>page.locator('.hazard-owner-choice1070').getByRole('button',{name,exact:true});
  expect(before).toMatchObject({hp:1,lyra:8,pos:0,hidden:false,uses:0,heart:null,fire:0,enemy:0,discard:[]});
  await expect(button(wearer,'Use Phoenix Heart for Aldric')).toBeVisible();
  await expect(button(wearer,'Vanish · Forge-Shrine')).toHaveCount(0);
  await button(wearer,'Use Phoenix Heart for Aldric').click();
  await expect(button(wearer,'Vanish · Forge-Shrine')).toBeVisible();
  await expect(button(actor,'Vanish · Forge-Shrine')).toHaveCount(0);
  await button(wearer,'Vanish · Forge-Shrine').click();
  await expect(button(wearer,'Vanish · Forge-Shrine')).toHaveCount(0);
  await expect.poll(()=>read(wearer)).toEqual(before);
  await open(wearer,server);await join(wearer,room,'Lyra');
  await expect.poll(()=>read(wearer)).toEqual(before);
  await expect(button(wearer,'Vanish · Forge-Shrine')).toHaveCount(0);
  await resolve(actor);
  const settled={...before,hp:before.max,lyra:6,pos:1,hidden:true,uses:1,heart:'Aldric',fire:1,enemy:1,discard:['native-magma-vent']};
  for(const page of [actor,wearer])await expect.poll(()=>read(page)).toEqual(settled);
  await info.attach('magma-vent-wearer',{body:JSON.stringify({before,after:await read(wearer)}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const regulator of [false,true])gameTest(`WE011 native ${regulator?'Heartstone Regulator cancels paid Forge Heat':'paid Forge Heat precedes Magma Vent'} and persists through rejoin`,async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='FORGEHEAT'+Date.now();
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  const state=await actor.evaluate(hasRegulator=>{
   const quest=hasRegulator?'Q033':'Q031';
   init(quest,['Aldric','Lyra']);lobbyClose();
   const tile=(id,visited)=>{
    const authored=LOCS.find(row=>row.id===id);
    if(!authored)throw Error('Missing '+id);
    return {...structuredClone(authored),enemies:[],revealed:true,revealResolved:true,visited};
   };
   g.tiles={'0,0':tile(hasRegulator?'L110':'L109',true),'0,-1':tile(hasRegulator?'L111':'L110',false)};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0,hp:8,conditions:[]});
   const vent=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN056');
   if(!vent)throw Error('Missing Magma Vent');
   Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',hp:8,actions:3,conditions:[],adventureStarted32723:true,
    lootDeck:['LT031','LT034'],encDeck:[{...vent,uid:'native-forge-heat',fixedSeverity:3}],encDiscard:[]});
   g.inventory.Aldric=[];
   Object.assign(g.campaign,{activeEvent:'WE011',c3Instability:hasRegulator?6:5});
   if(hasRegulator){
    g.campaign.questStatus.Q032='Completed';
    g.partyQuestItems=[{id:'LT170',qty:1}];
   }
   return serializableGameState();
  },regulator);
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  const read=page=>page.evaluate(()=>({
   hp:g.hp,lyra:g.lyra.hp,actions:g.actions,position:ascEnemyWorld1074.key(g.hero),
   heat:g.enemyRules1074?.receipts?.forgeHeat1061??null,
   regulator:g.enemyRules1074?.receipts?.forgeHeatRegulator1061??null,
   hasItem:(g.partyQuestItems||[]).some(item=>(typeof item==='string'?item:item.id)==='LT170'),
   fire:g.inventory.Aldric?.find(row=>row.id==='LT034')?.qty||0,discard:g.encDiscard.map(card=>card.uid),
  }));
  const startingId=regulator?'L110':'L109';
  const startingArrival=actor.locator(`#firstVisitDialog1061[data-first-visit-feature1061="${startingId}"]`);
  if(await startingArrival.isVisible()){
   await startingArrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(startingArrival).toBeHidden();
  }
  const before={hp:8,lyra:8,actions:3,position:'0,0',heat:null,regulator:null,hasItem:regulator,fire:0,discard:[]};
  await expect.poll(()=>read(peer)).toEqual(before);
  await actor.locator('.tile[data-key="0,-1"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText('Magma Vent');
  const pressure=regulator?6:5,damage=regulator?0:1;
  const entered={...before,hp:8-damage,actions:2,position:'0,-1',
   heat:{round:3,hero:'Aldric',fromKey:'0,0',to:'0,-1',pressure,unavoidable:regulator,damage},
   regulator:regulator?{round:3,hero:'Aldric',to:'0,-1',item:'LT170',prevented:1}:null};
  await expect.poll(()=>read(peer)).toEqual(entered);
  await open(peer,server);await join(peer,room,'Lyra');
  await expect.poll(()=>read(peer)).toEqual(entered);
  await resolve(actor);
  const settled={...entered,hp:entered.hp-1,fire:1,discard:['native-forge-heat']};
  for(const page of [actor,peer])await expect.poll(()=>read(page)).toEqual(settled);
  await info.attach('forge-heat-and-magma-vent',{body:JSON.stringify({before,entered,after:await read(peer)}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const recycle of [false,true])gameTest(`EN052 hosted paid Echoing Causeway First Visit ${recycle?'recycles the eligible discard':'draws the eligible deck card'} after the Move`,async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]),wire=[];
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),room='CAUSEWAYFIRSTVISIT'+Date.now();
 const file=path.join(server.dir,room+'.json');
 actor.on('websocket',socket=>{
  for(const direction of ['framesent','framereceived'])socket.on(direction,({payload})=>{
   let packet;try{packet=JSON.parse(String(payload))}catch(_){return;}
   if(/^(HERO_COMMAND|EXPLORATION_COMMAND)/.test(packet.type))wire.push({direction,...packet});
  });
 });
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  const state=await actor.evaluate(recycle=>{
   init('Q028',['Aldric','Lyra']);lobbyClose();
   const tile=(id,visited)=>{
    const printed=LOCS.find(row=>row.id===id);
    if(!printed)throw Error('Expected Deep Road Location '+id);
    return {...structuredClone(printed),enemies:[],revealed:true,revealResolved:true,visited};
   };
   const stock=ascEncounterDeckRules33624.catalog(g);
   const fracture=stock.find(card=>card.id==='EN052'),magma=stock.find(card=>card.id==='EN056');
   if(!fracture||!magma)throw Error('Expected the printed Ironspine Encounter cards.');
   g.tiles={'0,0':tile('L102',true),'1,0':tile('L103',false),'1,-1':tile('L104',true),'1,1':tile('L105',true)};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0});
   const physical={...fracture,uid:'first-visit-fractured-causeway',fixedSeverity:7};
   Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,adventureStarted32723:true,
    encDeck:recycle?[{...magma,uid:'ineligible-magma-vent'}]:[physical],encDiscard:recycle?[physical]:[]});
   Object.assign(g.campaign,{activeEvent:'WE010',c3Instability:2,c3SurveyNetworkRestored:false});
   return serializableGameState();
  },recycle);
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  const opening=actor.locator('#firstVisitDialog1061[data-first-visit-feature1061="L102"]');
  if(await opening.isVisible()){
   await opening.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(opening).toBeHidden();
  }
  const read=page=>page.evaluate(()=>({position:ascEnemyWorld1074.key(g.hero),actions:g.actions,pending:pEnc?.card?.uid??null,
   visited:g.tiles['1,0'].visited,deck:g.encDeck.map(card=>card.uid),discard:g.encDiscard.map(card=>card.uid),
   fractures:Object.values(g.encounterHazards1070||{}).flatMap(row=>row.tokens)
    .filter(token=>token.kind==='fracture').map(token=>g.tiles[token.tileKey]?.id).sort()}));
  await expect.poll(()=>read(peer)).toMatchObject({position:'0,0',actions:3,visited:false,fractures:[]});
  await actor.locator('.tile[data-key="1,0"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText('Fractured Causeway');
  await expect(actor.locator('#severity')).toContainText('7 (Fixed');
  await expect.poll(()=>read(actor)).toMatchObject({position:'1,0',actions:2,visited:false,pending:'first-visit-fractured-causeway'});
  await expect.poll(()=>read(peer)).toMatchObject({position:'1,0',actions:2,visited:false,pending:null});
  const move=wire.findIndex(row=>row.type==='HERO_COMMAND'&&row.data.changes?.some(change=>change.hero==='Aldric'&&change.to?.x===1));
  const draw=wire.findIndex(row=>row.type==='EXPLORATION_COMMAND'&&row.data.op==='ENCOUNTER_DRAW'&&row.data.source==='First Visit');
  expect(move).toBeGreaterThanOrEqual(0);
  expect(draw).toBeGreaterThan(move);
  expect(wire[draw].data.origin).toMatchObject({hero:'Aldric',firstVisitTileKey:'1,0'});
  expect(wire.some(row=>row.type==='EXPLORATION_COMMAND_REJECTED'&&row.data.id===wire[draw].data.id)).toBe(false);
  await resolve(actor);
  const choice=encounterPicker(actor,'Fractured Causeway');
  await choice.getByRole('button',{name:'Deep Road Threshold',exact:true}).click();
  await choice.getByRole('button',{name:'Chasm Bridge',exact:true}).click();
  const expected={position:'1,0',actions:2,pending:null,visited:true,deck:recycle?['ineligible-magma-vent']:[],
   discard:['first-visit-fractured-causeway'],fractures:['L102','L105']};
  for(const page of [actor,peer])await expect.poll(()=>read(page)).toEqual(expected);
  await open(peer,server);await join(peer,room,'Lyra');
  await expect.poll(()=>read(peer)).toEqual(expected);
  await info.attach('causeway-first-visit-order',{contentType:'application/json',body:JSON.stringify({move,draw,wire,after:await read(peer)})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

const omenTravelRows=[
 {id:'EN060',name:'The Mountain Warns',quest:'Q030',event:'WE010',origin:'L104',site:'L107',
  remaining:['EN049','EN052'],earlier:'EN056',enemy:'E063',enemyHp:14},
 {id:'EN075',name:'The Bloom Speaks',quest:'Q043',event:'WE015',origin:'L147',site:'L148',
  remaining:['EN061','EN074'],earlier:'EN064',enemy:'E085',enemyHp:18},
];

function prepareOmenTravel({row,severity,hosted}){
 init(row.quest,['Aldric','Lyra']);lobbyClose();
 const location=(id,visited)=>{
  const authored=LOCS.find(entry=>entry.id===id);
  if(!authored)throw Error('Missing printed Travel Location '+id);
  return {...structuredClone(authored),visited,revealed:true,revealResolved:true,enemies:[]};
 };
 const from=location(row.origin,true),to=location(row.site,false);
 const x=row.enterWest?2:0;
 const [outward,inward]=row.enterWest?['W','E']:['E','W'];
 if(!from.edges[outward]||!to.edges[inward]||!to.enc)throw Error('The printed route must enter its Travel Location by an open connection.');
 Object.assign(from,{firstVisitUsed:true,firstVisitTriggered:true});
 g.tiles={[`${x},0`]:from,'1,0':to};
 for(const [key,id,details] of row.board||[])g.tiles[key]=Object.assign(location(id,true),details);
 if(row.board)for(const key of ['0,0','1,0']){
  const tile=g.tiles[key];
  tile.edges=Object.fromEntries(Object.entries(tile.edges).filter(([direction])=>
   key==='0,0'?direction==='E':['W','N','E'].includes(direction)));
 }
 const placed=new Set(Object.values(g.tiles).map(tile=>tile.id));
 g.pool=g.pool.filter(tile=>!placed.has(tile.id));
 g.hero={x,y:0};Object.assign(g.lyra,{x,y:0,hp:8,conditions:['Inspired','Guarded'],inspired:true});
 const held=[...g.heroHand,...g.heroDeck].find(card=>card.id==='H001-001');
 if(!held)throw Error('Expected Aldric’s physical Shield Bash.');
 g.heroHand=[{...held,uid:'paid-omen-shield'}];g.heroDeck=[];g.heroDiscard=[];
 const peerCard=row.peerDiscard&&[...g.lyraHand,...g.lyraDeck].find(card=>card.id==='H002-001');
 if(row.peerDiscard&&!peerCard)throw Error('Expected Lyra’s physical Quick Strike.');
 g.lyraHand=peerCard?[{...peerCard,uid:'heartbeat-lyra-quick'}]:[];g.lyraDeck=[];g.lyraDiscard=[];
 Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,hp:8,
  conditions:['Inspired','Guarded'],inspired:true,partyLore1058:0,activeEncounter320:null,adventureStarted32723:true});
 Object.assign(g.campaign,{activeEvent:row.event,c3Instability:row.instability??2,c4Blight:2});
 const catalog=ascEncounterDeckRules33624.catalog(g);
 const physical=(id,copy)=>{
  const card=catalog.find(entry=>entry.id===id);
  if(!card)throw Error('Missing printed Encounter '+id);
  return {...structuredClone(card),uid:copy||'omen-stock-'+id};
 };
 g.encDeck=[{...physical(row.id,'paid-omen-target'),fixedSeverity:severity},...row.remaining.map(id=>physical(id))];
 g.encDiscard=[physical(row.earlier,'omen-prior-discard')];
 if(!hosted)lobbySetMultiplayerControls('local','LOCAL-OMEN','Aldric');
 render();
 return serializableGameState();
}

function omenTravelView(game=g){
 const has=(unit,name)=>ascStatusRules33627.has(unit,name);
 const location=game.tiles['1,0'];
 return {position:ascEnemyWorld1074.key(game.hero),actions:game.actions,lore:game.partyLore1058||0,
  health:[game.hp,game.lyra.hp],inspired:[has(game,'Inspired'),has(game.lyra,'Inspired')],
  guarded:[has(game,'Guarded'),has(game.lyra,'Guarded')],
  hand:game.heroHand.map(card=>card.uid),discard:game.heroDiscard.map(card=>card.uid),
  deck:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),
  active:game.activeEncounter320?.id??null,
  foes:location.enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemyId322(enemy),hp:enemy.hp,
   identity:enemy.roomEnemyId3301,token:enemy.encounterToken})),
  rewardEnemies:Object.values(game.partyResourceSources1058?.battles||{}).flatMap(battle=>battle.remaining||[]),
 };
}

for(const row of omenTravelRows)for(const [severity,hosted] of [[2,false],[4,true],[6,false],[6,true],[7,true]]){
 gameTest(`${row.id} paid Travel at ${row.site}, Severity ${severity} in ${hosted?'two clients':'solo'}`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='PAIDOMEN'+Date.now()+Math.floor(Math.random()*100000),errors=[],sent=[];
  const pathToSave=path.join(server.dir,room+'.json');
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{const message=JSON.parse(String(payload));
    if(['HERO_COMMAND','EXPLORATION_COMMAND'].includes(message.type))sent.push(message);
   }catch(_){}
  }));
  const read=page=>page.evaluate(omenTravelView);
  const pending=async()=>{
   const encounter=hosted?JSON.parse(fs.readFileSync(pathToSave,'utf8')).state.explorationAuthority3305?.pendingByHero?.Aldric:
    await actor.evaluate(()=>pEnc);
   if(!encounter)return null;
   const origin=encounter.origin;
   return {id:encounter.card.id,uid:encounter.card.uid,severity:encounter.severity,source:encounter.source,
    tile:encounter.firstVisitTileKey??origin?.firstVisitTileKey??(origin&&`${origin.x},${origin.y}`)};
  };
  const select=label=>encounterPicker(actor,row.name).getByRole('button',{name:label,exact:true});
  const check=async expected=>{for(const page of pages)await expect.poll(()=>read(page)).toEqual(expected)};
  const saveView=()=>actor.evaluate(omenTravelView,JSON.parse(fs.readFileSync(pathToSave,'utf8')).state.game);
  const optionalArrival=async()=>{
   const choice=actor.locator('dialog#firstVisitDialog1061[open]');
   if(await choice.isVisible()){
    await choice.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
    await expect(choice).toBeHidden();
   }
  };
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const state=await actor.evaluate(prepareOmenTravel,{row,severity,hosted});
   if(hosted){
    fs.writeFileSync(pathToSave,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');
    await claim(actor);
   }
   await optionalArrival();
   const before=await read(actor),tails=row.remaining.map(id=>'omen-stock-'+id);
   expect(before).toEqual({position:'0,0',actions:3,lore:0,health:[8,8],inspired:[true,true],guarded:[true,true],
    hand:['paid-omen-shield'],discard:[],deck:['paid-omen-target',...tails],spent:['omen-prior-discard'],
    active:null,foes:[],rewardEnemies:[]});
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText(row.name);
   await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
   const held={...before,position:'1,0',actions:2,deck:tails};
   await check(held);
   const expectedPending={id:row.id,uid:'paid-omen-target',source:'First Visit',tile:'1,0',severity};
   await expect.poll(pending).toEqual(expectedPending);
   const actualPending=await pending();
   if(hosted){
    const move=sent.findIndex(message=>message.type==='HERO_COMMAND'&&message.data.changes?.some(
     change=>change.hero==='Aldric'&&change.to?.x===1));
    const draw=sent.findIndex(message=>message.type==='EXPLORATION_COMMAND'&&message.data.op==='ENCOUNTER_DRAW'&&
     message.data.source==='First Visit');
    expect(move).toBeGreaterThanOrEqual(0);
    expect(draw).toBeGreaterThan(move);
    expect(await saveView()).toEqual(held);
   }
   await resolve(actor);
   if(severity===4||severity===6){
    await expect(select('Shield Bash')).toBeVisible();
    if(peer)await expect(encounterPicker(peer,row.name)).toHaveCount(0);
    await select('Cancel').click();
    await expect(encounterPicker(actor,row.name)).toBeHidden();
    expect(await pending()).toEqual(expectedPending);
    await check(held);
    if(hosted){
     await open(actor,server);await join(actor,room,'Aldric');await claim(actor);
     await expect.poll(pending).toEqual(expectedPending);
     expect(await saveView()).toEqual(held);
    }else{
     await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
     expect(await pending()).toEqual(expectedPending);
    }
    await check(held);
    await resolve(actor);
    await select('Shield Bash').click();
   }
   await expect.poll(pending).toBeNull();
   await optionalArrival();
   const outcome=await read(actor);
   const expected={...held,spent:[...held.spent,'paid-omen-target']};
   if(severity===7){
    expect(outcome.foes).toEqual([{id:row.enemy,hp:row.enemyHp,identity:expect.any(String),token:expect.any(String)}]);
    expected.active=row.id;expected.foes=outcome.foes;expected.rewardEnemies=[outcome.foes[0].identity];
    expected[row.id==='EN060'?'inspired':'guarded']=[false,false];
   }else{
    expected.lore=1;
    if(severity>=4){expected.hand=[];expected.discard=['paid-omen-shield']}
    if(severity===6){
     if(row.id==='EN060')expected.health=[8,7];
     else expected.inspired=[true,false];
    }
   }
   await check(expected);
   if(hosted){
    expect(await saveView()).toEqual(expected);
    await open(peer,server);await join(peer,room,'Lyra');
    await check(expected);
   }
   expect(errors).toEqual([]);
   await info.attach('paid-omen-travel',{
    contentType:'application/json',body:JSON.stringify({row,severity,hosted,before,held,pending:actualPending,settled:await read(actor)}),
   });
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

const heartbeatTravelCases=[
 {label:'low Lore',severity:2,hosted:false,instability:5},
 {label:'private discards and damage',severity:4,hosted:true,instability:5,peerDiscard:true},
 {label:'revealed farther Forge',severity:6,hosted:false,instability:5,spawn:'2,1'},
 {label:'blocked path fallback',severity:6,hosted:true,instability:6,spawn:'1,0',blocked:true},
 {label:'critical origin and Inspired loss',severity:7,hosted:true,instability:8,spawn:'1,0'},
];
function heartbeatTravelView(game=g){
 const world=ascEnemyWorld1074,has=(unit,status)=>ascStatusRules33627.has(unit,status);
 return {position:world.key(game.hero),actions:game.actions,lore:game.partyLore1058||0,health:[game.hp,game.lyra.hp],
  inspired:[has(game,'Inspired'),has(game.lyra,'Inspired')],
  actorHand:game.heroHand.map(card=>card.uid),actorDiscard:game.heroDiscard.map(card=>card.uid),
  peerHand:game.lyraHand.map(card=>card.uid),peerDiscard:game.lyraDiscard.map(card=>card.uid),
  stock:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),active:game.activeEncounter320?.id??null,
  enemies:world.all(game,false).map(({key,en})=>({key,id:enemyId322(en),hp:en.hp,max:en.max,identity:en.roomEnemyId3301})),
  rewardEnemies:Object.values(game.partyResourceSources1058?.battles||{}).flatMap(battle=>battle.remaining||[]),
 };
}
for(const scenario of heartbeatTravelCases){
 const {label,severity,hosted,instability,spawn,blocked,peerDiscard}=scenario;
 gameTest(`EN050 paid Heartbeat at L095, ${label} in ${hosted?'two clients':'solo'}`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(ctx=>ctx.newPage())),[actor,peer]=pages;
  const room='PAIDHEARTBEAT'+Date.now()+Math.floor(Math.random()*100000),errors=[],sent=[];
  const file=path.join(server.dir,room+'.json');
  const row={id:'EN050',name:'Heartbeat in the Stone',quest:'Q027',event:'WE009',origin:'L097',site:'L095',
   remaining:['EN046','EN049'],earlier:'EN054',instability,peerDiscard,
   board:[
    ['1,-1','L098',{edges:{S:1},revealed:false,faceDown:true}],
    ['2,0','L099',{edges:{W:1,S:blocked?{blocked:true}:1}}],
    ['2,1','L100',{edges:{N:1}}],
   ],
  };
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{const msg=JSON.parse(String(payload));if(['HERO_COMMAND','EXPLORATION_COMMAND'].includes(msg.type))sent.push(msg)}catch{}
  }));
  const read=page=>page.evaluate(heartbeatTravelView),save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const check=async view=>{for(const page of pages)await expect.poll(()=>read(page)).toEqual(view)};
  const pending=async()=>{
   const row=hosted?save().explorationAuthority3305?.pendingByHero?.Aldric:await actor.evaluate(()=>pEnc);
   if(!row)return null;
   const tile=row.firstVisitTileKey??row.origin?.firstVisitTileKey??`${row.origin?.x},${row.origin?.y}`;
   return {id:row.card.id,uid:row.card.uid,source:row.source,tile,severity:row.severity};
  };
  const dismissArrival=async()=>{
   const feature=actor.locator('dialog#firstVisitDialog1061[open]');
   if(await feature.isVisible()){
    await feature.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
    await expect(feature).toBeHidden();
   }
  };
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const state=await actor.evaluate(prepareOmenTravel,{row,severity,hosted});
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   await dismissArrival();
   const before=await read(actor),stock=['omen-stock-EN046','omen-stock-EN049'];
   expect(before).toEqual({position:'0,0',actions:3,lore:0,health:[8,8],inspired:[true,true],
    actorHand:['paid-omen-shield'],actorDiscard:[],peerHand:peerDiscard?['heartbeat-lyra-quick']:[],peerDiscard:[],
    stock:['paid-omen-target',...stock],spent:['omen-prior-discard'],active:null,enemies:[],rewardEnemies:[]});
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText(row.name);
   await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
   const held={...before,position:'1,0',actions:2,stock};
   await check(held);
   const expectedPending={id:'EN050',uid:'paid-omen-target',source:'First Visit',tile:'1,0',severity};
   await expect.poll(pending).toEqual(expectedPending);
   if(hosted){
    const move=sent.findIndex(message=>message.type==='HERO_COMMAND'&&message.data.changes?.some(
     change=>change.hero==='Aldric'&&change.to?.x===1));
    const draw=sent.findIndex(message=>message.type==='EXPLORATION_COMMAND'&&message.data.op==='ENCOUNTER_DRAW'&&
     message.data.source==='First Visit');
    expect(move).toBeGreaterThanOrEqual(0);expect(draw).toBeGreaterThan(move);
   }
   await resolve(actor);
   if(peerDiscard){
    const picker=encounterPicker(actor,row.name),answer=peer.getByRole('button',{name:'Answer Heartbeat in the Stone',exact:true});
    await expect(picker.getByRole('button',{name:'Quick Strike',exact:true})).toHaveCount(0);
    await picker.getByRole('button',{name:'Cancel',exact:true}).click();
    await expect(picker).toBeHidden();
    expect(await pending()).toEqual(expectedPending);
    await check(held);
    await resolve(actor);await picker.getByRole('button',{name:'Shield Bash',exact:true}).click();
    await expect(answer).toBeVisible();
    await expect(actor.getByRole('button',{name:'Answer Heartbeat in the Stone',exact:true})).toHaveCount(0);
    await check(held);
    await open(peer,server);await join(peer,room,'Lyra');
    await expect(answer).toBeVisible();await answer.click();
    await encounterPicker(peer,row.name).getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
   }
   await expect.poll(pending).toBeNull();await dismissArrival();
   const actual=await read(actor),settled={...held,spent:[...held.spent,'paid-omen-target']};
   if(spawn){
    const health=17+Number(instability>=6);
    expect(actual.enemies).toEqual([{key:spawn,id:'E055',hp:health,max:health,identity:expect.any(String)}]);
    settled.enemies=actual.enemies;settled.rewardEnemies=[actual.enemies[0].identity];settled.active='EN050';
    if(severity===7)settled.inspired=[false,false];
   }else settled.lore=1;
   if(peerDiscard){settled.actorHand=[];settled.actorDiscard=['paid-omen-shield'];settled.health=[8,7];}
   await check(settled);
   if(hosted){
    expect(await actor.evaluate(heartbeatTravelView,save().game)).toEqual(settled);
    await open(peer,server);await join(peer,room,'Lyra');await check(settled);
   }else{
    await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
    await check(settled);
   }
   expect(errors).toEqual([]);
   await info.attach('en050-paid-heartbeat-travel',{contentType:'application/json',
    body:JSON.stringify({scenario,before,held,pending:expectedPending,settled:await read(actor)})});
  }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
 });
}

gameTest('L107 native paid Forge-Shrine entry protects both Heroes from Magma Vent and keeps the saved rite',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,wearer]=await Promise.all(contexts.map(context=>context.newPage())),room='NATIVEFORGERITE'+Date.now();
 try{
  await Promise.all([open(actor,server),open(wearer,server)]);
  const state=await actor.evaluate(()=>{
   init('Q029',['Aldric','Lyra']);lobbyClose();
   const tile=(id,visited)=>{
    const authored=LOCS.find(row=>row.id===id);
    if(!authored)throw Error('Missing '+id);
    return {...structuredClone(authored),enemies:[],revealed:true,revealResolved:true,visited};
   };
   g.tiles={'0,0':tile('L106',true),'1,0':tile('L107',false)};
   g.hero={x:0,y:0};Object.assign(g.lyra,{x:1,y:0,hp:8,conditions:[]});
   const epic=g.equipmentDecks.Epic,cloak=epic.indexOf('EQ108');
   if(cloak<0)throw Error('Missing physical Cloak of Vanishing');
   epic.splice(cloak,1);g.equipped.Lyra.Accessory=['EQ108'];
   (g.equippedInstances1061??={}).Lyra={'Accessory:0':{
    id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:'l107-native-cloak',
   }};
   g.inventory.Aldric=[];
   g.inventory.Lyra=[{id:'LT157',key:'loot:LT157',kind:'loot',qty:1}];
   const vent=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN056');
   if(!vent)throw Error('Missing Magma Vent');
   Object.assign(g,{activeHero:'Aldric',round:3,phase:'Hero Phase',actions:3,hp:1,conditions:[],
    lootDeck:['LT031','LT034'],encDeck:[{...vent,uid:'l107-native-magma',fixedSeverity:3}],encDiscard:[],adventureStarted32723:true});
   Object.assign(g.campaign,{activeEvent:'WE010',c3Instability:2});
   return serializableGameState();
  });
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(wearer,room,'Lyra');await claim(actor);
  const read=page=>page.evaluate(()=>({
   hp:g.hp,lyra:g.lyra.hp,actions:g.actions,location:ascEnemyWorld1074.key(g.hero),
   rite:g.enemyRules1074?.receipts?.ancestralForgeRite1061??null,heart:g.campaign.phoenixHeartSpent33612??false,
   hidden:ascStatusRules33627.has(g.lyra,'Hidden'),vanish:g.cloakVanish1061?.uses?.Lyra?.length||0,
   fire:g.inventory.Aldric?.find(row=>row.id==='LT034')?.qty||0,discard:g.encDiscard.map(row=>row.uid),
  }));
  const startingChoice=actor.locator('#firstVisitDialog1061[open]');
  if(await startingChoice.isVisible())await startingChoice.getByRole('button',{name:/Decline this feature|No eligible option — continue/}).click();
  await expect.poll(()=>read(wearer)).toEqual({hp:1,lyra:8,actions:3,location:'0,0',rite:null,
   heart:false,hidden:false,vanish:0,fire:0,discard:[]});
  await actor.locator('.tile[data-key="1,0"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText('Magma Vent');
  await expect(actor.locator('#severity')).toContainText('3 (Fixed');
  await expect(wearer.locator('.hazard-owner-choice1070').getByRole('button',{name:/Phoenix Heart|Vanish/})).toHaveCount(0);
  await resolve(actor);
  const settled={hp:1,lyra:8,actions:2,location:'1,0',rite:{round:3,byHero:{
   Aldric:{tileKey:'1,0',type:'heat',prevented:1},Lyra:{tileKey:'1,0',type:'heat',prevented:1},
  }},heart:false,hidden:false,vanish:0,fire:1,discard:['l107-native-magma']};
  for(const page of [actor,wearer])await expect.poll(()=>read(page)).toEqual(settled);
  await open(wearer,server);await join(wearer,room,'Lyra');
  await expect.poll(()=>read(wearer)).toEqual(settled);
  await info.attach('forge-shrine-rite',{body:JSON.stringify(settled),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EQ108 blocked Poisoned native turn in a live Encounter grants Hidden before recovery and survives rejoin',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,wearer]=await Promise.all(contexts.map(context=>context.newPage())),room='POISONVANISH'+Date.now();
 try{
  await Promise.all([open(actor,server),open(wearer,server)]);
  const state=await actor.evaluate(()=>{
   init('Q003',['Aldric','Lyra']);lobbyClose();
   const tile=id=>{
    const row=LOCS.find(tile=>tile.id===id);
    if(!row)throw Error('Missing '+id);
    return {...structuredClone(row),revealed:true,revealResolved:true,visited:true,enemies:[]};
   };
   g.tiles={'0,0':tile('L001'),'1,0':tile('L003')};
   g.hero={x:0,y:0};
   Object.assign(g.lyra,{x:0,y:0,hp:7,conditions:['Poisoned','Regenerating','Rooted']});
   const epic=g.equipmentDecks.Epic,cloak=epic.indexOf('EQ108');
   if(cloak<0)throw Error('Missing physical Cloak of Vanishing');
   epic.splice(cloak,1);g.equipped.Lyra.Accessory=['EQ108'];
   (g.equippedInstances1061??={}).Lyra={'Accessory:0':{
    id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:'native-poison-cloak',
   }};
   if(g.lyraDeck.length<2)throw Error('Missing the opening Hero cards');
   g.lyraDeck=g.lyraDeck.slice(0,2);g.lyraHand=[];g.lyraDiscard=[];
   const hunt=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN005');
   if(!hunt)throw Error('Missing Warg Hunt');
   delete g.activeEncounter320;
   Object.assign(g,{phase:'Hero Phase',round:3,activeHero:'Aldric',actions:3,adventureStarted32723:true,
    encDeck:[{...hunt,uid:'native-poison-hunt',fixedSeverity:3}],encDiscard:[]});
   return serializableGameState();
  });
  fs.writeFileSync(path.join(server.dir,room+'.json'),JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(wearer,room,'Lyra');await claim(actor);
  const read=page=>page.evaluate(()=>({
   hp:g.lyra.hp,actions:g.lyra.actions,pos:g.lyra.x+','+g.lyra.y,hidden:ascStatusRules33627.has(g.lyra,'Hidden'),
   hand:g.lyraHand.map(row=>row.uid),uses:g.cloakVanish1061?.uses?.Lyra?.length||0,
   token:g.activeEncounter320?.token??null,live:g.tiles['0,0'].enemies.some(row=>row.hp>0&&row.encounterToken===g.activeEncounter320?.token),
  }));
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await expect(actor.locator('#encName')).toHaveText('Warg Hunt');
  await resolve(actor);
  await expect.poll(async()=>await read(wearer)).toMatchObject({hp:7,pos:'0,0',hidden:false,hand:[],uses:0,live:true});
  const before=await read(wearer);
  await actor.evaluate(()=>ascRoomTurn33618.end());
  await expect.poll(()=>wearer.evaluate(()=>ascRoomTurn33618.state()?.turnHero===null)).toBe(true);
  await wearer.evaluate(()=>ascRoomTurn33618.claim());
  await expect.poll(()=>read(wearer)).toMatchObject({...before,hp:7,actions:3,hidden:true,uses:1,
   hand:state.game.lyraDeck.map(card=>card.uid)});
  const settled=await read(wearer);
  expect(settled.hand).toHaveLength(2);
  await expect(wearer.getByRole('dialog').filter({hasText:'Cloak of Vanishing'})).toHaveCount(0);
  await open(wearer,server);await join(wearer,room,'Lyra');
  await expect.poll(()=>read(wearer)).toEqual(settled);
  await info.attach('poisoned-vanish',{body:JSON.stringify({before,after:settled}),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function prepareDeepNestTravel(hosted){
 const deck=g.equipmentDecks.Legendary,index=deck.indexOf('EQ008');
 if(index<0)throw Error('Missing the stocked Dragonsteel Longsword.');
 deck.splice(index,1);
 addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
 g.equipped.Aldric.Weapon='EQ008';
 (g.equippedInstances1061??={}).Aldric??={};
 g.equippedInstances1061.Aldric.Weapon={id:'EQ008',instanceId:'deep-nest-native-dragonsteel'};
 g.encDeck[0].uid='deep-nest-native-copy';
 g.gold=37;g.campaign.c3Instability=hosted?6:5;
 g.lootDeck=['LT001','LT041','LT117','LT031','LT031'];
 if(hosted)addInventoryItem('Aldric','LT031','loot',10);
 render();
 return serializableGameState();
}

function deepNestTravelView(game=g){
 const battle=Object.values(game.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN047');
 const iron=hero=>(game.inventory[hero]||[]).filter(row=>row.kind==='loot'&&row.id==='LT031')
  .reduce((sum,row)=>sum+Number(row.qty),0);
 return {
  gold:game.gold,position:ascEnemyWorld1074.key(game.hero),actions:game.actions,
  encounter:game.activeEncounter320?.id??null,
  roster:game.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemyId322(enemy),hp:enemy.hp,
   max:enemy.max,identity:enemy.roomEnemyId3301})),
  held:battle?{uid:battle.card?.uid??null,stage:battle.stage,ids:battle.enemyIds,
   defeated:battle.defeatedIds,reward:battle.reward??null}:null,
  stock:game.lootDeck.map(card=>typeof card==='string'?card:card.id),iron:[iron('Aldric'),iron('Lyra')],
  deck:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),
 };
}

for(const [severity,hosted] of [[2,false],[1,true]]){
 gameTest(`EN047 ${hosted?'hosted':'solo'} paid Outer Mine entry and exact ${hosted?'material':'Gold'} reward`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='PAIDDEEPNEST'+Date.now()+Math.floor(Math.random()*100000),errors=[],sent=[];
  const file=path.join(server.dir,room+'.json'),uid='deep-nest-native-copy';
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{const msg=JSON.parse(String(payload));
    if(['HERO_COMMAND','EXPLORATION_COMMAND','COMBAT_COMMAND','MECHANICS_COMMAND'].includes(msg.type))sent.push(msg);
   }catch{}
  }));
  const read=page=>page.evaluate(deepNestTravelView),save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const check=async snapshot=>{for(const page of pages)await expect.poll(()=>read(page)).toEqual(snapshot)};
  const panel=page=>page.locator('#beastEncounterReward1061');
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const row={id:'EN047',quest:'Q027',event:'WE009',origin:'L097',site:'L095',remaining:['EN046'],earlier:'EN054'};
   await actor.evaluate(prepareOmenTravel,{row,severity,hosted});
   const state=await actor.evaluate(prepareDeepNestTravel,hosted);
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   const before={gold:37,position:'0,0',actions:3,encounter:null,roster:[],held:null,
    stock:['LT001','LT041','LT117','LT031','LT031'],iron:[hosted?10:0,0],
    deck:[uid,'omen-stock-EN046'],spent:['omen-prior-discard']};
   await check(before);
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText('Deep Nest');
   await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
   const p=hosted?save().explorationAuthority3305.pendingByHero.Aldric:await actor.evaluate(()=>pEnc);
   expect(p).toMatchObject({card:{id:'EN047',uid},source:'First Visit',severity});
   await check({...before,position:'1,0',actions:2,deck:['omen-stock-EN046']});
   await resolve(actor);
   await expect.poll(async()=>(await read(actor)).held?.stage).toBe('combat');
   const opened=await read(actor),hp=hosted?11:10;
   const {identity}=opened.roster[0];
   expect(identity).toBeTruthy();
   expect(opened).toEqual({...before,position:'1,0',actions:2,encounter:'EN047',deck:['omen-stock-EN046'],
    roster:[{id:'E051',hp,max:hp,identity}],held:{uid,stage:'combat',ids:[identity],defeated:[],reward:null}});
   await check(opened);
   await expect(panel(actor)).toBeHidden();
   await actor.locator('#attack').click();
   const target=actor.getByRole('dialog',{name:'Choose attack target',exact:true});
   if(await target.isVisible())await target.getByRole('button',{name:/^Shale Crawler\b/}).click();
   const strike=encounterPicker(actor,'Dragonsteel Longsword — Dragon Strike');
   await strike.getByRole('button',{name:'Use Dragon Strike',exact:true}).click();
   const ready={...opened,actions:1,encounter:null,roster:[],held:{...opened.held,stage:'ready',defeated:[identity]}};
   await check(ready);
   const nodule=actor.locator('dialog#firstVisitDialog1061[data-first-visit-feature1061="L095"][open]');
   await nodule.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(nodule).toBeHidden();
   await check(ready);
   const gold=panel(actor).getByRole('button',{name:'Gain 25 Gold',exact:true});
   const material=panel(actor).getByRole('button',{name:'Draw one source-matched Crafting Material',exact:true});
   await expect(gold).toBeEnabled();await expect(material).toBeEnabled();
   if(hosted){
    await expect(panel(peer)).toBeHidden();
    await material.click();
    const picker=encounterPicker(actor,'Deep Nest');
    await expect(picker.getByRole('button',{name:'Sir Aldric',exact:true})).toHaveCount(0);
    await picker.getByRole('button',{name:'Lyra Nightshade',exact:true}).click();
   }else await gold.click();
   const reward=hosted?{choice:'loot',gold:0,lootIds:['LT031'],recipient:'Lyra'}:{choice:'gold',gold:25,lootIds:[]};
   const settled={...ready,gold:before.gold+reward.gold,spent:[...before.spent,uid],
    stock:hosted?before.stock.slice(0,-1):before.stock,iron:[before.iron[0],Number(hosted)],
    held:{...ready.held,uid:null,stage:'resolved',reward}};
   await check(settled);
   await expect(panel(actor)).toBeHidden();
   if(hosted){
    expect(await actor.evaluate(deepNestTravelView,save().game)).toEqual(settled);
    expect(sent.some(msg=>msg.type==='COMBAT_COMMAND'&&msg.data.changes?.some(change=>change.enemyId===identity&&change.remove===true))).toBe(true);
    expect(sent.some(msg=>msg.type==='MECHANICS_COMMAND'&&msg.data.op==='CLAIM_BEAST_ENCOUNTER_1061'&&msg.data.recipient==='Lyra')).toBe(true);
    await open(peer,server);await join(peer,room,'Lyra');await check(settled);
   }else{
    await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
    await check(settled);
   }
   expect(errors).toEqual([]);
   await info.attach('en047-paid-deep-nest-travel',{contentType:'application/json',
    body:JSON.stringify({hosted,severity,before,opened,ready,settled})});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

function stalkersRoadView(game=g){
 const battle=Object.values(game.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN051');
 return {hero:ascEnemyWorld1074.key(game.hero),round:game.round,actions:game.actions,gold:game.gold,
  road:ascEncounterEffects1070.hazardsAt(game,'1,0').map(token=>token.kind),
  enemies:ascEnemyWorld1074.all(game,false).map(({key,en})=>({key,id:enemyId322(en),hp:en.hp,
   uid:en.roomEnemyId3301,fracture:!!en.enemyState1074?.fracturedStalkerAttack1070})),
  attacks:game.adventureLog.filter(line=>typeof line==='string'&&line.includes('ENEMY ATTACK — Deep Road Stalker')),
  stock:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),loot:game.lootDeck,
  lyraLoot:game.inventory.Lyra?.filter(item=>item.id==='LT001').map(item=>item.qty)||[],
  battle:battle?{stage:battle.stage,copy:battle.card?.uid??null,remaining:battle.enemyIds,
   defeated:battle.defeatedIds,reward:battle.reward??null}:null};
}
for(const [hosted,fracture] of [[false,true],[true,false],[true,true]])gameTest(
 `EN051 paid Stalkers on the Road ${fracture?(hosted?'hosted Fracture first Attack':'solo Fracture first Attack'):'hosted Loot after victory'}`,
 async({browser,server},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(ctx=>ctx.newPage())),[actor,peer]=pages;
 const room='PAIDSTALKERS'+Date.now()+Math.floor(Math.random()*100000),errors=[];
 const file=path.join(server.dir,room+'.json'),name='Stalkers on the Road';
 const row={id:'EN051',name,quest:'Q028',event:'WE010',origin:'L106',site:'L103',
  remaining:['EN050'],earlier:'EN054',instability:fracture?3:2};
 for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
 const read=page=>page.evaluate(stalkersRoadView);
 const dismissArrival=async()=>{
  const feature=actor.locator('dialog#firstVisitDialog1061[open]');
  if(await feature.isVisible())await feature.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
 };
 try{
  await Promise.all(pages.map(page=>open(page,server)));
  await actor.evaluate(prepareOmenTravel,{row,severity:2,hosted});
  const initial=await actor.evaluate(({hosted,fracture})=>{
   g.gold=37;g.lootDeck=['LT117','LT041','LT001','LT001'];
   g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];g.conditions=['Inspired'];
   g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];g.lyra.conditions=[];
   g.hp=g.maxHp=20;
   if(!fracture){
    g.inventory.Lyra=g.inventory.Lyra.filter(item=>item.id!=='LT001');
    const stock=Object.values(g.equipmentDecks).find(deck=>deck.includes('EQ008'));
    if(!stock)throw Error('Missing the physical Dragonsteel Longsword.');
    stock.splice(stock.indexOf('EQ008'),1);
    addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
    g.equipped.Aldric.Weapon='EQ008';
   }
   if(!hosted)g.partyHeroes=['Aldric'];
   ascEncounterEffects1070.setupDeepRoadFractures(g,{authoritative:true});
   ascEncounterEffects1070.revealDeepRoadFracture(g,'1,0');
   render();
   return serializableGameState();
  },{hosted,fracture});
  if(hosted){
   fs.writeFileSync(file,JSON.stringify({room,state:initial}));
   await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  }
  await dismissArrival();
  const before=await read(actor);
  expect(before).toMatchObject({hero:'0,0',actions:3,gold:37,enemies:[],
   road:fracture?['fracture']:[],stock:['paid-omen-target','omen-stock-EN050'],spent:['omen-prior-discard']});
  await actor.locator('.tile[data-key="1,0"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText(name);
  await expect(actor.locator('#severity')).toContainText('2 (Fixed');
  await expect.poll(()=>read(actor)).toMatchObject({hero:'1,0',actions:fracture?1:2,stock:['omen-stock-EN050']});
  await resolve(actor);
  const expected={hero:'1,0',gold:37,road:before.road,stock:['omen-stock-EN050'],spent:before.spent,
   enemies:[{key:'1,0',id:'E058',hp:10,uid:expect.any(String),fracture}],
   battle:{stage:'combat',copy:'paid-omen-target',remaining:[expect.any(String)],defeated:[],reward:null}};
  for(const page of pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const bound=await read(actor);
  expect(bound.battle.remaining).toEqual([bound.enemies[0].uid]);
  await expect(actor.locator('dialog#firstVisitDialog1061[open]')).toBeVisible();
  await dismissArrival();
  const reward=actor.locator('#beastEncounterReward1061');
  await expect(reward).toBeHidden();
  if(fracture){
   const after=[],disk=[];
   for(const round of [before.round,before.round+1]){
    if(hosted)await claim(actor);
    await expect(actor.locator('#pass32521')).toBeEnabled();
    await actor.locator('#pass32521').click();
    if(hosted){
     await peer.locator('#startTurn33618').click();
     await expect.poll(()=>peer.evaluate(()=>ascRoomTurn33618.state()?.turnHero)).toBe('Lyra');
     await peer.locator('#pass32521').click();
    }
    const decline=actor.locator('#declineReaction');
    await expect.poll(async()=>await decline.isVisible()||(await read(actor)).round===round+1).toBe(true);
    if(await decline.isVisible())await decline.click();
    await expect.poll(()=>read(actor)).toMatchObject({round:round+1,enemies:[{id:'E058',uid:bound.enemies[0].uid,fracture:false}]});
    const last=await read(actor);
    expect(last.attacks[0]).toMatch(new RegExp('Enemy Attack '+(round===before.round?6:5)+' ·'));
    after.push(last);
    if(hosted){
     const roundProof={round:last.round,enemies:last.enemies,attacks:last.attacks,battle:last.battle};
     await expect.poll(()=>read(peer)).toMatchObject(roundProof);
     const saved=await actor.evaluate(stalkersRoadView,JSON.parse(fs.readFileSync(file,'utf8')).state.game);
     expect(saved).toMatchObject(roundProof);
     disk.push(saved);
     if(round===before.round){
      await open(peer,server);await join(peer,room,'Lyra');
      await expect.poll(()=>read(peer)).toMatchObject(roundProof);
     }
    }
   }
   await info.attach('en051-actual-fracture-first-attack',{contentType:'application/json',body:JSON.stringify({before,bound,after,disk})});
  }else{
   const pay=async()=>{
    const old=await read(actor);
    await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
    const weapon=actor.getByRole('dialog',{name:/Dragonsteel Longsword/});
    await expect.poll(async()=>await weapon.isVisible()||(await read(actor)).actions===old.actions-1).toBe(true);
    if(await weapon.isVisible())await weapon.getByRole('button',{name:'Keep normal Attack',exact:true}).click();
    await expect.poll(async()=>{const latest=await read(actor);return (latest.enemies[0]?.hp||0)<old.enemies[0].hp}).toBe(true);
   };
   await pay();if((await read(actor)).enemies.length)await pay();
   await expect(reward).toContainText('Stalkers on the Road reward');
   await expect(peer.locator('#beastEncounterReward1061')).toBeHidden();
   const victory=await read(actor);
   expect(victory.battle).toMatchObject({stage:'ready',copy:'paid-omen-target',defeated:bound.battle.remaining});
   await reward.getByRole('button',{name:'Draw one source-matched Loot card',exact:true}).click();
   await encounterPicker(actor,name).getByRole('button',{name:/Lyra Nightshade/}).click();
   const finish={gold:37,loot:['LT117','LT041','LT001'],lyraLoot:[1],spent:[...before.spent,'paid-omen-target'],
    battle:{stage:'resolved',copy:null,reward:{choice:'loot',gold:0,lootIds:['LT001'],recipient:'Lyra'}}};
   for(const page of pages)await expect.poll(()=>read(page)).toMatchObject(finish);
   expect(await actor.evaluate(stalkersRoadView,JSON.parse(fs.readFileSync(file,'utf8')).state.game)).toMatchObject(finish);
   await open(peer,server);await join(peer,room,'Lyra');
   await expect.poll(()=>read(peer)).toMatchObject(finish);
   await info.attach('en051-paid-defeat-and-loot',{contentType:'application/json',body:JSON.stringify({before,bound,victory,after:await read(peer)})});
  }
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(ctx=>ctx.close()))}
});


function dormantSentinelTravelView(game=g){
 const battle=Object.values(game.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN055');
 return {position:ascEnemyWorld1074.key(game.hero),actions:game.actions,lore:game.partyLore1058||0,gold:game.gold,
  pressureUsed:game.campaign.c34Quest.flags.highGroupApplied===true,
  roster:game.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemyId322(enemy),hp:enemy.hp,
   max:enemy.max,identity:enemy.roomEnemyId3301})),
  battle:battle?{stage:battle.stage,held:battle.card?.uid??null,defeated:battle.defeatedIds,ids:battle.enemyIds,
   reward:battle.reward??null}:null,
  stock:game.lootDeck,deck:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),
 };
}

for(const [severity,hosted] of [[2,false],[4,true]]){
 gameTest(`EN055 ${hosted?'hosted':'solo'} paid Deep Road entry ${hosted?'and bound 25 Gold':'for inspection Lore'}`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='PAIDSENTINEL'+Date.now()+Math.floor(Math.random()*100000),errors=[],sent=[];
  const file=path.join(server.dir,room+'.json'),uid='dormant-sentinel-native';
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{const message=JSON.parse(String(payload));if(['COMBAT_COMMAND','MECHANICS_COMMAND'].includes(message.type))sent.push(message)}catch{}
  }));
  const view=page=>page.evaluate(dormantSentinelTravelView),save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const check=async state=>{for(const page of pages)await expect.poll(()=>view(page)).toEqual(state)};
  const panel=page=>page.locator('#beastEncounterReward1061');
  const dismiss=async()=>{
   const feature=actor.locator('dialog#firstVisitDialog1061[open]');
   if(await feature.isVisible()){
    await feature.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
    await expect(feature).toBeHidden();
   }
  };
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const row={id:'EN055',quest:'Q028',event:'WE010',origin:'L101',site:'L102',remaining:['EN054'],earlier:'EN046'};
   await actor.evaluate(prepareOmenTravel,{row,severity,hosted});
   const state=await actor.evaluate(uid=>{
    const deck=g.equipmentDecks.Legendary,index=deck.indexOf('EQ008');
    if(index<0)throw Error('Missing the stocked Dragonsteel Longsword.');
    deck.splice(index,1);
    addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
    g.equipped.Aldric.Weapon='EQ008';
    (g.equippedInstances1061??={}).Aldric??={};
    g.equippedInstances1061.Aldric.Weapon={id:'EQ008',instanceId:'dormant-sentinel-native-dragonsteel'};
    g.encDeck[0].uid=uid;
    g.gold=37;g.campaign.c3Instability=6;
    g.lootDeck=['LT001','LT031','LT039'];
    render();
    return serializableGameState();
   },uid);
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   await dismiss();
   const before={position:'0,0',actions:3,lore:0,gold:37,pressureUsed:false,roster:[],battle:null,
    stock:['LT001','LT031','LT039'],deck:[uid,'omen-stock-EN054'],spent:['omen-prior-discard']};
   await check(before);
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText('Dormant Sentinel');
   await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
   const pending=hosted?save().explorationAuthority3305.pendingByHero.Aldric:await actor.evaluate(()=>pEnc);
   expect(pending).toMatchObject({card:{id:'EN055',uid},source:'First Visit',severity});
   const entered={...before,position:'1,0',actions:2,deck:['omen-stock-EN054']};
   await check(entered);
   await resolve(actor);
   let opened,ready,settled;
   if(hosted){
    await expect.poll(async()=>(await view(actor)).battle?.stage).toBe('combat');
    opened=await view(actor);
    const {identity}=opened.roster[0];
    expect(identity).toBeTruthy();
    expect(opened).toEqual({...entered,pressureUsed:true,roster:[{id:'E055',hp:18,max:18,identity}],
     battle:{stage:'combat',held:uid,ids:[identity],defeated:[],reward:null}});
    await check(opened);await dismiss();
    await expect(panel(actor)).toBeHidden();
    const attack=async dragonStrike=>{
     await actor.locator('#attack').click();
     const target=encounterPicker(actor,'Choose attack target');
     if(await target.isVisible())await target.getByRole('button',{name:/^Runic Sentry\b/}).click();
     if(dragonStrike)await encounterPicker(actor,'Dragonsteel Longsword — Dragon Strike')
      .getByRole('button',{name:'Use Dragon Strike',exact:true}).click();
    };
    await attack(true);
    await expect.poll(async()=>(await view(peer)).actions).toBe(1);
    await expect.poll(async()=>(await view(peer)).roster[0]?.hp).toBeLessThan(18);
    await expect(panel(actor)).toBeHidden();
    expect((await view(actor)).gold).toBe(37);
    await attack(false);
    ready={...opened,actions:0,roster:[],battle:{...opened.battle,stage:'ready',defeated:[identity]}};
    await check(ready);await dismiss();
    await expect(panel(actor).getByRole('button',{name:'Take one Mechanical Part',exact:true})).toBeDisabled();
    await expect(panel(peer)).toBeHidden();
    await panel(actor).getByRole('button',{name:'Gain 25 Gold',exact:true}).click();
    settled={...ready,gold:62,battle:{...ready.battle,stage:'resolved',held:null,reward:{choice:'gold',gold:25,lootIds:[]}},
     spent:[...before.spent,uid]};
    await check(settled);
    expect(await actor.evaluate(dormantSentinelTravelView,save().game)).toEqual(settled);
    expect(sent.some(message=>message.type==='COMBAT_COMMAND'&&message.data.changes?.some(change=>change.enemyId===identity&&change.remove))).toBe(true);
    expect(sent.some(message=>message.type==='MECHANICS_COMMAND'&&message.data.op==='CLAIM_BEAST_ENCOUNTER_1061'&&message.data.choice==='gold')).toBe(true);
    await open(peer,server);await join(peer,room,'Lyra');await check(settled);
   }else{
    settled={...entered,lore:1,spent:[...before.spent,uid]};
    await check(settled);await dismiss();
    expect(await view(actor)).toEqual(settled);
    await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
    await check(settled);
   }
   await expect(panel(actor)).toBeHidden();
   expect(errors).toEqual([]);
   await info.attach('en055-paid-dormant-sentinel-travel',{contentType:'application/json',body:JSON.stringify({
    hosted,severity,before,entered,opened:opened??null,ready:ready??null,settled,
   })});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

function nativeRotfangView(game=g){
 const row=Object.values(game.beastEncounterRewards1061||{}).find(item=>item.cardId==='EN062');
 return {hero:ascEnemyWorld1074.key(game.hero),actions:game.actions,gold:game.gold,
  highGroup:!!game.campaign.c34Quest?.flags?.highGroupApplied,
  foes:ascEnemyWorld1074.all(game,false).map(({key,en})=>({key,id:enemyId322(en),hp:en.hp,max:en.max,uid:en.roomEnemyId3301})),
  stock:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),loot:game.lootDeck,
  lyra:game.inventory.Lyra?.filter(item=>item.id==='LT001').map(item=>item.qty)||[],
  outcome:row?{stage:row.stage,copy:row.card?.uid??null,enemyIds:row.enemyIds,defeatedIds:row.defeatedIds,reward:row.reward??null}:null};
}
for(const hosted of [false,true])gameTest(`EN062 paid Rotfang Pack ${hosted?'hosted physical Loot after paid victory':'solo high-Blight pack and reload'}`,async({browser,server},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
 const room='NATIVEROTFANG'+Date.now()+Math.floor(Math.random()*100000),errors=[];
 const file=path.join(server.dir,room+'.json'),name='Rotfang Pack',blight=hosted?8:7;
 const scenario={id:'EN062',name,quest:hosted?'Q038':'Q043',event:hosted?'WE013':'WE015',
  origin:hosted?'L132':'L147',site:hosted?'L133':'L148',remaining:['EN061'],earlier:'EN064'};
 const severity=hosted?2:4,read=page=>page.evaluate(nativeRotfangView);
 for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
 const dismiss=async()=>{
  const dialog=actor.locator('dialog#firstVisitDialog1061[open]');
  if(!await dialog.isVisible())return false;
  await dialog.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
  await expect(dialog).toBeHidden();return true;
 };
 try{
  await Promise.all(pages.map(page=>open(page,server)));
  await actor.evaluate(prepareOmenTravel,{row:scenario,severity,hosted});
  const state=await actor.evaluate(({blight,hosted})=>{
   g.campaign.c4Blight=blight;
   delete g.campaign.c34Quest.flags.highGroupApplied;
   Object.assign(g,{gold:37,lootDeck:['LT117','LT031','LT001','LT001'],heroHand:[],heroDiscard:[]});
   g.lyraHand=[];
   if(hosted){
    g.inventory.Lyra=g.inventory.Lyra.filter(item=>item.id!=='LT001');
    const stock=Object.values(g.equipmentDecks).find(deck=>deck.includes('EQ008'));
    if(!stock)throw Error('Missing the physical Dragonsteel Longsword.');
    stock.splice(stock.indexOf('EQ008'),1);
    addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
    g.equipped.Aldric.Weapon='EQ008';
   }
   render();return serializableGameState();
  },{blight,hosted});
  if(hosted){
   fs.writeFileSync(file,JSON.stringify({room,state}));
   await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  }
  await dismiss();
  const before=await read(actor);
  expect(before).toMatchObject({hero:'0,0',actions:3,gold:37,highGroup:false,foes:[],stock:['paid-omen-target','omen-stock-EN061'],spent:['omen-prior-discard']});
  await actor.locator('.tile[data-key="1,0"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText(name);
  await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
  await expect.poll(()=>read(actor)).toMatchObject({hero:'1,0',actions:2,highGroup:false,stock:['omen-stock-EN061']});
  await resolve(actor);
  const expected={hero:'1,0',gold:37,highGroup:true,stock:['omen-stock-EN061'],spent:before.spent,
   foes:Array.from({length:hosted?1:2},()=>({key:'1,0',id:'E070',hp:12,max:12,uid:expect.any(String)})),
   outcome:{stage:'combat',copy:'paid-omen-target',defeatedIds:[],reward:null}};
  for(const page of pages)await expect.poll(()=>read(page)).toMatchObject(expected);
  const combat=await read(actor);
  expect(combat.outcome.enemyIds).toEqual(combat.foes.map(enemy=>enemy.uid));
  if(!hosted){
   await dismiss();
   const saved=await actor.evaluate(()=>buildSaveFile('High-Blight Rotfang Pack'));
   await open(actor,server);
   await actor.evaluate(save=>{lobbySetMultiplayerControls('local','LOCAL-ROTFANG','Aldric');applyLoadedSave(save);lobbyClose()},saved);
   await expect.poll(()=>read(actor)).toEqual(combat);
   await info.attach('en062-paid-high-blight-reload',{contentType:'application/json',body:JSON.stringify({before,combat,saved:await read(actor)})});
  }else{
   const reward=actor.locator('#beastEncounterReward1061');await expect(reward).toBeHidden();
   const paidAttack=async()=>{
    const prior=await read(actor);
    await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
    const strike=actor.getByRole('dialog',{name:/Dragonsteel Longsword/});
    await expect.poll(async()=>await strike.isVisible()||(await read(actor)).actions===prior.actions-1).toBe(true);
    if(await strike.isVisible())await strike.getByRole('button',{name:'Keep normal Attack',exact:true}).click();
    await expect.poll(async()=>((await read(actor)).foes[0]?.hp||0)<prior.foes[0].hp).toBe(true);
   };
   await paidAttack();if((await read(actor)).foes.length)await paidAttack();
   await expect.poll(async()=>await dismiss()||await reward.isVisible()).toBe(true);
   await expect(reward).toContainText('Rotfang Pack reward');
   await expect(peer.locator('#beastEncounterReward1061')).toBeHidden();
   const victory=await read(actor);
   expect(victory.outcome).toMatchObject({stage:'ready',copy:'paid-omen-target',defeatedIds:combat.outcome.enemyIds});
   await reward.getByRole('button',{name:'Draw one source-matched Loot card',exact:true}).click();
   await encounterPicker(actor,name).getByRole('button',{name:/Lyra Nightshade/}).click();
   const complete={gold:37,highGroup:true,loot:['LT117','LT031','LT001'],lyra:[1],spent:[...before.spent,'paid-omen-target'],
    outcome:{stage:'resolved',copy:null,reward:{choice:'loot',gold:0,lootIds:['LT001'],recipient:'Lyra'}}};
   for(const page of pages)await expect.poll(()=>read(page)).toMatchObject(complete);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(await actor.evaluate(nativeRotfangView,saved)).toMatchObject(complete);
   await open(peer,server);await join(peer,room,'Lyra');await expect.poll(()=>read(peer)).toMatchObject(complete);
   await info.attach('en062-paid-victory-loot-rejoin',{contentType:'application/json',body:JSON.stringify({before,combat,victory,after:await read(peer)})});
  }
  expect(errors).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});


function constructWakeTravelView(game=g){
 const battle=Object.values(game.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN057');
 return {position:ascEnemyWorld1074.key(game.hero),actions:game.actions,health:game.hp,gold:game.gold,
  pressureUsed:game.campaign.c34Quest.flags.highGroupApplied===true,
  roster:game.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemyId322(enemy),hp:enemy.hp,
   max:enemy.max,identity:enemy.roomEnemyId3301})),
  battle:battle?{stage:battle.stage,held:battle.card?.uid??null,ids:battle.enemyIds,defeated:battle.defeatedIds,
   reward:battle.reward??null}:null,
  stock:game.lootDeck,deck:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),
 };
}

for(const [severity,hosted] of [[2,false],[7,true]]){
 gameTest(`EN057 ${hosted?'hosted':'solo'} paid Smelter Walk entry ${hosted?'boosts the first Golem group':'preserves the pre-wounded Golem'}`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='PAIDCONSTRUCTWAKE'+Date.now()+Math.floor(Math.random()*100000),errors=[];
  const file=path.join(server.dir,room+'.json'),uid='construct-wake-native';
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  const view=page=>page.evaluate(constructWakeTravelView),save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const check=async state=>{for(const page of pages)await expect.poll(()=>view(page)).toEqual(state)};
  const dismiss=async()=>{
   const feature=actor.locator('dialog#firstVisitDialog1061[open]');
   if(await feature.isVisible()){
    await feature.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
    await expect(feature).toBeHidden();
   }
  };
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const row={id:'EN057',quest:'Q031',event:'WE011',origin:'L110',site:'L111',remaining:['EN054'],earlier:'EN056'};
   await actor.evaluate(prepareOmenTravel,{row,severity,hosted});
   const state=await actor.evaluate(({uid,hosted})=>{
    if(!hosted){
     const deck=g.equipmentDecks.Legendary,index=deck.indexOf('EQ008');
     if(index<0)throw Error('Missing the stocked Dragonsteel Longsword.');
     deck.splice(index,1);
     addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
     g.equipped.Aldric.Weapon='EQ008';
     (g.equippedInstances1061??={}).Aldric??={};
     g.equippedInstances1061.Aldric.Weapon={id:'EQ008',instanceId:'construct-wake-native-dragonsteel'};
    }
    g.encDeck[0].uid=uid;
    g.gold=37;g.campaign.c3Instability=hosted?6:5;
    g.lootDeck=['LT031','LT168','LT039','LT039'];
    render();
    return serializableGameState();
   },{uid,hosted});
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   await dismiss();
   const before={position:'0,0',actions:3,health:8,gold:37,pressureUsed:false,roster:[],battle:null,
    stock:['LT031','LT168','LT039','LT039'],deck:[uid,'omen-stock-EN054'],spent:['omen-prior-discard']};
   await check(before);
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText('Construct Wake');
   await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
   const pending=hosted?save().explorationAuthority3305.pendingByHero.Aldric:await actor.evaluate(()=>pEnc);
   expect(pending).toMatchObject({card:{id:'EN057',uid},source:'First Visit',severity});
   const entered={...before,position:'1,0',actions:2,health:hosted?7:8,deck:['omen-stock-EN054']};
   await check(entered);await dismiss();
   await resolve(actor);
   await expect.poll(async()=>(await view(actor)).battle?.stage).toBe('combat');
   const opened=await view(actor),ids=opened.roster.map(unit=>unit.identity);
   const units=hosted?[['E062',21,21],['E062',21,21],['E063',14,14]]:[['E062',18,20]];
   expect(ids.every(Boolean)).toBe(true);expect(new Set(ids).size).toBe(units.length);
   expect(opened).toEqual({...entered,pressureUsed:hosted,
    roster:units.map(([id,hp,max],i)=>({id,hp,max,identity:ids[i]})),
    battle:{stage:'combat',held:uid,ids,defeated:[],reward:null}});
   await check(opened);await dismiss();
   const panel=actor.locator('#beastEncounterReward1061');
   await expect(panel).toBeHidden();
   let settled=opened;
   if(hosted){
    expect(await actor.evaluate(constructWakeTravelView,save().game)).toEqual(opened);
    await open(peer,server);await join(peer,room,'Lyra');await check(opened);
   }else{
    await actor.locator('#attack').click();
    const target=encounterPicker(actor,'Choose attack target');
    if(await target.isVisible())await target.getByRole('button',{name:/^Forge Golem\b/}).click();
    await encounterPicker(actor,'Dragonsteel Longsword — Dragon Strike').getByRole('button',{name:'Use Dragon Strike',exact:true}).click();
    settled={...opened,actions:1,roster:[{...opened.roster[0],hp:8}]};
    await check(settled);await expect(panel).toBeHidden();
    await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
    await check(settled);
   }
   expect(errors).toEqual([]);
   await info.attach('en057-paid-construct-wake-travel',{contentType:'application/json',body:JSON.stringify({
    hosted,severity,before,entered,opened,settled,
   })});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

const scoutPatrolTerrainRows=[
 {site:'L012',siteName:'Cave Entrance',encounter:'EN003',encounterName:'Scout Patrol',stock:['omen-stock-EN012']},
 {site:'L026',siteName:'Crystal Cavern',encounter:'EN012',encounterName:'Spider Webs',stock:['paid-omen-target']},
];

function scoutPatrolTerrainView(game=g){
 const tile=game.tiles['1,0'];
 return {quest:game.campaign.currentQuest,event:game.campaign.activeEvent,position:ascEnemyWorld1074.key(game.hero),
  actions:game.actions,gold:game.gold,tile:tile.id,terrain:tile.terrain,traits:tile.traits,
  stock:game.encDeck.map(card=>card.uid),discard:game.encDiscard.map(card=>card.uid)};
}

for(const sample of scoutPatrolTerrainRows)for(const hosted of [false,true]){
 gameTest(`EN003 ${hosted?'hosted':'solo'} paid Q009 First Visit at ${sample.siteName} draws ${sample.encounterName}`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='PAIDSCOUTTERRAIN'+Date.now()+Math.floor(Math.random()*100000);
  const file=path.join(server.dir,room+'.json'),errors=[],frames=[];
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{
    const packet=JSON.parse(String(payload));
    if(packet.type==='HERO_COMMAND'||packet.type==='EXPLORATION_COMMAND')frames.push(packet);
   }catch{}
  }));
  const view=page=>page.evaluate(scoutPatrolTerrainView),save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  async function pending(){
   const p=hosted?save().explorationAuthority3305.pendingByHero.Aldric:await actor.evaluate(()=>pEnc);
   return p?.card?{id:p.card.id,uid:p.card.uid,reward:p.card.reward,source:p.source,severityMode:p.severityMode,
    severity:p.severity,baseRoll:p.baseRoll}:null;
  }
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const row={id:'EN003',quest:'Q009',event:'WE003',origin:'L018',site:sample.site,remaining:['EN012'],earlier:'EN020'};
   const original=await actor.evaluate(prepareOmenTravel,{row,hosted});
   const route=await actor.evaluate(()=>{
    const from=g.tiles['0,0'],to=g.tiles['1,0'];
    return {from:from.id,to:to.id,east:from.edges.E,west:to.edges.W,
     legal:from.can.includes(to.terrain)&&to.can.includes(from.terrain)};
   });
   expect(route).toMatchObject({from:'L018',to:sample.site,east:1,west:1,legal:true});
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state:original}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   const before=await view(actor);
   expect(before).toMatchObject({quest:'Q009',event:'WE003',position:'0,0',actions:3,tile:sample.site,terrain:'Cave',
    stock:['paid-omen-target','omen-stock-EN012'],discard:['omen-prior-discard']});
   expect(before.traits.includes('Outdoor')).toBe(sample.site==='L012');
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   const arrival=actor.locator('dialog#firstVisitDialog1061[open]');
   if(await arrival.isVisible()){
    await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
    await expect(arrival).toBeHidden();
   }
   await expect(actor.locator('#encName')).toHaveText(sample.encounterName);
   const expected={...before,position:'1,0',actions:2,stock:sample.stock};
   for(const page of pages)await expect.poll(()=>view(page)).toEqual(expected);
   const draw=await pending();
   expect(draw).toMatchObject({id:sample.encounter,uid:sample.site==='L012'?'paid-omen-target':'omen-stock-EN012',source:'First Visit'});
   if(hosted)expect(draw).toMatchObject({severityMode:'rolled'});
   if(sample.site==='L012')expect(draw.reward).toContain('After defeating every Scout from this encounter');
   if(hosted){
    const move=frames.findIndex(message=>message.type==='HERO_COMMAND'&&message.data.changes?.some(
     change=>change.hero==='Aldric'&&change.to?.x===1&&change.to?.y===0));
    const openVisit=frames.findIndex(message=>message.type==='EXPLORATION_COMMAND'&&message.data.op==='ENCOUNTER_DRAW'&&message.data.source==='First Visit');
    expect(move).toBeGreaterThanOrEqual(0);expect(openVisit).toBeGreaterThan(move);
    expect(await actor.evaluate(scoutPatrolTerrainView,save().game)).toEqual(expected);
    await open(peer,server);await join(peer,room,'Lyra');
   }else{
    await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   }
   for(const page of pages)await expect.poll(()=>view(page)).toEqual(expected);
   const restored=await pending();
   expect(restored).toEqual(draw);
   expect(errors).toEqual([]);
   await info.attach('en003-paid-q009-outdoor-terrain',{contentType:'application/json',body:JSON.stringify({
    hosted,route,before,draw,after:await view(actor),restored,
   })});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

for(const {hosted,missed} of [{hosted:false,missed:true},{hosted:true,missed:true},{hosted:true,missed:false}]){
 gameTest(`EN015 ${hosted?'hosted':'solo'} paid Q007 Merchant Caravan entry ${missed?'applies the saved WE002 penalty':'keeps the cleared WE002 roll unmodified'}`,async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='PAIDTOLLSIEGE'+Date.now()+Math.floor(Math.random()*100000);
  const file=path.join(server.dir,room+'.json'),errors=[],frames=[];
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{
    const packet=JSON.parse(String(payload));
    if(packet.type==='HERO_COMMAND'||packet.type==='EXPLORATION_COMMAND')frames.push(packet);
   }catch{}
  }));
  const save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const view=page=>page.evaluate(scoutPatrolTerrainView);
  async function pending(){
   const p=hosted?save().explorationAuthority3305?.pendingByHero?.Aldric:await actor.evaluate(()=>pEnc);
   return p?.card?{id:p.card.id,uid:p.card.uid,source:p.source,mode:p.severityMode,severity:p.severity,
    baseRoll:p.baseRoll,modifier:p.worldModifier,text:p.text}:null;
  }
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const row={id:'EN015',quest:'Q007',event:'WE003',origin:'L001',site:'L047',remaining:['EN030'],earlier:'EN020'};
   await actor.evaluate(prepareOmenTravel,{row,hosted});
   const original=await actor.evaluate(missed=>{
    const from=g.tiles['0,0'],to=g.tiles['1,0'];
    if(!from.can.includes(to.terrain)||!to.can.includes(from.terrain))throw Error('Expected the legal Forest Path to Merchant Caravan route.');
    const quest=genericQuestState();
    quest.revealed.L047=true;quest.flags.convoy=true;
    Object.assign(quest.counters,{wagons:3,destroyed:0,sabotage:[0,0,0]});
    const scope='merchant-caravan-we003-toll';
    g.campaign.instanceId32537=scope;
    g.worldEventAuthority33627={commands:{},settlements:{[scope+'|WE002']:{event:'WE002',required:!missed}}};
    g.encDeck[0].uid='merchant-caravan-toll';g.gold=37;
    render();return serializableGameState();
   },missed);
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state:original}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   const before=await view(actor),modifier=Number(missed);
   const readSettlement=(game=g)=>({campaignId:game.campaign.instanceId32537,
    result:game.worldEventAuthority33627?.settlements?.[`${game.campaign.instanceId32537}|WE002`]??null,
    modifier:ascEncounterDeckRules33624.abandonedCampWorldRoll(game)});
   const checkpoint=await actor.evaluate(readSettlement);
   expect(checkpoint).toEqual({campaignId:'merchant-caravan-we003-toll',result:{event:'WE002',required:!missed},modifier});
   if(hosted)expect(await actor.evaluate(readSettlement,save().game)).toEqual(checkpoint);
   expect(before).toMatchObject({quest:'Q007',event:'WE003',position:'0,0',actions:3,gold:37,tile:'L047',terrain:'Road',
    stock:['merchant-caravan-toll','omen-stock-EN030'],discard:['omen-prior-discard']});
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText('Goblin Toll Collectors');
   const after={...before,position:'1,0',actions:2,stock:['omen-stock-EN030']};
   for(const page of pages)await expect.poll(()=>view(page)).toEqual(after);
   await expect.poll(async()=>(await pending())?.id).toBe('EN015');
   const draw=await pending();
   expect(await actor.evaluate(readSettlement)).toEqual(checkpoint);
   expect(draw).toMatchObject({uid:'merchant-caravan-toll',source:'First Visit',mode:'rolled',modifier});
   expect(draw.baseRoll).toBeGreaterThanOrEqual(1);expect(draw.baseRoll).toBeLessThanOrEqual(6);
   expect(draw.severity).toBe(draw.baseRoll+modifier);
   await expect(actor.locator('#severity')).toContainText(`${draw.severity} (d6 ${draw.baseRoll}${missed?' +1 World Event':''})`);
   await expect(actor.locator('#encEffect')).toHaveText(draw.text);
   if(hosted){
    const move=frames.findIndex(message=>message.type==='HERO_COMMAND'&&message.data.changes?.some(
     change=>change.hero==='Aldric'&&change.to?.x===1&&change.to?.y===0));
    const visit=frames.findIndex(message=>message.type==='EXPLORATION_COMMAND'&&message.data.op==='ENCOUNTER_DRAW'&&message.data.source==='First Visit');
    expect(move).toBeGreaterThanOrEqual(0);expect(visit).toBeGreaterThan(move);
    expect(await actor.evaluate(scoutPatrolTerrainView,save().game)).toEqual(after);
    await open(peer,server);await join(peer,room,'Lyra');
   }else{
    await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   }
   for(const page of pages)await expect.poll(()=>view(page)).toEqual(after);
   const restored=await pending();
   expect(restored).toEqual(draw);
   expect(errors).toEqual([]);
   await info.attach('en015-paid-q007-siege-roll',{contentType:'application/json',body:JSON.stringify({hosted,missed,checkpoint,before,after,draw,restored})});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
}

gameTest('EN023 solo paid Q007 Forest Path entry applies the saved WE002 penalty',
 async({page,server},info)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await open(page,server);
  const row={id:'EN023',quest:'Q007',event:'WE003',origin:'L003',site:'L001',
   enterWest:true,remaining:['EN030'],earlier:'EN020'};
  await page.evaluate(prepareOmenTravel,{row,hosted:false});
  const settlement=await page.evaluate(()=>{
   const from=g.tiles['2,0'],to=g.tiles['1,0'];
   if(!from.can.includes(to.terrain)||!to.can.includes(from.terrain))throw Error('Expected the legal Woodland Clearing to Forest Path route.');
   const scope='forest-path-we003-wolf-riders',result={event:'WE002',required:false};
   g.campaign.instanceId32537=scope;
   g.worldEventAuthority33627={commands:{},settlements:{[scope+'|WE002']:result}};
   g.encDeck[0].uid='forest-path-wolf-rider-sweep';
   render();
   return {scope,result,modifier:ascEncounterDeckRules33624.abandonedCampWorldRoll(g)};
  });
  expect(settlement).toEqual({scope:'forest-path-we003-wolf-riders',result:{event:'WE002',required:false},modifier:1});
  const view=()=>page.evaluate(scoutPatrolTerrainView);
  const readDraw=()=>page.evaluate(()=>({
   id:pEnc.card.id,uid:pEnc.card.uid,source:pEnc.source,mode:pEnc.severityMode,
   baseRoll:pEnc.baseRoll,worldModifier:pEnc.worldModifier,severity:pEnc.severity,text:pEnc.text,
  }));
  const before=await view();
  expect(before).toMatchObject({quest:'Q007',event:'WE003',position:'2,0',actions:3,tile:'L001',
   terrain:'Forest',stock:['forest-path-wolf-rider-sweep','omen-stock-EN030'],discard:['omen-prior-discard']});
  await page.locator('.tile[data-key="1,0"] .tname').click();
  await expect(page.locator('#encName')).toHaveText('Wolf Rider Sweep');
  const draw=await readDraw();
  expect(draw).toMatchObject({id:'EN023',uid:'forest-path-wolf-rider-sweep',
   source:'First Visit',mode:'rolled',worldModifier:1});
  expect(draw.baseRoll).toBeGreaterThanOrEqual(1);expect(draw.baseRoll).toBeLessThanOrEqual(6);
  expect(draw.severity).toBe(draw.baseRoll+1);
  await expect(page.locator('#severity')).toContainText(`${draw.severity} (d6 ${draw.baseRoll} +1 World Event)`);
  await expect(page.locator('#encEffect')).toHaveText(draw.text);
  const after={...before,position:'1,0',actions:2,stock:['omen-stock-EN030']};
  await expect.poll(view).toEqual(after);
  await page.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  const restored=await readDraw();
  expect(restored).toEqual(draw);
  expect(await view()).toEqual(after);
  expect(errors).toEqual([]);
  await info.attach('en023-paid-q007-forest-path-siege-roll',{contentType:'application/json',
   body:JSON.stringify({settlement,before,after,draw,restored})});
 });

function prepareMirageCityNative(hosted){
 init('Q062',['Aldric','Lyra']);lobbyClose();
 const [from,to]=['L213','L214'].map(id=>structuredClone(LOCS.find(tile=>tile.id===id)));
 if(!from?.edges.N||!to?.edges.S||!to.enc||!from.can.includes(to.terrain)||!to.can.includes(from.terrain))
  throw Error('Glass Desert must connect north to Whispering Dunes on the printed Q062 map.');
 Object.assign(from,{revealed:true,revealResolved:true,visited:true,firstVisitUsed:true,firstVisitTriggered:true,enemies:[]});
 Object.assign(to,{revealed:true,revealResolved:true,visited:false,enemies:[]});
 g.tiles={'0,0':from,'0,-1':to};
 g.pool=g.pool.filter(tile=>![from.id,to.id].includes(tile.id));
 g.hero={x:0,y:0};
 Object.assign(g.lyra,{x:0,y:0,actions:3});
 Object.assign(g,{actions:3,round:3,phase:'Hero Phase',activeHero:'Aldric',activeEncounter320:null,
  partyLore1058:0,adventureStarted32723:true});
 Object.assign(g.campaign,{instanceId32537:'q062-mirage-paid-native',activeEvent:'WE021',c6Sunfall:2});
 const catalog=ascEncounterDeckRules33624.catalog(g);
 const physical=(id,uid)=>({...structuredClone(catalog.find(card=>card.id===id)),uid});
 g.encDeck=[{...physical('EN101','native-mirage-city-original'),fixedSeverity:7},physical('EN102','native-dawn-ray-stock')];
 g.encDiscard=[physical('EN091','native-heat-mirage-prior')];
 // A reachable carried-over weapon. This checkpoint exercises its ordinary Attack.
 const stock=g.equipmentDecks.Legendary,index=stock.indexOf('EQ008');
 if(index<0)throw Error('Expected the one stocked Dragonsteel Longsword.');
 stock.splice(index,1);
 addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
 g.equipped.Aldric.Weapon='EQ008';
 (g.equippedInstances1061??={}).Aldric??={};
 g.equippedInstances1061.Aldric.Weapon={id:'EQ008',instanceId:'mirage-native-dragonsteel'};
 if(!hosted)lobbySetMultiplayerControls('local','LOCAL-MIRAGE-CITY','Aldric');
 render();
 return serializableGameState();
}

function mirageCityNativeView(game=g){
 const battle=Object.values(game.partyResourceSources1058?.battles||{}).find(row=>row.cardId==='EN101');
 const foes=(game.tiles['0,-1']?.enemies||[]).filter(enemy=>enemy.hp>0).map(enemy=>({
  id:ascEnemyWorld1074.enemyId(enemy),uid:enemy.roomEnemyId3301,hp:enemy.hp,max:enemy.max,
 }));
 return {quest:game.campaign.currentQuest,position:ascEnemyWorld1074.key(game.hero),actions:game.actions,
  lore:ascPartyResources1058.balances(game).lore,weapon:game.equipped.Aldric.Weapon,
  stock:game.encDeck.map(card=>card.uid),discard:game.encDiscard.map(card=>card.uid),foes,
  battle:battle?{cardUid:battle.card?.uid??null,opponents:battle.remaining}:null};
}

for(const hosted of [false,true])gameTest(
 `EN101 ${hosted?'hosted':'solo'} pays Q062 Whispering Dunes First Visit and holds Mirage City until ordinary victory`,
 async({browser,server},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
 const room='PAIDMIRAGECITY'+Date.now()+Math.floor(Math.random()*100000),file=path.join(server.dir,room+'.json');
 const sent=[],errors=[];
 const exactCopy='native-mirage-city-original',priorDiscard=['native-heat-mirage-prior'];
 const save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const view=page=>page.evaluate(mirageCityNativeView);
 const authority=()=>hosted?actor.evaluate(mirageCityNativeView,save().game):view(actor);
 const dismissArrival=async()=>{
  const arrival=actor.locator('dialog#firstVisitDialog1061[data-first-visit-feature1061="L214"][open]');
  if(await arrival.isVisible())await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
 };
 for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
 actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
  try{
   const packet=JSON.parse(String(payload));
   if(['HERO_COMMAND','EXPLORATION_COMMAND','COMBAT_COMMAND'].includes(packet.type))sent.push(packet);
  }catch{}
 }));
 try{
  await Promise.all(pages.map(page=>open(page,server)));
  const prepared=await actor.evaluate(prepareMirageCityNative,hosted);
  if(hosted){
   fs.writeFileSync(file,JSON.stringify({room,state:prepared}));
   await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  }
  const before={quest:'Q062',position:'0,0',actions:3,lore:0,weapon:'EQ008',
   stock:[exactCopy,'native-dawn-ray-stock'],discard:priorDiscard,foes:[],battle:null};
  await expect.poll(authority).toEqual(before);
  await actor.locator('.tile[data-key="0,-1"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText('Mirage City');
  await expect(actor.locator('#severity')).toContainText('7 (Fixed');
  const firstVisit=hosted?save().explorationAuthority3305.pendingByHero.Aldric:await actor.evaluate(()=>pEnc);
  expect(firstVisit).toMatchObject({card:{id:'EN101',uid:exactCopy},source:'First Visit',severity:7,severityMode:'fixed'});
  const entered={...before,position:'0,-1',actions:2,stock:['native-dawn-ray-stock']};
  await expect.poll(authority).toEqual(entered);
  await resolve(actor);
  await expect.poll(async()=>(await authority()).battle?.cardUid).toBe(exactCopy);
  const held=await authority(),uid=held.foes[0]?.uid;
  expect(uid).toBeTruthy();
  expect(held).toEqual({...entered,foes:[{id:'E110',uid,hp:13,max:13}],
   battle:{cardUid:exactCopy,opponents:[uid]}});
  await dismissArrival();

  async function ordinaryAttack(prior){
   const target=encounterPicker(actor,'Choose attack target');
   const strike=actor.getByRole('dialog',{name:/Dragonsteel Longsword.*Dragon Strike/});
   const damaged=async()=>((await authority()).foes[0]?.hp??0)<prior.foes[0].hp;
   await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
   await expect.poll(async()=>await target.isVisible()||await strike.isVisible()||await damaged()).toBe(true);
   if(await target.isVisible())await target.getByRole('button',{name:/^Mirage Stalker\b/}).click();
   await expect.poll(async()=>await strike.isVisible()||await damaged()).toBe(true);
   if(await strike.isVisible())await strike.getByRole('button',{name:'Keep normal Attack',exact:true}).click();
   await expect.poll(damaged).toBe(true);
   return authority();
  }
  const injury=await ordinaryAttack(held);
  expect(injury).toMatchObject({...entered,actions:1,battle:held.battle,foes:[{id:'E110',uid,max:13}]});
  expect(injury.foes[0].hp).toBeGreaterThan(0);
  expect(injury.foes[0].hp).toBeLessThan(13);
  await ordinaryAttack(injury);
  await dismissArrival();
  const settled={...entered,actions:0,lore:1,discard:[...priorDiscard,exactCopy],foes:[],battle:null};
  await expect.poll(authority).toEqual(settled);
  if(hosted){
   const move=sent.findIndex(packet=>packet.type==='HERO_COMMAND'&&packet.data.changes?.some(change=>
    change.hero==='Aldric'&&change.to?.x===0&&change.to?.y===-1));
   const draw=sent.findIndex(packet=>packet.type==='EXPLORATION_COMMAND'&&packet.data.op==='ENCOUNTER_DRAW'&&packet.data.source==='First Visit');
   expect(move).toBeGreaterThanOrEqual(0);expect(draw).toBeGreaterThan(move);
   const attacks=sent.filter(packet=>packet.type==='COMBAT_COMMAND'&&packet.data.changes?.some(change=>change.enemyId===uid));
   expect(attacks).toHaveLength(2);
   expect(attacks[1].data.changes).toContainEqual(expect.objectContaining({enemyId:uid,remove:true}));
   await expect.poll(()=>view(peer)).toMatchObject({lore:1,discard:settled.discard,foes:[]});
   await open(actor,server);await join(actor,room,'Aldric');
  }else{
   const checkpoint=await actor.evaluate(()=>buildSaveFile('Q062 after paid Mirage City'));
   expect(await actor.evaluate(mirageCityNativeView,checkpoint.state.game)).toEqual(settled);
   await open(actor,server);
   await actor.evaluate(checkpoint=>{
    lobbySetMultiplayerControls('local','LOCAL-MIRAGE-CITY','Aldric');
    applyLoadedSave(checkpoint);lobbyClose();
   },checkpoint);
  }
  await expect.poll(()=>view(actor)).toEqual(settled);
  expect(errors).toEqual([]);
  await info.attach('en101-q062-paid-mirage-city-victory',{contentType:'application/json',
   body:JSON.stringify({hosted,before,entered,firstVisit,held,injury,settled,restored:await view(actor)})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const hosted of [false,true])gameTest(
 `EN101 ${hosted?'hosted':'solo'} paid Q062 Mirage City draws two and names the exact discard with zero Lore`,
 async({browser,server},info)=>{
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room='MIRAGEMIDDLE'+Date.now(),file=path.join(server.dir,room+'.json');
 const exactCopy='native-mirage-city-original',severity=hosted?4:3,errors=[];
 const save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const view=(game=g)=>({
  position:[game.hero.x,game.hero.y],actions:game.actions,lore:ascPartyResources1058.balances(game).lore,
  hand:game.heroHand.map(({name,uid})=>({name,uid})),deck:game.heroDeck.map(({name,uid})=>({name,uid})),
  discard:game.heroDiscard.map(({name,uid})=>({name,uid})),lyra:game.lyraHand.map(card=>card.uid),
  stock:game.encDeck.map(card=>card.uid),used:game.encDiscard.map(card=>card.uid),
 });
 const authority=()=>hosted?actor.evaluate(view,save().game):actor.evaluate(view);
 for(const page of [actor,peer].filter(Boolean))page.on('pageerror',error=>errors.push(error.message));
 try{
  await Promise.all([actor,peer].filter(Boolean).map(page=>open(page,server)));
  await actor.evaluate(prepareMirageCityNative,hosted);
  const prepared=await actor.evaluate(({severity,hosted})=>{
   const cards=[...g.heroHand,...g.heroDeck,...g.heroDiscard];
   const [shield,strike,slash,pommel,rally]=['H001-001','H001-002','H001-003','H001-004','H001-005']
    .map(id=>cards.find(card=>card.id===id));
   if(![shield,strike,slash,pommel,rally].every(card=>card?.uid))throw Error('Expected the exact authored Hero cards.');
   const turnStart=hosted?[pommel,rally]:[],stack=[...turnStart,strike,slash];
   const positioned=new Set([shield,...stack].map(card=>card.uid));
   Object.assign(g,{heroHand:[shield],heroDeck:[...stack,...cards.filter(card=>!positioned.has(card.uid))],
    heroDiscard:[],partyLore1058:2});
   g.encDeck[0].fixedSeverity=severity;
   render();
   return serializableGameState();
  },{severity,hosted});
  if(hosted){
   fs.writeFileSync(file,JSON.stringify({room,state:prepared}));
   await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  }
  const before=await authority(),[first,second]=before.deck;
  expect(before).toMatchObject({position:[0,0],actions:3,lore:2,stock:[exactCopy,'native-dawn-ray-stock']});
  expect([first.name,second.name]).toEqual(['Longsword Strike','Defensive Slash']);
  await actor.locator('.tile[data-key="0,-1"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText('Mirage City');
  await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
  await expect(actor.locator('#encEffect')).toContainText('Draw 2 cards and discard 1. Gain no Lore.');
  const paid={...before,position:[0,-1],actions:2,stock:before.stock.slice(1)};
  await expect.poll(authority).toEqual(paid);
  const picker=encounterPicker(actor,'Mirage City');
  await resolve(actor);
  await expect(picker.getByRole('button',{name:first.name,exact:true})).toBeVisible();
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(picker).toHaveCount(0);
  await expect.poll(authority).toEqual(paid);
  if(hosted)await expect(peer.getByRole('dialog',{name:'Mirage City',exact:true})).toHaveCount(0);
  await resolve(actor);
  await picker.getByRole('button',{name:second.name,exact:true}).click();
  const settled={...paid,hand:[...paid.hand,first],deck:paid.deck.slice(2),discard:[second],used:[...paid.used,exactCopy]};
  await expect.poll(authority).toEqual(settled);
  if(hosted){
   await expect.poll(()=>peer.evaluate(view)).toEqual(settled);
   await open(actor,server);await join(actor,room,'Aldric');
  }else{
   const checkpoint=await actor.evaluate(()=>buildSaveFile('Q062 Mirage City after named discard'));
   await open(actor,server);
   await actor.evaluate(checkpoint=>{
    lobbySetMultiplayerControls('local','LOCAL-MIRAGE-CITY','Aldric');
    applyLoadedSave(checkpoint);lobbyClose();
   },checkpoint);
  }
  await expect.poll(()=>actor.evaluate(view)).toEqual(settled);
  expect(errors).toEqual([]);
  await info.attach('en101-q062-mirage-middle-discard',{contentType:'application/json',
   body:JSON.stringify({hosted,severity,before,paid,settled,restored:await actor.evaluate(view)})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

gameTest('EN101 hosted paid Q062 Mirage City gives Lyra her private discard after rejoin',async({browser,server},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const room='MIRAGEOWNERCOST'+Date.now(),file=path.join(server.dir,room+'.json');
 const traffic=[],errors=[],id='native-mirage-owner-cost';
 for(const [role,page] of [['Aldric',actor],['Lyra',peer]]){
  page.on('pageerror',error=>errors.push(error.message));
  page.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{
    const packet=JSON.parse(String(payload));
    if(packet.type==='HERO_COMMAND'||packet.type==='EXPLORATION_COMMAND')traffic.push({role,...packet});
   }catch{}
  }));
 }
 const save=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const view=(game=g)=>({position:[game.hero.x,game.hero.y],actions:game.actions,
  hands:[game.heroHand,game.lyraHand].map(hand=>hand.map(({id,uid})=>({id,uid}))),
  discarded:[game.heroDiscard,game.lyraDiscard].map(hand=>hand.map(({id,uid})=>({id,uid}))),
  encounter:game.encDiscard.map(card=>card.uid),stock:game.encDeck.map(card=>card.uid),
  lore:ascPartyResources1058.balances(game).lore,health:[game.hp,game.lyra.hp]});
 const disk=()=>actor.evaluate(view,save().game);
 const privateKey='crownWhispersPrivate1061';
 const offer=page=>page.evaluate(()=>ascHazardEncounterPending1070().find(row=>row.card.id==='EN101')?.crownWhispers1061);
 const answer=page=>page.getByRole('button',{name:'Answer Mirage City',exact:true});
 try{
  await Promise.all([open(actor,server),open(peer,server)]);
  const state=await actor.evaluate(id=>{
   init('Q062',['Aldric','Lyra']);lobbyClose();
   const [from,to]=['L213','L214'].map(id=>structuredClone(LOCS.find(tile=>tile.id===id)));
   const card=ascEncounterDeckRules33624.catalog(g).find(row=>row.id==='EN101');
   const shield=[...g.heroHand,...g.heroDeck].find(row=>row.id==='H001-001');
   const strike=[...g.lyraHand,...g.lyraDeck].find(row=>row.id==='H002-001');
   if(!from?.edges.N||!to?.edges.S||!from.can.includes(to.terrain)||!to.can.includes(from.terrain)||
      !to.enc||!card||!shield?.uid||!strike?.uid)throw Error('Expected Q062’s printed route and physical cards.');
   Object.assign(g,{hero:{x:0,y:0},actions:3,phase:'Hero Phase',round:3,activeHero:'Aldric',activeEncounter320:null,
    heroHand:[shield],lyraHand:[strike],heroDiscard:[],lyraDiscard:[],partyLore1058:0,partyQuestItems:[],
    encDeck:[{...card,uid:id,fixedSeverity:5}],encDiscard:[],adventureStarted32723:true,
    tiles:{'0,0':{...from,revealed:true,revealResolved:true,visited:true,firstVisitUsed:true,firstVisitTriggered:true,enemies:[]},
     '0,-1':{...to,revealed:true,revealResolved:true,visited:false,enemies:[]}}});
   g.heroDeck=g.heroDeck.filter(row=>row.uid!==shield.uid);
   g.lyraDeck=g.lyraDeck.filter(row=>row.uid!==strike.uid);
   g.pool=g.pool.filter(tile=>![from.id,to.id].includes(tile.id));
   Object.assign(g.lyra,{x:0,y:0,actions:3});
   Object.assign(g.campaign,{instanceId32537:'q062-mirage-owner-cost-native',activeEvent:'WE021',c6Sunfall:2});
   render();
   return serializableGameState();
  },id);
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
  await expect.poll(disk).toMatchObject({position:[0,0],actions:3,encounter:[],stock:[id],lore:0});
  const before=await disk(),[aldricHand,lyraHand]=before.hands;
  const shield=aldricHand.find(card=>card.id==='H001-001'),strike=lyraHand.find(card=>card.id==='H002-001');
  expect(shield?.uid).toBeTruthy();expect(strike?.uid).toBeTruthy();
  await actor.locator('.tile[data-key="0,-1"] .tname').click();
  await expect(actor.locator('#encName')).toHaveText('Mirage City');
  await expect(actor.locator('#severity')).toContainText('5 (Fixed');
  const held=save().explorationAuthority3305.pendingByHero.Aldric;
  expect(held).toMatchObject({card:{id:'EN101',uid:id},source:'First Visit',severity:5,severityMode:'fixed'});
  const paid={...before,position:[0,-1],actions:2,stock:[]};
  await expect.poll(disk).toEqual(paid);
  await resolve(actor);
  const actorPicker=encounterPicker(actor,'Mirage City');
  await expect(actorPicker.getByRole('button',{name:'Quick Strike',exact:true})).toHaveCount(0);
  await actorPicker.getByRole('button',{name:'Shield Bash',exact:true}).click();
  await expect(answer(peer)).toBeVisible();
  await expect(answer(actor)).toHaveCount(0);
  const ownerView=await offer(actor);
  expect(ownerView.recipients).toEqual([{hero:'Lyra',done:false}]);
  expect(await disk()).toEqual(paid);
  await open(peer,server);await join(peer,room,'Lyra');
  await expect(answer(peer)).toBeVisible();
  const recipientOffer=(await offer(peer)).recipients[0][privateKey];
  expect(recipientOffer.options).toEqual([{value:'0:'+strike.uid,label:'Quick Strike'},
   {value:'alternative',label:'Suffer 1 damage'}]);
  await answer(peer).click();
  await encounterPicker(peer,'Mirage City').getByRole('button',{name:'Quick Strike',exact:true}).click();
  const expected={...paid,hands:[aldricHand.filter(card=>card.uid!==shield.uid),lyraHand.filter(card=>card.uid!==strike.uid)],
   discarded:[[...paid.discarded[0],shield],[...paid.discarded[1],strike]],encounter:[id],lore:1};
  await expect.poll(disk).toEqual(expected);
  await expect.poll(()=>peer.evaluate(view)).toEqual(expected);
  await expect(answer(peer)).toHaveCount(0);
  const resolveFrames=traffic.filter(packet=>packet.data?.op==='ENCOUNTER_RESOLVE');
  expect(resolveFrames).toHaveLength(2);
  expect(resolveFrames[0]).toMatchObject({role:'Aldric',data:{
   encounterSerial33621:held.encounterSerial33621,encounterChoices1070:{'memory-Aldric':'0:'+shield.uid}}});
  expect(resolveFrames[0].data.encounterChoices1070).toEqual({'memory-Aldric':'0:'+shield.uid});
  expect(resolveFrames[1]).toMatchObject({role:'Lyra',data:{encounterSerial33621:held.encounterSerial33621,
   crownWhispersReply1061:{actor:'Aldric',token:recipientOffer.token,discard:'0:'+strike.uid}}});
  await open(actor,server);await join(actor,room,'Aldric');
  await expect.poll(()=>actor.evaluate(view)).toEqual(expected);
  expect(errors).toEqual([]);
  await info.attach('en101-q062-mirage-private-discards',{contentType:'application/json',
   body:JSON.stringify({before,paid,cardUid:held.card.uid,ownerView,settled:await disk(),rejoined:await actor.evaluate(view)})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

function prepareSickenedGroveExplore(hosted){
 init('Q037',['Aldric','Lyra']);lobbyClose();
 const authored=id=>{
  const tile=LOCS.find(row=>row.id===id);
  if(!tile)throw Error(`Missing printed Q037 Location ${id}.`);
  return {...structuredClone(tile),enemies:[]};
 };
 const road=authored('L133'),grove=authored('L134');
 if(!road.edges.N||!grove.edges.S)throw Error('The printed Moss Road and Sickened Grove edges must connect.');
 Object.assign(road,{revealed:true,visited:true,revealResolved:true,firstVisitUsed:true,firstVisitTriggered:true});
 Object.assign(g,{tiles:{'0,0':road},pool:[grove],hero:{x:0,y:0},activeHero:'Aldric',
  actions:3,round:3,phase:'Hero Phase',adventureStarted32723:true});
 Object.assign(g.lyra,{x:0,y:0});
 g.campaign.c4Blight=6;
 const flags=g.campaign.c34Quest.flags;
 if(flags.revealed)delete flags.revealed.L134;
 delete flags.highGroupApplied;
 if(!hosted)lobbySetMultiplayerControls('local','Q037-SICKENED-GROVE','Aldric');
 render();
 const state=serializableGameState();state.adventureStarted32723=true;
 return state;
}

function sickenedGroveExploreView(game=g){
 const locations=Object.entries(game.tiles||{}),flag=game.campaign.c34Quest.flags;
 const grove=locations.find(([,tile])=>tile.id==='L134'),road=locations.find(([,tile])=>tile.id==='L133');
 const where=unit=>`${unit.x},${unit.y}`;
 return {quest:game.campaign.currentQuest,phase:game.phase,round:game.round,actions:game.actions,
  heroes:[where(game.hero),where(game.lyra)],blight:game.campaign.c4Blight,
  road:road?{id:road[1].id,key:road[0],north:road[1].edges.N}:null,
  grove:grove?{id:grove[1].id,name:grove[1].name,key:grove[0],south:grove[1].edges.S,
   enemies:grove[1].enemies.map(enemy=>({id:enemyId322(enemy),hp:enemy.hp,max:enemy.max,
    identity:enemy.roomEnemyId3301||enemy.enemyUid1074}))}:null,
  marked:flag.revealed?.L134===true,highGroup:flag.highGroupApplied===true,pool:game.pool.map(tile=>tile.id)};
}

for(const hosted of [false,true])gameTest(`Q037 paid Explore places both Critical Sickened Grove Blightlings in ${hosted?'a hosted room':'solo'}`,
 async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='Q037GROVENATIVE'+Date.now()+Math.floor(Math.random()*100000),frames=[],errors=[];
  const file=path.join(server.dir,room+'.json'),read=page=>page.evaluate(sickenedGroveExploreView);
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
   try{
    const packet=JSON.parse(String(payload));
    if(packet.type==='EXPLORATION_COMMAND'&&['EXPLORE_DRAW','EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(packet.data?.op))frames.push(packet.data);
   }catch{}
  }));
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   const state=await actor.evaluate(prepareSickenedGroveExplore,hosted);
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   const before=await read(actor);
   expect(before).toMatchObject({quest:'Q037',phase:'Hero Phase',round:3,actions:3,heroes:['0,0','0,0'],blight:6,
    road:{id:'L133',key:'0,0'},grove:null,marked:false,highGroup:false,pool:['L134']});
   const explore=actor.locator('#explore');
   await expect(explore).toBeEnabled();await explore.click();
   await actor.waitForFunction(()=>pLoc?.id==='L134');
   const revealedName=await actor.locator('#locName').textContent();
   expect(revealedName).toContain('Sickened Grove');
   const pendingTile=()=>hosted?
    JSON.parse(fs.readFileSync(file,'utf8')).state.explorationAuthority3305?.pendingByHero?.Aldric?.tile?.id:
    actor.evaluate(()=>pLoc?.id);
   await expect.poll(pendingTile).toBe('L134');
   const pending=await pendingTile();
   await actor.locator('#placements').getByRole('button',{name:/^Place N ·/}).first().click();
   await actor.waitForFunction(()=>!pLoc&&g.tiles['0,-1']?.id==='L134');
   const expected={quest:'Q037',phase:'Hero Phase',round:3,actions:2,heroes:['0,0','0,0'],blight:6,
    road:{id:'L133',key:'0,0'},grove:{id:'L134',name:'Sickened Grove',key:'0,-1',enemies:[
     {id:'E069',hp:10,max:10,identity:expect.any(String)},
     {id:'E069',hp:10,max:10,identity:expect.any(String)},
     {id:'E070',hp:11,max:11,identity:expect.any(String)},
    ]},marked:true,highGroup:true,pool:[]};
   await expect.poll(()=>read(actor)).toMatchObject(expected);
   const placed=await read(actor),members=placed.grove.enemies.map(enemy=>enemy.identity);
   expect(new Set(members).size).toBe(3);
   expect(placed.road.north).toBeTruthy();expect(placed.grove.south).toBeTruthy();
   let persisted;
   if(hosted){
    await expect.poll(()=>read(peer)).toEqual(placed);
    const [draw,placement]=frames;
    expect(frames).toHaveLength(2);
    expect(draw).toMatchObject({op:'EXPLORE_DRAW',origin:{x:0,y:0}});
    expect(placement).toMatchObject({op:'EXPLORE_PLACE',tileId:'L134',x:0,y:-1});
    const canonical=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    persisted=await actor.evaluate(sickenedGroveExploreView,canonical);expect(persisted).toEqual(placed);
    await open(peer,server);await join(peer,room,'Lyra');
    await expect.poll(()=>read(peer)).toEqual(placed);
   }else{
    const saved=await actor.evaluate(()=>buildSaveFile('Q037 Critical Sickened Grove'));
    persisted=await actor.evaluate(sickenedGroveExploreView,saved.state.game);expect(persisted).toEqual(placed);
    await open(actor,server);
    await actor.evaluate(save=>{lobbySetMultiplayerControls('local','Q037-SICKENED-GROVE','Aldric');applyLoadedSave(save);lobbyClose()},saved);
    await expect.poll(()=>read(actor)).toEqual(placed);
   }
   expect(errors).toEqual([]);
   await info.attach('q037-paid-explore-critical-grove',{contentType:'application/json',body:JSON.stringify({hosted,before,pending,
    placed,persisted,frames,restored:await read(peer||actor)})});
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });

function fungalBloomNativeView(game=g){
 const row=Object.values(game.beastEncounterRewards1061||{}).find(item=>item.cardId==='EN066');
 return {position:ascEnemyWorld1074.key(game.hero),round:game.round,actions:game.actions,health:game.hp,gold:game.gold,
  highGroup:!!game.campaign.c34Quest?.flags?.highGroupApplied,location:game.tiles['1,0'].id,
  potions:game.inventory.Aldric.filter(item=>item.id==='LT002').reduce((total,item)=>total+item.qty,0),
  discardedPotions:(game.lootDiscard||[]).filter(id=>id==='LT002').length,loot:game.lootDeck,
  foes:ascEnemyWorld1074.all(game,false).map(({key,en})=>({key,id:enemyId322(en),hp:en.hp,max:en.max,uid:en.roomEnemyId3301})),
  stock:game.encDeck.map(card=>card.uid),spent:game.encDiscard.map(card=>card.uid),
  encounter:row?{tile:row.tileKey,stage:row.stage,copy:row.card?.uid??null,enemyIds:row.enemyIds,
   defeatedIds:row.defeatedIds,reward:row.reward??null}:null};
}
for(const hosted of [false,true])gameTest(`EN066 paid Fungal Hollow First Visit ${hosted?'hosted victory Gold and rejoin':'solo recovery penalty and reload'}`,
 async({browser,server},info)=>{
  const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),[actor,peer]=pages;
  const room='NATIVEFUNGAL'+Date.now()+Math.floor(Math.random()*100000),errors=[];
  const file=path.join(server.dir,room+'.json'),name='Fungal Bloom',blight=hosted?5:7,severity=hosted?2:4;
  const row={id:'EN066',quest:'Q038',event:'WE013',origin:'L136',site:'L137',remaining:['EN061'],earlier:'EN064'};
  const read=page=>page.evaluate(fungalBloomNativeView);
  const reward=actor.locator('#beastEncounterReward1061');
  const dismiss=async()=>{
   const dialog=actor.locator('dialog#firstVisitDialog1061[open]');
   if(!await dialog.isVisible())return false;
   await dialog.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(dialog).toBeHidden();
   return true;
  };
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  try{
   await Promise.all(pages.map(page=>open(page,server)));
   await actor.evaluate(prepareOmenTravel,{row,severity,hosted});
   const state=await actor.evaluate(({blight,hosted})=>{
    g.campaign.c4Blight=blight;
    delete g.campaign.c34Quest.flags.highGroupApplied;
    Object.assign(g,{gold:37,hp:3,lootDeck:['LT057','LT001','LT002','LT002'],lootDiscard:[],heroHand:[],heroDiscard:[]});
    if(hosted){
     const stock=Object.values(g.equipmentDecks).find(deck=>deck.includes('EQ008'));
     if(!stock)throw Error('Missing the physical Dragonsteel Longsword.');
     stock.splice(stock.indexOf('EQ008'),1);
     addInventoryItem('Aldric',g.equipped.Aldric.Weapon,'equipment',1);
     g.equipped.Aldric.Weapon='EQ008';
    }else{
     g.inventory.Aldric=g.inventory.Aldric.filter(item=>item.id!=='LT002');
     g.lootDeck=ascMasterworksDowntime1061.takeLootCopies(g.lootDeck,'LT002',2);
     addInventoryItem('Aldric','LT002','loot',2);
    }
    render();return serializableGameState();
   },{blight,hosted});
   if(hosted){
    fs.writeFileSync(file,JSON.stringify({room,state}));
    await join(actor,room,'Aldric');await join(peer,room,'Lyra');await claim(actor);
   }
   await dismiss();
   const before=await read(actor);
   expect(before).toMatchObject({position:'0,0',location:'L137',actions:3,health:3,gold:37,highGroup:false,foes:[],
    stock:['paid-omen-target','omen-stock-EN061'],spent:['omen-prior-discard']});
   if(!hosted)expect(before.potions).toBe(2);
   await actor.locator('.tile[data-key="1,0"] .tname').click();
   await expect(actor.locator('#encName')).toHaveText(name);
   await expect(actor.locator('#severity')).toContainText(`${severity} (Fixed`);
   await expect.poll(()=>read(actor)).toMatchObject({position:'1,0',actions:2,stock:['omen-stock-EN061']});
   await resolve(actor);
   const enemy=hosted?{id:'E069',hp:9,max:9}:{id:'E079',hp:17,max:17};
   for(const page of pages)await expect.poll(()=>read(page)).toMatchObject({position:'1,0',actions:2,health:3,gold:37,
    highGroup:!hosted,stock:['omen-stock-EN061'],spent:before.spent,
    foes:[{key:'1,0',...enemy,uid:expect.any(String)}],
    encounter:{tile:'1,0',stage:'combat',copy:'paid-omen-target',defeatedIds:[],reward:null}});
   const combat=await read(actor);
   expect(combat.encounter.enemyIds).toEqual(combat.foes.map(enemy=>enemy.uid));
   await expect(reward).toBeHidden();
   if(!hosted){
    await dismiss();
    const uses=[];
    for(let use=1;use<=2;use++){
     const potion=await actor.evaluate(()=>{
      const held=heroInventory('Aldric').find(item=>item.id==='LT002');
      if(!held)throw Error('Expected a physical Healing Potion.');
      const offer=ascMechanicsRules33621.healingPotionOptions1082(g,'Aldric',held.key);
      if(offer.targets?.length!==1||offer.targets[0]!=='Aldric')throw Error('Expected only Aldric to be eligible.');
      return useConsumable('Aldric',held.key);
     });
     expect(potion).toMatchObject({targetHero:'Aldric',heal:2,cost:1});
     await expect.poll(()=>read(actor)).toMatchObject({round:combat.round,actions:2-use,health:3+2*use,potions:2-use,
      discardedPotions:use,loot:before.loot,encounter:combat.encounter});
     uses.push(await read(actor));
    }
    const saved=await actor.evaluate(()=>buildSaveFile('Fungal Bloom after two Healing Potions'));
    expect(await actor.evaluate(fungalBloomNativeView,saved.state.game)).toEqual(uses.at(-1));
    await open(actor,server);
    await actor.evaluate(save=>{lobbySetMultiplayerControls('local','LOCAL-FUNGAL','Aldric');applyLoadedSave(save);lobbyClose()},saved);
    await expect.poll(()=>read(actor)).toEqual(uses.at(-1));
    await info.attach('en066-paid-fungal-recovery-reload',{contentType:'application/json',
     body:JSON.stringify({before,combat,uses,restored:await read(actor)})});
   }else{
    const paidAttack=async()=>{
     const prior=await read(actor);
     await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
     const strike=actor.getByRole('dialog',{name:/Dragonsteel Longsword/});
     await expect.poll(async()=>await strike.isVisible()||(await read(actor)).actions===prior.actions-1).toBe(true);
     if(await strike.isVisible())await strike.getByRole('button',{name:'Keep normal Attack',exact:true}).click();
     await expect.poll(async()=>((await read(actor)).foes[0]?.hp||0)<prior.foes[0].hp).toBe(true);
    };
    await paidAttack();
    if((await read(actor)).foes.length)await paidAttack();
    await expect.poll(async()=>await dismiss()||await reward.isVisible()).toBe(true);
    await expect(reward).toContainText('Fungal Bloom reward');
    await expect(reward.getByRole('button',{name:'Take one Fungal material',exact:true})).toBeDisabled();
    await expect(peer.locator('#beastEncounterReward1061')).toBeHidden();
    const victory=await read(actor);
    expect(victory.encounter).toMatchObject({stage:'ready',copy:'paid-omen-target',defeatedIds:combat.encounter.enemyIds});
    await reward.getByRole('button',{name:'Gain 25 Gold',exact:true}).click();
    const complete={gold:62,loot:before.loot,spent:[...before.spent,'paid-omen-target'],
     encounter:{stage:'resolved',copy:null,reward:{choice:'gold',gold:25,lootIds:[]}}};
    for(const page of pages)await expect.poll(()=>read(page)).toMatchObject(complete);
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    expect(await actor.evaluate(fungalBloomNativeView,saved)).toMatchObject(complete);
    await open(peer,server);await join(peer,room,'Lyra');await expect.poll(()=>read(peer)).toMatchObject(complete);
    await info.attach('en066-paid-fungal-victory-rejoin',{contentType:'application/json',
     body:JSON.stringify({before,combat,victory,restored:await read(peer)})});
   }
   expect(errors).toEqual([]);
  }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
 });
