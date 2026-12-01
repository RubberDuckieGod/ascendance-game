const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
async function state(page){const start=await page.evaluate(()=>{const count=packets.length;mpSend('REQUEST_STATE',{});return count});await page.waitForFunction(start=>packets.slice(start).some(m=>m.type==='ROOM_STATE'),start);return page.evaluate(start=>packets.slice(start).find(m=>m.type==='ROOM_STATE').data.game,start)}
function prepare(){
 init('Q001',['Rowan','Aldric']);
 const lookoutIndex=g.pool.findIndex(tile=>tile.id==='L006');
 if(lookoutIndex<0)throw Error('Q001 must include Goblin Lookout.');
 const [lookout]=g.pool.splice(lookoutIndex,1);
 Object.assign(lookout,{edges:{W:true},enemies:[],visited:true,firstVisitTriggered:true,revealResolved:true});
 g.tiles['1,0']=lookout;
 const captain=enemy('Captain');captain.hp=2;
 const origin=g.tiles['0,0'];
 Object.assign(origin,{edges:{E:true},enemies:[captain],visited:true,firstVisitTriggered:true,revealResolved:true});
 // Resume after the Captain has reached Stonebrook and the first Villager is safe.
 Object.assign(q001State(),{lookoutRevealed:true,captainSpawned:true,captainDefeated:false,rescued:1,villagers:3});
 const rowan=runtimeHeroState('Rowan');rowan.actions=3;
 if(!rowan.hand.some(card=>card.id==='H005-009')){
  const cardIndex=rowan.deck.findIndex(card=>card.id==='H005-009');
  if(cardIndex<0)throw Error('The Rowan deck must include Set Snare.');
  rowan.hand.push(...rowan.deck.splice(cardIndex,1));
 }
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:'Rowan',actions:0});
 lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=true;state.game.adventureStarted32723=true;
 state.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Rowan',started:{Rowan:true,Aldric:false},
  actions:{Rowan:3,Aldric:0},startSeqByHero:{Rowan:1,Aldric:0},passed:{Rowan:false,Aldric:false},activationSeq:1,seq:4};
 state.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 return state;
}
test('Set Snare: native lethal Captain immediately completes Q001 and pays rewards once',async({browser},info)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-snare-captain-data-'));
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',x=>log=(log+x).slice(-50000));
 const contexts=[],pages=[],url=`http://127.0.0.1:${port}/`,code=`SNARECAPTAIN${Date.now()}`;
 try{
  await expect.poll(async()=>{try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);
  for(let i=0;i<2;i++){const context=await browser.newContext();contexts.push(context);const page=await context.newPage();pages.push(page);page.on('dialog',d=>d.type()==='prompt'?d.accept('1'):d.dismiss());await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascSnare33622&&window.ascQuestRewards33622);await page.evaluate(()=>{window.packets=[];const before=mpHandleMessage;mpHandleMessage=function(m){packets.push(m);return before.apply(this,arguments)}})}
  const save=await pages[0].evaluate(prepare);
  fs.writeFileSync(path.join(dir,code+'.json'),JSON.stringify({room:code,state:save}));
  for(const [index,hero] of ['Rowan','Aldric'].entries()){
   await pages[index].evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
   await pages[index].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.turnHero==='Rowan');
  }
  const before=await state(pages[0]);
  expect(before.tiles['1,0'].id).toBe('L006');
  expect(before.tiles['0,0'].enemies).toContainEqual(expect.objectContaining({name:'Goblin Captain',hp:2,roomEnemyId3301:expect.any(String)}));
  expect(before.campaign.q001).toMatchObject({lookoutRevealed:true,captainSpawned:true,captainDefeated:false,rescued:1,fires:0});
  expect(before.roomAuthority3300.actions.Rowan).toBe(3);
  await pages[0].locator('#q001Villager').click();
  for(const page of pages)await expect.poll(()=>page.evaluate(()=>g.campaign.q001.rescued)).toBe(2);
  const rescued=await state(pages[0]);
  expect(rescued.campaign.q001).toMatchObject({rescued:2,villagers:2});
  expect(rescued.roomAuthority3300.actions.Rowan).toBe(2);
  const placement=await pages[0].evaluate(()=>playExtraCard(runtimeHeroState('Rowan').hand.find(c=>c.id==='H005-009')));expect(placement?.error).toBeFalsy();
  for(const page of pages)await expect(page.locator('.ascSnareMarker33622 svg')).toHaveCount(1);
  const armed=await state(pages[0]);
  expect(armed.roomAuthority3300.actions.Rowan).toBe(1);
  await pages[0].evaluate(()=>{const t=g.tiles['0,0'],captain=t.enemies.find(e=>e.name==='Goblin Captain');moveDamagedEnemyPrompt('Rowan',{name:'Snare Captain forced entry'},[{en:captain,t}],1);render();mpScheduleState()});
  for(const page of pages)await expect.poll(()=>page.evaluate(()=>Number(g.heroKills3259?.Rowan||0)),{timeout:10000}).toBe(Number(armed.heroKills3259?.Rowan||0)+1);
  for(const page of pages)await expect(page.locator('.ascSnareMarker33622')).toHaveCount(0);
  for(const page of pages)await page.waitForFunction(()=>g.campaign.questStatus.Q001==='Completed'&&Object.values(g.campaign.questRewardReceipts33622||{}).filter(r=>r.quest==='Q001').length===1,null,{timeout:10000});
  const canonical=await state(pages[0]),clients=await Promise.all(pages.map(page=>page.evaluate(()=>({role:mpRole,phase:g.phase,turn:ascRoomTurn33618.state()?.turnHero,quest:g.campaign.questStatus.Q001,captainDefeated:g.campaign.q001.captainDefeated,killCredit:g.heroKills3259?.Rowan||0,gold:g.gold,receiptCount:Object.values(g.campaign.questRewardReceipts33622||{}).filter(r=>r.quest==='Q001').length}))));
  const actual={canonical:{status:canonical.campaign.questStatus.Q001,captainDefeated:canonical.campaign.q001.captainDefeated,gold:canonical.gold,kills:canonical.heroKills3259?.Rowan||0,receiptCount:Object.values(canonical.campaign.questRewardReceipts33622||{}).filter(r=>r.quest==='Q001').length,enemies:Object.values(canonical.tiles).flatMap(t=>t.enemies||[]).map(e=>({name:e.name,hp:e.hp}))},clients};
 await info.attach('canonical-captain-objective',{body:JSON.stringify(actual,null,2),contentType:'application/json'});
  expect(actual.canonical).toMatchObject({status:'Completed',captainDefeated:true,gold:before.gold+75,kills:Number(armed.heroKills3259?.Rowan||0)+1,receiptCount:1});
  expect(canonical.xp.Rowan).toBe((before.xp.Rowan||0)+100);expect(canonical.xp.Aldric).toBe((before.xp.Aldric||0)+100);expect(canonical.reputation).toBe(before.reputation+1);expect(canonical.equipmentDecks.Common).toEqual(before.equipmentDecks.Common.slice(1));
  for(const client of clients)expect(client).toMatchObject({quest:'Completed',captainDefeated:true,gold:before.gold+75,receiptCount:1});
 }finally{await info.attach('isolated-server-log',{body:log,contentType:'text/plain'});await Promise.allSettled(contexts.map(c=>c.close()));if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}
});
