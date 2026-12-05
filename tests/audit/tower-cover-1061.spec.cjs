'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-tower-cover-'));
 const listener=net.createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 server={dir,url,child};
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}},{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

async function open(page){
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>ascTowerShield1061?.incomingArmor&&ascEnemyRuntime1074?.ready()&&ascRoomTurn33618);
}
function arena({online=false,cover=true,melee=false,command=false,solar=false,targetHp=28}={}){
 closeInventory();init('Q003',['Aldric','Lyra']);
 g.campaign.instanceId32537='native-tower-cover';g.round=1;g.phase='Hero Phase';g.activeHero=g.turnHero='Aldric';
 const roomTile={terrain:'Forest',can:['Forest'],traits:['Outdoor'],edges:{W:true,E:true},enemies:[],visited:true,revealed:true,revealResolved:true,enc:false};
 g.tiles={
  '0,0':{id:'L001',name:'Shielded Approach',...structuredClone(roomTile)},
  '1,0':{id:'L002',name:'Connected Approach',...structuredClone(roomTile)},
  '2,0':{id:'L003',name:'Crossbow Position',...structuredClone(roomTile)}
 };
 if(solar){g.tiles['0,0'].terrain='Desert';g.tiles['0,0'].traits=['Outdoor','Solar']}
 g.hero={x:0,y:0};Object.assign(g.lyra,{x:0,y:0,hp:targetHp,maxHp:28,actions:online?0:3});g.actions=3;
 g.conditions=['Hidden'];g.lyra.conditions=[];g.heroHand=[];g.lyraHand=[];
 g.equipped.Aldric={Weapon:'EQ003',Armor:'EQ086',Shield:cover?'EQ079':null,Offhand:null,Accessory:[]};
 g.equipped.Lyra={Weapon:'EQ039',Armor:'EQ082',Shield:null,Offhand:null,Accessory:[]};
 if(cover)g.equipmentDecks.Uncommon=g.equipmentDecks.Uncommon.filter(id=>id!=='EQ079');
 const enemy=encounterEnemy320(melee?'E001':solar?'E112':'E034');
 const shooters=g.tiles[melee?'0,0':'2,0'].enemies;
 if(command)shooters.push(encounterEnemy320('E067'));
 shooters.push(enemy);
 lobbyClose();
 if(!online){render();return}
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',started:{Aldric:true,Lyra:false},
  actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function shotLog(game=g){
 const hits=[];
 for(const line of game.adventureLog||[]){
  const match=/ENEMY ATTACK — (.*?) → (.*?): d6 (\d+) · Enemy Attack (\d+) · Effective Armor (\d+) · Pre-Reaction Damage (\d+)\./.exec(line);
  if(match)hits.push({enemy:match[1],target:match[2],die:Number(match[3]),attack:Number(match[4]),armor:Number(match[5]),damage:Number(match[6])});
 }
 return {hits,hp:game.lyra.hp,covers:game.adventureLog.filter(line=>line.includes('Tower Shield — Cover:'))};
}
async function actualAttack(page,options){
 await page.evaluate(arena,options);
 const result=await page.evaluate(async options=>{
  const en=g.tiles[options.melee?'0,0':'2,0'].enemies[0],before=g.lyra.hp,base=heroArmorValue('Lyra');
  const random=Math.random;Math.random=()=>0.5;
  try{await ascEnemyRuntime1074.resolveAttack(en,{id:'Lyra',name:heroDisplayName('Lyra'),x:0,y:0,hp:before,armor:base})}
  finally{Math.random=random}
  return {before,base};
 },options);
 return {...result,...await page.evaluate(shotLog)};
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
async function pass(page){
 const button=page.locator('#pass32521');await expect(button).toBeEnabled();await button.evaluate(element=>element.click());
}

test('Tower Shield changes the actual ranged damage by one, honors Solar Archer’s Armor Ignore, and leaves melee damage unchanged',async({page})=>{
 await open(page);
 for(const opts of [{},{solar:true},{melee:true}]){
  const bare=await actualAttack(page,{...opts,cover:false}),shielded=await actualAttack(page,{...opts,cover:true});
  const hit=bare.hits[0],guarded=shielded.hits[0],mod=Number(!opts.melee);
  expect(hit.armor).toBe(Math.max(0,bare.base-Number(!!opts.solar)));
  expect(guarded.armor).toBe(Math.max(0,shielded.base+mod-Number(!!opts.solar)));
  expect(guarded.damage).toBe(Math.max(1,guarded.die+guarded.attack-guarded.armor));
  expect(bare.before-bare.hp).toBe(hit.damage);
  expect(shielded.before-shielded.hp).toBe(guarded.damage);
  expect(guarded.damage).toBe(hit.damage-mod);
  expect(shielded.covers).toHaveLength(mod);
 }
 const threshold=(await actualAttack(page,{cover:false})).hits[0].damage;
 expect((await actualAttack(page,{cover:false,targetHp:threshold})).hp).toBe(0);
 expect((await actualAttack(page,{cover:true,targetHp:threshold})).hp).toBe(1);
});

test('Room Tower Shield protects an ally from the Forge-Lord’s immediate ranged order and the Archer’s regular Attack',async({browser})=>{
 test.setTimeout(75000);
 const contexts=[await browser.newContext(),await browser.newContext()];
 try{
  const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
  await Promise.all([open(owner),open(peer)]);
  const code='TOWERCOVER'+Date.now(),file=path.join(server.dir,code+'.json'),state=await owner.evaluate(arena,{online:true,command:true});
  const replies=[];owner.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(String(payload));if(packet.type==='ROUND_RESOLVE_ACK'||packet.type==='ROUND_RESOLVE_REJECTED')replies.push(packet);
  }));
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  const before=await peer.evaluate(shotLog),base=await peer.evaluate(()=>heroArmorValue('Lyra'));
  await pass(owner);
  await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()===null);
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.turnHero()==='Lyra');
  await pass(peer);
  await expect.poll(()=>replies.find(packet=>packet.type==='ROUND_RESOLVE_ACK')?.data?.toRound,{timeout:20000}).toBe(2);
  await peer.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
  const result=await peer.evaluate(shotLog),hits=result.hits.filter(hit=>hit.enemy==='Crossbow Thug'&&hit.target.includes('Lyra'));
  expect(hits).toHaveLength(2);
  for(const hit of hits){
   expect(hit.armor).toBe(base+1);
   expect(hit.damage).toBe(Math.max(1,hit.die+hit.attack-hit.armor));
  }
  expect(before.hp-result.hp).toBe(hits.reduce((sum,hit)=>sum+hit.damage,0));
  expect(result.covers).toContain('Tower Shield — Cover: Lyra Nightshade gains +1 Armor against this ranged Attack.');
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(saved.lyra.hp).toBe(result.hp);
  await peer.reload({waitUntil:'domcontentloaded'});await join(peer,code,'Lyra');
  await expect.poll(()=>peer.evaluate(shotLog)).toEqual(result);
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

test('Tower Shield applies before damage from a commanded ranged Attack in solo',async({page})=>{
 await open(page);
 const commanded=async cover=>{
  await page.evaluate(arena,{cover,command:true});
  const base=await page.evaluate(async()=>{
   const base=heroArmorValue('Lyra'),leader=g.tiles['2,0'].enemies[0];
   const random=Math.random;Math.random=()=>0.5;
   try{g.phase='World Phase';await ascEnemyRuntime1074.activate(leader)}finally{Math.random=random}
   return base;
  });
  return {base,...await page.evaluate(shotLog)};
 };
 const bare=await commanded(false),shielded=await commanded(true);
 expect(bare.hits).toHaveLength(1);expect(shielded.hits).toHaveLength(1);
 expect(shielded.hits[0]).toMatchObject({enemy:'Crossbow Thug',armor:shielded.base+1,damage:bare.hits[0].damage-1});
 expect(shielded.hp).toBe(bare.hp+1);
});
