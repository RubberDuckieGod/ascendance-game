'use strict';

const { test, expect } = require('@playwright/test');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const isolated = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-heart-of-world-tree-'));
    const listener = net.createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const url = `http://127.0.0.1:${listener.address().port}/`;
    await new Promise(resolve => listener.close(resolve));
    const child = spawn(process.execPath, ['server.js'], {
      cwd: path.resolve(__dirname, '../..'),
      env: { ...process.env, PORT: new URL(url).port, ASCENDANCE_DATA_DIR: dir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output = (output + data).slice(-6000); });
    try {
      await expect.poll(async () => {
        if (child.exitCode !== null) throw Error(output);
        try { return (await fetch(`${url}health`)).ok; } catch { return false; }
      }, { timeout: 10000 }).toBe(true);
      await use({ dir, url });
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        const ended = once(child, 'exit');
        child.kill('SIGTERM');
        await ended;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
});

async function click(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click());}
async function open(page,server){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascFirstVisitRuntime1061?.ready()&&window.ascEncounterEffectsRuntime1070?.ready()&&window.ascQuestTransition33626?.ready?.());
}
function startHollowGrove(online){
 init('Q043',['Aldric','Lyra','Seraphine']);
 const here=g.tiles['0,0'],wilds=g.pool.find(tile=>tile.id==='L148'),cache=g.searchDeck.find(card=>card.id==='SD001');
 if(here?.id!=='L147'||here.terrain!=='Ancient Forest'||here.enemies.some(enemy=>enemy.hp>0)||!wilds||!cache||!valid(cache,here))
  throw Error('Expected the clear authored Hollow Grove and its legal Hidden Cache.');
 if(g.lootDeck.filter(id=>id==='LT152').length!==1)throw Error('Expected its one printed physical Heart.');
 g.lootDiscard.push(...g.lootDeck.filter(id=>id!=='LT152'));
 g.lootDeck=['LT152'];g.searchDeck=[cache];
 const route=legal(wilds,g.hero)[0];
 if(!route)throw Error('Expected the authored Walking Roots to connect to the Hollow Grove.');
 g.tiles[`${route.x},${route.y}`]={...wilds,edges:route.edges,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.pool=g.pool.filter(tile=>tile.id!=='L148');
 Object.assign(g.lyra,{x:route.x,y:route.y,hp:5,actions:0,conditions:['Marked','Withered']});
 Object.assign(g.seraphine,{x:0,y:0,hp:0,actions:0,conditions:['Slowed']});
 g.campaign.heroFates={Seraphine:{status:'Downed',quest:'Q043',day:g.campaign.day}};
 g.hp=ascStatusRules33627.maxHp(g,'Aldric')-1;
 g.conditions=['Poisoned','Bleeding','Inspired'];
 g.actions=3;g.activeHero=g.turnHero='Aldric';
 g.campaign.instanceId32537='world-tree-heart-native';
 if(!online){lobbySetMultiplayerControls('local','LOCAL-HEART-TREE','Aldric');lobbyClose();render()}
 const saved=serializableGameState();
 saved.adventureStarted32723=saved.game.adventureStarted32723=true;
 if(online)saved.game.roomAuthority3300={version:'3.36.21',round:g.round,phase:'Hero Phase',turnHero:'Aldric',
  started:{Aldric:true,Lyra:false,Seraphine:false},actions:{Aldric:3,Lyra:0,Seraphine:0},
  startSeqByHero:{Aldric:1,Lyra:0,Seraphine:0},activationSeq:1,seq:4};
 return saved;
}
function inspect(game=g){
 const health={Aldric:game.hp,Lyra:game.lyra.hp,Seraphine:game.seraphine.hp};
 const conditions={Aldric:game.conditions,Lyra:game.lyra.conditions,Seraphine:game.seraphine.conditions};
 for(const hero of Object.keys(conditions))
  conditions[hero]=(conditions[hero]||[]).map(cond=>typeof cond==='string'?cond:cond.name);
 return {health,conditions,actions:game.roomAuthority3300?.actions?.Aldric??game.actions,
  revived:game.campaign.heroFates?.Seraphine?.status??null,held:game.inventory.Aldric.some(row=>row.id==='LT152'&&row.qty===1),
  stock:game.lootDeck.filter(id=>id==='LT152').length,discard:game.lootDiscard.includes('LT152'),
  receipt:game.worldTreeHeartUse1061??null};
}
async function earnHeart(owner,observer=owner){
 await click(owner.locator('#search'));
 await owner.waitForFunction(()=>pSearch?.card?.id==='SD001');
 await click(owner.locator('#resolveSearch'));
 await expect.poll(()=>observer.evaluate(inspect)).toMatchObject({held:true,stock:0,discard:false,actions:2,receipt:null});
}
async function openInventoryWithHeart(page,used=false){
 await page.evaluate(()=>{closeInventory();openInventory()});
 const button=page.locator('#inventoryList .invCard button[data-relic321="LT152"]');
 await expect(button).toHaveText(used?'Used this Scenario':'Activate Heart of the World Tree');
 if(used)await expect(button).toBeDisabled();
 return button;
}
const cleanses={Aldric:'Bleeding',Lyra:'Marked',Seraphine:'Slowed'};
function onChoice(page,select){
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const choice=cleanses[dialog.message().includes('Lyra')?'Lyra':'Aldric'];
  const selected=dialog.message().split('\n').find(line=>line.endsWith('. '+choice));
  return select&&selected?dialog.accept(selected.split('.')[0]):dialog.dismiss();
 });
}
async function expectHeartUsed(observer,before){
 const expected={
  health:{Aldric:before.health.Aldric+1,Lyra:before.health.Lyra+1,Seraphine:3},
  conditions:{Aldric:['Poisoned','Inspired'],Lyra:['Withered'],Seraphine:[]},
  actions:2,revived:'Active',held:true,stock:0,discard:false,
  receipt:{actor:'Aldric',cleanses,result:{healed:{Aldric:1,Lyra:1,Seraphine:3},removed:cleanses,cost:0}},
 };
 await expect.poll(()=>observer.evaluate(inspect),{timeout:9000}).toMatchObject(expected);
 return observer.evaluate(inspect);
}
async function join(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
isolated('The earned Heart heals and cleanses the solo party once and keeps its copy and receipt through reload',async({page,server})=>{
 test.setTimeout(55000);
 await open(page,server);
 await page.evaluate(startHollowGrove,false);
 await earnHeart(page);
 await page.evaluate(()=>{g.hp=ascStatusRules33627.maxHp(g,'Aldric')-1});
 const before=await page.evaluate(inspect),button=await openInventoryWithHeart(page);
 onChoice(page,false);await click(button);
 await expect.poll(()=>page.evaluate(inspect)).toEqual(before);
 onChoice(page,true);await click(button);
 const after=await expectHeartUsed(page,before);
 await openInventoryWithHeart(page,true);
 const saved=await page.evaluate(()=>buildSaveFile('Used Heart of the World Tree'));
 await page.evaluate(s=>{closeInventory();lobbyClose();applyLoadedSave(s)},saved);
 await expect.poll(()=>page.evaluate(inspect)).toEqual(after);
 await openInventoryWithHeart(page,true);
});
isolated('An authenticated room commits the earned Heart group recovery once and restores it after rejoin',async({browser,server})=>{
 test.setTimeout(80000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner,server),open(peer,server)]);
  const room=`WORLDHEART${Date.now()}`,file=path.join(server.dir,`${room}.json`);
  const state=await owner.evaluate(startHollowGrove,true);
  fs.writeFileSync(file,JSON.stringify({room,state}));
  const replies=[],requests=[];
  owner.on('websocket',ws=>{
   ws.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.data?.op==='USE_WORLD_TREE_HEART_1061')requests.push(packet.data)});
   ws.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(packet.type))replies.push(packet)});
  });
  await join(owner,room,'Aldric');await join(peer,room,'Lyra');
  await earnHeart(owner,peer);
  const before=await peer.evaluate(inspect),button=await openInventoryWithHeart(owner);
  onChoice(owner,true);
  fs.mkdirSync(file+'.tmp');
  try{
   await click(button);
   await expect.poll(()=>replies.some(packet=>packet.data?.reason?.includes('could not be saved'))).toBe(true);
   await expect.poll(()=>peer.evaluate(inspect)).toEqual(before);
   await expect.poll(()=>owner.evaluate(inspect)).toEqual(before);
  }finally{fs.rmdirSync(file+'.tmp')}
  await click(button);
  const after=await expectHeartUsed(peer,before);
  await expect.poll(()=>owner.evaluate(inspect)).toEqual(after);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.inventory.Aldric.filter(row=>row.id==='LT152')).toHaveLength(1);
  expect(disk.worldTreeHeartUse1061).toEqual(after.receipt);
  const request=requests.at(-1);
  expect(request).toMatchObject({hero:'Aldric',cleanses});
  await owner.reload();await join(owner,room,'Aldric');
  await openInventoryWithHeart(owner,true);
  await owner.evaluate(data=>mpSend('MECHANICS_COMMAND',data),request);
  await expect.poll(()=>replies.some(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.id===request.id&&packet.data.duplicate)).toBe(true);
  await expect.poll(()=>owner.evaluate(inspect)).toEqual(after);
  await expect.poll(()=>peer.evaluate(inspect)).toEqual(after);
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
