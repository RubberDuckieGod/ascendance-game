'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-shadow-step-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{
  cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},
  stdio:['ignore','pipe','pipe'],
 });
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});

test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

async function open(page,pick=()=>1){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept(String(pick())):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&typeof window.ascWandSpellClaim1061==='function');
}


test.describe.configure({timeout:90000});

function seed({online,equipped=true,damaging=false}){
 init('Q003',online?['Malachar','Lyra']:['Malachar']);
 lobbyClose();
 g.campaign.instanceId32537='shadow-step-native';
 g.round=1;
 g.phase='Hero Phase';
 g.activeHero='Malachar';
 const caster=ascStatusRules33627.body(g,'Malachar');
 Object.assign(caster,{x:0,y:0,actions:3,conditions:[]});
 g.equipped.Malachar.Weapon=equipped?'EQ072':null;
 const cardId=damaging?'H011-001':'H011-011';
 const card=buildHeroRuntimeDeck('Malachar').find(row=>row.id===cardId);
 if(!card)throw Error('Expected the actual printed Malachar Spell.');
 caster.hand=[card];
 caster.discard=[];
 caster.deck=caster.deck.filter(row=>!['H011-001','H011-011'].includes(row.id));
 const edges={E:{open:true},S:{open:true,blocked:true}};
 g.tiles={'0,0':{...g.tiles['0,0'],edges,enemies:[],visited:true,enc:false},
  '1,0':{id:'L026',name:'East Cavern',terrain:'Cave',revealed:true,visited:true,enc:false,edges:{W:{open:true}},enemies:[]},
  '0,1':{id:'L027',name:'Sealed Cavern',terrain:'Cave',revealed:true,visited:true,enc:false,edges:{N:{open:true}},enemies:[]}};
 if(damaging)g.tiles['1,0'].enemies.push({...encounterEnemy320('E001'),name:'Spell Target',hp:40,max:40,armor:3,conditions:['Stunned']});
 if(online){
  Object.assign(g.lyra,{x:0,y:0});
  g.lyraHand=[];
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Malachar',
   started:{Malachar:true,Lyra:false},actions:{Malachar:3,Lyra:0},startSeqByHero:{Malachar:1,Lyra:0},
   passed:{Malachar:false,Lyra:false},activationSeq:1,seq:4};
 }
 render();
 const state=serializableGameState();
 state.adventureStarted32723=online;
 return state;
}

const inspect=page=>page.evaluate(()=>{
 const st=ascStatusRules33627.body(g,'Malachar'),wand=window.ascWandShadows1061;
 const enemy=g.tiles['1,0'].enemies[0];
 return {position:{x:st.x,y:st.y},actions:st.actions,
  hand:st.hand.filter(card=>['H011-011','H011-001'].includes(card.id)).map(card=>card.id),discard:st.discard.map(card=>card.id),
  offer:wand.offer(g,'Malachar'),enemy:enemy?{hp:enemy.hp,armor:effArmor(enemy)}:null,
  moves:wand.moves(g,'Malachar').map(move=>move.tileKey),
  moveActions:ascStatusRules33627.moveActionsUsed(g,'Malachar')};
});
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function cast(page,name){
 const button=page.locator('#runtimeHeroHand button').filter({hasText:name});
 await expect(button).toBeEnabled();
 await button.click();
}

test('Shadow Step follows a genuine nondamaging Spell and creates one free connected move in solo',async({page})=>{
 await open(page);
 await page.evaluate(seed,{online:false,equipped:true});
 await cast(page,'Elemental Surge');
 await expect.poll(()=>inspect(page)).toMatchObject({actions:2,hand:[],discard:['H011-011'],
  position:{x:0,y:0},offer:{cardId:'H011-011'},moves:['1,0'],moveActions:0});
 await page.locator('[data-shadow-step="1,0"]').click();
 await expect.poll(()=>inspect(page)).toMatchObject({actions:2,position:{x:1,y:0},offer:null,moves:[],moveActions:0});
 await page.evaluate(seed,{online:false,equipped:false});
 await cast(page,'Elemental Surge');
 await expect.poll(()=>inspect(page)).toMatchObject({actions:2,hand:[],discard:['H011-011'],
  position:{x:0,y:0},offer:null,moves:[]});
});

test('Shadow Step follows a paid room Spell, survives rejoin, and does not spend another Action',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner),open(peer)]);
  const state=await owner.evaluate(seed,{online:true,damaging:true}),room='SHADOW'+Date.now();
  const file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,'Malachar');await join(peer,room,'Lyra');
  await owner.evaluate(()=>{
   window.shadowPackets=[];
   const send=WebSocket.prototype.send;
   WebSocket.prototype.send=function(data){
    const message=JSON.parse(data);
    if(['TURN_COMMAND','RESOURCE_COMMAND','COMBAT_COMMAND','MECHANICS_COMMAND'].includes(message.type))shadowPackets.push(message);
    return send.apply(this,arguments);
   }
  });
  await cast(owner,'Fire Bolt');
  try{
   await expect.poll(()=>inspect(owner)).toMatchObject({actions:2,hand:[],discard:['H011-001'],
    position:{x:0,y:0},offer:{cardId:'H011-001'},moves:['1,0'],enemy:{armor:2}});
  }catch(error){
   const packets=await owner.evaluate(()=>shadowPackets.map(({type,data})=>[type,data.reason,data.wandSpell1061]));
   throw Error(`${error.message}
Sent ${JSON.stringify(packets)}`);
  }
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.enemyRules1074.wandShadows1061.offers.Malachar.cardId).toBe('H011-001');
  expect(saved.heroRuntimeStates.Malachar.discard.some(card=>card.id==='H011-001')).toBe(true);
  await open(owner);await join(owner,room,'Malachar');
  if(await owner.evaluate(()=>ascRoomTurn33618.turnHero()!=='Malachar')){
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await owner.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Malachar');
  }
  await expect.poll(()=>inspect(owner)).toMatchObject({actions:2,offer:{cardId:'H011-001'},enemy:{armor:2}});
  await owner.locator('[data-shadow-step="1,0"]').click();
  await expect.poll(()=>inspect(owner)).toMatchObject({actions:2,position:{x:1,y:0},offer:null,moveActions:0});
  await expect.poll(()=>inspect(peer)).toMatchObject({actions:2,position:{x:1,y:0},offer:null,moveActions:0});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

test('Shadow Step keeps Vaelis’s earned Spellweaver discount at one Action minimum',async({page})=>{
 await open(page);
 await page.evaluate(()=>{
  init('Q003',['Vaelis','Lyra']);
  lobbyClose();
  g.activeHero='Vaelis';
  const st=ascStatusRules33627.body(g,'Vaelis'),cards=buildHeroRuntimeDeck('Vaelis');
  const intellect=cards.find(row=>row.id==='H004-012'),infusion=cards.find(row=>row.id==='H004-013');
  if(!intellect||!infusion)throw Error('Expected Arcane Intellect and Arcane Infusion.');
  st.hand=[intellect,infusion];st.discard=[];
  st.deck=st.deck.filter(row=>!['H004-012','H004-013'].includes(row.id));
  Object.assign(st,{x:0,y:0,actions:3,conditions:[]});
  Object.assign(g.lyra,{x:0,y:0});
  g.xp.Vaelis=HERO_LEVEL_XP[6];g.levels.Vaelis=heroLevel('Vaelis');
  g.equipped.Vaelis.Weapon='EQ072';
  Object.assign(g.tiles['0,0'],{edges:{E:{open:true}},enemies:[],visited:true,enc:false,arcaneUntilRound:g.round});
  g.tiles['1,0']={id:'L026',name:'East Cavern',revealed:true,visited:true,enc:false,edges:{W:{open:true}},enemies:[]};
  render();
 });
 await cast(page,'Arcane Intellect');
 await page.getByRole('dialog',{name:'Arcane Intellect: choose a Hero',exact:true})
  .getByRole('button',{name:/Vaelis/}).click();
 await expect.poll(()=>page.evaluate(()=>g.heroAbilityRuntime3362.flags['Vaelis::Spellweaver Discount']===g.round)).toBe(true);
 await page.locator('[data-shadow-step="decline"]').click();
 await expect(page.locator('#runtimeHeroHand button').filter({hasText:'Arcane Infusion'})).toHaveText('Arcane Infusion · 1');
 await cast(page,'Arcane Infusion');
 expect(await page.evaluate(()=>g.heroAbilityRuntime3362.flags['Vaelis::Spellweaver Discount'])).toBeUndefined();
 await expect.poll(()=>page.evaluate(()=>({
  actions:heroActionCount('Vaelis'),offer:window.ascWandShadows1061.offer(g,'Vaelis')?.cardId,
 }))).toEqual({actions:1,offer:'H004-013'});
 await page.locator('[data-shadow-step="1,0"]').click();
 await expect.poll(()=>page.evaluate(()=>({x:heroPos('Vaelis').x,actions:heroActionCount('Vaelis')})))
  .toEqual({x:1,actions:1});
});

function seedTimeStop(online){
  init('Q003',['Vaelis','Lyra']);
  lobbyClose();
  g.activeHero='Vaelis';
  const st=ascStatusRules33627.body(g,'Vaelis'),cards=buildHeroRuntimeDeck('Vaelis');
  const stop=cards.find(card=>card.id==='H004-020'),infusion=cards.find(card=>card.id==='H004-013');
  if(!stop||!infusion)throw Error('Expected the printed Time Stop and Arcane Infusion.');
  st.hand=[stop,infusion];st.discard=[];
  st.deck=cards.filter(card=>!['H004-020','H004-013'].includes(card.id));
  Object.assign(st,{x:0,y:0,actions:3,conditions:[]});
  Object.assign(g.lyra,{x:0,y:0});
  g.equipped.Vaelis.Weapon='EQ072';
  Object.assign(g.tiles['0,0'],{edges:{E:{open:true}},enemies:[],visited:true,enc:false,traits:[]});
  g.tiles['1,0']={id:'L026',name:'East Cavern',revealed:true,visited:true,enc:false,edges:{W:{open:true}},enemies:[]};
  g.adventureStarted32723=online;
  if(online)g.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Vaelis',
   started:{Vaelis:true,Lyra:false},actions:{Vaelis:3,Lyra:0},startSeqByHero:{Vaelis:1,Lyra:0},
   passed:{Vaelis:false,Lyra:false},activationSeq:1,seq:4};
  render();
  const state=serializableGameState();
  state.adventureStarted32723=online;
  return state;
}

test('Shadow Step recognizes the paid Time Stop and keeps the legacy granted follow-up distinct',async({page})=>{
 await open(page);
 await page.evaluate(seedTimeStop,false);
 const signature=page.locator('#runtimeHeroHand button').filter({hasText:'Time Stop'});
 await expect(signature).toHaveText('Time Stop · 2');
 await signature.click();
 await expect.poll(()=>page.evaluate(()=>({
  actions:heroActionCount('Vaelis'),used:!!g.campaign.signatureUses32525?.['H004-020'],
  discarded:runtimeHeroState('Vaelis').discard.map(card=>card.id).filter(id=>['H004-020','H004-013'].includes(id)).sort(),
  offered:window.ascWandShadows1061.offer(g,'Vaelis')?.cardId,
 }))).toEqual({actions:1,used:true,discarded:['H004-013','H004-020'],offered:'H004-020'});
 await page.locator('[data-shadow-step="1,0"]').click();
 await expect.poll(()=>page.evaluate(()=>({x:heroPos('Vaelis').x,actions:heroActionCount('Vaelis')})))
  .toEqual({x:1,actions:1});
});

test('Shadow Step authenticates the once-discounted first Time Stop in the room',async({browser})=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner),open(peer)]);
  owner.removeAllListeners('dialog');
  owner.on('dialog',dialog=>dialog.message().includes('Time Stop — play 1 additional')?dialog.dismiss():
   dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
  const state=await owner.evaluate(seedTimeStop,true),room='SHADOWSIGNATURE'+Date.now();
  const file=path.join(server.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await join(owner,room,'Vaelis');await join(peer,room,'Lyra');
  const signature=owner.locator('#runtimeHeroHand button').filter({hasText:'Time Stop'});
  await expect(signature).toHaveText('Time Stop · 2');
  await signature.click();
  const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  await expect.poll(()=>({
   actions:saved().roomAuthority3300.actions.Vaelis,
   discarded:saved().heroRuntimeStates.Vaelis.discard.filter(card=>card.id==='H004-020').length,
   offer:saved().enemyRules1074?.wandShadows1061?.offers.Vaelis?.cardId,
  })).toEqual({actions:1,discarded:1,offer:'H004-020'});
  await owner.locator('[data-shadow-step="1,0"]').click();
  for(const page of [owner,peer])await expect.poll(()=>page.evaluate(()=>({x:heroPos('Vaelis').x,actions:heroActionCount('Vaelis')})))
   .toEqual({x:1,actions:1});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
