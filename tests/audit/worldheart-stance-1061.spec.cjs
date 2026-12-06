'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),os=require('node:os'),net=require('node:net'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;

test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-worldheart-stance-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['--preserve-symlinks','server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-8000)});
 server={dir,child,url:`http://127.0.0.1:${port}/`};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return (await fetch(server.url+'health')).ok}catch(_){return false}}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null&&server.child.signalCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});
async function visit(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascMechanics33621&&window.ascGameChoice);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function setup({local}){
 const hero='Malachar';
 init('Q003',[hero,'Aldric']);lobbyClose();
 if(local)lobbySetMultiplayerControls('local','LOCAL-WORLDHEART',hero);
 Object.assign(g.campaign,{instanceId32537:'native-worldheart-choice',downtime:false});
 g.activeHero=hero;g.adventureStarted32723=true;
 const tile=g.tiles['0,0'],body=runtimeHeroState(hero);
 Object.assign(tile,{revealed:true,visited:true,revealResolved:true,enemies:[{
  ...encounterEnemy320('E001'),hp:50,max:50,maxHp:50,armor:0,conditions:[],
 }]});
 const card=HERO_RUNTIME_CARDS[hero].find(row=>row.id==='H011-001');
 const uid='worldheart-fire-bolt-copy';
 Object.assign(body,{x:0,y:0,actions:3,conditions:[],hand:[{...card,uid}],
  deck:body.deck.filter(row=>row.id!==card.id),discard:body.discard.filter(row=>row.id!==card.id)});
 g.equipped[hero]={Weapon:'EQ068',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 ascEquipmentInstances1061.storeEquipped(g,hero,'Weapon',0,{id:'EQ068',key:'equipment:EQ068',kind:'equipment',qty:1,
  instanceId:'worldheart-crafted-copy'});
 render();
 const snapshot=serializableGameState();snapshot.adventureStarted32723=true;return snapshot;
}
function state(){
 const hero='Malachar',body=runtimeHeroState(hero),rules=ascMechanicsRules33621,staff=rules.hero(g,hero);
 return {actions:body.actions,hp:g.tiles['0,0'].enemies[0]?.hp,hand:body.hand.map(row=>row.uid),
  discarded:body.discard.map(row=>row.uid),stance:staff.stance,stanceEncounter:staff.stanceEncounter,encounter:rules.encounter(g)};
}
const picker=page=>page.getByRole('dialog',{name:'Worldheart Staff',exact:true});
const trackDialogs=(page,dialogs)=>page.on('dialog',dialog=>{dialogs.push(dialog.message());return dialog.dismiss()});

for(const online of [false,true])test(`EQ068 offers four stances before the first paid Basic Attack in ${online?'a room':'solo'}`,async({browser})=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),dialogs=[];
 trackDialogs(owner,dialogs);
 try{
  await visit(owner);
  const snapshot=await owner.evaluate(setup,{local:!online}),room='WORLDHEART'+Date.now();
  if(peer){
   await visit(peer);
   await fs.writeFile(path.join(server.dir,room+'.json'),JSON.stringify({room,state:snapshot}));
   await join(owner,room,'Malachar');await join(peer,room,'Aldric');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Malachar');
  }
  const attack=owner.locator('#attack'),dialog=picker(owner);
  await expect(attack).toBeEnabled();
  const before=await owner.evaluate(state);
  await attack.click();
  for(const name of ['Flame','Frost','Storm','Life'])await expect(dialog.getByRole('button',{name:new RegExp(`^${name}\\b`)})).toBeVisible();
  if(peer)await expect(picker(peer)).toHaveCount(0);
  expect(await owner.evaluate(state)).toEqual(before);
  await dialog.getByRole('button',{name:'Cancel Attack',exact:true}).click();
  await expect(dialog).toHaveCount(0);
  expect(await owner.evaluate(state)).toEqual(before);
  await attack.click();
  await dialog.getByRole('button',{name:/^Frost/}).click();
  await expect.poll(()=>owner.evaluate(state)).toMatchObject({stance:'Frost',stanceEncounter:before.encounter,actions:before.actions-1});
  await expect.poll(async()=>(await owner.evaluate(state)).hp).toBeLessThan(before.hp);
  const first=await owner.evaluate(state);
  if(peer)await expect.poll(()=>peer.evaluate(state)).toEqual(first);
  await attack.click();
  await expect.poll(()=>owner.evaluate(state)).toMatchObject({stance:'Frost',stanceEncounter:before.encounter,actions:before.actions-2});
  await expect(dialog).toHaveCount(0);expect(dialogs).toEqual([]);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('EQ068 Flame selected before the real paid Fire Bolt adds two damage over Frost',async({browser})=>{
 const damage=[],dialogs=[];
 for(const stance of ['Frost','Flame']){
  const context=await browser.newContext(),page=await context.newPage();trackDialogs(page,dialogs);
  try{
   await visit(page);await page.evaluate(setup,{local:true});
   const before=await page.evaluate(state);
   await page.locator('#runtimeHeroHand').getByRole('button',{name:/Fire Bolt/}).click();
   await expect(picker(page)).toBeVisible();
   expect(await page.evaluate(state)).toEqual(before);
   await picker(page).getByRole('button',{name:new RegExp(`^${stance}\\b`)}).click();
   await expect.poll(()=>page.evaluate(state)).toMatchObject({stance,actions:before.actions-1,discarded:['worldheart-fire-bolt-copy']});
   const after=await page.evaluate(state);
   expect(after.hand).not.toContain('worldheart-fire-bolt-copy');
   damage.push(before.hp-after.hp);
  }finally{await context.close()}
 }
 expect(damage[0]).toBeGreaterThan(0);
 expect(damage[1]-damage[0]).toBe(2);expect(dialogs).toEqual([]);
});
