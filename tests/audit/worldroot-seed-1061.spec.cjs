const {expect,test}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-worldroot-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const processHandle=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','ignore','pipe']});
 let error='';processHandle.stderr.on('data',chunk=>error=(error+chunk).slice(-5000));
 host={dir,url:`http://127.0.0.1:${port}/`,processHandle};
 await expect.poll(async()=>{
  if(processHandle.exitCode!==null)throw Error(error);
  try{return (await fetch(host.url+'health')).ok}catch{return false}
 }).toBe(true);
});
test.afterAll(async()=>{
 if(!host)return;
 const cp=host.processHandle;
 if(cp.exitCode===null&&cp.signalCode===null){const finished=once(cp,'exit');cp.kill('SIGTERM');await finished;}
 fs.rmSync(host.dir,{recursive:true,force:true});
});
async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(host.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready());
}
function prepare(remote){
 init('Q004',['Aldric','Lyra']);lobbyClose();g.activeHero='Aldric';g.phase='Hero Phase';g.round=1;
 const grove=LOCS.find(tile=>tile.id==='L022');
 Object.assign(g.tiles['0,0'],structuredClone(grove),{visited:true,enc:false,enemies:[],searchCount:0,searchLimit:2});
 const search=g.searchDeck.find(card=>card.id==='SD001');
 g.searchDeck=[search];g.searchDiscard=[];
 g.lootDeck=g.lootDeck.filter(id=>id==='LT148');g.lootDiscard=[];
 g.hp=6;g.lyra.hp=5;g.actions=3;g.lyra.actions=0;
 if(remote){
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:3};
  g.adventureStarted32723=true;const out=serializableGameState();out.adventureStarted32723=true;return out;
 }
 render();
}
function read(){return {hp:[g.hp,g.lyra.hp],actions:g.actions,copies:(g.inventory.Aldric||[]).filter(row=>row.id==='LT148').reduce((n,row)=>n+row.qty,0),
 stocked:g.lootDeck.filter(id=>id==='LT148').length,discarded:g.lootDiscard.includes('LT148'),used:ascMechanicsRules33621.worldrootUsed(g)};}
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',null,{timeout:16000});
}
async function searchGrove(page){
 await page.locator('#search').click();
 await expect(page.locator('#searchName')).toContainText('Hidden Cache');
 await page.locator('#resolveSearch').click();
}
async function inventory(page){
 await page.evaluate(()=>openInventory());
 await expect(page.locator('#inventoryOverlay')).toBeVisible();
}
const check=(page,state)=>expect.poll(()=>page.evaluate(read),{timeout:13000}).toEqual(state);

test('LT148 is drawn by a normal Sacred Grove Search and remains carried after one solo activation and reload',async({page})=>{
 await open(page);await page.evaluate(prepare,false);
 const start={hp:[6,5],actions:3,copies:0,stocked:1,discarded:false,used:false};
 await check(page,start);await searchGrove(page);
 const drawn={...start,actions:2,copies:1,stocked:0};await check(page,drawn);
 await inventory(page);await page.getByRole('button',{name:'Activate Worldroot Seed'}).click();
 const used={...drawn,hp:[8,7],used:true};await check(page,used);
 await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Worldroot used')));
 await check(page,used);await inventory(page);
 await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
});

test('LT148 Sacred Grove Search and activation agree in two native room clients and on credentialed rejoin',async({page,browser})=>{
 test.setTimeout(95000);
 const peerContext=await browser.newContext();const peer=await peerContext.newPage();const room='WORLDROOT'+randomUUID().toUpperCase();
 try{
  await Promise.all([open(page),open(peer)]);
  const state=await page.evaluate(prepare,true);
  fs.writeFileSync(path.join(host.dir,room+'.json'),JSON.stringify({room,state}));
  await connect(page,room,'Aldric');await connect(peer,room,'Lyra');
  const start={hp:[6,5],actions:3,copies:0,stocked:1,discarded:false,used:false};
  await check(page,start);await check(peer,start);await searchGrove(page);
  const drawn={...start,actions:2,copies:1,stocked:0};await check(page,drawn);await check(peer,drawn);
  await inventory(page);await page.getByRole('button',{name:'Activate Worldroot Seed'}).click();
  const used={...drawn,hp:[8,7],used:true};await check(page,used);await check(peer,used);
  await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascMechanics33621);await connect(page,room,'Aldric');
  await check(page,used);await inventory(page);
  await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
 }finally{await peerContext.close()}
});
