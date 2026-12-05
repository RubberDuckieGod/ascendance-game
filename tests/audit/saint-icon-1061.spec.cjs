const {expect,test}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-saint-icon-'));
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
 await page.waitForFunction(()=>window.ascMechanics33621?.useSaintIcon&&window.ascStatus33627?.ready());
}
function prepare(remote){
 init('Q013',['Aldric','Lyra']);lobbyClose();g.activeHero='Aldric';g.phase='Hero Phase';g.round=1;
 const shrine=g.pool.find(tile=>tile.id==='L059');
 if(!shrine?.traits.includes('Sacred'))throw Error('The ordinary Q013 pool does not contain its Sacred Roadside Shrine');
 // Stage only a cleared, visited board. Both Search and the Loot transfer then run through ordinary controls.
 Object.assign(g.tiles['0,0'],structuredClone(shrine),{visited:true,revealed:true,enc:false,enemies:[],searchCount:0,searchLimit:2});
 g.searchDeck=[g.searchDeck.find(card=>card.id==='SD001')];g.searchDiscard=[];
 g.lootDeck=g.lootDeck.filter(id=>id==='LT144'||id==='LT153');g.lootDiscard=[];
 g.hp=12;g.lyra.hp=8;g.actions=3;g.lyra.actions=0;
 g.conditions=['Inspired'];g.lyra.conditions=['Poisoned','Weakened','Frightened','Blessed'];
 if(remote){
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:3};
  g.adventureStarted32723=true;const out=serializableGameState();out.adventureStarted32723=true;return out;
 }
 render();
}
function read(){return {health:[g.hp,g.lyra.hp],actions:g.actions,conditions:[g.conditions,g.lyra.conditions],
 copies:(g.inventory.Aldric||[]).filter(row=>row.id==='LT144').reduce((total,row)=>total+row.qty,0),
 stock:g.lootDeck.filter(id=>id==='LT144'||id==='LT153').sort(),discarded:g.lootDiscard.includes('LT144'),
 used:ascMechanicsRules33621.saintIconUsed(g)};}
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',null,{timeout:20000});
}
async function searchShrine(page){
 await page.locator('#search').click();
 await expect(page.locator('#searchName')).toContainText('Hidden Cache');
 await page.locator('#resolveSearch').click();
}
async function inventory(page){
 await page.evaluate(()=>openInventory());
 await expect(page.locator('#inventoryOverlay')).toBeVisible();
}
const check=(page,state)=>expect.poll(()=>page.evaluate(read),{timeout:13000}).toEqual(state);
const start={health:[12,8],actions:3,conditions:[['Inspired'],['Poisoned','Weakened','Frightened','Blessed']],
 copies:0,stock:['LT144','LT153'],discarded:false,used:false};
const drawn={...start,actions:2,copies:1,stock:['LT153']};
const used={...drawn,conditions:[['Inspired'],['Blessed']],used:true};

test('Saint’s Icon is drawn by a normal Roadside Shrine Search and removes an ally’s harmful Conditions once in solo and after loading',async({page})=>{
 await open(page);await page.evaluate(prepare,false);
 await check(page,start);await searchShrine(page);await check(page,drawn);
 await inventory(page);await page.getByRole('button',{name:'Activate Saint’s Icon'}).click();
 await check(page,used);
 await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Saint’s Icon used')));
 await check(page,used);await inventory(page);
 await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
});

test('Saint’s Icon Search and paid-turn-free activation agree between two room clients and survive credentialed rejoin',async({page,browser})=>{
 test.setTimeout(95000);
 const peerContext=await browser.newContext();const peer=await peerContext.newPage();const room='SAINTICON'+randomUUID().toUpperCase();
 try{
  await Promise.all([open(page),open(peer)]);
  const state=await page.evaluate(prepare,true),file=path.join(host.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(page,room,'Aldric');await connect(peer,room,'Lyra');
  await check(page,start);await check(peer,start);await searchShrine(page);
  await check(page,drawn);await check(peer,drawn);
  await inventory(page);await page.getByRole('button',{name:'Activate Saint’s Icon'}).click();
  await check(page,used);await check(peer,used);
  await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.saintIconUse1061).toMatchObject({actor:'Aldric',target:'Lyra',result:{cost:0,itemId:'LT144',hero:'Lyra'}});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascMechanics33621?.useSaintIcon);await connect(page,room,'Aldric');
  await check(page,used);await inventory(page);
  await expect(page.getByRole('button',{name:'Used this Scenario'})).toBeDisabled();
 }finally{await peerContext.close()}
});
