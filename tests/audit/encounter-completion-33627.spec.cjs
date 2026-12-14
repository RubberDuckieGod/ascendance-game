const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
async function isolatedServer(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-encounter-rep-'));
 const port=await new Promise((resolve,reject)=>{const socket=net.createServer();socket.on('error',reject);socket.listen(0,'127.0.0.1',()=>{const n=socket.address().port;socket.close(()=>resolve(n))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-40000)});
 const url=`http://127.0.0.1:${port}/`;
 async function close(){if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
 try{await expect.poll(async()=>{if(child.exitCode!==null)throw Error('Isolated Reputation server exited');try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);return {url,close,log:()=>log}}
 catch(error){await close();throw error}
}
async function open(page,url,errors){
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.type()==='confirm'?dialog.accept():dialog.dismiss());
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascMechanics33621&&window.ascDowntime33622);
 await page.evaluate(()=>{window.reputationPackets=[];const before=mpHandleMessage;mpHandleMessage=function(m){reputationPackets.push(m);return before.apply(this,arguments)}});
}
async function canonical(page){
 const at=await page.evaluate(()=>{const at=reputationPackets.length;mpSend('REQUEST_STATE',{});return at});await page.waitForFunction(at=>reputationPackets.slice(at).some(m=>m.type==='ROOM_STATE'),at);
 return page.evaluate(at=>reputationPackets.slice(at).find(m=>m.type==='ROOM_STATE').data.game,at);
}
function prepareEncounter(config){
 const card=structuredClone(ENCS.find(c=>c.id===config.id));
 if(!card)throw Error('Fixture requires the actual authored Encounter');
 g.gold=37;g.reputation=0;g.lootDeck=['LT001'];g.lootDiscard=[];
 for(const hero of partyHeroes())g.inventory[hero]=[];
 if(config.crossbowsAbove){
  const site=structuredClone(LOCS.find(tile=>tile.id===config.site));
  g.tiles['0,0']={...site,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!==site.id);
  const physical={...card,uid:'native-crossbows-above',fixedSeverity:config.severity};
  const noncombat=config.curfew?[{...structuredClone(ENCS.find(entry=>entry.id==='EN033')),uid:'native-curfew-pass',fixedSeverity:1}]:[];
  const threshold=config.crownGate?[{...structuredClone(ENCS.find(entry=>entry.id==='EN035')),uid:'native-suspicion-threshold',fixedSeverity:1}]:[];
  g.encDeck=[...noncombat,...threshold,physical];g.encDiscard=[];g.activeEncounter320=null;
  g.hp=12;g.lyra.hp=8;g.conditions=[];g.lyra.conditions=[];
  if(config.crownGate){
   const gate=structuredClone(LOCS.find(tile=>tile.id==='L064'));
   g.tiles['0,-1']={...gate,visited:true,revealed:true,revealResolved:true,enemies:[]};
   g.pool=g.pool.filter(tile=>tile.id!=='L064');
   g.campaign.genericQuest.counters.suspicion=2;
   g.campaign.genericQuest.flags.we006Evidence1058=true;
   g.partyEvidence1058=1;
   g.inspired=true;
  }
  if(config.severity<5){
   g.inventory.Aldric=[{key:'equipment:EQ008',kind:'equipment',id:'EQ008',qty:1}];
   g.equipped.Aldric.Weapon='EQ008';
  }
  render();return;
 }
 if(config.deepLooksBack){
  const sea=structuredClone(LOCS.find(tile=>tile.id==='L186'));
  g.tiles={'0,0':{...sea,visited:true,revealed:true,revealResolved:true,enemies:[]}};
  g.pool=g.pool.filter(tile=>tile.id!=='L186');
  g.encDeck=[{...card,uid:'native-en090-original',fixedSeverity:5}];g.encDiscard=[];g.activeEncounter320=null;
  g.campaign.c5Doomtide=2;g.partyLore1058=0;
  g.heroHand=[{id:'H001-001',uid:'native-en090-shield',name:'Shield Bash'}];g.heroDeck=[];g.heroDiscard=[];
  g.lyraHand=[{id:'H002-001',uid:'native-en090-quick',name:'Quick Strike'}];g.lyraDeck=[];g.lyraDiscard=[];
  g.conditions=['Inspired'];g.lyra.conditions=['Inspired'];
  render();return;
 }
 if(config.quietRoad){
  const forest=structuredClone(LOCS.find(tile=>tile.id==='L001'));
  g.tiles['0,0']={...forest,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!=='L001');
  g.encDeck=[{...card,fixedSeverity:config.severity},
   {...structuredClone(ENCS.find(entry=>entry.id==='EN028')),fixedSeverity:1},
   structuredClone(ENCS.find(entry=>entry.id==='EN020'))];
  g.encDiscard=[];g.activeEncounter320=null;g.round=2;
  g.hp=4;g.conditions=['Regrouped','Shaken','Poisoned'];
  g.inventory.Aldric=[{key:'loot:LT012',kind:'loot',id:'LT012',qty:1}];
  render();return;
 }
 if(config.ascendantStrike){
  const site=structuredClone(LOCS.find(tile=>tile.id==='L001'));
  const enemies=['E001','E002'].map((id,i)=>({...encounterEnemy320(id),hp:26,max:26,armor:8,
   conditions:i?['Protected']:[],encounterToken:'prepared-eq012-combat',enemyUid1074:'prepared-eq012-'+id}));
  g.tiles['0,0']={...site,visited:true,revealed:true,revealResolved:true,enemies};
  g.pool=g.pool.filter(tile=>tile.id!=='L001');
  g.encDeck=[];g.encDiscard=[];g.activeEncounter320=null;
  g.inventory.Aldric=[{key:'equipment:EQ012',kind:'equipment',id:'EQ012',qty:1}];
  g.equipped.Aldric.Weapon='EQ012';g.equipmentDecks={'Legendary Artifact':[]};
  render();return;
 }
 if(config.bladeResolve){
  const site=structuredClone(LOCS.find(tile=>tile.id==='L106'));
  g.tiles['0,0']={...site,visited:false,revealed:true,revealResolved:true,enc:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!=='L106');
  g.encDeck=[{...card,fixedSeverity:1}];g.encDiscard=[];g.activeEncounter320=null;
  g.hp=1;g.conditions=config.protected?['Protected']:[];
  g.inventory.Aldric=[{key:'equipment:EQ012',kind:'equipment',id:'EQ012',qty:1}];
  g.equipped.Aldric.Weapon='EQ012';g.equipmentDecks={'Legendary Artifact':[]};
  render();return;
 }
 if(config.oasisEcho){
  const settledLocation=id=>({...structuredClone(LOCS.find(tile=>tile.id===id)),visited:true,revealed:true,revealResolved:true,enemies:[]});
  const oasis=settledLocation('L220'),moonwell=settledLocation('L218');
  g.tiles={'0,0':oasis,'0,-1':moonwell};
  g.pool=g.pool.filter(tile=>!['L218','L220'].includes(tile.id));
  g.encDeck=[{...card,fixedSeverity:config.severity}];g.encDiscard=[];g.activeEncounter320=null;
  g.round=2;g.campaign.c6Sunfall=6;
  g.hp=8;g.lyra.hp=4;g.lyra.x=0;g.lyra.y=-1;
  g.conditions=['Bleeding','Weakened','Guarded'];g.lyra.conditions=['Poisoned'];
  render();return;
 }
 if(config.freewakeSloop){
  const dock=structuredClone(LOCS.find(tile=>tile.id==='L168'));
  g.tiles['0,0']={...dock,visited:true,revealed:true,revealResolved:true,c56Flood:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!=='L168');
  g.encDeck=[{...card,fixedSeverity:config.severity},...['EN077','EN078'].map(id=>structuredClone(ENCS.find(entry=>entry.id===id)))];
  g.encDiscard=[];g.activeEncounter320=null;
  g.campaign.c5Doomtide=2;
  (g.campaign.factionReputation3342??={}).freewake=config.hostile?-3:0;
  render();return;
 }
 if(config.spiritLanterns){
  const grave=structuredClone(LOCS.find(tile=>tile.id==='L151'));
  g.tiles['0,0']={...grave,visited:true,revealed:true,revealResolved:true,enemies:[]};
  g.pool=g.pool.filter(tile=>tile.id!=='L151');
  g.encDeck=[{...card,fixedSeverity:config.severity}];g.encDiscard=[];g.activeEncounter320=null;
  g.campaign.c4Blight=2;
  if(config.allied){
   g.campaign.questStatus.Q044='Completed';g.campaign.c4FreeSpiritsAllied=true;g.partyQuestItems=['LT176'];
  }
  g.hp=8;g.lyra.hp=5;g.conditions=[];g.lyra.conditions=[];g.inspired=false;g.lyra.inspired=false;
  render();return;
 }
 if(config.warDrums){
  const forest=structuredClone(LOCS.find(tile=>tile.id==='L001')),town=g.tiles['0,0'];
  g.tiles={'0,0':{...forest,visited:true,revealed:true,revealResolved:true,enemies:[]},'0,1':town};
  g.pool=g.pool.filter(tile=>tile.id!=='L001');
  g.encDeck=[{...card,fixedSeverity:config.severity},
   {...structuredClone(ENCS.find(entry=>entry.id==='EN001')),fixedSeverity:1}];
  g.encDiscard=[];g.activeEncounter320=null;
  render();return;
 }
 if(config.clearHorizon){
  const site=structuredClone(LOCS.find(tile=>tile.id===(config.trusted?'L186':'L169')));
  g.tiles['0,0']={...site,visited:true,revealed:true,revealResolved:true,enemies:[],c56Gale:true};
  const revealed=[site.id];
  if(config.trusted){
   const channel=structuredClone(LOCS.find(tile=>tile.id==='L185'));
   g.tiles['0,-1']={...channel,visited:true,revealed:true,revealResolved:true,enemies:[],c56Flood:true};
   revealed.push(channel.id);
  }
  g.pool=g.pool.filter(tile=>!revealed.includes(tile.id));
  g.encDeck=[{...card,fixedSeverity:config.severity},...['EN077','EN078'].map(id=>structuredClone(ENCS.find(entry=>entry.id===id)))];
  g.encDiscard=[];g.activeEncounter320=null;g.campaign.c5Doomtide=2;
  (g.campaign.factionReputation3342??={}).beaconOrder=config.trusted?3:2;
  render();return;
 }
 const origin=g.tiles['0,0'];origin.enemies=[];origin.special='None';origin.ongoing='None';origin.edges={N:true,E:true,S:true,W:true};
 const token='AUTHORED-REPUTATION-FIXTURE';
 // Restore a legitimate almost-finished combat: every authored enemy remains
 // alive at one Health. Actual Basic Attack callbacks must defeat each one.
 if(config.enemies.length&&config.id!=='EN004'){
  g.activeEncounter320={token,id:card.id,name:card.name,severity:config.severity,origin:{x:0,y:0},reward:card.reward,failure:card.failure};
  origin.enemies=config.enemies.map(id=>({...encounterEnemy320(id),hp:1,encounterToken:token}));
  g.encDiscard.push(card);
 }else{g.activeEncounter320=null;g.encDeck=[card];g.encDiscard=[]}
 render();
}
async function setup(browser,server,online,config){
 const errors=[],contexts=[],pages=[],count=online?2:1,code=`REP${Date.now()}${Math.floor(Math.random()*10000)}`;
 try{
  for(let i=0;i<count;i++){const context=await browser.newContext();contexts.push(context);const page=await context.newPage();pages.push(page);await open(page,server.url,errors)}
  await pages[0].evaluate(({prepare,online,code,config})=>{const base=init;init=function(){const out=base.apply(this,arguments);(0,eval)('('+prepare+')')(config);return out};init(config.quest||'Q003',!online&&(config.spiritLanterns||config.oasisEcho||config.ascendantStrike||config.deepLooksBack)?['Aldric','Lyra']:['Aldric']);lobbySetMultiplayerControls(online?'remote':'local',code,'Aldric');lobbyClose();if(online){mpFreshNewGame32529=true;mpConnect()}},{prepare:prepareEncounter.toString(),online,code,config});
  if(online){
   await pages[0].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Aldric'));
   await pages[1].evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},code);await pages[1].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Lyra'));
   for(const p of pages)await p.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>pages[0].evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(count);
   await pages[0].evaluate(()=>partyStart32716());for(const p of pages)await p.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await pages[0].evaluate(()=>ascRoomTurn33618.claim());await pages[0].waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  for(const p of pages)await p.evaluate(()=>reputationPackets=[]);
  return {errors,contexts,pages,code,close:()=>Promise.allSettled(contexts.map(c=>c.close()))};
 }catch(error){await Promise.allSettled(contexts.map(c=>c.close()));throw error}
}

function warDrumsNativeView(game=g){
 const world=ascEnemyWorld1074;
 return {gold:game.gold,armed:ascScoutPatrol1061.warDrumsArmed(game),
  held:game.scoutPatrol1061?.warDrums?.card?.id??null,
  active:game.activeEncounter320?.id??null,discard:game.encDiscard.map(card=>card.id),
  enemies:game.tiles['0,0'].enemies.map(enemy=>({id:world.enemyId(enemy),boost:world.buffs(game,world.uid(game,enemy),'movement')}))};
}

for(const online of [false,true])for(const severity of [2,3,5,7])test(
 `EN016 actual War Drums printed Severity ${severity} in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN016',severity,warDrums:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  async function encounter(id,name){
   await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
   await actor.waitForFunction(id=>pEnc?.card?.id===id,id);
   await expect(actor.locator('#encName')).toHaveText(name);
   await actor.locator('#resolveEnc').click();
  }
  const observe=expected=>expect.poll(()=>actor.evaluate(warDrumsNativeView)).toMatchObject({gold:37,...expected});
  await encounter('EN016','War Drums in the Distance');
  if(severity===2)await observe({armed:false,held:null,active:null,discard:['EN016'],enemies:[]});
  else if(severity<7){
   await observe({armed:true,held:'EN016',active:null,discard:[],enemies:[]});
   await encounter('EN001','Goblin Roadblock');
   await observe({armed:false,held:'EN016',active:'EN001',discard:[],enemies:severity===3?
    [{id:'E001',boost:1}]:[{id:'E001',boost:0},{id:'E008',boost:0}]});
  }else await observe({armed:false,held:null,active:'EN016',discard:[],enemies:Array.from(
   online?['E008','E001','E001']:['E008','E001'],id=>({id,boost:0}))});
  if(peer)expect(await peer.evaluate(warDrumsNativeView,await canonical(peer))).toEqual(await actor.evaluate(warDrumsNativeView));
  expect(room.errors).toEqual([]);
  await info.attach('war-drums-native-receipt',{contentType:'application/json',body:JSON.stringify({severity,online,
   outcome:await actor.evaluate(warDrumsNativeView)})});
 }finally{if(room)await room.close();await server.close()}
});

function crossbowsAboveView(game=g){
 return {health:[game.hp,game.lyra.hp],gold:game.gold,enemies:game.tiles['0,0'].enemies.map(enemy=>ascEnemyWorld1074.enemyId(enemy)),
  active:game.activeEncounter320?.id||null,
  physical:[...game.encDiscard.map(card=>[card.id,card.uid])],
  held:Object.values(game.printedHazardCombat1070||{}).find(row=>row.cardId==='EN032')?.card?.uid||null};
}
for(const online of [false,true])test(`EN032 actual Crossbows Above ${online?'room rolls one pre-setup hit':'solo pays the final Attack and settles one Gold reward'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  const config=online?{site:'L066',quest:'Q016',severity:5}:{site:'L052',quest:'Q013',severity:2};
  room=await setup(browser,server,online,{...config,id:'EN032',crossbowsAbove:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const before=await actor.evaluate(crossbowsAboveView);
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN032'&&pEnc.card.uid==='native-crossbows-above');
  await expect(actor.locator('#encName')).toHaveText('Crossbows Above');
  await actor.locator('#resolveEnc').click();
  const expected={gold:37,enemies:online?['E034','E034','E033']:['E034'],active:'EN032',
   physical:[],held:'native-crossbows-above'};
  await expect.poll(()=>actor.evaluate(crossbowsAboveView)).toMatchObject(expected);
  const opened=await actor.evaluate(crossbowsAboveView);
  expect(before.health.map((hp,index)=>hp-opened.health[index]).sort()).toEqual([0,Number(online)]);
  if(peer){
   expect(await peer.evaluate(crossbowsAboveView,await canonical(peer))).toEqual(opened);
  }else{
   const beforeAttack=await actor.evaluate(()=>g.actions);
   await actor.locator('#attack').click();
   const dragon=actor.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike'});
   await dragon.getByRole('button',{name:'Keep normal Attack',exact:true}).click();
   await expect.poll(()=>actor.evaluate(crossbowsAboveView)).toEqual({
    health:before.health,gold:57,enemies:[],active:null,physical:[['EN032','native-crossbows-above']],held:null
   });
   expect(await actor.evaluate(()=>g.actions)).toBe(beforeAttack-1);
  }
  expect(room.errors).toEqual([]);
  await info.attach('crossbows-above-native-receipt',{contentType:'application/json',body:JSON.stringify({
   config,online,before,opened,settled:await actor.evaluate(crossbowsAboveView)
  })});
 }finally{if(room)await room.close();await server.close();}
});

for(const online of [false,true])test(`WE005 Curfew actual noncombat then first Urban Crossbows Above in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN032',site:'L069',quest:'Q014',severity:2,crossbowsAbove:true,curfew:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const observe=game=>game.valewatchCurfewWE005??null;
  const travel=async(id,name)=>{
   await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
   await actor.waitForFunction(id=>pEnc?.card?.id===id,id);
   await expect(actor.locator('#encName')).toHaveText(name);
   await actor.locator('#resolveEnc').click();
   await actor.waitForFunction(()=>!pEnc);
  };
  const before=await actor.evaluate(crossbowsAboveView);
  await travel('EN033','Watch Checkpoint');
  const passing=await actor.evaluate(crossbowsAboveView);
  expect(passing).toEqual({...before,physical:[['EN033','native-curfew-pass']]});
  expect(await actor.evaluate(()=>g.valewatchCurfewWE005??null)).toBeNull();
  if(peer)expect(observe(await canonical(peer))).toBeNull();
  await travel('EN032','Crossbows Above');
  const active={...passing,enemies:['E034','E033'],active:'EN032',held:'native-crossbows-above'};
  await expect.poll(()=>actor.evaluate(crossbowsAboveView)).toEqual(active);
  const receipt=await actor.evaluate(()=>g.valewatchCurfewWE005);
  expect(receipt).toMatch(/^Q014:/);
  if(peer){
   const saved=await canonical(peer);
   expect(await peer.evaluate(crossbowsAboveView,saved)).toEqual(active);
   expect(observe(saved)).toEqual(receipt);
  }
  expect(room.errors).toEqual([]);
  await info.attach('valewatch-curfew-native-receipt',{contentType:'application/json',body:JSON.stringify({online,passing,active,receipt})});
 }finally{if(room)await room.close();await server.close();}
});

function crownGateSuspicionView(game=g){
 const read=tile=>tile.enemies.map(enemy=>ascEnemyWorld1074.enemyId(enemy));
 return {
  suspicion:game.campaign.genericQuest.counters.suspicion,queued:!!game.partyResourceSources1058?.extra1058?.suspicionReinforcement,
  used:!!game.campaign.genericQuest.flags.suspicion3Spawned,ward:read(game.tiles['0,0']),gate:read(game.tiles['0,-1']),
  gold:game.gold,active:game.activeEncounter320?.id||null
 };
}
for(const online of [false,true])test(`EN032 WE006 actual paid threshold defeat sends the queued Veiled Agent through Crown Gate in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN032',site:'L066',quest:'Q016',severity:2,crossbowsAbove:true,crownGate:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  expect(await actor.evaluate(()=>ascEnemyWorld1074.openRevealedConnection(g,'0,0','0,-1'))).toBe(true);
  const declineFirstVisit=actor.locator('#firstVisitDialog1061[open]').getByRole('button',{name:'Decline this feature',exact:true});
  const travel=async(id,name)=>{
   if(!online&&await declineFirstVisit.isVisible())await declineFirstVisit.click();
   await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
   await actor.waitForFunction(id=>pEnc?.card?.id===id,id);
   await expect(actor.locator('#encName')).toHaveText(name);
   if(!online&&await declineFirstVisit.isVisible())await declineFirstVisit.click();
   await actor.locator('#resolveEnc').click();
   await actor.waitForFunction(()=>!pEnc);
  };
  await travel('EN035','Quiet Crown Cell');
  await expect.poll(()=>actor.evaluate(crownGateSuspicionView)).toMatchObject({suspicion:2,queued:false,used:false,ward:['E035'],gate:[]});
  const actions=await actor.evaluate(()=>g.actions);
  await actor.locator('#attack').click();
  const dragonStrike=actor.getByRole('dialog',{name:'Dragonsteel Longsword — Dragon Strike'})
   .getByRole('button',{name:'Use Dragon Strike',exact:true});
  await expect.poll(async()=>await dragonStrike.isVisible()||(await actor.evaluate(crownGateSuspicionView)).queued).toBe(true);
  if(await dragonStrike.isVisible())await dragonStrike.click();
  const queued={suspicion:3,queued:true,used:false,ward:[],gate:[],gold:62,active:null};
  await expect.poll(()=>actor.evaluate(crownGateSuspicionView)).toEqual(queued);
  expect(await actor.evaluate(()=>g.actions)).toBe(actions-1);
  await travel('EN032','Crossbows Above');
  const opened={...queued,queued:false,used:true,ward:['E034'],gate:['E036'],active:'EN032'};
  await expect.poll(()=>actor.evaluate(crownGateSuspicionView)).toEqual(opened);
  if(peer)expect(await peer.evaluate(crownGateSuspicionView,await canonical(peer))).toEqual(opened);
  expect(room.errors).toEqual([]);
  await info.attach('crown-gate-suspicion-native-receipt',{contentType:'application/json',body:JSON.stringify({online,queued,opened})});
 }finally{if(room)await room.close();await server.close();}
});

function spiritLanternsView(game=g){
 const S=ascStatusRules33627;
 return {guarded:S.has(game.lyra,'Guarded'),inspired:S.has(game,'Inspired'),ownerGuarded:S.has(game,'Guarded'),
  hp:game.hp,allyHp:game.lyra.hp,gold:game.gold,discard:game.encDiscard.map(card=>card.id),
  enemies:game.tiles['0,0'].enemies.length,loot:game.lootDeck};
}

for(const online of [false,true])for(const allied of [false,true])test(
 `EN074 actual Spirit Lanterns ${allied?'gives chosen Statuses and allied recovery':'gives Guarded without allied recovery'} in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN074',severity:allied?7:1,quest:allied?'Q045':'Q043',spiritLanterns:true,allied});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const before=await actor.evaluate(spiritLanternsView);
  expect(before).toEqual({guarded:false,inspired:false,ownerGuarded:false,hp:8,allyHp:5,gold:37,discard:[],enemies:0,loot:['LT001']});
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN074');
  await actor.locator('#resolveEnc').click();
  const dialog=actor.getByRole('dialog',{name:'Spirit Lanterns'});
  if(allied){
   await expect(dialog).toContainText('Choose Aldric’s Status');
   await dialog.getByRole('button',{name:'Inspired',exact:true}).click();
   await expect(dialog).toContainText('Choose Lyra’s Status');
   await dialog.getByRole('button',{name:'Guarded',exact:true}).click();
   await expect(dialog).toContainText('Free Spirits Allied');
   await expect(dialog.getByRole('button',{name:'Decline recovery',exact:true})).toBeVisible();
  }else await expect(dialog).toContainText('Choose one Hero');
  if(peer)await expect(peer.getByRole('dialog',{name:'Spirit Lanterns'})).toHaveCount(0);
  await dialog.getByRole('button',{name:'Lyra',exact:true}).click();
  const expected={...before,guarded:true,inspired:allied,allyHp:5+Number(allied),discard:['EN074']};
  await expect.poll(()=>actor.evaluate(spiritLanternsView)).toEqual(expected);
  if(peer)expect(await peer.evaluate(spiritLanternsView,await canonical(peer))).toEqual(expected);
  expect(room.errors).toEqual([]);
  await info.attach('spirit-lanterns-native-receipt',{contentType:'application/json',body:JSON.stringify({allied,online,before,
   settled:await actor.evaluate(spiritLanternsView)})});
 }finally{if(room)await room.close();await server.close();}
});

function freewakeSloopView(game=g){
 const ids=cards=>(cards||[]).map(card=>card.uid||card.id);
 return {gold:game.gold,flood:game.tiles['0,0'].c56Flood===true,
  deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),
  heroDeck:ids(game.heroDeck),hand:ids(game.heroHand),heroDiscard:ids(game.heroDiscard)};
}

for(const online of [false,true])for(const hostile of [false,true])test(
 `EN079 actual Freewake Sloop ${hostile?'resolves Hostile with no rewards':'inspects two without moving the cards'} in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN079',severity:hostile?7:3,quest:'Q050',freewakeSloop:true,hostile});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  if(!online){
   const dockVisit=actor.locator('#firstVisitDialog1061[data-first-visit-feature1061="L168"]');
   await dockVisit.getByRole('button',{name:/Decline this feature|No eligible option/}).click();
   await expect(dockVisit).toHaveCount(0);
  }
  const before=await actor.evaluate(freewakeSloopView);
  expect(before).toMatchObject({gold:37,flood:true,deck:['EN079','EN077','EN078'],discard:[]});
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN079');
  await actor.locator('#resolveEnc').click();
  const dialog=actor.getByRole('dialog',{name:'Freewake Sloop'});
  if(!hostile)await dialog.getByRole('button',{name:'Inspect top 2 Encounter cards',exact:true}).click();
  const expected={...before,deck:['EN077','EN078'],discard:['EN079']};
  await expect.poll(()=>actor.evaluate(freewakeSloopView)).toEqual(expected);
  const message=hostile?'Hostile. No effect.':'Drowned Boarding Party / Reef Stalkers';
  await expect.poll(()=>actor.evaluate(message=>g.adventureLog.some(line=>String(line).includes(message)),message)).toBe(true);
  await expect(dialog).toHaveCount(0);
  if(peer)expect(await peer.evaluate(freewakeSloopView,await canonical(peer))).toEqual(expected);
  expect(room.errors).toEqual([]);
  await info.attach('freewake-sloop-native-receipt',{contentType:'application/json',body:JSON.stringify({online,hostile,before,
   settled:await actor.evaluate(freewakeSloopView)})});
 }finally{if(room)await room.close();await server.close();}
});

async function envelope(page){
 const at=await page.evaluate(()=>{const at=reputationPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(at=>reputationPackets.slice(at).some(message=>message.type==='ROOM_STATE'),at);
 return page.evaluate(at=>reputationPackets.slice(at).find(message=>message.type==='ROOM_STATE'),at);
}
test('Encounter completion: a final-Action kill closes canonical combat and cannot be reopened by delayed compatibility snapshots',{timeout:90000},async({browser},info)=>{
 const server=await isolatedServer(),config={id:'EN008',severity:7,reputation:2,gold:15,loot:0,enemies:['E006','E001','E001']};let room;
 try{
  room=await setup(browser,server,true,config);let actor=room.pages[0];
  const before=await envelope(actor),original=structuredClone(before.data.game.activeEncounter320);expect(original.token).toBeTruthy();expect(before.data.game.gold).toBe(37);expect(before.data.game.reputation).toBe(0);
  // Delay only the legacy metadata snapshot channel. Real turn, combat and
  // resource commands keep their normal native browser/WebSocket paths.
  for(const page of room.pages)await page.evaluate(()=>{window.heldCompletionPatches33627=[];const before=mpSend;mpSend=function(type,data){if(type==='STATE'||type==='GAME_PATCH_3322'){heldCompletionPatches33627.push({type,active:data?.game?.activeEncounter320?.token||data?.state?.game?.activeEncounter320?.token||null});return false}return before.apply(this,arguments)}});
  for(let count=3;count>0;count--){
   await expect(actor.locator('#attack')).toBeEnabled();await actor.locator('#attack').click();
   // Inspect through the peer: an ordinary REQUEST_STATE reply to the actor
   // would intentionally replace its still-uncommitted compatibility fields.
   await expect.poll(async()=>{const saved=await canonical(room.pages[1]);return saved.tiles['0,0'].enemies.length}).toBe(count-1);
  }
  await expect.poll(()=>actor.evaluate(()=>g.heroKills3259?.Aldric||0)).toBe(3);
  const actorKillsBeforeFlush=await actor.evaluate(()=>g.heroKills3259.Aldric);
  let settled=await envelope(room.pages[1]);const game=settled.data.game;
  expect(game.activeEncounter320).toBeNull();expect(game.gold).toBe(52);expect(game.reputation).toBe(2);expect(game.lootDeck).toEqual(['LT001']);expect(game.roomAuthority3300.actions.Aldric).toBe(0);expect(game.roomAuthority3300.turnHero).toBeNull();
  for(const page of room.pages)await expect.poll(()=>page.evaluate(()=>({active:!!g.activeEncounter320,gold:g.gold,reputation:g.reputation,enemies:g.tiles['0,0'].enemies.length}))).toEqual({active:false,gold:52,reputation:2,enemies:0});
  // Release one current metadata snapshot after the canonical combat settles.
  // The server must retain the actual callback's kill credit, without inferring
  // that the command sender always owns the defeated Enemy.
  const flushedAt=await actor.evaluate(base=>{const at=reputationPackets.length;mpSocket.send(JSON.stringify({type:'GAME_PATCH_3322',room:mpRoom,from:mpRole,data:{baseRevision:base,state:serializableGameState(),questEpoch33626:Number(g.questTransitionAuthority33626?.epoch||0)}}));return at},settled.revision);
  await actor.waitForFunction(({at,base})=>reputationPackets.slice(at).some(message=>message.type==='STATE'&&Number(message.revision)>base),{at:flushedAt,base:settled.revision});
  settled=await envelope(room.pages[1]);expect(settled.data.game.heroKills3259.Aldric).toBe(3);
  for(const page of room.pages)expect(await page.evaluate(()=>g.heroKills3259.Aldric)).toBe(3);
  const stale=structuredClone(settled.data);stale.game.activeEncounter320=original;delete stale.game.encounterCompletionAuthority33627;
  const at=await actor.evaluate(({state,base})=>{const at=reputationPackets.length;mpSocket.send(JSON.stringify({type:'GAME_PATCH_3322',room:mpRoom,from:mpRole,data:{baseRevision:base,state,questEpoch33626:Number(g.questTransitionAuthority33626?.epoch||0)}}));return at},{state:stale,base:settled.revision});
  await actor.waitForFunction(({at,base})=>reputationPackets.slice(at).some(message=>message.type==='STATE'&&Number(message.revision)>base),{at,base:settled.revision});
  const protectedState=(await envelope(actor)).data.game;expect(protectedState.activeEncounter320).toBeNull();expect(protectedState.gold).toBe(52);expect(protectedState.reputation).toBe(2);expect(protectedState.tiles['0,0'].enemies).toHaveLength(0);expect(protectedState.heroKills3259.Aldric).toBe(3);
  await actor.close();actor=await room.contexts[0].newPage();room.pages[0]=actor;await open(actor,server.url,room.errors);await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');mpConnect()},room.code);await actor.waitForFunction(()=>mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
  const rejoined=(await envelope(actor)).data.game;expect(rejoined.activeEncounter320).toBeNull();expect(rejoined.gold).toBe(52);expect(rejoined.reputation).toBe(2);expect(rejoined.tiles['0,0'].enemies).toHaveLength(0);expect(rejoined.heroKills3259.Aldric).toBe(3);
  const snapshot=await actor.evaluate(()=>({gold:g.gold,reputation:g.reputation}));await actor.evaluate(()=>encounterCompletion320());expect(await actor.evaluate(()=>({gold:g.gold,reputation:g.reputation}))).toEqual(snapshot);expect(room.errors).toEqual([]);
  await info.attach('encounter-completion-metadata',{body:JSON.stringify({token:original.token,settled:{active:game.activeEncounter320,gold:game.gold,reputation:game.reputation,actions:game.roomAuthority3300.actions.Aldric},killCredit:{actorBeforeFlush:actorKillsBeforeFlush,canonicalAfterFlush:settled.data.game.heroKills3259.Aldric},protected:{active:protectedState.activeEncounter320,gold:protectedState.gold,reputation:protectedState.reputation,kills:protectedState.heroKills3259.Aldric},rejoined:{active:rejoined.activeEncounter320,gold:rejoined.gold,reputation:rejoined.reputation,kills:rejoined.heroKills3259.Aldric}}),contentType:'application/json'});
 }finally{await info.attach('isolated-completion-server',{body:server.log(),contentType:'text/plain'});if(room)await room.close();await server.close()}
});

function clearHorizonView(game=g){
 const ids=cards=>(cards||[]).map(card=>card.uid||card.id);
 return {gold:game.gold,health:game.hp,gale:game.tiles['0,0'].c56Gale===true,
  flood:game.tiles['0,-1']?.c56Flood===true,deck:game.encDeck.map(card=>card.id),
  discard:game.encDiscard.map(card=>card.id),heroDeck:ids(game.heroDeck),hand:ids(game.heroHand)};
}

for(const online of [false,true])for(const trusted of [false,true])test(
 `EN089 actual Clear Horizon ${trusted?'improves the band and clears one chosen marker':'inspects only the top Encounter'} in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  const severity=trusted?3:1;
  room=await setup(browser,server,online,{id:'EN089',severity,quest:trusted?'Q057':'Q052',clearHorizon:true,trusted});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const before=await actor.evaluate(clearHorizonView);
  expect(before).toMatchObject({gold:37,gale:true,flood:trusted,deck:['EN089','EN077','EN078'],discard:[]});
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN089');
  expect(await actor.evaluate(()=>pEnc.severity)).toBe(severity);
  await actor.locator('#resolveEnc').click();
  const dialog=actor.getByRole('dialog',{name:'Clear Horizon'});
  if(trusted){
   await expect(dialog.getByRole('button',{name:'Undertow Channel — Flood',exact:true})).toBeVisible();
   await dialog.getByRole('button',{name:'Maelstrom Rim — Gale',exact:true}).click();
  }
  const expected={...before,gale:!trusted,deck:['EN077','EN078'],discard:['EN089']};
  await expect.poll(()=>actor.evaluate(clearHorizonView)).toEqual(expected);
  const receipt=trusted?'Beacon Order standing improves the reward by one band.':'Top Encounter: Drowned Boarding Party';
  await expect.poll(()=>actor.evaluate(receipt=>g.adventureLog.some(line=>String(line).includes(receipt)),receipt)).toBe(true);
  await expect(dialog).toHaveCount(0);
  if(peer)expect(await peer.evaluate(clearHorizonView,await canonical(peer))).toEqual(expected);
  expect(room.errors).toEqual([]);
  await info.attach('clear-horizon-native-receipt',{contentType:'application/json',body:JSON.stringify({online,trusted,severity,before,
   settled:await actor.evaluate(clearHorizonView)})});
 }finally{if(room)await room.close();await server.close();}
});

function oasisEchoView(game=g){
 const statuses=unit=>unit.conditions.map(ascStatusRules33627.name).sort();
 return {site:game.tiles['0,0'].id,remote:[game.lyra.x,game.lyra.y],hp:[game.hp,game.lyra.hp],
  gold:game.gold,actions:game.actions,conditions:[statuses(game),statuses(game.lyra)],
  deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id)};
}

for(const online of [false,true])for(const severity of [5,7])test(
 `EN096 actual Oasis Echo ${severity===5?'cleanses only the local Hero':'heals and cleanses separated Heroes'} in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN096',severity,quest:'Q065',oasisEcho:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const before=await actor.evaluate(oasisEchoView);
  expect(before).toMatchObject({site:'L220',remote:[0,-1],hp:[7,4],gold:37,
   conditions:[['Bleeding','Guarded','Weakened'],['Poisoned']],deck:['EN096'],discard:[]});
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await actor.waitForFunction(()=>pEnc?.card?.id==='EN096');
  await actor.locator('#resolveEnc').click();
  const choice=actor.getByRole('dialog',{name:'Oasis Echo'});
  await choice.getByRole('button',{name:'Bleeding',exact:true}).click();
  await expect(choice).toHaveCount(0);
  const expected={...before,deck:[],discard:['EN096'],hp:severity===5?before.hp:before.hp.map(hp=>hp+1),
   conditions:[['Guarded','Weakened'],severity===5?['Poisoned']:[]]};
  await expect.poll(()=>actor.evaluate(oasisEchoView)).toEqual(expected);
  if(peer)expect(await peer.evaluate(oasisEchoView,await canonical(peer))).toEqual(expected);
  expect(room.errors).toEqual([]);
  await info.attach('oasis-echo-native-receipt',{contentType:'application/json',body:JSON.stringify({online,severity,before,
   settled:await actor.evaluate(oasisEchoView)})});
 }finally{if(room)await room.close();await server.close()}
});

function quietRoadView(game=g){
 const ids=cards=>(cards||[]).map(card=>card.uid||card.id);
 return {hp:game.hp,actions:game.actions,conditions:game.conditions.map(ascStatusRules33627.name).sort(),
  rations:game.inventory.Aldric.filter(item=>item.id==='LT012').map(item=>item.qty),lootDiscard:game.lootDiscard,
  deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),
  hand:ids(game.heroHand),heroDeck:ids(game.heroDeck),bonus:game.searchNextEncounterMod||0,
  restTurn:game.mechanics33621?.heroes?.Aldric?.restTurn||null};
}

for(const online of [false,true])for(const severity of [3,7])test(
 `EN030 actual Quiet Road ${severity===3?'resolves a full free Rest':'reserves one bonus for the next rolled Travel'} in ${online?'two clients':'solo'}`,
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN030',severity,quest:'Q003',quietRoad:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const before=await actor.evaluate(quietRoadView);
  expect(before).toMatchObject({conditions:['Poisoned','Regrouped','Shaken'],rations:[1],lootDiscard:[],
   deck:['EN030','EN028','EN020'],discard:[],bonus:0,restTurn:null});
  expect(before.hp).toBeLessThanOrEqual(7);
  const draw=async id=>{
   await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
   await actor.waitForFunction(wanted=>pEnc?.card?.id===wanted,id);
   return actor.evaluate(()=>({severity:pEnc.severity,base:pEnc.baseRoll,mode:pEnc.severityMode}));
  };
  expect(await draw('EN030')).toMatchObject({severity,mode:'fixed'});
  await actor.locator('#resolveEnc').click();
  if(severity===3)await actor.getByRole('dialog',{name:'Quiet Road'}).getByRole('button',{name:'Aldric',exact:true}).click();
  const expected={...before,deck:['EN028','EN020'],discard:['EN030'],hp:before.hp+(severity===3?5:2)};
  if(severity===3)Object.assign(expected,{conditions:['Poisoned'],rations:[],lootDiscard:['LT012'],
   hand:[...before.hand,before.heroDeck[0]],heroDeck:before.heroDeck.slice(1),restTurn:expect.stringMatching(/^2:/)});
  else expected.bonus=1;
  await expect.poll(()=>actor.evaluate(quietRoadView)).toEqual(expected);
  const after=await actor.evaluate(quietRoadView);
  if(peer)expect(await peer.evaluate(quietRoadView,await canonical(peer))).toEqual(after);
  let fixed=null,rolled=null;
  if(severity===7){
   fixed=await draw('EN028');expect(fixed).toMatchObject({severity:1,mode:'fixed'});
   expect((await actor.evaluate(quietRoadView)).bonus).toBe(1);
   await actor.locator('#resolveEnc').click();
   await actor.waitForFunction(()=>!pEnc);
   rolled=await draw('EN020');expect(rolled).toEqual({severity:rolled.base+2,base:rolled.base,mode:'rolled'});
   expect((await actor.evaluate(quietRoadView)).bonus).toBe(0);
   if(peer)expect((await canonical(peer)).searchNextEncounterMod).toBe(0);
  }
  expect(room.errors).toEqual([]);
  await info.attach('quiet-road-native-receipt',{contentType:'application/json',body:JSON.stringify({online,severity,before,after,fixed,rolled})});
 }finally{if(room)await room.close();await server.close()}
});


function bladeResolveView(game=g){
 return {site:game.tiles['0,0'].id,health:game.hp,protected:ascStatusRules33627.has(game,'Protected'),
  weapon:game.equipped.Aldric.Weapon,count:game.inventory.Aldric.filter(row=>row.id==='EQ012').map(row=>row.qty),
  stock:game.equipmentDecks['Legendary Artifact'],deck:game.encDeck.map(row=>row.id),
  discard:game.encDiscard.map(row=>row.id),receipt:game.bladeResolve1061??null};
}

for(const online of [false,true])for(const protectedHit of [false,true])test(
 'EQ012 actual Hero’s Resolve '+(protectedHit?'stays ready behind Protected':'survives lethal Magma Vent')+(online?' in a room':' in solo'),
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN056',severity:1,quest:'Q029',bladeResolve:true,protected:protectedHit});
  const [owner,peer]=room.pages;
  await owner.waitForFunction(()=>window.ascEncounterEffectsRuntime1070?.ready());
  const before=await owner.evaluate(bladeResolveView);
  expect(before).toEqual({site:'L106',health:1,protected:protectedHit,weapon:'EQ012',count:[1],stock:[],
   deck:['EN056'],discard:[],receipt:null});
  await owner.evaluate(()=>startEncounter('First Visit',{x:0,y:0,hero:'Aldric',firstVisitTileKey:'0,0'}));
  await owner.waitForFunction(()=>pEnc?.card?.id==='EN056');
  await expect(owner.locator('#encName')).toHaveText('Magma Vent');
  await owner.locator('#resolveEnc').click();
  await owner.waitForFunction(()=>!pEnc);
  const after=await owner.evaluate(bladeResolveView);
  expect(after).toEqual({...before,protected:false,deck:[],discard:['EN056'],
   receipt:protectedHit?null:{hero:'Aldric',scope:expect.any(String),encounter:expect.stringMatching(/^Q029:.*:\d+$/)}});
  if(peer)expect(await peer.evaluate(bladeResolveView,await canonical(peer))).toEqual(after);
  expect(room.errors).toEqual([]);
  await info.attach('eq012-hero-resolve-native',{contentType:'application/json',body:JSON.stringify({online,protectedHit,before,after})});
 }finally{if(room)await room.close();await server.close()}
});


function ascendantStrikeView(game=g){
 const receipt=game.enemyRules1074?.receipts?.encounterPiercing1061?.artifact?.EQ012||{};
 return {actions:game.actions,heroResolve:game.bladeResolve1061??null,uses:Object.keys(receipt),
  weapon:game.equipped.Aldric.Weapon,enemies:Object.fromEntries(game.tiles['0,0'].enemies.map(enemy=>
   [enemyId322(enemy),{health:enemy.hp,protected:ascStatusRules33627.has(enemy,'Protected')}]))};
}

for(const online of [false,true])test('EQ012 actual Ascendant Strike gives a named once-per-Encounter Basic Attack '+(online?'in a room':'in solo'),
 {timeout:45000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN001',quest:'Q003',ascendantStrike:true});
  const [owner,peer]=room.pages;
  await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  const before=await owner.evaluate(ascendantStrikeView);
  const stats=await owner.evaluate(()=>({attack:aldricBaseAttackValue(),armor:effArmor(g.tiles['0,0'].enemies[0])}));
  expect(stats).toMatchObject({armor:8});
  expect(before).toEqual({actions:3,heroResolve:null,uses:[],weapon:'EQ012',
   enemies:{E001:{health:26,protected:false},E002:{health:26,protected:true}}});
  const button=owner.locator('#attack');
  const choice=owner.getByRole('dialog',{name:'Blade of Ascendance — Ascendant Strike',exact:true});
  const chooseTarget=async(name)=>{
   await button.click();
   await owner.getByRole('dialog',{name:'Choose attack target',exact:true}).getByRole('button',{name,exact:true}).click();
  };
  await chooseTarget('Goblin Raider');
  await expect(choice).toBeVisible();
  expect(await owner.evaluate(ascendantStrikeView)).toEqual(before);
  await choice.getByRole('button',{name:'Cancel Attack',exact:true}).click();
  await expect(choice).toBeHidden();
  expect(await owner.evaluate(ascendantStrikeView)).toEqual(before);
  await chooseTarget('Goblin Raider');
  await choice.getByRole('button',{name:'Keep normal Attack',exact:true}).click();
  const plain=Math.max(1,stats.attack-stats.armor);
  const normal={...before,actions:2,enemies:{...before.enemies,E001:{health:26-plain,protected:false}}};
  await expect.poll(()=>owner.evaluate(ascendantStrikeView)).toEqual(normal);
  if(peer)expect(await peer.evaluate(ascendantStrikeView,await canonical(peer))).toEqual(normal);
  await chooseTarget('Goblin Archer');
  await expect(choice).toBeVisible();
  expect(await owner.evaluate(ascendantStrikeView)).toEqual(normal);
  await choice.getByRole('button',{name:'Use Ascendant Strike',exact:true}).click();
  const bypass={...normal,actions:1,uses:[expect.any(String)],
   enemies:{...normal.enemies,E002:{health:26-Math.max(1,stats.attack)+1,protected:false}}};
  await expect.poll(()=>owner.evaluate(ascendantStrikeView)).toEqual(bypass);
  const chosen=await owner.evaluate(ascendantStrikeView);
  if(peer)expect(await peer.evaluate(ascendantStrikeView,await canonical(peer))).toEqual(chosen);
  await chooseTarget('Goblin Raider');
  await expect(choice).toHaveCount(0);
  const final={...chosen,actions:0,enemies:{...chosen.enemies,E001:{health:26-2*plain,protected:false}}};
  await expect.poll(()=>owner.evaluate(ascendantStrikeView)).toEqual(final);
  if(peer)expect(await peer.evaluate(ascendantStrikeView,await canonical(peer))).toEqual(final);
  expect(room.errors).toEqual([]);
  await info.attach('eq012-ascendant-strike-native',{contentType:'application/json',
   body:JSON.stringify({online,stats,before,normal,chosen,final})});
 }finally{if(room)await room.close();await server.close()}
});



function deepLooksBackView(game=g){
 const status=ascStatusRules33627;
 return {
  lore:game.partyLore1058,
  inspired:[status.has(game,'Inspired'),status.has(game.lyra,'Inspired')],
  hands:[game.heroHand.map(card=>card.uid),game.lyraHand.map(card=>card.uid)],
  discards:[game.heroDiscard.map(card=>card.uid),game.lyraDiscard.map(card=>card.uid)],
  encounterStock:game.encDeck.map(card=>card.uid),encounterDiscard:game.encDiscard.map(card=>card.uid),
 };
}

for(const online of [false,true])test(
 `EN090 actual The Deep Looks Back gives each Hero a named discard or Condition choice in ${online?'two clients':'solo'}`,
 {timeout:50000},async({browser},info)=>{
 const server=await isolatedServer();let room;
 try{
  room=await setup(browser,server,online,{id:'EN090',quest:'Q057',deepLooksBack:true});
  const [actor,peer]=room.pages;
  await actor.waitForFunction(()=>ascEncounterEffectsRuntime1070?.ready());
  const declinePeerArrival=async()=>{
   const arrival=peer?.locator('dialog#firstVisitDialog1061[data-first-visit-feature1061="L186"][open]');
   if(!arrival||!await arrival.isVisible())return;
   await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(arrival).toBeHidden();
  };
  // The prepared Sea site can offer the prior optional Arrival in the other tab.
  await declinePeerArrival();
  const before=await actor.evaluate(deepLooksBackView);
  expect(before).toEqual({lore:0,inspired:[true,true],hands:[['native-en090-shield'],['native-en090-quick']],
   discards:[[],[]],encounterStock:['native-en090-original'],encounterDiscard:[]});
  await actor.evaluate(()=>startEncounter('Travel',{x:0,y:0,hero:'Aldric'}));
  await actor.waitForFunction(()=>pEnc?.card?.uid==='native-en090-original'&&pEnc.severity===5);
  await actor.locator('#resolveEnc').click();
  const leaderChoice=actor.getByRole('dialog',{name:'The Deep Looks Back',exact:true});
  await expect(leaderChoice.getByRole('button',{name:'Quick Strike',exact:true})).toHaveCount(0);
  await leaderChoice.getByRole('button',{name:'Shield Bash',exact:true}).click();
  if(peer){
   const answer=peer.getByRole('button',{name:'Answer The Deep Looks Back',exact:true});
   await expect(answer).toBeVisible();
   await expect(actor.getByRole('button',{name:'Answer The Deep Looks Back',exact:true})).toHaveCount(0);
   const held=await peer.evaluate(deepLooksBackView,await canonical(peer));
   expect(held).toEqual({...before,encounterStock:[]});
   await declinePeerArrival();
   await answer.click();
  }
  const reply=(peer||actor).getByRole('dialog',{name:'The Deep Looks Back',exact:true});
  await expect(reply.getByRole('button',{name:'Quick Strike',exact:true})).toBeVisible();
  await expect(reply.getByRole('button',{name:'Shield Bash',exact:true})).toHaveCount(0);
  await reply.getByRole('button',{name:'Lose Inspired',exact:true}).click();
  const expected={...before,lore:1,inspired:[true,false],hands:[[],['native-en090-quick']],
   discards:[['native-en090-shield'],[]],encounterStock:[],encounterDiscard:['native-en090-original']};
  await expect.poll(()=>actor.evaluate(deepLooksBackView)).toEqual(expected);
  if(peer)expect(await peer.evaluate(deepLooksBackView,await canonical(peer))).toEqual(expected);
  expect(room.errors).toEqual([]);
  await info.attach('deep-looks-back-owned-native-receipt',{
   contentType:'application/json',body:JSON.stringify({online,before,after:await actor.evaluate(deepLooksBackView)}),
  });
 }finally{if(room)await room.close();await server.close();}
});
