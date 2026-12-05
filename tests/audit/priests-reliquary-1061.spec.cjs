const {expect,test}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-priests-reliquary-'));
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
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready());
}
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1',null,{timeout:20000});
}
async function searchShrine(page){
 await page.locator('#search').click();
 await expect(page.locator('#searchName')).toContainText('Hidden Cache');
 await page.locator('#resolveSearch').click();
}

function prepare(remote){
 init('Q013',['Aldric','Lyra']);g.activeHero='Aldric';g.phase='Hero Phase';g.round=1;
 const shrine=g.pool.find(tile=>tile.id==='L059');
 if(shrine?.type!=='Shrine')throw Error('Roadside Shrine must be an actual Shrine in Q013.');
 g.tiles={'0,0':{...shrine,revealed:true,visited:true,revealResolved:true,enemies:[],searchCount:0}};
 const routes=g.pool.filter(tile=>['L052','L053','L056','L060'].includes(tile.id));
 const approach=routes.map(tile=>({tile,placement:legal(tile,g.hero)[0]})).find(row=>row.placement);
 if(!approach)throw Error('Expected a reciprocal authored Location next to Roadside Shrine.');
 const {tile,placement}=approach,key=placement.x+','+placement.y;
 const enemy=encounterEnemy320('E041');
 if(enemy.hp!==9)throw Error('Expected the printed Crypt Archer as the prior combat checkpoint.');
 enemy.hp=8;
 g.tiles[key]={...tile,edges:placement.edges,revealed:true,revealResolved:true,visited:true,enemies:[enemy]};
 g.pool=g.pool.filter(card=>card.id!==tile.id&&card.id!==shrine.id);
 const hidden=g.searchDeck.find(card=>card.id==='SD001');
 if(!hidden)throw Error('Expected the printed Hidden Cache.');
 g.searchDeck=[hidden];g.searchDiscard=[];
 g.lootDeck=g.lootDeck.filter(id=>id==='LT143'||id==='LT153');g.lootDiscard=[];
 if(!g.lootDeck.includes('LT143'))throw Error('Expected the one printed Reliquary in the normal Loot Deck.');
 for(const zone of [g.heroDeck,g.heroDiscard]){
  const i=zone.findIndex(card=>card.name==='Defensive Slash');
  if(!g.heroHand.some(card=>card.name==='Defensive Slash')&&i>=0)g.heroHand.push(...zone.splice(i,1));
 }
 if(!g.heroHand.some(card=>card.name==='Defensive Slash'))throw Error('Expected an actual Defensive Slash card.');
 g.hp=heroMaxHp('Aldric');g.actions=5;g.lyra.actions=0;g.conditions=[];
 g.equipped.Aldric.Weapon='EQ003';
 g.adventureStarted32723=true;
 if(remote){
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
   actions:{Aldric:5,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:3};
  lobbyClose();const state=serializableGameState();state.adventureStarted32723=true;
  return {key,state};
 }
 lobbySetMultiplayerControls('local','LOCAL-RELIQUARY','Aldric');lobbyClose();render();
 return {key};
}
function read(){
 const archer=Object.values(g.tiles).flatMap(tile=>tile.enemies).find(enemy=>enemyId322(enemy)==='E041'&&enemy.hp>0);
 return {carried:(g.inventory.Aldric||[]).filter(row=>row.id==='LT143').reduce((n,row)=>n+row.qty,0),
  stock:g.lootDeck.includes('LT143'),discarded:g.lootDiscard.includes('LT143'),hp:archer?.hp??0,
  armor:archer?effArmor(archer):0,actions:g.actions,pos:g.hero,kills:g.heroKills3259?.Aldric||0,
  slashDiscard:g.heroDiscard.some(card=>card.name==='Defensive Slash')};
}
const inspect=page=>page.evaluate(read);
const check=(page,expected)=>expect.poll(()=>inspect(page),{timeout:12000}).toMatchObject(expected);

async function useAttacks(page,key,peer=null){
 const position=Object.fromEntries(key.split(',').map((value,i)=>[['x','y'][i],Number(value)]));
 await page.locator(`.tile[data-key="${key}"] .tname`).click();
 await check(page,{pos:position,hp:8,armor:1,actions:3});
 if(peer)await check(peer,{pos:position,hp:8,carried:1});
 expect(await page.evaluate(()=>aldricBaseAttackValue())).toBe(4);
 await page.locator('#attack').click();
 await check(page,{hp:4,actions:2,kills:0});
 if(peer)await check(peer,{hp:4,actions:2,kills:0});
 const slash=page.locator('#hand').getByRole('button',{name:/^Defensive Slash/}).first();
 await expect(slash).toBeEnabled();
 await slash.click();
 const settled={hp:0,actions:1,kills:1,carried:1,stock:false,discarded:false,slashDiscard:true};
 await check(page,settled);
 if(peer)await check(peer,settled);
 return settled;
}

test('Priest’s Reliquary is earned at Roadside Shrine and adds one post-Armor damage to each normal solo Attack',async({page})=>{
 await open(page);
 const {key}=await page.evaluate(prepare,false);
 await check(page,{stock:true,carried:0,actions:5});
 await searchShrine(page);await check(page,{stock:false,carried:1,actions:4});
 const settled=await useAttacks(page,key);
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Earned Priest’s Reliquary')));
 await check(page,settled);
});

test('Earned Priest’s Reliquary and its normal Attack damage agree between two players and survive rejoin',async({page,browser})=>{
 test.setTimeout(90000);
 const peerContext=await browser.newContext(),peer=await peerContext.newPage();
 const room='PRIESTSRELIQUARY'+randomUUID().toUpperCase();
 try{
  await Promise.all([open(page),open(peer)]);
  const {key,state}=await page.evaluate(prepare,true),file=path.join(host.dir,room+'.json');
  fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(page,room,'Aldric');await connect(peer,room,'Lyra');
  await check(page,{stock:true,carried:0,actions:5});
  await searchShrine(page);await check(page,{stock:false,carried:1,actions:4});
  await check(peer,{stock:false,carried:1,actions:4});
  const settled=await useAttacks(page,key,peer);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  await connect(page,room,'Aldric');
  await check(page,settled);
 }finally{await peerContext.close();}
});
