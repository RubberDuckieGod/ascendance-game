'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq100-native-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const {port}=listener.address();await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const proc=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [proc.stdout,proc.stderr])stream.on('data',chunk=>{output=(output+chunk).slice(-6000)});
 try{
  await expect.poll(async()=>{if(proc.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:12000}).toBe(true);
  await use({url,dir});
 }finally{
  if(proc.exitCode===null&&proc.signalCode===null){const ended=once(proc,'exit');proc.kill();await ended;}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

const panel='#scoutCompassPathfinder1061';
const button=(page,choice)=>page.locator(`[data-pathfinder-choice="${choice}"]`);
const deck=page=>page.evaluate(()=>g.encDeck.map(card=>card.id));

async function open(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascScoutCompassRuntime1061&&window.ascEnemyRuntime1074?.ready());
}
async function state(page,{room=false}={}){
 return page.evaluate(room=>{
  init('Q003',['Aldric','Lyra']);lobbySetMultiplayerControls('local','PATHFINDERFIXTURE','Aldric');lobbyClose();
  const origin={...g.tiles['0,0'],edges:{E:1},enc:false,visited:true,enemies:[]};
  const destination={...structuredClone(LOCS.find(tile=>tile.id==='L001')),edges:{W:1,E:1},
   enc:true,visited:false,revealed:true,revealResolved:true,encounterLevel:1,enemies:[]};
  const next={...structuredClone(LOCS.find(tile=>tile.id==='L003')),edges:{W:1},
   enc:false,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.tiles={'0,0':origin,'1,0':destination,'2,0':next};g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0});
  const encounters=ascEncounterDeckRules33624.catalog(g);
  g.encDeck=['EN009','EN030','EN028'].map(id=>encounters.find(card=>card.id===id));
  g.encDeck[0].fixedSeverity=1;g.encDiscard=[];
  addInventoryItem('Aldric','EQ100','equipment');equipInventoryItem('Aldric','equipment:EQ100');
  if(!g.equipped.Aldric.Accessory.includes('EQ100'))throw Error('The fixture must wear a Scout’s Compass.');
  g.campaign.instanceId32537='eq100-native';g.activeHero='Aldric';g.actions=room?1:2;
  g.round=2;g.phase='Hero Phase';render();
  const saved=serializableGameState();saved.adventureStarted32723=saved.game.adventureStarted32723=true;
  if(room)saved.game.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:1,Lyra:3},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  return saved;
 },room);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function enterFirstVisit(page,{chooseArrival=false,phone=false}={}){
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN009');
 await expect(page.locator(panel)).toHaveCount(0);
 const resolve=phone?page.getByRole('region',{name:'Travel encounter resolution'}).getByRole('button',{name:'Resolve Encounter'}):page.locator('#resolveEnc');
 await expect(resolve).toBeEnabled();
 await resolve.click();
 const arrival=page.locator('#firstVisitDialog1061');
 await expect(arrival.getByRole('heading',{name:'Trailside Bearings'})).toBeVisible();
 await expect(page.locator(panel)).toHaveCount(0);
 if(chooseArrival){
  await arrival.getByRole('button',{name:/Draw 1 Hero card/}).click();
  const confirm=arrival.getByRole('button',{name:'Confirm selection'});
  await expect(confirm).toBeVisible();
  await arrival.locator('button[aria-pressed="false"]').first().click();
  await confirm.click();
 }else await arrival.getByRole('button',{name:'Decline this feature'}).click();
 await expect(button(page,'peek')).toBeVisible();
 await expect(page.locator('[data-pathfinder-card]')).toHaveCount(0);
 await expect.poll(()=>deck(page)).toEqual(['EN030','EN028']);
}

isolated('EQ100 native solo Move resolves the original First Visit before Leave on top and allows one look this round',async({page,server})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await open(page,server.url);await state(page);
 await expect(page.locator(panel)).toHaveCount(0);
 await enterFirstVisit(page,{chooseArrival:true});
 const before=await page.evaluate(()=>g.actions);
 await button(page,'peek').click();
 await expect(page.locator('[data-pathfinder-card]')).toHaveText('Quiet Road (EN030)');
 await button(page,'leave').click();
 await expect(page.locator(panel)).toHaveCount(0);
 expect(await deck(page)).toEqual(['EN030','EN028']);
 expect(await page.evaluate(()=>g.actions)).toBe(before);
 await page.locator('.tile[data-key="2,0"] .tname').click();
 await page.waitForFunction(()=>g.hero.x===2);
 await expect(page.locator(panel)).toHaveCount(0);
 expect(await page.evaluate(()=>[g.actions,g.tiles['1,0'].visited,g.encDiscard.map(card=>card.id)])).toEqual([before-1,true,['EN009']]);
});

isolated('EQ100 native room restores the zero-Action look on rejoin and commits exactly that top card to bottom',async({browser,server})=>{
 const owner=await browser.newPage(),peer=await browser.newPage(),code='EQ100'+Date.now();
 const file=path.join(server.dir,code+'.json');
 const order=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game.encDeck.map(card=>card.id);
 try{
  owner.on('dialog',dialog=>dialog.dismiss());peer.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([open(owner,server.url),open(peer,server.url)]);
  const saved=await state(owner,{room:true});fs.writeFileSync(file,JSON.stringify({room:code,state:saved}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric'&&g.actions===1);
  await enterFirstVisit(owner);
  await expect.poll(()=>owner.evaluate(()=>[g.hero.x,g.actions,g.tiles['1,0'].visited])).toEqual([1,0,true]);
  await button(owner,'peek').click();
  await expect(owner.locator('[data-pathfinder-card]')).toHaveText('Quiet Road (EN030)');
  await expect(peer.locator(panel)).toHaveCount(0);
  expect(order()).toEqual(['EN030','EN028']);
  await open(owner,server.url);await join(owner,code,'Aldric');
  await expect(owner.locator('[data-pathfinder-card]')).toHaveText('Quiet Road (EN030)');
  await button(owner,'bottom').click();
  await expect(owner.locator(panel)).toHaveCount(0);
  await expect.poll(()=>deck(peer)).toEqual(['EN028','EN030']);
  expect(order()).toEqual(['EN028','EN030']);
  expect(await owner.evaluate(()=>g.actions)).toBe(0);
 }finally{await owner.close();await peer.close();}
});

isolated('EQ100 mobile Pathfinder stays operable on the phone map after a real First Visit',async({page,server})=>{
 await page.setViewportSize({width:390,height:844});
 page.on('dialog',dialog=>dialog.dismiss());
 await open(page,server.url);await state(page);
 await page.getByRole('button',{name:/Open full map/}).click();
 await expect(page.locator('body')).toHaveClass(/ascPhoneMap1074/);
 await enterFirstVisit(page,{phone:true});
 await expect(page.locator(`#ascPhone1074 ${panel}`)).toBeVisible();
 await button(page,'peek').click();
 await expect(page.locator('[data-pathfinder-card]')).toHaveText('Quiet Road (EN030)');
 await button(page,'bottom').click();
 await expect.poll(()=>deck(page)).toEqual(['EN028','EN030']);
 await expect(page.locator(panel)).toHaveCount(0);
});

async function specialState(page,quest,ids,tiles){
 await page.evaluate(({quest,ids,tiles})=>{
  init(quest,['Aldric','Lyra']);lobbySetMultiplayerControls('local','SPECIALPATHFINDER','Aldric');lobbyClose();
  g.tiles=Object.fromEntries(Object.entries(tiles).map(([key,tile])=>[key,{
   ...structuredClone(LOCS.find(row=>row.id===tile.id)),enemies:[],enc:false,revealed:true,revealResolved:true,...tile
  }]));
  g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0});g.activeHero='Aldric';g.phase='Hero Phase';g.round=2;g.actions=3;
  delete g.firstVisit1061;
  const stock=ascEncounterDeckRules33624.catalog(g);g.encDeck=ids.map(id=>stock.find(card=>card.id===id));g.encDiscard=[];
  g.encDeck[0].fixedSeverity=1;
  addInventoryItem('Aldric','EQ100','equipment');equipInventoryItem('Aldric','equipment:EQ100');
  render();
 },{quest,ids,tiles});
}

async function declineArrival(page,title){
 const arrival=page.locator('#firstVisitDialog1061');
 await expect(arrival.getByRole('heading',{name:title})).toBeVisible();
 await expect(page.locator(panel)).toHaveCount(0);
 await arrival.getByRole('button',{name:/Decline this feature|No eligible option — continue/}).click();
}

isolated('EQ100 native Q035 Portal Stabilizer arrival opens a look at its nonconnected destination',async({page,server})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await open(page,server.url);
 await specialState(page,'Q035',['EN046','EN047'],{
  '0,0':{id:'L116',name:'Heartshaft',visited:true,edges:{E:1}},
  '4,0':{id:'L119',name:'Heartstone Gallery',visited:false,edges:{W:1}}
 });
 await page.evaluate(()=>{g.partyQuestItems.push(ascFirstVisit1061.portalStabilizer);render();});
 await expect(page.locator(panel)).toHaveCount(0);
 const before=await page.evaluate(()=>g.actions);
 await page.getByRole('button',{name:/Use Portal Stabilizer · Heartstone Gallery/}).click();
 await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,g.partyQuestItems.includes(ascFirstVisit1061.portalStabilizer)])).toEqual([4,before,false]);
 await declineArrival(page,'Heartstone Accord');
 await button(page,'peek').click();
 await expect(page.locator('[data-pathfinder-card]')).toHaveText('Falling Scree (EN046)');
 await button(page,'bottom').click();
 await expect.poll(()=>deck(page)).toEqual(['EN047','EN046']);
 expect(await page.evaluate(()=>g.actions)).toBe(before);
});

isolated('EQ100 native EN084 waits for its intermediate Arrival and actual final forced connection',async({page,server})=>{
 page.on('dialog',dialog=>{
  const final=dialog.message().match(/^([0-9]+)\. Undertow Channel$/m);
  return final?dialog.accept(final[1]):dialog.dismiss();
 });
 await open(page,server.url);
 await specialState(page,'Q050',['EN084','EN080','EN078','EN079'],{
  '0,0':{id:'L173',name:'Wreckers’ Beach',visited:true,edges:{E:1}},
  '1,0':{id:'L180',name:'Sea Caves',visited:false,enc:true,edges:{W:1,E:1}},
  '2,0':{id:'L185',name:'Undertow Channel',visited:true,edges:{W:1}}
 });
 const before=await page.evaluate(()=>{
  g.campaign.c5Doomtide=6;g.encDeck[1].fixedSeverity=1;startEncounter('Travel',{x:0,y:0,hero:'Aldric'});return g.actions;
 });
 await expect(page.locator('#encName')).toHaveText('Undertow');
 await page.locator('#resolveEnc').click();
 await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,!!g.undertow1070])).toEqual([1,before,true]);
 await expect(page.locator('#encName')).toHaveText('Ghost Signal');
 await expect(page.locator(panel)).toHaveCount(0);
 await page.locator('#resolveEnc').click();
 const continueUndertow=page.getByRole('button',{name:'Continue Undertow',exact:true});
 await expect(continueUndertow).toBeDisabled();
 const title=await page.evaluate(()=>ascFirstVisit1061.catalog.L180.title);
 await declineArrival(page,title);
 await expect(page.locator(panel)).toHaveCount(0);
 await continueUndertow.click();
 await expect.poll(()=>page.evaluate(()=>[g.hero.x,g.actions,!!g.undertow1070])).toEqual([2,before,false]);
 await button(page,'peek').click();
 await expect(page.locator('[data-pathfinder-card]')).toHaveText('Reef Stalkers (EN078)');
 await button(page,'bottom').click();
 await expect.poll(()=>deck(page)).toEqual(['EN079','EN078']);
});

async function reelInState(page,room=false){
 await page.waitForFunction(()=>window.ascPhaseSync33625?.ready());
 return page.evaluate(room=>{
  init('Q030',['Aldric','Lyra']);lobbySetMultiplayerControls('local','REELINFIXTURE','Aldric');lobbyClose();
  const printed=LOCS.find(tile=>tile.id==='L109');
  const tile=(id,name,visited,edges)=>({...structuredClone(printed),id,name,visited,edges,
   enc:!visited,enemies:[],revealed:true,revealResolved:true});
  const warden={...encounterEnemy320('E060'),enemyUid1074:'native-pathfinder-warden'};
  g.tiles={'0,0':tile('L108','Distant Entry',true,{E:1}),'1,0':tile('L111','Connected Passage',true,{W:1,E:1}),
   '2,0':tile('L109','Chain Relay',false,{W:1})};
  g.tiles['2,0'].enemies=[warden];
  g.hero={x:0,y:0};Object.assign(g.lyra,{x:1,y:0,actions:room?1:0});
  g.activeHero='Aldric';g.round=2;g.phase='Hero Phase';g.actions=1;
  g.heroHand=[];g.lyraHand=[];g.heroDeck=[];g.lyraDeck=[];
  const stock=ascEncounterDeckRules33624.catalog(g);
  g.encDeck=['EN046','EN047','EN048'].map(id=>stock.find(card=>card.id===id));g.encDiscard=[];
  addInventoryItem('Lyra','EQ100','equipment');equipInventoryItem('Lyra','equipment:EQ100');
  addInventoryItem('Lyra','EQ088','equipment');equipInventoryItem('Lyra','equipment:EQ088');
  if(!g.equipped.Lyra.Accessory.includes('EQ100'))throw Error('Lyra must wear a Scout’s Compass for this fixture.');
  delete g.firstVisit1061;
  render();
  const save=serializableGameState();save.adventureStarted32723=save.game.adventureStarted32723=true;
  if(room)save.game.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:true},actions:{Aldric:1,Lyra:1},startSeqByHero:{Aldric:1,Lyra:1},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  return save;
 },room);
}

function reelInPrompt(page){
 const overlay=page.locator('#reactionOverlay');
 return {overlay,text:overlay.locator('#reactionText'),look:overlay.getByRole('button',{name:'Look at top Encounter card'}),
  bottom:overlay.getByRole('button',{name:'Put on bottom'}),leave:overlay.getByRole('button',{name:'Leave on top'})};
}

isolated('EQ100 native solo E060 Reel In pauses the Enemy phase for the moved wearer and applies Leave',async({page,server})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await open(page,server.url);await reelInState(page);
 await page.locator('#pass32521').click();
 const prompt=reelInPrompt(page);
 await expect(prompt.look).toBeVisible();
 await expect(prompt.text).toContainText('Reel In');
 await expect(prompt.text).not.toContainText('Falling Scree');
 expect(await page.evaluate(()=>[['Enemy Phase','World Phase'].includes(g.phase),g.round,g.lyra.x,g.tiles['2,0'].visited]))
  .toEqual([true,2,2,false]);
 await prompt.look.click();
 await expect(prompt.text).toContainText('Falling Scree (EN046)');
 await prompt.leave.click();
 await page.waitForFunction(()=>g.round===3&&g.phase==='Hero Phase');
 expect(await deck(page)).toEqual(['EN046','EN047','EN048']);
});

isolated('EQ100 native room E060 Reel In resumes the owner’s phase look after rejoin and commits Bottom',async({browser,server})=>{
 const resolver=await browser.newPage(),wearer=await browser.newPage(),code='EQ100REEL'+Date.now();
 const file=path.join(server.dir,code+'.json');
 try{
  for(const player of [resolver,wearer])player.on('dialog',dialog=>dialog.dismiss());
  await Promise.all([open(resolver,server.url),open(wearer,server.url)]);
  const saved=await reelInState(resolver,true);fs.writeFileSync(file,JSON.stringify({room:code,state:saved}));
  await join(resolver,code,'Aldric');await join(wearer,code,'Lyra');
  await resolver.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await resolver.evaluate(()=>ascRoomTurn33618.end());
  await wearer.evaluate(()=>ascRoomTurn33618.claim());
  await wearer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await wearer.evaluate(()=>ascRoomTurn33618.end());
  const prompt=reelInPrompt(wearer);
  await expect(prompt.look).toBeVisible();
  await expect(reelInPrompt(resolver).look).toHaveCount(0);
  await prompt.look.click();
  await expect(prompt.text).toContainText('Falling Scree (EN046)');
  await open(wearer,server.url);await join(wearer,code,'Lyra');
  await expect(prompt.text).toContainText('Falling Scree (EN046)');
  await prompt.bottom.click();
  await resolver.waitForFunction(()=>g.round===3&&g.phase==='Hero Phase');
  await wearer.waitForFunction(()=>g.round===3&&g.phase==='Hero Phase');
  await expect.poll(()=>deck(wearer)).toEqual(['EN047','EN048','EN046']);
  const canonical=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect([canonical.lyra.x,canonical.tiles['2,0'].visited,canonical.encDeck.map(card=>card.id)])
   .toEqual([2,false,['EN047','EN048','EN046']]);
 }finally{await resolver.close();await wearer.close();}
});
