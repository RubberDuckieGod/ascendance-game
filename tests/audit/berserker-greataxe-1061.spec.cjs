'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-greataxe-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-12000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`,output:()=>output};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return (await fetch(server.url+'health')).ok}catch{return false}
 }).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const ended=once(server.child,'exit');server.child.kill();await ended}
 await fs.rm(server.dir,{recursive:true,force:true});
});

function seed({hosted}){
 init('Q003',hosted?['Lyra','Aldric']:['Lyra']);
 lobbySetMultiplayerControls('local','LOCAL-GREATAXE','Lyra');
 lobbyClose();
 const stock=g.equipmentDecks.Rare,index=stock.indexOf('EQ016');
 if(index<0||stock.filter(id=>id==='EQ016').length!==1)throw Error('Expected the single stocked Greataxe.');
 stock.splice(index,1);
 addInventoryItem('Lyra','EQ016','equipment');
 if(g.equipped.Aldric?.Shield==='EQ078'){
  unequipItem('Aldric','Shield');
  removeInventoryEntry('Aldric','equipment:EQ078');
 }else{
  const shields=Object.values(g.equipmentDecks).find(deck=>deck.includes('EQ078'));
  if(!shields)throw Error('Expected a stocked Shield.');
  shields.splice(shields.indexOf('EQ078'),1);
 }
 addInventoryItem('Lyra','EQ078','equipment');
 equipInventoryItem('Lyra','equipment:EQ078');
 const cards=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard],quick=cards.find(card=>card.id==='H002-001');
 if(!quick?.uid)throw Error('Expected one physical Quick Strike.');
 g.lyraHand=[quick];
 g.lyraDeck=cards.filter(card=>card.uid!==quick.uid);
 g.lyraDiscard=[];
 const tile=id=>({...structuredClone(LOCS.find(row=>row.id===id)),revealed:true,visited:true,revealResolved:true,enc:false,
  special:'None.',ongoing:'None.',traits:[],edges:{},enemies:[]});
 g.tiles={'0,0':tile('L001'),'1,0':tile('L003')};
 g.tiles['0,0'].enemies=[{...encounterEnemy320('E001'),hp:30,max:30,maxHp:30,
  conditions:[],enemyUid1074:'greataxe-raider'}];
 Object.assign(g.lyra,{x:0,y:0,actions:3,quickDrawUsed:true,conditions:[]});
 Object.assign(g,{hero:{x:1,y:0},actions:3,conditions:[],round:2,phase:'Hero Phase',activeHero:'Lyra',turnHero:'Lyra',
  adventureStarted32723:true,adventureLog:[]});
 g.campaign.instanceId32537='native-berserker-greataxe';
 if(hosted)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Lyra',
  started:{Lyra:true,Aldric:false},actions:{Lyra:3,Aldric:3},startSeqByHero:{Lyra:1,Aldric:0},
  passed:{Lyra:false,Aldric:false},activationSeq:1,seq:4};
 render();
 return quick.uid;
}

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
}
async function join(page,code,role){
 await page.evaluate(({code,role})=>{
  lobbySetMultiplayerControls('remote',code,role);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,role});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
}
function view(){
 const en=g.tiles['0,0'].enemies[0],equipment=g.equipped.Lyra;
 return {attack:heroAttackValueFor('Lyra'),enemyHp:en.hp,armor:effArmor(en),heroHp:g.lyra.hp,
  weapon:equipment.Weapon,shield:equipment.Shield,actions:g.lyra.actions,
  carriedShield:heroInventory('Lyra').filter(row=>row.id==='EQ078').reduce((count,row)=>count+row.qty,0),
  cards:g.lyraDiscard.filter(card=>card.id==='H002-001').map(card=>card.uid),
  heldCards:g.lyraHand.filter(card=>card.id==='H002-001').map(card=>card.uid),log:g.adventureLog.slice(0,16)};
}

for(const hosted of [false,true])test(`EQ016 offers the Health cost before an Attack and excludes a Shield in ${hosted?'an authenticated room':'solo'}`,async({browser},info)=>{
 test.setTimeout(60000);
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),pages=[actor,peer].filter(Boolean);
 const wire=[],errors=[],prompts=[],nativePrompts=[];
 try{
  actor.on('dialog',dialog=>{
   if(dialog.message().includes('Reckless Assault'))nativePrompts.push(dialog.message());
   return dialog.dismiss();
  });
  actor.on('websocket',socket=>{
   for(const [side,event] of [['sent','framesent'],['received','framereceived']])socket.on(event,({payload})=>{
    const packet=JSON.parse(String(payload));
    if(/^(COMBAT_COMMAND|TURN_COMMAND|HERO_COMMAND|RESOURCE_COMMAND)(?:_(?:ACK|REJECTED))?$/.test(packet.type))wire.push({side,...packet});
   });
  });
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  await open(actor);
  const cardUid=await actor.evaluate(seed,{hosted}),code=`GREATAXE${Date.now()}`;
  const shieldBefore=await actor.evaluate(view);
  expect(shieldBefore).toMatchObject({shield:'EQ078',carriedShield:0,actions:3});
  await actor.evaluate(()=>openInventory());
  await actor.locator('#inventoryList .invCard').filter({hasText:'EQ016'}).getByRole('button',{name:'Equip',exact:true}).click();
  expect(await actor.evaluate(view)).toMatchObject({weapon:'EQ016',shield:null,carriedShield:1,actions:3});
  await actor.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
  if(peer){
   const state=await actor.evaluate(()=>serializableGameState());
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state,adventureStarted32723:true}));
   await open(peer);
   await join(actor,code,'Lyra');
   await join(peer,code,'Aldric');
  }
  await actor.evaluate(()=>openInventory());
  await actor.locator('#inventoryList .invCard').filter({hasText:'EQ078'}).getByRole('button',{name:'Equip',exact:true}).click();
  await actor.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
  const before=await actor.evaluate(view);
  expect(before).toMatchObject({weapon:'EQ016',shield:null,carriedShield:1,actions:3,cards:[],heldCards:[cardUid]});
  expect(before.log.some(line=>line.includes('cannot equip a Shield'))).toBe(true);
  const title='Berserker’s Greataxe — Reckless Assault';
  const choice=actor.getByRole('dialog',{name:title,exact:true});
  const choose=async(label,expected)=>{
   const sent=wire.filter(packet=>packet.side==='sent'&&packet.type==='COMBAT_COMMAND').length;
   await actor.locator('#attack').click();
   await expect(choice).toContainText('Suffer 1 damage to add 2 Damage to your Attack on Goblin Raider?');
   if(peer)await expect(peer.getByRole('dialog',{name:title,exact:true})).toHaveCount(0);
   expect(await actor.evaluate(view)).toMatchObject(expected);
   expect(wire.filter(packet=>packet.side==='sent'&&packet.type==='COMBAT_COMMAND')).toHaveLength(sent);
   await choice.getByRole('button',{name:label,exact:true}).click();
   await expect(choice).toHaveCount(0);
   prompts.push(label);
  };
  const initial={heroHp:before.heroHp,enemyHp:before.enemyHp,actions:3,cards:[],heldCards:[cardUid]};
  await choose('Cancel Attack',initial);
  for(const page of pages)expect(await page.evaluate(view)).toMatchObject(initial);
  const damage=Math.max(1,before.attack-before.armor),afterFirst={heroHp:before.heroHp-1,enemyHp:before.enemyHp-damage-2,
   actions:2,cards:[],heldCards:[cardUid]};
  await choose('Use Reckless Assault',initial);
  for(const page of pages)await expect.poll(()=>page.evaluate(view)).toMatchObject(afterFirst);
  await choose('Keep normal Attack',afterFirst);
  const final={...afterFirst,enemyHp:afterFirst.enemyHp-damage,actions:1,weapon:'EQ016',shield:null,carriedShield:1};
  for(const page of pages)await expect.poll(()=>page.evaluate(view)).toMatchObject(final);
  expect(nativePrompts).toEqual([]);
  if(peer){
   const attacks=()=>wire.filter(packet=>packet.type==='COMBAT_COMMAND'&&wire.some(
    reply=>reply.type==='COMBAT_COMMAND_ACK'&&reply.data.id===packet.data.id))
    .flatMap(packet=>packet.data.enemyEvents1074||[]).map(event=>({
     incoming:event.incoming,damage:event.afterDamage,reckless:event.attack.recklessAssault1061===true
    }));
   await expect.poll(attacks).toEqual([{incoming:damage,damage:damage+2,reckless:true},{incoming:damage,damage,reckless:false}]);
   expect(wire.filter(packet=>packet.type==='COMBAT_COMMAND_REJECTED')).toEqual([]);
   const persisted=JSON.parse(await fs.readFile(path.join(server.dir,code+'.json'),'utf8')).state.game;
   expect(persisted.lyra).toMatchObject({hp:final.heroHp,actions:1});
   expect(persisted.tiles['0,0'].enemies[0].hp).toBe(final.enemyHp);
   await peer.reload({waitUntil:'domcontentloaded'});
   await join(peer,code,'Aldric');
   await expect.poll(()=>peer.evaluate(view)).toMatchObject(final);
  }else{
   const save=await actor.evaluate(()=>buildSaveFile('Berserker Greataxe after attacks'));
   await open(actor);
   await actor.evaluate(raw=>applyLoadedSave(raw),save);
   expect(await actor.evaluate(view)).toMatchObject(final);
  }
  expect(errors).toEqual([]);
  await info.attach('greataxe-attack-proof',{contentType:'application/json',
  body:JSON.stringify({hosted,shieldBefore,before,afterFirst,final,prompts,nativePrompts,wire})});
 }catch(error){
  const state=await Promise.all(pages.map(page=>page.evaluate(view).catch(()=>null)));
  await info.attach('greataxe-fixture-failure',{contentType:'application/json',
   body:JSON.stringify({state,prompts,nativePrompts,errors,wire,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});
