'use strict';

const {test,expect}=require('@playwright/test');
const {cardTargetDialog}=require('./legacy-hand-choices.cjs');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-falchion-'));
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

function seed({hosted,controls}){
 init('Q003',hosted?['Lyra','Aldric']:['Lyra']);
 lobbySetMultiplayerControls('local','LOCAL-FALCHION','Lyra');
 lobbyClose();
 const stock=g.equipmentDecks.Uncommon,index=stock.indexOf('EQ112');
 if(index<0||stock.filter(id=>id==='EQ112').length!==1)throw Error('Expected the single stocked Falchion.');
 stock.splice(index,1);
 addInventoryItem('Lyra','EQ112','equipment');
 equipInventoryItem('Lyra','equipment:EQ112');
 if(g.equipped.Lyra.Weapon!=='EQ112')throw Error('Expected Lyra to equip the real Falchion.');
 const cards=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard],quick=cards.find(card=>card.id==='H002-001');
 if(!quick?.uid)throw Error('Expected one physical Quick Strike in the Hero Deck.');
 g.lyraHand=[quick];
 g.lyraDeck=cards.filter(card=>card.uid!==quick.uid);
 g.lyraDiscard=[];
 const tile=id=>({...structuredClone(LOCS.find(row=>row.id===id)),revealed:true,visited:true,revealResolved:true,enc:false,
  special:'None.',ongoing:'None.',traits:[],edges:{},enemies:[]});
 g.tiles={'0,0':tile('L001'),'1,0':tile('L003')};
 g.tiles['0,0'].enemies=[{...encounterEnemy320('E001'),hp:20,max:20,maxHp:20,
  ...(controls?{armor:12,conditions:['Barrier']}:{conditions:[]}),enemyUid1074:'falchion-raider'}];
 if(controls)g.tiles['0,0'].enemies.push({...encounterEnemy320('E020'),hp:20,max:20,maxHp:20,conditions:[],enemyUid1074:'falchion-wolf'});
 Object.assign(g.lyra,{x:0,y:0,actions:3,quickDrawUsed:true,conditions:[]});
 Object.assign(g,{hero:{x:1,y:0},actions:3,conditions:[],round:2,phase:'Hero Phase',activeHero:'Lyra',turnHero:'Lyra',
  adventureStarted32723:true,adventureLog:[]});
 g.campaign.instanceId32537='native-goblin-cleaver';
 if(hosted)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Lyra',
  started:{Lyra:true,Aldric:false},actions:{Lyra:3,Aldric:3},startSeqByHero:{Lyra:1,Aldric:0},
  passed:{Lyra:false,Aldric:false},activationSeq:1,seq:4};
 render();
 return {state:serializableGameState(),cardUid:quick.uid};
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
 const attack=heroAttackValueFor('Lyra'),enemies=g.tiles['0,0'].enemies.map(enemy=>({
  type:enemyId322(enemy),id:enemy.roomEnemyId3301??null,hp:enemy.hp,armor:effArmor(enemy),
  barrier:enemy.conditions.filter(condition=>ascStatusRules33627.name(condition)==='Barrier'),
 }));
 return {attack,enemies,weapon:g.equipped.Lyra.Weapon,actions:g.lyra.actions,
  cards:g.lyraDiscard.filter(card=>card.id==='H002-001').map(card=>card.uid),
  cleaves:g.adventureLog.filter(line=>line.includes('Goblin Cleaver:')), log:g.adventureLog.slice(0,16)};
}
for(const hosted of [false,true])for(const controls of [false,true])
test(`EQ112 ${controls?'respects Barrier and the non-Goblin control':'adds one Damage to Basic Attack and Quick Strike'} in ${hosted?'an authenticated room':'solo'}`,async({browser},info)=>{
 test.setTimeout(55000);
 const contexts=await Promise.all(Array.from({length:hosted?2:1},()=>browser.newContext()));
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage())),pages=[actor,peer].filter(Boolean);
 const wire=[],errors=[];
 let target='Goblin Raider';
 try{
  actor.on('dialog',dialog=>{
   const line=dialog.message().split(/\r?\n|\\n/).find(row=>row.includes(target));
   const index=line?.match(/^\s*(\d+)\./)?.[1];
   return dialog.type()==='prompt'&&index?dialog.accept(index):dialog.dismiss();
  });
  actor.on('websocket',socket=>{
   for(const [side,event] of [['sent','framesent'],['received','framereceived']])socket.on(event,({payload})=>{
    const packet=JSON.parse(String(payload));
    if(/^COMBAT_COMMAND(?:_(?:ACK|REJECTED))?$/.test(packet.type))wire.push({side,...packet});
   });
  });
  for(const page of pages)page.on('pageerror',error=>errors.push(error.message));
  await open(actor);
  const {state,cardUid}=await actor.evaluate(seed,{hosted,controls}),code=`FALCHION${Date.now()}`;
  if(peer){
   await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state,adventureStarted32723:true}));
   await open(peer);
   await join(actor,code,'Lyra');
   await join(peer,code,'Aldric');
  }
  const before=await actor.evaluate(view);
  expect(before).toMatchObject({weapon:'EQ112',actions:3,cards:[],cleaves:[]});
  expect(before.enemies.map(enemy=>enemy.type)).toEqual(controls?['E001','E020']:['E001']);
  if(controls)expect(before.enemies[0].armor).toBeGreaterThanOrEqual(before.attack);
  const first=controls?0:Math.max(1,before.attack-before.enemies[0].armor)+1;
  const afterBasic={actions:2,enemies:before.enemies.map((enemy,index)=>index===0?
   {...enemy,hp:20-first,...(controls?{barrier:[{name:'Barrier',remaining:1}]}:{})}:enemy)};
  await actor.locator('#attack').click();
  for(const page of pages)await expect.poll(()=>page.evaluate(view)).toMatchObject(afterBasic);
  if(controls)target='Wolf';
  const cardTarget=controls?1:0,factor=controls?0:1;
  const cardDamage=Math.max(1,before.attack-before.enemies[cardTarget].armor)+factor;
  const final={actions:1,weapon:'EQ112',cards:[cardUid],
   enemies:afterBasic.enemies.map((enemy,index)=>index===cardTarget?{...enemy,hp:enemy.hp-cardDamage}:enemy)};
  await actor.locator('#lyraHand').getByRole('button',{name:/^Quick Strike/}).click();
  await cardTargetDialog(actor,'Quick Strike').getByRole('button',{name:new RegExp(target)}).click();
  for(const page of pages)await expect.poll(()=>page.evaluate(view)).toMatchObject(final);
  const after=await actor.evaluate(view);
  if(controls)expect(after.cleaves).toHaveLength(0);
  else expect(after.cleaves.length).toBeGreaterThan(0);
  if(peer){
   const accepted=()=>wire.filter(packet=>packet.type==='COMBAT_COMMAND'&&wire.some(
    reply=>reply.type==='COMBAT_COMMAND_ACK'&&reply.data.id===packet.data.id))
    .flatMap(packet=>packet.data.enemyEvents1074||[]).map(event=>({
     enemyId:event.enemyId,incoming:event.incoming,damage:event.afterDamage,card:event.attack.equipmentCard1061??null
    }));
   await expect.poll(accepted).toEqual([
    {enemyId:before.enemies[0].id,incoming:Math.max(1,before.attack-before.enemies[0].armor),damage:first,card:null},
    {enemyId:before.enemies[cardTarget].id,incoming:cardDamage-factor,damage:cardDamage,card:'H002-001'}
   ]);
   expect(wire.filter(packet=>packet.type==='COMBAT_COMMAND_REJECTED')).toEqual([]);
   await peer.reload({waitUntil:'domcontentloaded'});
   await join(peer,code,'Aldric');
   await expect.poll(()=>peer.evaluate(view)).toMatchObject(final);
  }else{
   const saved=await actor.evaluate(()=>buildSaveFile('Goblin-Cleaver Falchion after attacks'));
   await open(actor);
   await actor.evaluate(save=>applyLoadedSave(save),saved);
   expect(await actor.evaluate(view)).toMatchObject(final);
  }
  expect(errors).toEqual([]);
  await info.attach('falchion-attack-proof',{contentType:'application/json',body:JSON.stringify({hosted,controls,before,first,cardDamage,after,wire})});
 }catch(error){
  const state=await Promise.all(pages.map(page=>page.evaluate(view).catch(()=>null)));
  await info.attach('falchion-fixture-failure',{contentType:'application/json',body:JSON.stringify({state,errors,wire,server:server.output()})});
  throw error;
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});
