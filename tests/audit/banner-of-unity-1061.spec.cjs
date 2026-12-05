'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const bannerTest=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-lt142-'));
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

function arena(online){
 init('Q003',online?['Aldric','Vaelis']:['Aldric']);
 const terrain=(id,edges,enemies=[])=>{
  const tile=structuredClone(LOCS.find(row=>row.id===id));
  if(!tile)throw Error('Missing authored Location '+id);
  return {...tile,edges,enemies,revealed:true,visited:true,revealResolved:true,enc:false,searchLimit:1,searchCount:0};
 };
 const enemy=label=>({...encounterEnemy320('E040'),hp:30,max:30,move:0,range:0,enemyUid1074:label});
 g.tiles={'0,0':terrain('L039',online?{E:true,N:true}:{E:true}),
  '1,0':terrain('L047',{W:true,E:online},online?[]:[enemy('banner-weapon-target')])};
 if(online){
  g.tiles['2,0']=terrain('L007',{W:true},[enemy('banner-apart-target')]);
  g.tiles['0,-1']=terrain('L001',{S:true},[enemy('banner-shared-target')]);
  const vaelis=ascStatusRules33627.body(g,'Vaelis');
  Object.assign(vaelis,{x:1,y:0,conditions:[]});
  const cards=[...vaelis.hand,...vaelis.deck,...vaelis.discard],bolts=cards.filter(card=>card.id==='H004-001');
  if(bolts.length!==2)throw Error('Expected both printed Arcane Bolt copies.');
  Object.assign(vaelis,{hand:bolts,deck:cards.filter(card=>card.id!=='H004-001'),discard:[]});
  const stocked=Object.values(g.equipmentDecks).find(stock=>stock.includes('EQ070'));
  if(!stocked)throw Error('Expected a physical short-range Weapon.');
  stocked.splice(stocked.indexOf('EQ070'),1);
  const previous=g.equipped.Vaelis.Weapon;
  if(previous)addInventoryItem('Vaelis',previous,'equipment',1);
  g.equipped.Vaelis.Weapon='EQ070';
 }else{
  const cards=[...g.heroHand,...g.heroDeck,...g.heroDiscard];
  const sword=cards.find(card=>card.id==='H001-002');
  if(!sword)throw Error('Missing the authored Longsword Strike.');
  g.heroHand=[sword];
  g.heroDeck=cards.filter(card=>card.uid!==sword.uid);
  g.heroDiscard=[];
 }
 g.hero={x:0,y:0};g.actions=3;g.activeHero='Aldric';g.conditions=[];
 const cache=g.searchDeck.find(card=>card.id==='SD001');
 if(!cache||g.lootDeck.filter(id=>id==='LT142').length!==1)throw Error('Expected Hidden Cache and its one physical Banner.');
 g.searchDeck=[cache];
 g.lootDeck=g.lootDeck.filter(id=>id==='LT142'||id==='LT041');
 lobbyClose();render();
 const state=serializableGameState();state.adventureStarted32723=state.game.adventureStarted32723=true;
 return state;
}

function read(game=g){
 const W=ascEnemyWorld1074;
 const enemies=Object.fromEntries(Object.values(game.tiles).flatMap(tile=>tile.enemies||[]).map(enemy=>[enemy.enemyUid1074,enemy.hp]));
 const hero=game.partyHeroes.includes('Vaelis')?'Vaelis':'Aldric';
 const vaelis=game.heroRuntimeStates?.Vaelis;
 const unit=hero==='Aldric'?game:vaelis;
 return {round:game.round,position:W.key(W.pos(game,hero)),actions:unit.actions,
  enemies,marks:game.enemyRules1074?.receipts?.bannerAttacks1061||{},
  banner:W.bannerAttackBonus(game,hero),
  held:game.inventory.Aldric.filter(row=>row.kind==='loot'&&row.id==='LT142').reduce((sum,row)=>sum+Number(row.qty),0),
  stock:game.lootDeck.filter(row=>(typeof row==='string'?row:row.id)==='LT142').length,
  searches:game.tiles['0,0'].searchCount,
  log:game.adventureLog.filter(line=>typeof line==='string'&&(/BANNER OF UNITY|Arcane Bolt: Vaelis Attack|CARD Longsword Strike: Attack|ATTACK —/.test(line)))};
}

async function open(page,server){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
 await page.evaluate(()=>{
  window.bannerPackets=[];
  const receive=mpHandleMessage;
  mpHandleMessage=function(message){bannerPackets.push(message);return receive.apply(this,arguments)};
 });
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function claim(page,hero){
 if(!(await page.evaluate(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero)))
  await page.evaluate(()=>ascRoomTurn33618.claim());
 await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
}
async function canonical(page){
 const after=await page.evaluate(()=>{const at=bannerPackets.length;mpSend('REQUEST_STATE',{});return at});
 await page.waitForFunction(after=>bannerPackets.slice(after).some(message=>message.type==='ROOM_STATE'),after);
 const snapshot=await page.evaluate(after=>bannerPackets.slice(after).find(message=>message.type==='ROOM_STATE').data.game,after);
 return page.evaluate(({source,snapshot})=>(0,eval)('('+source+')')(snapshot),{source:read.toString(),snapshot});
}

async function earnBanner(page){
 const before=await page.evaluate(()=>heroActionCount('Aldric'));
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await page.locator('#resolveSearch').click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({held:1,stock:0,searches:1});
 expect(await page.evaluate(()=>heroActionCount('Aldric'))).toBe(before-1);
}

async function move(page,key){
 await page.locator(`.tile[data-key="${key}"] .tname`).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({position:key});
}
const arcaneBolt=page=>page.locator('#runtimeHeroHand').getByRole('button',{name:/Arcane Bolt/}).first();
const containsLog=(state,text)=>state.log.some(line=>line.includes(text));

bannerTest('LT142 paid Old Battlefield Search funds exactly the first Weapon and then first Basic Attack in a new Round',async({page,server},info)=>{
 await open(page,server);
 await page.evaluate(arena,false);
 await earnBanner(page);
 await move(page,'1,0');
 const before=await page.evaluate(read);
 const weaponBase=await page.evaluate(()=>aldricBaseAttackValue()+legacyEquipmentAttackBonus('Aldric'));
 expect(before).toMatchObject({round:1,banner:1,held:1,stock:0,actions:1,marks:{}});
 await page.locator('#hand').getByRole('button',{name:/Longsword Strike/}).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({round:1,banner:0,marks:{Aldric:1}});
 const weapon=await page.evaluate(read);
 expect(containsLog(weapon,'CARD Longsword Strike: Attack '+(weaponBase+1)+' ')).toBe(true);
 expect(weapon.log.filter(line=>line.includes('BANNER OF UNITY'))).toHaveLength(1);
 expect(weapon.enemies['banner-weapon-target']).toBeLessThan(before.enemies['banner-weapon-target']);

 await page.evaluate(()=>passHero32521());
 await page.locator('#reactionOverlay').getByRole('button',{name:'Decline',exact:true}).click();
 await expect.poll(()=>page.evaluate(read)).toMatchObject({round:2,banner:1,actions:3});
 await page.locator('#attack').click();
 const first=await page.evaluate(read);
 const basicBase=await page.evaluate(()=>activeAttackValue());
 expect(first).toMatchObject({round:2,banner:0,marks:{Aldric:2}});
 expect(containsLog(first,'Base/Equipment Attack '+(basicBase+1)+' ')).toBe(true);
 await page.locator('#attack').click();
 const second=await page.evaluate(read);
 expect(second.log[0]).toContain('Base/Equipment Attack '+basicBase+' ');
 expect(first.enemies['banner-weapon-target']-second.enemies['banner-weapon-target']+1)
  .toBe(weapon.enemies['banner-weapon-target']-first.enemies['banner-weapon-target']);
 expect(second.log.filter(line=>line.includes('BANNER OF UNITY'))).toHaveLength(2);
 await info.attach('banner-weapon-and-basic',{contentType:'application/json',body:JSON.stringify({before,weapon,first,second})});
});

bannerTest('LT142 authenticated Spell while apart consumes the opportunity, co-location and rejoin preserve the Round receipt',async({browser,server},info)=>{
 test.setTimeout(120000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [bearer,actor]=await Promise.all(contexts.map(context=>context.newPage()));
 const attacks=[];
 actor.on('websocket',socket=>socket.on('framesent',({payload})=>{
  const message=JSON.parse(String(payload));
  if(message.type==='COMBAT_COMMAND')attacks.push(...(message.data.enemyEvents1074||[]).filter(event=>event.attack?.isAttack));
 }));
 try{
  await Promise.all([open(bearer,server),open(actor,server)]);
  const state=await bearer.evaluate(arena,true),code='BANNERUNITY'+Date.now();
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await join(bearer,code,'Aldric');await join(actor,code,'Vaelis');
  await claim(bearer,'Aldric');
  await earnBanner(bearer);
  await expect.poll(()=>actor.evaluate(read)).toMatchObject({held:1,stock:0,searches:1,banner:0});
  await bearer.locator('#pass32521').click();
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero===null);
  await claim(actor,'Vaelis');

  const before=await canonical(actor),spellBase=await actor.evaluate(()=>extraAttack('Vaelis'));
  expect(before).toMatchObject({position:'1,0',round:1,banner:0,marks:{}});
  await arcaneBolt(actor).click();
  await expect.poll(()=>canonical(actor)).toMatchObject({marks:{Vaelis:1}});
  const apart=await canonical(actor);
  expect(attacks[0]).toMatchObject({afterDamage:spellBase-2,attack:{attackerId:'Vaelis',isAttack:true,equipmentCard1061:'H004-001'}});
  expect(attacks[0].attack.weaponAttack).not.toBe(true);
  expect(apart.enemies['banner-apart-target']).toBe(30-(spellBase-2));
  expect(apart.log.filter(line=>line.includes('BANNER OF UNITY'))).toHaveLength(0);

  await open(actor,server);await join(actor,code,'Vaelis');await claim(actor,'Vaelis');
  await expect.poll(()=>canonical(actor)).toMatchObject({marks:{Vaelis:1},position:'1,0',actions:2});
  await move(actor,'0,0');
  await expect.poll(()=>canonical(actor)).toMatchObject({marks:{Vaelis:1},banner:0,position:'0,0'});
  const basicBase=await actor.evaluate(()=>activeAttackValue());
  await actor.locator('#attack').click();
  await expect.poll(()=>canonical(bearer)).toMatchObject({marks:{Vaelis:1}});
  await expect.poll(async()=>(await canonical(bearer)).enemies['banner-shared-target']).toBeLessThan(30);
  const shared=await canonical(bearer);
  expect(attacks[1]).toMatchObject({afterDamage:basicBase-2,attack:{attackerId:'Vaelis',isAttack:true}});
  expect(shared.log.filter(line=>line.includes('BANNER OF UNITY'))).toHaveLength(0);
  if(await actor.evaluate(()=>ascRoomTurn33618.state()?.round===1&&!ascRoomTurn33618.state()?.passed?.Vaelis))
   await actor.evaluate(()=>ascRoomTurn33618.end());
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.round===2);
  await claim(actor,'Vaelis');
  expect(await canonical(actor)).toMatchObject({round:2,position:'0,0',banner:1,marks:{Vaelis:1}});
  const sharedSpellBase=await actor.evaluate(()=>extraAttack('Vaelis'));
  await arcaneBolt(actor).click();
  await expect.poll(()=>canonical(bearer)).toMatchObject({marks:{Vaelis:2},banner:0});
  const next=await canonical(bearer);
  expect(attacks[2]).toMatchObject({afterDamage:sharedSpellBase+1-2,attack:{attackerId:'Vaelis',isAttack:true,equipmentCard1061:'H004-001'}});
  expect(attacks[2].attack.weaponAttack).not.toBe(true);
  expect(shared.enemies['banner-shared-target']-next.enemies['banner-shared-target']).toBe(sharedSpellBase+1-2);
  await move(actor,'1,0');
  expect(await canonical(actor)).toMatchObject({round:2,position:'1,0',banner:0,marks:{Vaelis:2}});
  await move(actor,'0,0');
  expect(await canonical(actor)).toMatchObject({round:2,position:'0,0',banner:0,marks:{Vaelis:2}});
  await info.attach('banner-apart-rejoin-shared',{contentType:'application/json',body:JSON.stringify({before,apart,shared,next,attacks})});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

bannerTest('Solo enters Old Battlefield and earns the stocked Banner only after the ordinary Travel Encounter',async({page,server},info)=>{
 await open(page,server);
 await page.evaluate(()=>{
  init('Q003',['Aldric']);
  const battlefield=structuredClone(LOCS.find(row=>row.id==='L039'));
  const road=structuredClone(LOCS.find(row=>row.id==='L047'));
  const encounter=g.encDeck.find(card=>card.id==='EN017');
  if(!battlefield?.enc||!road||!encounter||g.lootDeck.filter(row=>row==='LT142').length!==1)
   throw Error('Missing the authored battlefield, road, Travel Encounter, or stocked Banner.');
  g.tiles={'0,0':{...road,edges:{E:true},enemies:[],visited:true,revealResolved:true,enc:false},
   '1,0':{...battlefield,edges:{W:true},enemies:[],visited:false,revealed:true,revealResolved:true,searchCount:0}};
  g.hero={x:0,y:0};g.activeHero='Aldric';g.actions=3;g.gold=100;g.conditions=[];
  g.lootDeck=g.lootDeck.filter(row=>['LT142','LT041'].includes(row));
  g.encDeck=[{...encounter,fixedSeverity:3}];g.encDiscard=[];g.forceNextEncounterSeverity320=3;
  lobbyClose();render();
 });
 const snapshot=()=>page.evaluate(()=>({
  actions:g.actions,gold:g.gold,deck:g.lootDeck,inventory:g.inventory.Aldric.filter(row=>row.id==='LT142'),
  searchCount:g.tiles['1,0'].searchCount,relics:g.firstVisitCacheSolo1061?.entries?.L039||null,
  standard:g.firstVisit1061?.entries?.L039?.stage||null,
 }));
 const before=await snapshot(),remaining=before.deck.filter(row=>row!=='LT142');
 expect(before).toMatchObject({actions:3,gold:100,inventory:[],searchCount:0,relics:null,standard:null});
 await page.locator('.tile[data-key="1,0"] .tname').click();
 await page.waitForFunction(()=>pEnc?.card?.id==='EN017');
 expect(await snapshot()).toMatchObject({actions:2,gold:100,inventory:[],searchCount:0,relics:{stage:'draw'},standard:'waiting'});
 await page.evaluate(()=>{window.savedBattlefieldRandom=Math.random;Math.random=()=>new Error().stack.includes('at battlefieldReward (')?1/3:window.savedBattlefieldRandom()});
 try{
  await page.locator('#resolveEnc').click();
  await expect.poll(snapshot).toMatchObject({actions:2,gold:120,deck:remaining,inventory:[{id:'LT142',qty:1}],searchCount:0,
   relics:{stage:'resolved',reward:{name:'Forgotten Relics',roll:3,kind:'loot',itemIds:['LT142'],recipient:'Aldric'}}});
 }finally{await page.evaluate(()=>{Math.random=window.savedBattlefieldRandom})}
 const named=page.locator('#firstVisitDialog1061');
 await expect(named.getByRole('heading',{name:'Raise the Fallen Standard'})).toBeVisible();
 await named.getByRole('button',{name:/Aldric.*Inspired/}).click();
 await expect.poll(snapshot).toMatchObject({actions:2,deck:remaining,inventory:[{id:'LT142',qty:1}],standard:'used'});
 await info.attach('old-battlefield-physical-banner',{contentType:'application/json',body:JSON.stringify({before,after:await snapshot()})});
});
