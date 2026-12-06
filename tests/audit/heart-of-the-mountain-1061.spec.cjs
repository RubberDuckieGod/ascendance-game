'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const relicTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-lt146-'));
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let tail='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{tail=(tail+data).slice(-10000)});
 try{
  await expect.poll(async()=>{
   if(child.exitCode!==null)throw Error(tail);
   try{return(await fetch(url+'health')).ok}catch(_){return false}
  },{timeout:15000}).toBe(true);
  await use({url,dir});
 }finally{
  if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

function approach(online){
 init('Q009',online?['Aldric','Lyra']:['Aldric']);
 const rows=Object.fromEntries(['L026','L035','L034'].map(id=>[id,structuredClone(LOCS.find(tile=>tile.id===id))]));
 g.tiles={'0,0':{...rows.L026,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 g.hero={x:0,y:0};
 if(online)Object.assign(g.lyra,{x:0,y:0});
 const route=legal(rows.L035,g.hero)[0];
 if(!route)throw Error('Expected a legal Forgotten Forge route.');
 const destination=route.x+','+route.y;
 g.tiles[destination]={...rows.L035,edges:route.edges,revealed:true,revealResolved:true,visited:false,enemies:[],enc:true,searchCount:0};
 const road=legal(rows.L034,{x:route.x,y:route.y})[0];
 if(!road)throw Error('Expected a legal Echoing Chamber approach.');
 const soldier=encounterEnemy320('E040');
 if(!soldier?.hp)throw Error('Expected the actual Gravebound Soldier.');
 Object.assign(soldier,{enemyUid1074:'heart-armor-audit-attacker'});
 g.tiles[road.x+','+road.y]={...rows.L034,edges:road.edges,revealed:true,revealResolved:true,visited:true,enc:false,enemies:[soldier]};
 g.pool=g.pool.filter(tile=>!Object.hasOwn(rows,tile.id));
 g.actions=3;
 g.conditions=[];
 g.equipped.Aldric={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 const unarmedHand=g.heroHand.filter(card=>card.speed!=='Reaction');
 g.heroDeck.push(...g.heroHand.filter(card=>card.speed==='Reaction'));
 g.heroHand=unarmedHand;
 const stock=g.lootDeck;
 if(stock.filter(id=>id==='LT146').length!==1)throw Error('Expected the original single physical Armor Relic.');
 g.lootDeck=['LT146','LT100','LT041'].map(id=>{
  const card=stock.find(row=>row===id);
  if(!card)throw Error('Expected stocked Loot '+id);
  return card;
 });
 const cache=g.encDeck.find(card=>card.id==='EN017');
 if(!cache)throw Error('Expected Saboteur’s Cache.');
 g.encDeck=[{...cache,fixedSeverity:3}];
 g.encDiscard=[];
 g.forceNextEncounterSeverity320=3;
 g.activeHero='Aldric';lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return {destination,state};
}

async function open(page,server){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisit1061&&window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function view(game=g){
 const held=game.inventory.Aldric.filter(row=>row.kind==='loot'&&row.id==='LT146').reduce((n,row)=>n+Number(row.qty),0);
 const award=game.firstVisitCaches1061?.entries?.L035??game.firstVisitCacheSolo1061?.entries?.L035;
 return {held,stock:game.lootDeck.filter(row=>(typeof row==='string'?row:row.id)==='LT146').length,
  armor:game===g?heroArmorValue('Aldric'):null,allyArmor:game===g&&game.lyra?heroArmorValue('Lyra'):null,
  slot:game.equipped.Aldric.Armor,hp:game.hp,round:game.round,source:award?.reward?.itemIds||[],
  attack:game.adventureLog.find(line=>typeof line==='string'&&line.includes('ENEMY ATTACK')&&line.includes('Gravebound Soldier')&&line.includes('Aldric'))};
}

async function earn(page,destination){
 const reward=page.locator('[data-forgotten-forge-reward="loot"]');
 await page.locator(`.tile[data-key="${destination}"] .tname`).click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
 expect(await reward.isVisible()&&await reward.isEnabled()).toBe(false);
 await page.locator('#resolveEnc').click();
 await expect(reward).toBeEnabled({timeout:15000});
 const baseline=await page.evaluate(view);
 expect(baseline).toMatchObject({held:0,stock:1,slot:null,source:[]});
 await reward.click();
 await expect.poll(()=>page.evaluate(view)).toMatchObject({held:1,stock:0,armor:baseline.armor+1,allyArmor:baseline.allyArmor,slot:null});
 const earned=await page.evaluate(view);
 expect(earned.source).toContain('LT146');
 expect(earned.source).toHaveLength(2);
 expect(await reward.isVisible()&&await reward.isEnabled()).toBe(false);
 return earned;
}

async function declineDefense(pages){
 const decline=await Promise.any(pages.map(async page=>{
  const button=page.locator('#reactionOverlay').getByRole('button',{name:'Decline',exact:true});
  await button.waitFor({state:'visible',timeout:15000});
  return button;
 }));
 await decline.click();
}

function checkHit(earned,after){
 expect(after.attack).toEqual(expect.any(String));
 const values=after.attack.match(/d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)/);
 expect(values?.slice(1).map(Number)).toHaveLength(4);
 const [die,attack,armor,damage]=values.slice(1).map(Number);
 expect(armor).toBe(earned.armor);
 expect(die+attack-armor).toBeGreaterThanOrEqual(1);
 expect(damage).toBe(die+attack-armor);
 expect(after.hp).toBe(earned.hp-damage);
 expect(attack+die-(armor-1)).toBe(damage+1);
 expect(after).toMatchObject({held:1,stock:0,slot:null});
}

relicTest('LT146 solo Forgotten Forge rewards one physical Heart and its carried Armor reduces a real Attack',async({page,server},info)=>{
 await open(page,server);
 const {destination}=await page.evaluate(approach,false);
 const earned=await earn(page,destination);
 await page.locator('#pass32521').click();
 await declineDefense([page]);
 await expect.poll(()=>page.evaluate(view),{timeout:20000}).toMatchObject({round:2,attack:expect.any(String)});
 const settled=await page.evaluate(view);
 checkHit(earned,settled);
 await info.attach('heart-armor-measured',{contentType:'application/json',body:JSON.stringify({earned,settled})});
});

relicTest('LT146 authenticated Workshop Armor protects only its owner and carries through rejoin',async({browser,server},info)=>{
 test.setTimeout(105000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(owner,server),open(peer,server)]);
  const {destination,state}=await owner.evaluate(approach,true);
  const code='HEARTARMOR'+Date.now(),file=path.join(server.dir,code+'.json');
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  const earned=await earn(owner,destination);
  await expect.poll(()=>peer.evaluate(view)).toEqual(earned);
  await owner.locator('#pass32521').click();
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await peer.locator('#pass32521').click();
  await declineDefense([owner,peer]);
  await expect.poll(()=>peer.evaluate(view),{timeout:20000}).toMatchObject({round:2,attack:expect.any(String)});
  const settled=await peer.evaluate(view);
  checkHit(earned,settled);
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(persisted.inventory.Aldric.filter(row=>row.id==='LT146')).toHaveLength(1);
  expect(persisted.lootDeck).not.toContain('LT146');
  expect(persisted.hp).toBe(settled.hp);
  await open(owner,server);await join(owner,code,'Aldric');
  await expect.poll(()=>owner.evaluate(view)).toEqual(settled);
  await info.attach('heart-armor-measured',{contentType:'application/json',body:JSON.stringify({earned,settled})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
