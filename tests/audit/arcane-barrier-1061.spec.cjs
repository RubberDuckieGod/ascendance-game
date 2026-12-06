'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;

test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-arcane-barrier-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const {port}=listener.address();await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',value=>{output=(output+value).slice(-12000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`,output:()=>output};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(server.url+'health')).ok}catch{return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const ended=once(server.child,'exit');server.child.kill();await ended;}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function open(page,wire=[],role='solo'){
 page.on('dialog',dialog=>dialog.dismiss());
 page.on('websocket',socket=>{
  for(const direction of ['framereceived','framesent'])socket.on(direction,frame=>{
   let packet;try{packet=JSON.parse(frame.payload)}catch{return;}
   if(packet.data?.arcaneBarrier1061||packet.data?.phaseTidalPull1061||packet.data?.stormwovenReprisal||
      ['H004-007.ArcaneBarrier','EQ034.TidalPull'].includes(packet.data?.ability)||['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type))
    wire.push({...packet,direction,role});
  });
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascArcaneBarrier1061);
}
function seed({room,arcane,weapon='EQ007',enemyHp=1,conditions=[],tidal=false,stormwoven=false}){
 init('Q003',room?['Aldric','Vaelis']:['Vaelis']);lobbyClose();
 const hero='Vaelis',stock=g.equipmentDecks[equipmentById(weapon).rarity],index=stock.indexOf(weapon);
 if(index<0)throw Error('Expected the single physical weapon.');
 stock.splice(index,1);addInventoryItem(hero,weapon,'equipment',1);equipInventoryItem(hero,'equipment:'+weapon);
 const caster=ascStatusRules33627.body(g,hero);
 const card=[...caster.hand,...caster.deck,...caster.discard].find(row=>row.id==='H004-007');
 if(!card?.uid||card.cost!==1||g.equipped.Vaelis?.Weapon!==weapon)throw Error('Missing the physical Barrier card or weapon.');
 if(stormwoven){
  const mail=stock.indexOf('EQ090');
  if(mail<0)throw Error('Missing the stocked Stormwoven Mail.');
  stock.splice(mail,1);addInventoryItem(hero,'EQ090','equipment',1);equipInventoryItem(hero,'equipment:EQ090');
 }
 const row=LOCS.find(location=>location.id===(arcane?'L068':'L052'));
 if(!row||row.traits.includes('Arcane')!==arcane)throw Error('Expected the printed Arcane or ordinary Location.');
 const enemy={...encounterEnemy320('E001'),enemyUid1074:'barrier-native-original',hp:enemyHp,conditions};
 if(weapon==='EQ015'){
  enemy.encounterToken='native-steel-barrier';
  enemy.armor=2;
  g.activeEncounter320={id:'EN001',token:enemy.encounterToken,origin:{x:0,y:0}};
 }
 g.tiles={'0,0':{...structuredClone(row),edges:{},enc:false,revealed:true,visited:true,revealResolved:true,enemies:[enemy],
  ...(arcane?{arcaneUntilRound:1}:{})}};
 const adjacent=tidal&&LOCS.find(location=>location.id==='L003');
 if(adjacent){
  g.tiles['0,0'].edges.E=1;
  g.tiles['1,0']={...structuredClone(adjacent),edges:{W:1},enc:false,revealed:true,visited:true,revealResolved:true,enemies:[]};
 }
 g.campaign.instanceId32537='native-arcane-barrier';
 const active=room?'Aldric':hero;
 Object.assign(g,{activeHero:active,turnHero:active,phase:'Hero Phase',round:1,hero:{x:stormwoven&&room?1:0,y:0},hp:room?5:8,conditions:[],actions:2,
  heroHand:[],heroDeck:[],heroDiscard:[],adventureLog:[]});
 Object.assign(caster,{x:0,y:0,hp:stormwoven?8:room?6:8,actions:2,conditions:[],hand:stormwoven?[]:[card],
  deck:stormwoven?[]:caster.deck.filter(row=>row.id!=='H004-007'),discard:[]});
 if(room){
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Vaelis:false},actions:{Aldric:2,Vaelis:2},startSeqByHero:{Aldric:1,Vaelis:0},
   passed:{Aldric:false,Vaelis:false},activationSeq:1,seq:4};
 }else{
  lobbySetMultiplayerControls('local','ARCANE-BARRIER-SOLO',hero);
  Math.random=()=>0.45;
 }
 render();const state=serializableGameState();if(room)state.adventureStarted32723=true;
 return {uid:card.uid,state,armor:heroArmorValue(active),destination:adjacent?.name};
}
function view(uid){
 const caster=ascStatusRules33627.body(g,'Vaelis');
 return {round:g.round,caster:caster.hp,aldric:g.hp,held:caster.hand.some(row=>row.uid===uid),
  discard:caster.discard.filter(row=>row.uid===uid).length,actions:caster.actions,kills:g.heroKills3259?.Vaelis||0,
  enemies:Object.entries(g.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>({key,id:enemy.roomEnemyId3301,uid:enemy.enemyUid1074,hp:enemy.hp,conditions:enemy.conditions}))),
  blood:(g.enemyRules1074?.effects||[]).filter(effect=>effect.sourceId==='EQ007'&&effect.targetId==='Vaelis'),
  drain:g.enemyRules1074?.receipts?.lifeDrain1061?.Vaelis??null,log:g.adventureLog.slice(0,24)};
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function pass(page){const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.click();}
function effectiveAttack(log){
 const match=log.map(line=>line.match(/: \d+ \+ Attack \d+ − .*? Armor (\d+).*? = (\d+) damage/)).find(Boolean);
 return match?{armor:Number(match[1]),damage:Number(match[2])}:null;
}

for(const [arcane,accept] of [[true,true],[false,true],[true,false]])test(`Arcane Barrier native solo ${arcane?accept?'retaliates from Arcane ground':'decline pays nothing':'grants Armor on ordinary ground'}`,async({page})=>{
 await open(page);
 const {uid,armor}=await page.evaluate(seed,{room:false,arcane});
 expect(await page.evaluate(view,uid)).toMatchObject({caster:8,held:true,actions:2,kills:0});
 await pass(page);
 const barrier=page.getByRole('dialog',{name:'Arcane Barrier',exact:true});
 const reaction=barrier.getByRole('button',{name:accept?'Play Arcane Barrier (1 Action)':'Decline Reaction',exact:true});
 await expect(reaction).toBeVisible();
 expect(await page.evaluate(view,uid)).toMatchObject({caster:8,held:true,actions:2});
 await reaction.click();
 await expect.poll(async()=>(await page.evaluate(view,uid)).round).toBe(2);
 const after=await page.evaluate(view,uid),hit=effectiveAttack(after.log);
 expect(hit?.armor).toBe(armor+(accept?2:0));
 const retaliation=arcane&&accept;
 expect(after).toMatchObject({caster:8-hit.damage+(retaliation?1:0),kills:retaliation?1:0,discard:accept?1:0});
 expect(after.enemies).toHaveLength(retaliation?0:1);expect(after.blood).toHaveLength(retaliation?1:0);
 expect(Boolean(after.drain)).toBe(retaliation);
});

test('Arcane Barrier native room protects Aldric and gives the original attacker’s credit to Vaelis',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,vaelis]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(vaelis,wire,'Vaelis')]);
  const seeded=await aldric.evaluate(seed,{room:true,arcane:true});uid=seeded.uid;
  const room='ARCANEBARRIER'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(vaelis,room,'Vaelis');
  const before=await aldric.evaluate(view,uid),original=before.enemies[0].id;
  await pass(aldric);await vaelis.evaluate(()=>ascRoomTurn33618.claim());
  await vaelis.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const savedActions=(await vaelis.evaluate(view,uid)).actions;
  await pass(vaelis);
  const choice=vaelis.locator('#reactionOverlay');
  await expect(choice).toContainText('attacks Aldric in Vaelis’s Location');
  await expect(aldric.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:'Play Arcane Barrier (1 Action)'}).click();
  // Declaring Barrier leaves the defending Hero’s separate Reaction window available.
  const defenderChoice=aldric.locator('#reactionOverlay');
  await expect(defenderChoice).toContainText('is attacking Aldric');
  expect(await aldric.evaluate(view,uid)).toMatchObject({actions:savedActions-1,discard:1,held:false,caster:6,kills:0});
  await defenderChoice.locator('#declineReaction').click();
  await expect.poll(()=>aldric.evaluate(view,uid),{timeout:18000}).toMatchObject({round:2,caster:7,kills:1,discard:1,held:false,enemies:[]});
  const final=await aldric.evaluate(view,uid),hit=effectiveAttack(final.log);
  expect(hit?.armor).toBe(seeded.armor+2);expect(final.aldric).toBe(before.aldric-hit.damage);
  expect(final.blood).toHaveLength(1);expect(final.drain).toBeTruthy();
  const receipt=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.arcaneBarrier1061?.retaliation)?.data.arcaneBarrier1061;
  expect(receipt).toMatchObject({cardUid:uid,defender:'Aldric',enemyId:original,resolved:true,
   retaliation:{enemyId:original,hpBefore:1,hpAfter:0,damage:1,credited:true,heroHpBefore:6,heroHpAfter:7,vampiric:{weapon:'EQ007'}}});
  await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
  await expect.poll(()=>vaelis.evaluate(view,uid)).toMatchObject({round:2,caster:7,kills:1,blood:final.blood,discard:1});
 }catch(error){
  const views=await Promise.all([aldric,vaelis].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Arcane Barrier room',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('EQ015 native room Arcane Barrier sunders the surviving original attacker after one paid Reaction',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,vaelis]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 const read=page=>page.evaluate(()=>{
  const W=ascEnemyWorld1074,caster=W.S.body(g,'Vaelis'),enemy=g.tiles['0,0'].enemies[0];
  return {round:g.round,actions:caster.actions,discard:caster.discard.map(card=>card.id),
   stock:g.equipmentDecks.Uncommon.includes('EQ015'),weapon:g.equipped.Vaelis.Weapon,
   enemy:{id:enemy?.roomEnemyId3301,hp:enemy?.hp,armor:enemy?.armor,
    effectiveArmor:enemy&&enemy.armor+W.enemyArmor(g,enemy)},
   uses:Object.values(g[W.steelBattleAxeField]?.uses||{})};
 });
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(vaelis,wire,'Vaelis')]);
  const seeded=await aldric.evaluate(seed,{room:true,arcane:true,weapon:'EQ015',enemyHp:6});
  const room='STEELBARRIER-'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(vaelis,room,'Vaelis');
  const before=await read(vaelis),original=before.enemy.id;
  expect(before).toMatchObject({stock:false,weapon:'EQ015',enemy:{hp:6,armor:2,effectiveArmor:2},uses:[]});
  await pass(aldric);await vaelis.evaluate(()=>ascRoomTurn33618.claim());
  await vaelis.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const savedActions=(await read(vaelis)).actions;
  await pass(vaelis);
  const choice=vaelis.locator('#reactionOverlay'),defender=aldric.locator('#reactionOverlay');
  await expect(choice).toContainText('attacks Aldric in Vaelis’s Location');
  await expect(defender).toBeHidden();
  await choice.getByRole('button',{name:'Play Arcane Barrier (1 Action)',exact:true}).click();
  await expect(defender).toContainText('is attacking Aldric');
  expect(await read(aldric)).toMatchObject({actions:savedActions-1,discard:['H004-007'],uses:[]});
  await defender.locator('#declineReaction').click();
  const expected={round:2,stock:false,weapon:'EQ015',discard:['H004-007'],
   enemy:{id:original,hp:5,armor:2,effectiveArmor:1},uses:[{hero:'Vaelis',enemyId:original,applied:true}]};
  for(const page of [aldric,vaelis])await expect.poll(()=>read(page),{timeout:15000}).toMatchObject(expected);
  const proof=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.arcaneBarrier1061?.retaliation)?.data.arcaneBarrier1061;
  expect(proof).toMatchObject({cardUid:seeded.uid,enemyId:original,retaliation:{damage:1,
   sunderingBlow:{hero:'Vaelis',enemyId:original,applied:true,eventId:proof?.hitId}}});
  await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
  await expect.poll(()=>read(vaelis)).toMatchObject(expected);
  await info.attach('steel-arcane-barrier',{contentType:'application/json',body:JSON.stringify({before,proof,after:await read(vaelis)})});
 }catch(error){
  const views=await Promise.all([aldric,vaelis].map(page=>read(page).catch(()=>null)));
  await info.attach('steel-arcane-barrier-debug',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('Arcane Barrier Tidal Pull solo moves the surviving attacker after the real paid Reaction',async({page})=>{
 await open(page);
 const {uid,destination}=await page.evaluate(seed,{room:false,arcane:true,weapon:'EQ034',enemyHp:3,tidal:true});
 await pass(page);
 const barrier=page.getByRole('dialog',{name:'Arcane Barrier',exact:true});
 await barrier.getByRole('button',{name:'Play Arcane Barrier (1 Action)',exact:true}).click();
 const overlay=page.locator('#reactionOverlay');
 await expect(overlay).toContainText('Tidal Pull');
 expect(await page.evaluate(view,uid)).toMatchObject({round:1,actions:1,held:false,discard:1,enemies:[{key:'0,0',hp:2}]});
 await overlay.getByRole('button',{name:`Push to ${destination}`}).click();
 await expect.poll(()=>page.evaluate(view,uid)).toMatchObject({round:2,held:false,discard:1,kills:0,enemies:[{key:'1,0',hp:2}]});
});
test('Arcane Barrier Tidal Pull room saves the named attacker and Vaelis’s exact owned choice',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,vaelis]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(vaelis,wire,'Vaelis')]);
  const seeded=await aldric.evaluate(seed,{room:true,arcane:true,weapon:'EQ034',enemyHp:3,tidal:true});uid=seeded.uid;
  const room='BARRIERTIDALPULL'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(vaelis,room,'Vaelis');
  const enemyId=(await aldric.evaluate(view,uid)).enemies[0].id;
  await pass(aldric);await vaelis.evaluate(()=>ascRoomTurn33618.claim());
  await vaelis.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const actions=(await vaelis.evaluate(view,uid)).actions;
  await pass(vaelis);
  const overlay=vaelis.locator('#reactionOverlay'),defender=aldric.locator('#reactionOverlay');
  await overlay.getByRole('button',{name:'Play Arcane Barrier (1 Action)'}).click();
  await expect(defender).toContainText('is attacking Aldric');
  expect(await aldric.evaluate(view,uid)).toMatchObject({actions:actions-1,held:false,discard:1});
  await defender.locator('#declineReaction').click();
  await expect(overlay).toContainText('Tidal Pull');
  await overlay.getByRole('button',{name:`Push to ${seeded.destination}`}).click();
  await expect.poll(()=>wire.find(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.direction==='framereceived')?.type).toBe('ROUND_RESOLVE_ACK');
  await expect.poll(()=>vaelis.evaluate(view,uid)).toMatchObject({round:2,held:false,discard:1,enemies:[{id:enemyId,key:'1,0',hp:2}]});
  const receipt=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.phaseTidalPull1061)?.data;
  expect(receipt).toMatchObject({answeredBy:'Vaelis',phaseTidalPull1061:{enemyId,destination:'1,0'}});
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.tiles['1,0'].enemies[0]).toMatchObject({roomEnemyId3301:enemyId,hp:2});
  expect(saved.heroRuntimeStates.Vaelis.discard.some(card=>card.uid===uid)).toBe(true);
 }catch(error){
  const views=await Promise.all([aldric,vaelis].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Arcane Barrier Tidal Pull room',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('Stormwoven Tidal Pull solo displaces the surviving Enemy after the Trident wearer takes an actual Attack',async({page})=>{
 await open(page);
 const {uid,destination}=await page.evaluate(seed,{room:false,arcane:false,weapon:'EQ034',enemyHp:3,tidal:true,stormwoven:true});
 await pass(page);
 const overlay=page.locator('#reactionOverlay');
 await expect(overlay).toContainText('Tidal Pull');
 const beforePush=await page.evaluate(view,uid);
 expect(beforePush.caster).toBeLessThan(8);expect(beforePush.enemies).toMatchObject([{key:'0,0',hp:2}]);
 await overlay.getByRole('button',{name:`Push to ${destination}`}).click();
 await expect.poll(()=>page.evaluate(view,uid)).toMatchObject({round:2,kills:0,enemies:[{key:'1,0',hp:2}]});
});
test('Stormwoven Tidal Pull room commits the actual retaliation and the owner’s connected Push',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,vaelis]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(vaelis,wire,'Vaelis')]);
  const seeded=await aldric.evaluate(seed,{room:true,arcane:false,weapon:'EQ034',enemyHp:3,tidal:true,stormwoven:true});uid=seeded.uid;
  const room='STORMWOVENTIDAL'+Date.now(),file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(vaelis,room,'Vaelis');
  const enemyId=(await aldric.evaluate(view,uid)).enemies[0].id;
  await pass(aldric);await vaelis.evaluate(()=>ascRoomTurn33618.claim());
  await vaelis.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');await pass(vaelis);
  const overlay=vaelis.locator('#reactionOverlay');
  await expect(overlay).toContainText('Tidal Pull');
  const attack=wire.find(packet=>packet.type==='ENEMY_CHOICE_REQUEST1074'&&packet.data.stormwovenReprisal)?.data.stormwovenReprisal;
  expect(attack).toMatchObject({enemyId,enemyHpBefore:3,enemyHpAfter:2});
  expect(attack.heroHpAfter).toBeLessThan(attack.heroHpBefore);
  await overlay.getByRole('button',{name:`Push to ${seeded.destination}`}).click();
  await expect.poll(()=>wire.find(packet=>packet.type==='ROUND_RESOLVE_ACK'&&packet.direction==='framereceived')?.type).toBe('ROUND_RESOLVE_ACK');
  await expect.poll(()=>vaelis.evaluate(view,uid)).toMatchObject({round:2,enemies:[{id:enemyId,key:'1,0',hp:2}]});
  const receipt=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.phaseTidalPull1061)?.data;
  expect(receipt).toMatchObject({answeredBy:'Vaelis',phaseTidalPull1061:{enemyId,destination:'1,0'}});
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.tiles['1,0'].enemies[0]).toMatchObject({roomEnemyId3301:enemyId,hp:2});
 }catch(error){
  const views=await Promise.all([aldric,vaelis].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Stormwoven Tidal Pull room',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});

for(const {label,enemyHp,conditions,afterHp,afterConditions,deepWounds} of [
 {label:'wounds a surviving Goblin',enemyHp:3,conditions:[],afterHp:2,afterConditions:['Bleeding'],
  deepWounds:{applied:true,wardSpent:false,rolls:{}}},
 {label:'consumes Ward without applying Bleeding',enemyHp:3,conditions:['Ward'],afterHp:2,afterConditions:[],
  deepWounds:{applied:false,wardSpent:true,rolls:{}}},
 {label:'credits a lethal retaliation without applying Bleeding',enemyHp:1,conditions:[],afterHp:0,afterConditions:[]},
])test(`Arcane Barrier native room Bloodletter Axe ${label}`,async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,vaelis]=await Promise.all(contexts.map(context=>context.newPage())),wire=[];
 let uid;
 try{
  await Promise.all([open(aldric,wire,'Aldric'),open(vaelis,wire,'Vaelis')]);
  const seeded=await aldric.evaluate(seed,{room:true,arcane:true,weapon:'EQ019',enemyHp,conditions});
  uid=seeded.uid;
  const room=`BLOODLETTERBARRIER-${Date.now()}`,file=path.join(server.dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({room,state:seeded.state,adventureStarted32723:true}));
  await join(aldric,room,'Aldric');await join(vaelis,room,'Vaelis');
  const before=await aldric.evaluate(view,uid),original=before.enemies[0].id;
  await pass(aldric);await vaelis.evaluate(()=>ascRoomTurn33618.claim());
  await vaelis.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Vaelis');
  const savedActions=(await vaelis.evaluate(view,uid)).actions;
  await pass(vaelis);
  const choice=vaelis.locator('#reactionOverlay');
  await expect(choice).toContainText('attacks Aldric in Vaelis’s Location');
  await expect(aldric.locator('#reactionOverlay')).toBeHidden();
  await choice.getByRole('button',{name:'Play Arcane Barrier (1 Action)'}).click();
  const defenderChoice=aldric.locator('#reactionOverlay');
  await expect(defenderChoice).toContainText('is attacking Aldric');
  expect(await aldric.evaluate(view,uid)).toMatchObject({actions:savedActions-1,discard:1,held:false,caster:6,kills:0});
  await defenderChoice.locator('#declineReaction').click();
  const expected={round:2,caster:6,kills:afterHp===0?1:0,discard:1,held:false,
   enemies:afterHp>0?[{id:original,hp:afterHp,conditions:afterConditions}]:[]};
  await expect.poll(()=>aldric.evaluate(view,uid),{timeout:18000}).toMatchObject(expected);
  const final=await aldric.evaluate(view,uid),hit=effectiveAttack(final.log);
  expect(hit?.armor).toBe(seeded.armor+2);
  expect(final.aldric).toBe(before.aldric-hit.damage);
  const receipt=wire.find(packet=>packet.type==='ENEMY_CHOICE_RESULT1074'&&packet.data.arcaneBarrier1061?.retaliation)?.data.arcaneBarrier1061;
  expect(receipt).toMatchObject({cardUid:uid,defender:'Aldric',enemyId:original,resolved:true,
   retaliation:{enemyId:original,hpBefore:enemyHp,hpAfter:afterHp,damage:1,credited:afterHp===0,heroHpBefore:6,heroHpAfter:6}});
  expect(receipt.retaliation.deepWounds).toEqual(deepWounds);
  expect(wire.some(packet=>packet.type==='ROUND_RESOLVE_REJECTED')).toBe(false);
  await vaelis.reload({waitUntil:'domcontentloaded'});await join(vaelis,room,'Vaelis');
  await expect.poll(()=>vaelis.evaluate(view,uid)).toMatchObject(expected);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game;
  expect(saved.arcaneBarrierProof1061).toBeUndefined();
  const enemies=Object.values(saved.tiles).flatMap(tile=>tile.enemies);
  expect(enemies.map(({hp,conditions})=>({hp,conditions})))
   .toEqual(afterHp>0?[{hp:afterHp,conditions:afterConditions}]:[]);
  expect(enemies[0]?.statusDurations33628?.Bleeding?.duration).toEqual(deepWounds?.applied?'Until removed.':undefined);
 }catch(error){
  const views=await Promise.all([aldric,vaelis].map(page=>page.evaluate(view,uid).catch(()=>null)));
  await info.attach('Bloodletter Axe Arcane Barrier room',{contentType:'application/json',body:JSON.stringify({wire,views,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});
