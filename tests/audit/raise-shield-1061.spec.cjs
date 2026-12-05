'use strict';

const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');

let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-raise-shield-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const server=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','ignore','pipe']});
 host={dir,url:`http://127.0.0.1:${port}/`,server};
 let error='';server.stderr.on('data',chunk=>error=(error+chunk).slice(-5000));
 await expect.poll(async()=>{
  if(server.exitCode!==null)throw Error(error);
  try{return (await fetch(host.url+'health')).ok}catch{return false}
 }).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 const {server,dir}=host;
 if(server.exitCode===null&&server.signalCode===null){const finished=once(server,'exit');server.kill('SIGTERM');await finished;}
 fs.rmSync(dir,{recursive:true,force:true});
});

function fixture({online=false,attackOnly=false}={}){
 init('Q013',online?['Aldric','Lyra']:['Aldric']);lobbyClose();
 g.adventureStarted32723=true;g.phase='Hero Phase';g.round=2;g.activeHero='Aldric';g.actions=1;
 g.hp=24;g.maxHp=24;g.hero={x:0,y:0};g.conditions=[];
 if(attackOnly)g.attackOnlyActions=1;
 g.equipped.Aldric={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
 const cards=[...g.heroDeck,...g.heroHand];
 const card=cards.find(card=>card.id==='H001-007');
 g.heroHand=[card];g.heroDeck=cards.filter(card=>!['H001-007','H001-010'].includes(card.id));g.heroDiscard=[];g.adventureLog=[];
 const board=g.tiles['0,0'];
 const enemy=encounterEnemy320('E040');
 Object.assign(enemy,{attack:5,hp:7});
 g.tiles={'0,0':{...board,enc:false,edges:{},visited:true,enemies:[enemy,{...enemy,conditions:[]}]},
  '2,0':{...board,enc:false,edges:{},visited:true,enemies:[]}};
 if(online){
  Object.assign(g.lyra,{x:2,y:0,actions:3});
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
   started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},actions:{Aldric:1,Lyra:3}};
  return {state:serializableGameState(),uid:card.uid};
 }
 lobbySetMultiplayerControls('local','RAISESHIELD-SOLO','Aldric');render();return card.uid;
}

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
}
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',null,{timeout:20000});
}
function observed(uid){
 return {hp:g.hp,round:g.round,hand:g.heroHand.filter(card=>card.uid===uid).length,discard:g.heroDiscard.filter(card=>card.uid===uid).length,
  attacks:g.adventureLog.filter(line=>line.includes('− Aldric Armor')).slice(0,2).reverse()};
}
function verifyAttacks(state,protectedHit){
 expect(state.attacks).toHaveLength(2);
 const match=line=>line.match(/(\d+) \+ Attack (\d+) − Aldric Armor (\d+)(?: \(Raise Shield included\))? = (\d+) damage/);
 const [first,second]=state.attacks.map(line=>match(line).slice(1).map(Number));
 expect(first[2]-second[2]).toBe(protectedHit?2:0);
 expect(first[3]).toBe(Math.max(1,first[0]+first[1]-first[2]));
 expect(second[3]).toBe(Math.max(1,second[0]+second[1]-second[2]));
 expect(state.hp).toBe(24-first[3]-second[3]);
 expect(state).toMatchObject({round:3,hand:protectedHit?0:1,discard:protectedHit?1:0});
}

test('H001-007 sole Raise Shield spends one saved Action for only the first solo Attack and discards after it',async({page})=>{
 await open(page);
 const uid=await page.evaluate(fixture);
 await page.locator('#pass32521').click();
 const reaction=page.locator('#reactionOverlay');
 await reaction.getByRole('button',{name:'Use Raise Shield — 1 Action'}).click();
 await expect(reaction.getByRole('button',{name:'No Reaction Available'})).toBeDisabled();
 await reaction.locator('#declineReaction').click();
 await expect.poll(()=>page.evaluate(observed,uid),{timeout:15000}).toMatchObject({round:3,discard:1});
 verifyAttacks(await page.evaluate(observed,uid),true);
});

test('H001-007 cannot spend an Attack-only Action on Raise Shield in solo',async({page})=>{
 await open(page);
 const uid=await page.evaluate(fixture,{attackOnly:true});
 await page.locator('#pass32521').click();
 for(let attack=0;attack<2;attack++){
  const reaction=page.locator('#reactionOverlay');
  await expect(reaction.getByRole('button',{name:'No Reaction Available'})).toBeDisabled();
  await reaction.locator('#declineReaction').click();
 }
 await expect.poll(()=>page.evaluate(observed,uid),{timeout:15000}).toMatchObject({round:3,hand:1,discard:0});
 await expect(page.locator('#reactionOverlay')).toBeHidden();
 verifyAttacks(await page.evaluate(observed,uid),false);
});

test('H001-007 routes sole one-Action Raise Shield to Aldric while Lyra runs the Enemy Phase and preserves the result on rejoin',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [aldric,lyra]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  const offers=[];
  aldric.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));if(packet.type==='ENEMY_CHOICE_OFFER1074')offers.push(packet.data);
  }));
  await Promise.all([open(aldric),open(lyra)]);
  const room='RAISESHIELD'+randomUUID().toUpperCase(),{state,uid}=await aldric.evaluate(fixture,{online:true});
  const file=path.join(host.dir,room+'.json');fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(lyra,room,'Lyra');await connect(aldric,room,'Aldric');
  expect(await aldric.evaluate(()=>ascRoomTurn33618.state().actions.Aldric)).toBe(1);
  expect(await aldric.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  await lyra.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
  expect(await lyra.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
  await lyra.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  expect(await lyra.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  const use=aldric.locator('#reactionOverlay').getByRole('button',{name:'Use Raise Shield — 1 Action'});
  await expect(use).toBeVisible({timeout:18000});
  expect(offers).toEqual([expect.objectContaining({hero:'Aldric',ability:'H001-007.RaiseShield',responderRole:'Aldric',resolverRole:'Lyra'})]);
  await expect(lyra.locator('#reactionOverlay')).toBeHidden();
  await use.click();
  await expect(lyra.locator('#reactionOverlay').getByRole('button',{name:'No Reaction Available'})).toBeDisabled();
  await lyra.locator('#declineReaction').click();
  for(const page of [aldric,lyra]){
   await expect.poll(()=>page.evaluate(observed,uid),{timeout:17000}).toMatchObject({round:3,discard:1});
   verifyAttacks(await page.evaluate(observed,uid),true);
  }
  expect(JSON.parse(fs.readFileSync(file,'utf8')).state.game.heroDiscard.some(card=>card.uid===uid)).toBe(true);
  await aldric.reload({waitUntil:'domcontentloaded'});await connect(aldric,room,'Aldric');
  verifyAttacks(await aldric.evaluate(observed,uid),true);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
