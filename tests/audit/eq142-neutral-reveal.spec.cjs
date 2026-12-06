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
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-neutral-reveal-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:'ignore'});
 server={dir,url,child};
 await expect.poll(async()=>{
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});

test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 await fs.rm(dir,{recursive:true,force:true});
});

function prepare(room){
 init('Q034',['Aldric','Lyra']);
 lobbySetMultiplayerControls('local','NEUTRALFIXTURE','Aldric');lobbyClose();
 const chapel=g.pool.find(tile=>tile.id==='L092');
 if(g.tiles['0,0'].id!=='L088'||!chapel?.reveal.startsWith('Lingering Grace')||!legal(chapel,g.hero).length)
  throw Error('The printed Rune Chapel must be placeable from its required Ironhaven connection.');
 g.pool=[chapel,...g.pool.filter(tile=>tile!==chapel)];
 g.round=3;g.phase='Hero Phase';g.activeHero='Aldric';g.actions=3;g.lyra.actions=0;
 g.hp=7;g.lyra.hp=5;
 const stock=g.equipmentDecks.Common,index=stock.indexOf('EQ142');
 if(index<0)throw Error('Missing stocked Pilgrim’s Holy Symbol.');
 stock.splice(index,1);
 addInventoryItem('Aldric','EQ142','equipment',1);
 equipInventoryItem('Aldric','equipment:EQ142');
 render();
 const save=serializableGameState();
 save.adventureStarted32723=true;save.game.adventureStarted32723=true;
 if(room){
  save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Aldric',
   started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
   passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
  save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 }
 return save;
}

function view(){
 const chapel=Object.values(g.tiles).find(tile=>tile.id==='L092');
 return {actions:g.actions,aldric:g.hp,lyra:g.lyra.hp,chapel:chapel?.id??null,
  equipped:heroHasEquipped('Aldric','EQ142'),usage:g.equipmentLoot33612?.['eq142:round']??null,
  protection:g.lyra.equipmentLoot33612?.steadfastPrayerRound??null};
}

async function ready(page){
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascEquipmentLootParity33612);
}

async function open(page){
 page.on('dialog',dialog=>{
  if(dialog.type()==='confirm'&&dialog.message().includes('Lingering Grace'))return dialog.accept();
  if(dialog.type()==='prompt'&&dialog.message().includes('Lingering Grace')){
   const option=dialog.message().split('\n').find(line=>/^[0-9]+\. Lyra\b/.test(line));
   return option?dialog.accept(option.split('.')[0]):dialog.dismiss();
  }
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await ready(page);
}

async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

const before={actions:3,aldric:7,lyra:5,chapel:null,equipped:true,usage:null,protection:null};
const after={...before,actions:2,lyra:6,chapel:'L092'};

async function explore(page){
 await expect.poll(()=>page.evaluate(view)).toEqual(before);
 await page.locator('#explore').click();
 await page.waitForFunction(()=>pLoc?.id==='L092');
 await page.locator('#placements button').first().click();
 await expect.poll(()=>page.evaluate(view)).toEqual(after);
}

test('EQ142 solo native Rune Chapel spends one Explore and heals the chosen Hero without Steadfast Prayer after reload',async({page},info)=>{
 await open(page);
 await page.evaluate(prepare,false);
 await explore(page);
 const save=await page.evaluate(()=>buildSaveFile('Rune Chapel neutral recovery'));
 await page.reload({waitUntil:'domcontentloaded'});await ready(page);
 await page.evaluate(save=>{applyLoadedSave(save);lobbyClose();},save);
 await expect.poll(()=>page.evaluate(view)).toEqual(after);
 await info.attach('eq142-resolved-rune-chapel',{body:JSON.stringify({before,after:await page.evaluate(view)}),contentType:'application/json'});
});

test('EQ142 room native Rune Chapel spends one Explore and shares neutral recovery after a fresh client rejoins',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer,rejoined]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner),open(peer),open(rejoined)]);
  const code=`NEUTRAL${Date.now()}`;
  const state=await owner.evaluate(prepare,true);
  await fs.writeFile(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  await explore(owner);
  await expect.poll(()=>peer.evaluate(view)).toEqual(after);
  await contexts[1].close();
  await join(rejoined,code,'Lyra');
  await expect.poll(()=>rejoined.evaluate(view)).toEqual(after);
  await info.attach('eq142-room-resolved-rune-chapel',{body:JSON.stringify({before,owner:await owner.evaluate(view),
   rejoined:await rejoined.evaluate(view)}),contentType:'application/json'});
 }finally{await Promise.all(contexts.map(context=>context.close()));}
});
