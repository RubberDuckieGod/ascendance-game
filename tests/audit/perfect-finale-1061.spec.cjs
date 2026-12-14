const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {once}=require('node:events');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');

let server;
test.beforeAll(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-perfect-finale-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','ignore','pipe']});
 let error='';
 child.stderr.on('data',chunk=>error=(error+chunk).slice(-8000));
 const url='http://127.0.0.1:'+port+'/';
 server={url,directory,async close(){
  if(child.exitCode===null&&child.signalCode===null){const exit=once(child,'exit');child.kill('SIGTERM');await exit}
  fs.rmSync(directory,{recursive:true,force:true});
 }};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(error);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>server?.close());

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascHealingSummons33627&&window.ascEnemyRuntime1074?.ready());
}
async function connect(page,room,hero,fresh=false){
 await page.evaluate(({room,hero,fresh})=>{
  lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=fresh;mpConnect();
 },{room,hero,fresh});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected());
}
function arrange(tempo=false,vanguard=false,earlyFinish=false){
 const start=g.tiles['0,0'];
 Object.assign(start,{name:'Finale start',traits:[],special:'None.',reveal:'None.',ongoing:'None.',visited:true,enc:false,
  edges:{N:false,S:true,E:true,W:false},enemies:[]});
 const tile=(id,name,edges)=>({...structuredClone(start),id,name,edges:{N:false,S:false,E:false,W:false,...edges}});
 g.tiles['1,0']=tile('L001','Finale east',{E:true,W:true});
 g.tiles['2,0']=tile('L003','Finale distant',{W:true});
 g.tiles['0,1']=tile('L005','Finale south',{N:true});
 const enemy=(id,name,hp)=>({...encounterEnemy320(id),name,hp,max:hp,maxHp:hp,armor:0,conditions:[],traits:[]});
 const eastHp=tempo?7:4;
 g.tiles['1,0'].enemies=[enemy('E001','East enemy',eastHp)];
 if(!earlyFinish)g.tiles['1,0'].enemies.push(enemy('E004','Second East enemy',eastHp));
 g.tiles['2,0'].enemies=[enemy('E002','Distant enemy',50),enemy('E005','Fourth enemy',50)];
 g.tiles['0,1'].enemies=[enemy('E003','South enemy',50)];
 g.levels.Lucien=1;g.xp.Lucien=0;
 g.equipped.Lucien={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:tempo?['EQ143']:[]};
 if(vanguard){
  g.levels.Lucien=2;g.xp.Lucien=200;
  g.inventory.Lucien.push({id:'EQ011',key:'equipment:EQ011',kind:'equipment',qty:1});
  g.equipped.Lucien.Weapon='EQ011';
 }
 const cards=HERO_RUNTIME_CARDS.Lucien,card=cards.find(c=>c.id==='H015-020'),other=cards.filter(c=>c.id!==card.id).slice(0,7);
 Object.assign(runtimeHeroState('Lucien'),{x:0,y:0,actions:3,conditions:[],discard:[],hand:[{...card,uid:'physical-finale'},
  ...other.slice(0,4).map((c,i)=>({...c,uid:'opening-'+i}))],deck:other.slice(4).map((c,i)=>({...c,uid:'deck-'+i}))});
 g.activeHero='Lucien';render();
}
function state(){
 const b=runtimeHeroState('Lucien'),pending=b.perfectFinale1061;
 return {actions:b.actions,x:b.x,y:b.y,hand:b.hand.some(c=>c.uid==='physical-finale'),
  discard:b.discard.filter(c=>c.uid==='physical-finale').length,used:g.asc329?.used?.['Q003:H015-020']===true,
  sequence:pending?{steps:pending.steps,attacked:pending.attacked.length}:null,
  tempo:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.Lucien?.EQ143??null,
  hp:Object.fromEntries(Object.values(g.tiles).flatMap(t=>t.enemies.map(e=>[e.name,e.hp])))};
}

for(const mode of ['solo','room'])for(const variant of [null,'EQ143','EQ011',...(mode==='room'?['early Finish']:[])])test(variant==='EQ011'?
 `EQ011 Heavy Swing blocks post-Attack Fancy Footwork and keeps the paid Perfect Finale sequence in ${mode}`:
 variant==='EQ143'? `EQ143 Perfect Finale preserves Tempo across its three selected enemies in ${mode}`:
 variant==='early Finish'?'H015-020 hosted Perfect Finale can Finish after one paid Move and one Attack':
 `H015-020 Perfect Finale preserves its exact paid sequence in ${mode}`,async({page,browser},info)=>{
 const tempo=variant==='EQ143',vanguard=variant==='EQ011',earlyFinish=variant==='early Finish';
 test.setTimeout(120000);
 const other=mode==='room'?await browser.newContext():null;
 const peer=other?await other.newPage():null;
 const roomCode=('FINALE-'+randomUUID().slice(0,12)).toUpperCase();
 const firstMove=page.getByRole('dialog',{name:/^Perfect Finale: choose the first connected/});
 page.on('dialog',dialog=>dialog.dismiss());
 try{
  await Promise.all([open(page),...(peer?[open(peer)]:[])]);
  await page.evaluate(({arrange,room,tempo,vanguard,earlyFinish})=>{
   if(room){const previous=init;init=function(){const out=previous.apply(this,arguments);(0,eval)('('+arrange+')')(tempo,vanguard,earlyFinish);return out};init('Q003',['Lucien'])}
   else{init('Q003',['Lucien','Aldric']);(0,eval)('('+arrange+')')(tempo,vanguard,earlyFinish);lobbyClose();render()}
  },{arrange:arrange.toString(),room:!!peer,tempo,vanguard,earlyFinish});
  if(peer){
   await connect(page,roomCode,'Lucien',true);await connect(peer,roomCode,'Aldric');
   peer.on('dialog',dialog=>dialog.dismiss());
   await expect.poll(()=>page.evaluate(()=>ascendancePartyLobby32759().players.map(p=>p.hero).sort()),{timeout:15000}).toEqual(['Aldric','Lucien']);
   await expect.poll(async()=>{
    for(const client of [page,peer])await client.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
    return page.evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).map(p=>p.hero).sort());
   },{timeout:15000}).toEqual(['Aldric','Lucien']);
   await page.evaluate(()=>partyStart32716());
   await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  }
  const play=page.locator('#runtimeHeroHand button').filter({hasText:'Perfect Finale'});
  const read=client=>client.evaluate(state);
  const waitFor=async(client,partial)=>expect.poll(()=>read(client),{timeout:10000}).toMatchObject(partial);
  const start=await read(page);
  expect(start).toMatchObject({actions:3,x:0,y:0,hand:true,discard:0,used:false,sequence:null,tempo:null});
  await play.click();
  await firstMove.getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await read(page)).toEqual(start);
  if(peer)expect(await read(peer)).toEqual(start);
  await play.click();
  await firstMove.getByRole('button',{name:'Finale east',exact:true}).click();
  const first={actions:0,x:1,y:0,hand:false,discard:1,used:true,sequence:{steps:1,attacked:0},tempo:null,hp:start.hp};
  await waitFor(page,first);
  if(peer){await waitFor(peer,first);await expect(peer.locator('[data-perfect-finale-enemy]')).toHaveCount(0)}
  await expect(page.locator('[data-perfect-finale-move]')).toHaveCount(0);
  await page.getByRole('button',{name:'Attack East enemy',exact:true}).click();
  await waitFor(page,{sequence:{steps:1,attacked:1}});
  expect((await read(page)).hp['East enemy']).toBeUndefined();
  const firstHit=await read(page),tempoReceipt=firstHit.tempo;
  if(tempo){
   const {id,round}=await page.evaluate(()=>ascHealingSummonsRules33627.perfectFinaleReceipt(g,'Lucien'));
   expect(tempoReceipt).toEqual({round,eventId:expect.any(String),finaleId:id,cardUid:'physical-finale'});
  }else expect(tempoReceipt).toBeNull();
  if(peer){
   await page.evaluate(()=>mpSocket.close());
   await page.waitForFunction(()=>!mpConnected());
   await open(page);await connect(page,roomCode,'Lucien');
   await waitFor(page,{discard:1,used:true,sequence:{steps:1,attacked:1},tempo:tempoReceipt});
  }
  if(earlyFinish){
   const nextMove=page.locator('[data-perfect-finale-move="2,0"]');
   const finish=page.getByRole('button',{name:'Finish Perfect Finale',exact:true});
   await expect(nextMove).toBeEnabled();
   const secondMoveAvailable=await nextMove.isEnabled();
   await expect(finish).toBeEnabled();
   const ready=await read(page);
   expect(ready).toEqual({...first,sequence:{steps:1,attacked:1},
    hp:{'Distant enemy':50,'Fourth enemy':50,'South enemy':50}});
   await finish.click();
   const settled={...ready,sequence:null};
   for(const client of [page,peer])await expect.poll(()=>read(client)).toEqual(settled);
   const saved=JSON.parse(fs.readFileSync(path.join(server.directory,roomCode+'.json'),'utf8')).state.game;
   const lucien=saved.heroRuntimeStates.Lucien;
   expect(lucien).toMatchObject({x:1,y:0,actions:0});
   expect(saved.asc329.used['Q003:H015-020']).toBe(true);
   expect(lucien.perfectFinale1061).toBeUndefined();
   expect(lucien.discard.filter(c=>c.uid==='physical-finale')).toHaveLength(1);
   await page.evaluate(()=>mpSocket.close());
   await page.waitForFunction(()=>!mpConnected());
   await open(page);await connect(page,roomCode,'Lucien');
   await expect.poll(()=>read(page)).toEqual(settled);
   await info.attach('perfect-finale-early-finish',{contentType:'application/json',
    body:JSON.stringify({start,first,ready,secondMoveAvailable,settled,restored:await read(page)})});
   return;
  }
  await page.getByRole('button',{name:'Attack Second East enemy',exact:true}).click();
  await waitFor(page,{sequence:{steps:1,attacked:2},tempo:tempoReceipt});
  expect((await read(page)).hp['Second East enemy']).toBeUndefined();
  if(vanguard){
   await expect(page.locator('[data-perfect-finale-footwork]')).toHaveCount(0);
   const afterAttack=await page.evaluate(()=>({
    equipped:g.equipped.Lucien.Weapon,
    offered:runtimeHeroState('Lucien').perfectFinale1061.footwork??null,
    spent:g.heroAbilityRuntime3362?.round?.['Lucien::Fancy Footwork']??null,
   }));
   expect(afterAttack).toEqual({equipped:'EQ011',offered:null,spent:null});
  }
  await page.locator('[data-perfect-finale-move="2,0"]').click();
  await waitFor(page,{x:2,sequence:{steps:2,attacked:2}});
  await expect(page.locator('[data-perfect-finale-move]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Attack South enemy',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Attack Distant enemy',exact:true}).click();
  await waitFor(page,{sequence:{steps:2,attacked:3}});
  await expect(page.locator('[data-perfect-finale-enemy]')).toHaveCount(0);
  await page.getByRole('button',{name:'Finish Perfect Finale',exact:true}).click();
  const distantHp=vanguard?(await read(page)).hp['Distant enemy']:tempo?43:44;
  if(vanguard){expect(distantHp).toBeGreaterThan(0);expect(distantHp).toBeLessThan(50)}
  const final={actions:0,x:2,y:0,hand:false,discard:1,used:true,sequence:null,tempo:tempoReceipt,
   hp:{'Distant enemy':distantHp,'Fourth enemy':50,'South enemy':50}};
  await expect.poll(()=>read(page),{timeout:10000}).toEqual(final);
  if(peer){
   await expect.poll(()=>read(peer),{timeout:10000}).toEqual(final);
   const saved=JSON.parse(fs.readFileSync(path.join(server.directory,roomCode+'.json'),'utf8')).state.game;
   expect(saved.asc329.used['Q003:H015-020']).toBe(true);
   const b=saved.heroRuntimeStates.Lucien;
   expect(b.perfectFinale1061).toBeUndefined();
   expect(b.discard.filter(c=>c.uid==='physical-finale')).toHaveLength(1);
   if(tempo)expect(saved.enemyRules1074.receipts.starterAttackBonuses1061.Lucien.EQ143).toEqual(tempoReceipt);
  }
  if(vanguard)await info.attach('greatsword-vanguard-fancy-footwork',{
   body:JSON.stringify({mode,start,first,firstHit,final}),contentType:'application/json',
  });
  if(tempo)await info.attach('perfect-finale-tempo',{
   body:JSON.stringify({start,first,firstHit,final}),contentType:'application/json',
  });
 }finally{await other?.close()}
});

test('H015-020 resolves an equipped Halberd follow-up and earned Fancy Footwork in a two-player room',async({page,browser})=>{
 test.setTimeout(180000);
 const other=await browser.newContext(),peer=await other.newPage();
 const roomCode=('FINALE-FU-'+randomUUID().slice(0,12)).toUpperCase();
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt'||!dialog.message().startsWith('Perfect Finale: choose the first'))return dialog.dismiss();
  const east=dialog.message().split('\n').find(line=>line.includes('Finale east'));
  return dialog.accept(east.match(/^\d+/)[0]);
 });
 peer.on('dialog',dialog=>dialog.dismiss());
 try{
  await Promise.all([open(page),open(peer)]);
  await page.evaluate(arrangeSource=>{
   const previous=init;init=function(){
    const out=previous.apply(this,arguments);
    (0,eval)('('+arrangeSource+')')();
    g.levels.Lucien=2;g.xp.Lucien=200;
    g.inventory.Lucien.push({id:'EQ032',key:'equipment:EQ032',kind:'equipment',qty:1});
    g.equipped.Lucien.Weapon='EQ032';render();
    return out;
   };
   init('Q003',['Lucien']);
  },arrange.toString());
  await connect(page,roomCode,'Lucien',true);await connect(peer,roomCode,'Aldric');
  await expect.poll(()=>page.evaluate(()=>ascendancePartyLobby32759().players.map(p=>p.hero).sort()),{timeout:15000}).toEqual(['Aldric','Lucien']);
  await expect.poll(async()=>{
   for(const client of [page,peer])await client.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   return page.evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).map(p=>p.hero).sort());
  },{timeout:15000}).toEqual(['Aldric','Lucien']);
  await page.evaluate(()=>partyStart32716());
  await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  await expect.poll(()=>page.evaluate(()=>g.equipped.Lucien.Weapon)).toBe('EQ032');
  await page.locator('#runtimeHeroHand button').filter({hasText:'Perfect Finale'}).click();
  const first={actions:0,x:1,y:0,hand:false,discard:1,used:true,sequence:{steps:1,attacked:0}};
  const read=client=>client.evaluate(state);
  const check=async(client,partial)=>expect.poll(()=>read(client),{timeout:15000}).toMatchObject(partial);
  await check(page,first);await check(peer,first);

  await page.evaluate(()=>{
   const send=mpSocket.send.bind(mpSocket),receive=mpHandleMessage;
   window.sweepRejections1061=[];
   let corruptFirst=true;
   mpSocket.send=function(raw){
    const message=JSON.parse(raw),event=message.data?.enemyEvents1074?.find(row=>row.attack?.finaleEquipment1061==='EQ032');
    if(corruptFirst&&message.type==='COMBAT_COMMAND'&&event){corruptFirst=false;event.incoming=2;return send(JSON.stringify(message))}
    return send(raw);
   };
   mpHandleMessage=function(packet){
    if(packet.type==='COMBAT_COMMAND_REJECTED')sweepRejections1061.push(packet.data.reason);
    return receive.apply(this,arguments);
   };
  });
  const attack=name=>page.getByRole('button',{name,exact:true}).click({timeout:30000,noWaitAfter:true});
  await attack('Attack East enemy');
  await expect.poll(()=>page.evaluate(()=>sweepRejections1061)).toContainEqual(expect.stringContaining('eligible equipment effect'));
  await check(page,{...first,hp:{'East enemy':4,'Second East enemy':4}});
  await check(peer,{...first,hp:{'East enemy':4,'Second East enemy':4}});

  await attack('Attack East enemy');
  await check(page,{sequence:{steps:1,attacked:1},hp:{'Second East enemy':3}});
  await check(peer,{sequence:{steps:1,attacked:1},hp:{'Second East enemy':3}});
  await expect(page.locator('[data-perfect-finale-footwork]')).toHaveCount(0);
  await attack('Attack Second East enemy');
  await expect(page.locator('[data-perfect-finale-footwork="0,0"]')).toBeVisible();
  await expect(page.locator('[data-perfect-finale-enemy]')).toHaveCount(0);
  expect((await read(peer)).hp['Second East enemy']).toBeUndefined();
  await page.evaluate(()=>{mpSocket.close();delete runtimeHeroState('Lucien').perfectFinale1061});
  await page.waitForFunction(()=>!mpConnected());
  const paused = await page.evaluate(async()=>{
   render();
   // Let the local pass reconciliation scheduled by render run while the room is disconnected.
   await new Promise(resolve=>setTimeout(resolve,180));
   return ascendancePassAudit32748();
  });
  expect(paused).toMatchObject({phase:'Hero Phase',authoritative:false,resolvingRound:null});
  expect(await page.evaluate(()=>endTurn())).toBe(false);
  await expect(page.locator('#reactionOverlay')).toBeHidden();
  await connect(page,roomCode,'Lucien');
  await check(page,{actions:0,x:1,discard:1,sequence:{steps:1,attacked:2}});
  const offRoute=await page.evaluate(()=>{
   const receipt=runtimeHeroState('Lucien').perfectFinale1061;
   return ascMechanics33621.command('PERFECT_FINALE_CONTINUE_1061',{finaleId:receipt.id,footworkId:receipt.footwork.id,tileKey:'0,1'},'Lucien');
  });
  expect(offRoute.error).toContain('legal connected');
  await check(page,{actions:0,x:1,discard:1,sequence:{steps:1,attacked:2}});
  await page.locator('[data-perfect-finale-footwork="0,0"]').click();
  await check(page,{actions:0,x:0,discard:1,sequence:{steps:1,attacked:2}});
  await check(peer,{actions:0,x:0,discard:1,sequence:{steps:1,attacked:2}});
  await expect(page.locator('[data-perfect-finale-enemy]')).toHaveCount(0);

  await page.locator('[data-perfect-finale-move="0,1"]').click();
  await check(page,{actions:0,x:0,y:1,discard:1,sequence:{steps:2,attacked:2}});
  const southAfter=await page.evaluate(()=>{
   const enemy=g.tiles['0,1'].enemies.find(unit=>unit.name==='South enemy');
   return enemy.hp-Math.max(0,extraAttack('Lucien')+3-effArmor(enemy));
  });
  await attack('Attack South enemy');
  await check(page,{sequence:{steps:2,attacked:3},hp:{'South enemy':southAfter}});
  await expect(page.locator('[data-perfect-finale-footwork]')).toHaveCount(0);
  await page.getByRole('button',{name:'Finish Perfect Finale',exact:true}).click();
  const final={actions:0,x:0,y:1,hand:false,discard:1,used:true,sequence:null,hp:{'Distant enemy':50,'Fourth enemy':50,'South enemy':southAfter}};
  await expect.poll(()=>read(page),{timeout:15000}).toEqual(final);
  await expect.poll(()=>read(peer),{timeout:15000}).toEqual(final);
  const saved=JSON.parse(fs.readFileSync(path.join(server.directory,roomCode+'.json'),'utf8')).state.game;
  expect(saved.heroAbilityRuntime3362.round['Lucien::Fancy Footwork']).toBe(saved.round);
  expect(saved.heroRuntimeStates.Lucien.equipmentLoot33612['eq032:round']).toBe(saved.round);
 }finally{await other.close()}
});

test('H015-020 adds Runic Weapon Etching to each actual paid Finale strike after reconnect',async({page,browser})=>{
 test.setTimeout(120000);
 const context=await browser.newContext(),peer=await context.newPage();
 const code=('FINALE-ETCH-'+randomUUID().slice(0,12)).toUpperCase(),sent=new Map();
 page.on('websocket',socket=>socket.on('framesent',frame=>{
  try{const message=JSON.parse(frame.payload);if(message.type==='COMBAT_COMMAND')sent.set(message.data.id,message.data)}catch(_){}
 }));
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt'||!dialog.message().startsWith('Perfect Finale: choose the first'))return dialog.dismiss();
  const east=dialog.message().split('\n').find(line=>line.includes('Finale east'));
  return dialog.accept(east.match(/^\d+/)[0]);
 });
 peer.on('dialog',dialog=>dialog.dismiss());
 const listen=page=>page.evaluate(()=>{
  window.finaleEtchPackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){finaleEtchPackets.push(message);return handle.apply(this,arguments)};
 });
 try{
  await Promise.all([open(page),open(peer)]);
  const seed=await page.evaluate(fn=>{
   init('Q003',['Lucien','Aldric']);(0,eval)('('+fn+')')();lobbyClose();
   g.campaign.instanceId32537='etched-finale-instance';
   g.campaign.downtime=true;g.campaign.day=2;
   g.campaign.lastQuestOutcome={quest:'Q003',day:1,outcome:'Completed'};
   g.campaign.professionMastery3280={Enchanting:4};g.gold=50;
   g.tiles['0,0'].facilities=['Enchanting Table'];
   g.equipped.Lucien.Weapon='EQ003';
   g.inventory.Lucien=[{kind:'loot',key:'loot:LT069',id:'LT069',qty:2},{kind:'loot',key:'loot:LT064',id:'LT064',qty:1}];
   ascDowntimeRules33622.act(g,'Lucien','Craft');
   const plan=ascDowntimeRules33622.craftState(g,'Lucien','CR183');
   if(!plan.targets)throw Error(JSON.stringify(plan));
   const result=ascDowntimeRules33622.craft(g,'Lucien','CR183',{targetReference:plan.targets[0].reference});
   if(result.error)throw Error(result.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   for(const enemy of g.tiles['1,0'].enemies)enemy.hp=enemy.max=enemy.maxHp=40;
   g.adventureStarted32723=true;
   const state=serializableGameState();state.adventureStarted32723=true;
   return state;
  },arrange.toString());
  fs.writeFileSync(path.join(server.directory,code+'.json'),JSON.stringify({room:code,state:seed}));
  await listen(page);await connect(page,code,'Lucien');await connect(peer,code,'Aldric');
  await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
  await page.evaluate(()=>ascRoomTurn33618.claim());
  await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  await page.locator('#runtimeHeroHand button').filter({hasText:'Perfect Finale'}).click();
  await expect.poll(()=>page.evaluate(state)).toMatchObject({actions:0,sequence:{steps:1,attacked:0}});
  for(const target of ['East enemy','Second East enemy']){
   const before=await page.evaluate(()=>finaleEtchPackets.length);
   await page.getByRole('button',{name:'Attack '+target,exact:true}).click();
   const ack=await page.waitForFunction(start=>finaleEtchPackets.slice(start).find(message=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)),before,{timeout:15000});
   const packet=await ack.jsonValue();
   expect(packet.type,packet.data.reason).toBe('COMBAT_COMMAND_ACK');
   const proof=sent.get(packet.data.id),hit=packet.data.applied[0],event=proof.enemyEvents1074[0];
   expect(event.attack.etchedWeapon1061).toMatchObject({weaponId:'EQ003',instanceId:expect.any(String),
    finaleId:proof.weaponAttack33621.perfectFinale1061.finaleId});
   expect(hit.hpBefore-hit.hpAfter).toBe(event.incoming+1);
   await expect.poll(()=>peer.evaluate(state)).toMatchObject({actions:0,hp:{[target]:hit.hpAfter}});
   if(target==='East enemy'){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.ascHealingSummons33627&&window.ascEnemyRuntime1074?.ready());
    await listen(page);await connect(page,code,'Lucien');
    await expect.poll(()=>page.evaluate(state)).toMatchObject({actions:0,sequence:{steps:1,attacked:1}});
   }
  }
 }finally{await context.close()}
});

for(const mode of ['solo','room'])test(`H015-020 settles Earthbreaker between paid Maul attacks in ${mode}`,async({page,browser})=>{
 test.setTimeout(90000);
 const context=mode==='room'?await browser.newContext():null,peer=context&&await context.newPage();
 const code=('FINALE-MAUL-'+randomUUID().slice(0,10)).toUpperCase();
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt'||!dialog.message().startsWith('Perfect Finale: choose the first'))return dialog.dismiss();
  const east=dialog.message().split('\n').find(line=>line.includes('Finale east'));
  return dialog.accept(east.match(/^\d+/)[0]);
 });
 const listen=client=>client.evaluate(()=>{
  window.finaleMaulPackets=[];
  const handle=mpHandleMessage;
  mpHandleMessage=function(message){finaleMaulPackets.push(message);return handle.apply(this,arguments)};
 });
 const readMaul=client=>client.evaluate(()=>({
  instance:g.equippedInstances1061?.Lucien?.Weapon?.instanceId??null,
  ember:g.dragonfireEmber1061?.Lucien?.round??null,
  tempo:g.heroAbilityRuntime3362?.counters?.['Lucien::Tempo']||0,
  offers:ascMaulOfTheMountain1061.pending(g,'Lucien').map(row=>({id:row.id,weapon:row.weapon,from:row.from})),
  tileByName:Object.fromEntries(Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>[enemy.name,key]))),
 }));
 try{
  await open(page);
  const prepared=await page.evaluate(fn=>{
   init('Q003',['Lucien','Aldric']);(0,eval)('('+fn+')')();lobbyClose();
   g.campaign.instanceId32537='maul-finale-instance';g.campaign.downtime=true;g.campaign.day=2;
   g.campaign.lastQuestOutcome={quest:'Q003',day:1,outcome:'Completed'};
   g.campaign.professionMastery3280={Enchanting:4};g.gold=50;
   const deck=g.equipmentDecks.Rare,index=deck.indexOf('EQ023'),emberIndex=g.lootDeck.indexOf('LT147');
   if(index<0||emberIndex<0)throw Error('Expected finite Maul and Ember copies.');
   deck.splice(index,1);g.lootDeck.splice(emberIndex,1);
   addInventoryItem('Lucien','EQ023','equipment',1);equipInventoryItem('Lucien','equipment:EQ023');
   addInventoryItem('Lucien','LT147','loot',1);g.tiles['0,0'].facilities=['Enchanting Table'];
   g.inventory.Lucien.push({kind:'loot',key:'loot:LT069',id:'LT069',qty:2},{kind:'loot',key:'loot:LT064',id:'LT064',qty:1});
   if(g.equipped.Lucien.Weapon!=='EQ023')throw Error('Expected physically equipped Maul.');
   const activity=ascDowntimeRules33622.act(g,'Lucien','Craft');
   const plan=ascDowntimeRules33622.craftState(g,'Lucien','CR183');
   const result=ascDowntimeRules33622.craft(g,'Lucien','CR183',{targetReference:plan.targets?.[0]?.reference});
   if(activity.error||result.error)throw Error(activity.error||result.error);
   g.campaign.downtime=false;delete g.campaign.lastQuestOutcome;
   const east=g.tiles['1,0'],distant=g.tiles['2,0'],[first,second]=east.enemies;
   east.enemies=[first];distant.enemies=[second,...distant.enemies];
   for(const enemy of [first,...distant.enemies])Object.assign(enemy,{hp:50,max:50,maxHp:50});
   distant.enemies.find(enemy=>enemy.name==='Distant enemy').conditions=['Immovable'];
   g.adventureStarted32723=true;render();
   const snapshot=serializableGameState();snapshot.adventureStarted32723=true;
   return {snapshot,instance:g.equippedInstances1061.Lucien.Weapon.instanceId,round:g.round};
  },arrange.toString());
  if(peer){
   await open(peer);await listen(page);await listen(peer);
   fs.writeFileSync(path.join(server.directory,code+'.json'),JSON.stringify({room:code,state:prepared.snapshot}));
   await connect(page,code,'Lucien');await connect(peer,code,'Aldric');
   await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
   await page.evaluate(()=>ascRoomTurn33618.claim());
   await page.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lucien');
  }
  const wait=partial=>expect.poll(()=>page.evaluate(state)).toMatchObject(partial);
  const panel=page.getByRole('group',{name:'Earthbreaker choice'});
  await page.locator('#runtimeHeroHand button').filter({hasText:'Perfect Finale'}).click();
  await wait({actions:0,hand:false,discard:1,used:true,sequence:{steps:1,attacked:0}});
  const beforeAttack=peer&&await page.evaluate(()=>finaleMaulPackets.length);
  await page.getByRole('button',{name:'Attack East enemy',exact:true}).click();
  if(peer){
   const ack=await page.waitForFunction(start=>finaleMaulPackets.slice(start).find(packet=>
    ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(packet.type)),beforeAttack);
   const result=await ack.jsonValue();
   expect(result.type,result.data.reason).toBe('COMBAT_COMMAND_ACK');
  }
  await expect(panel).toContainText('East enemy');
  await wait({actions:0,hp:{'East enemy':36},sequence:{steps:1,attacked:1}});
  const first=await readMaul(page);
  expect(first).toMatchObject({instance:prepared.instance,ember:prepared.round,tempo:1,offers:[{weapon:prepared.instance,from:'1,0'}]});
  await expect(page.getByRole('button',{name:'Finish Perfect Finale',exact:true})).toBeDisabled();
  if(peer){
   await expect.poll(()=>readMaul(peer)).toEqual(first);
   await expect(peer.getByRole('group',{name:'Earthbreaker choice'})).toHaveCount(0);
   const early=await page.evaluate(()=>{
    const id=crypto.randomUUID(),receipt=ascHealingSummonsRules33627.perfectFinaleReceipt(g,'Lucien');
    mpSend('MECHANICS_COMMAND',{id,op:'PERFECT_FINALE_CONTINUE_1061',hero:'Lucien',round:g.round,finaleId:receipt.id,tileKey:null});return id;
   });
   await page.waitForFunction(id=>finaleMaulPackets.some(packet=>packet.type==='MECHANICS_COMMAND_REJECTED'&&packet.data?.id===id&&
    /Earthbreaker/.test(packet.data.reason)),early);
   await open(page);await listen(page);await connect(page,code,'Lucien');
   await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1');
   await expect.poll(()=>readMaul(page)).toEqual(first);
  }
  await panel.getByRole('button',{name:'Push to Finale distant',exact:true}).click();
  await expect.poll(async()=>(await readMaul(page)).tileByName['East enemy']).toBe('2,0');
  await page.locator('[data-perfect-finale-move="2,0"]').click();
  await wait({actions:0,x:2,sequence:{steps:2,attacked:1}});
  await expect(page.getByRole('button',{name:'Attack East enemy',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Attack Second East enemy',exact:true}).click();
  await expect(panel).toContainText('Second East enemy');
  await wait({actions:0,hp:{'East enemy':36,'Second East enemy':38},sequence:{steps:2,attacked:2}});
  await panel.getByRole('button',{name:'Decline Push',exact:true}).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button',{name:'Attack Distant enemy',exact:true}).click();
  await wait({actions:0,hp:{'East enemy':36,'Second East enemy':38,'Distant enemy':37},sequence:{steps:2,attacked:3}});
  await expect(panel).toHaveCount(0);
  await page.getByRole('button',{name:'Finish Perfect Finale',exact:true}).click();
  await wait({actions:0,discard:1,used:true,sequence:null});
  const final=await readMaul(page);
  expect(final).toMatchObject({instance:prepared.instance,ember:prepared.round,offers:[],
   tileByName:{'East enemy':'2,0','Second East enemy':'2,0','Distant enemy':'2,0'}});
  if(peer){
   await expect.poll(()=>readMaul(peer)).toEqual(final);
   await expect.poll(()=>peer.evaluate(state)).toEqual(await page.evaluate(state));
  }
 }finally{await context?.close()}
});
