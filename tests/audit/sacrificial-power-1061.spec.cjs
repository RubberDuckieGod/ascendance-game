'use strict';

const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-native-sacrificial-power-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-10000)});
 server={dir,child,url:'http://127.0.0.1:'+port+'/'};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(output);
  try{return(await fetch(server.url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 if(server.child.exitCode===null){const done=once(server.child,'exit');server.child.kill();await done}
 await fs.rm(server.dir,{recursive:true,force:true});
});

async function open(page,reload=false){
 if(reload)await page.reload({waitUntil:'domcontentloaded'});
 else await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&
  window.ascBattlefieldSupportRuntime1071?.ready()&&window.ascRoomTurn33618);
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  if(!mpConnected())mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function seed({online,prevented,corpse=false}){
 const hero='Mordren';
 if(online)init('Q003',[hero,'Aldric']);
 else{
  document.getElementById('lobbyScenario').value='Q003';
  document.getElementById('lobbyNewHero').value=hero;
  document.getElementById('lobbyNewMode').value='solo';
  lobbyBeginNew();
  window.ascQuestCinematics1059?.close();
  if(!addPartyHero('Aldric'))throw Error('An unpassed local Hero must keep Round 3 open.');
 }
 const source=g.tiles['0,0'];
 const tile=(name,edges)=>({...structuredClone(source),id:'L004',name,edges,traits:[],terrain:'Road',
  enemies:[],revealed:true,visited:true,revealResolved:true,enc:false,special:'None.',reveal:'None.',ongoing:'None.'});
 const origin=tile('Mordren’s origin',{E:true}),middle=tile('First road connection',{W:true,E:true});
 const outer=tile('Second road connection',{W:true,E:true}),remote=tile('Remote Servant site',{W:true});
 g.tiles={'0,0':origin,'1,0':middle,'2,0':outer,'3,0':remote};
 const enemy=(id,name,armor,conditions=[])=>({...encounterEnemy320(id),name,armor,hp:25,max:25,maxHp:25,conditions});
 origin.enemies=corpse?[enemy('E001','First-listed Raider',1),enemy('E002','Second-listed Archer',1)]:
  [enemy('E001','Deathly Touch target',prevented?20:1,prevented?['Protected']:[]),enemy('E002','Untouched Archer',0)];
 g.equipped[hero]={Weapon:null,Offhand:null,Armor:null,Accessory:[]};
 g.inventory[hero]=[];
 g.xp[hero]=200;refreshHeroLevels();
 if(g.levels[hero]!==2||ascBattlefieldSupport1071.maxBones(g)!==2)throw Error('Mordren must earn his two-Servant level.');
 const mordren=runtimeHeroState(hero),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
 const power=cards.filter(card=>card.id==='H014-011');
 const attack=cards.find(card=>card.id===(corpse?'H014-007':'H014-003'));
 if(power.length!==2||!attack||new Set([...power,attack].map(card=>card.uid)).size!==3)
  throw Error('Expected two physical Sacrificial Power cards and the chosen printed Attack.');
 Object.assign(mordren,{x:0,y:0,hp:heroMaxHp(hero),actions:3,conditions:[],hand:[...power,attack],
  deck:cards.filter(card=>card.id!=='H014-011'&&card!==attack),discard:[]});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:hero,turnHero:hero,adventureStarted32723:true,adventureLog:[],
  actions:3,hp:heroMaxHp('Aldric'),hero:{x:3,y:0},heroCreatedPieces3294:[],heroCreatedPiecesMigrated3294:true,
  asc329:{bone:{},totem:{},used:{},turn:{},round:{}}});
 g.campaign.downtime=false;
 for(const location of ['0,0','3,0'])
  if(!ascBattlefieldSupport1071.place(g,location))throw Error('Expected a physical Bone Servant at '+location);
 const [local]=ascBattlefieldSupport1071.pieces(g);
 ascBattlefieldSupport1071.damage(g,local.id,1);
 if(online)g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:hero,seq:4,activationSeq:1,
  started:{Mordren:true,Aldric:false},actions:{Mordren:3,Aldric:3},startSeqByHero:{Mordren:1,Aldric:0},
  passed:{Mordren:false,Aldric:false}};
 else lobbySetMultiplayerControls('local','','Mordren');
 lobbyClose();render();
 const state=serializableGameState();
 state.adventureStarted32723=true;state.game.adventureStarted32723=true;
 state.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 return state;
}
function snapshot(game=g){
 const hero=game.heroRuntimeStates.Mordren;
 return {round:game.round,phase:game.phase,level:game.levels.Mordren,actions:hero.actions,
  hand:hero.hand.map(card=>card.uid),discard:hero.discard.map(card=>card.uid),power:game.sacrificialPower1061??null,
  ally:{x:game.hero.x,hp:game.hp,actions:game.actions},counts:game.asc329.bone,
  servants:game.heroCreatedPieces3294.filter(piece=>piece.type==='bone'&&piece.owner==='Mordren')
   .map(({id,locationKey,hp})=>({id,locationKey,hp})),retired:game.boneRetired1071??[],
  enemies:game.tiles['0,0'].enemies.map(enemy=>({id:enemy.roomEnemyId3301??null,name:enemy.name,hp:enemy.hp,conditions:enemy.conditions||[]}))};
}
function watch(page){
 let selection=null;
 const prompts=[],requests=[],responses=[];
 page.on('dialog',dialog=>{
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const message=dialog.message();
  if(!/^(Sacrificial Power|Deathly Touch|Corpse Explosion)/.test(message))return dialog.dismiss();
  prompts.push(message);
  const row=selection&&message.split(/\\n|\n/).find(line=>line.includes(selection));
  const answer=row?.match(/^\s*(\d+)\./)?.[1];
  return answer?dialog.accept(answer):dialog.dismiss();
 });
 page.on('websocket',socket=>{
  for(const [direction,record] of [['framesent',requests],['framereceived',responses]])
   socket.on(direction,({payload})=>{
    let packet;
    try{packet=JSON.parse(String(payload))}catch{return}
    if(direction==='framesent'&&(packet.type==='COMBAT_COMMAND'||
       packet.type==='MECHANICS_COMMAND'&&packet.data?.op==='PLAY_SACRIFICIAL_POWER_1061'))
     record.push({type:packet.type,data:packet.data});
    if(direction==='framereceived'&&/^(MECHANICS|COMBAT)_COMMAND_(ACK|REJECTED)$/.test(packet.type))
     record.push({type:packet.type,data:packet.data});
   });
 });
 return {prompts,requests,responses,select:value=>{selection=value}};
}
async function receipt(wire,type,matches){
 const sent=()=>wire.requests.find(packet=>packet.type===type&&matches(packet.data));
 await expect.poll(sent).toBeTruthy();
 const command=sent().data,response=()=>wire.responses.find(packet=>packet.data?.id===command.id);
 await expect.poll(response).toBeTruthy();
 expect(response().type,response().data.reason).toBe(type+'_ACK');
 return {command,result:response().data.result};
}
async function restoreSolo(page,expected){
 const save=await page.evaluate(()=>buildSaveFile('Sacrificial Power'));
 expect(snapshot(save.state.game)).toEqual(expected);
 await open(page,true);
 await page.evaluate(payload=>{
  lobbySetMultiplayerControls('local','','Mordren');
  applyLoadedSave(payload);
  lobbyClose();
 },save);
 await expect.poll(()=>page.evaluate(snapshot)).toEqual(expected);
}

for(const online of [false,true])for(const prevented of [false,true])test(
 `${online?'Room':'Solo'}: two paid Sacrificial Power copies give one +4 to the next Deathly Touch${prevented?' even when Protected prevents all damage':''}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages,wire=watch(owner);
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(seed,{online,prevented}),code='SACRIFICIALPOWER'+randomUUID().slice(0,8).toUpperCase();
  const saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const read=page=>page.evaluate(snapshot);
  const before=await read(owner),[first,second,touchUid]=before.hand,[local,remote]=before.servants;
  const baseAttack=await owner.evaluate(()=>heroAttackValueFor('Mordren'));
  expect(before).toMatchObject({round:3,phase:'Hero Phase',level:2,actions:3,power:null,discard:[],retired:[],
   servants:[{locationKey:'0,0',hp:1},{locationKey:'3,0',hp:2}],counts:{'0,0':1,'3,0':1}});
  const hand=owner.locator('#runtimeHeroHand');
  const power=hand.getByRole('button',{name:'Sacrificial Power · 1',exact:true});
  const touch=hand.getByRole('button',{name:'Deathly Touch · 1',exact:true});
  const powerChoice=owner.getByRole('dialog',{name:'Sacrificial Power: choose a Bone Servant'});
  const touchChoice=owner.getByRole('dialog',{name:'Deathly Touch: choose an Enemy'});
  await expect(power).toHaveCount(2);
  await power.nth(1).click();
  await expect(powerChoice.getByRole('button',{name:'Mordren’s origin',exact:true})).toContainText('1 / 2 Health');
  const remoteServant=powerChoice.getByRole('button',{name:'Remote Servant site',exact:true});
  await expect(remoteServant).toContainText('2 / 2 Health');
  await powerChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of pages)expect(await read(page)).toEqual(before);
  expect(wire.requests).toEqual([]);

  await power.nth(1).click();
  await remoteServant.click();
  const expectedSecond={...before,actions:2,hand:[first,touchUid],discard:[second],servants:[local],
   counts:{'0,0':1},retired:[remote.id],power:expect.objectContaining({cardUid:second,token:expect.any(String),scope:expect.any(String)})};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(expectedSecond);
  const oncePrepared=await read(owner);
  const receipts=[];
  if(peer){
   const paid=await receipt(wire,'MECHANICS_COMMAND',command=>command.cardUid===second);
   expect(paid.command).toMatchObject({op:'PLAY_SACRIFICIAL_POWER_1061',hero:'Mordren',cardUid:second,pieceId:remote.id});
   expect(paid.result).toMatchObject({cardId:'H014-011',cost:1,pieceId:remote.id,locationKey:'3,0',attackBonus:4});
   receipts.push(paid);
  }
  await power.click();
  const prepared={...oncePrepared,actions:1,hand:[touchUid],discard:[second,first],servants:[],counts:{},retired:[remote.id,local.id],
   power:{...oncePrepared.power,cardUid:first}};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(prepared);
  if(peer){
   const paid=await receipt(wire,'MECHANICS_COMMAND',command=>command.cardUid===first);
   expect(paid.command).toMatchObject({op:'PLAY_SACRIFICIAL_POWER_1061',hero:'Mordren',cardUid:first,pieceId:local.id});
   expect(paid.result).toMatchObject({cardId:'H014-011',cost:1,pieceId:local.id,locationKey:'0,0',attackBonus:4});
   receipts.push(paid);
   expect(snapshot(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(prepared);
   await open(peer,true);await join(peer,code,'Aldric');
   await expect.poll(()=>read(peer)).toEqual(prepared);
  }else await restoreSolo(owner,prepared);

  await touch.click();
  const attackTarget=touchChoice.getByRole('button',{name:'Deathly Touch target',exact:true});
  await expect(attackTarget).toBeVisible();
  await touchChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of pages)expect(await read(page)).toEqual(prepared);
  const withoutBonus=baseAttack+3-(prevented?20:1),incoming=Math.max(1,withoutBonus+4),damage=prevented?0:incoming;
  if(prevented)expect(incoming).toBe(1);
  await touch.click();
  await attackTarget.click();
  const [target,decoy]=prepared.enemies;
  const settled={...prepared,actions:0,hand:[],discard:[second,first,touchUid],power:null,
   enemies:[{...target,hp:target.hp-damage,conditions:[]},decoy]};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(settled);
  expect(wire.prompts).toEqual([]);
  if(peer){
   const cast=await receipt(wire,'COMBAT_COMMAND',command=>command.weaponAttack33621?.mordrenSpell1061?.cardUid===touchUid);
   expect(cast.command.enemyEvents1074).toMatchObject([{enemyId:target.id,incoming,afterDamage:damage,
    attack:{attackerId:'Mordren',equipmentCard1061:'H014-003',equipmentCardUid1061:touchUid,isAttack:true,
     sacrificialPower1061:{cardUid:first,withoutBonus,minimum:1,damage:incoming}}}]);
   receipts.push(cast);
   expect(snapshot(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(settled);
   await open(owner,true);await join(owner,code,'Mordren');
   await expect.poll(()=>read(owner)).toEqual(settled);
  }else await restoreSolo(owner,settled);
  await info.attach('sacrificial-power-next-attack-only',{body:JSON.stringify({before,prepared,settled,baseAttack,
   incoming,damage,prompts:wire.prompts,receipts},null,2),contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])test(
 `${online?'Room':'Solo'}: choosing Corpse Explosion’s second-listed Enemy applies Sacrificial Power to only its Attack`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages,wire=watch(owner);
 try{
  await Promise.all(pages.map(page=>open(page)));
  const state=await owner.evaluate(seed,{online,corpse:true}),code='CORPSEPOWER'+randomUUID().slice(0,8).toUpperCase();
  const saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const read=page=>page.evaluate(snapshot);
  const before=await read(owner),[spare,powerUid,corpseUid]=before.hand,[local,remote]=before.servants;
  const withoutBonus=await owner.evaluate(()=>heroAttackValueFor('Mordren'))+3-1;
  const hand=owner.locator('#runtimeHeroHand');
  const power=hand.getByRole('button',{name:'Sacrificial Power · 1',exact:true});
  const corpse=hand.getByRole('button',{name:'Corpse Explosion · 2',exact:true});
  await power.nth(1).click();
  await owner.getByRole('dialog',{name:'Sacrificial Power: choose a Bone Servant'})
   .getByRole('button',{name:'Remote Servant site',exact:true}).click();
  const expected={...before,actions:2,hand:[spare,corpseUid],discard:[powerUid],servants:[local],
   counts:{'0,0':1},retired:[remote.id],power:expect.objectContaining({cardUid:powerUid})};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(expected);
  const prepared=await read(owner),receipts=[];
  if(peer)receipts.push(await receipt(wire,'MECHANICS_COMMAND',command=>command.cardUid===powerUid));
  wire.select(null);
  await corpse.click();
  await expect.poll(()=>wire.prompts.length).toBe(1);
  expect(wire.prompts[0]).toContain('choose the first Attack for Sacrificial Power');
  expect(wire.prompts[0]).toContain('1. First-listed Raider');
  expect(wire.prompts[0]).toContain('2. Second-listed Archer');
  for(const page of pages)expect(await read(page)).toEqual(prepared);

  wire.select('Second-listed Archer');
  await corpse.click();
  const [first,second]=prepared.enemies,ordinary=withoutBonus,boosted=ordinary+4;
  const settled={...prepared,actions:0,hand:[spare],discard:[powerUid,corpseUid],servants:[],counts:{},retired:[remote.id,local.id],
   power:null,enemies:[{...first,hp:first.hp-ordinary},{...second,hp:second.hp-boosted}]};
  for(const page of pages)await expect.poll(()=>read(page)).toEqual(settled);
  if(peer){
   const cast=await receipt(wire,'COMBAT_COMMAND',command=>command.weaponAttack33621?.corpseExplosion1061?.cardUid===corpseUid);
   expect(cast.command.weaponAttack33621.corpseExplosion1061).toMatchObject({cardUid:corpseUid,servantId:local.id,locationKey:'0,0'});
   expect(cast.command.enemyEvents1074).toMatchObject([
    {enemyId:second.id,incoming:boosted,afterDamage:boosted,
     attack:{equipmentCard1061:'H014-007',isAttack:true,sacrificialPower1061:{cardUid:powerUid,withoutBonus,minimum:1,damage:boosted}}},
    {enemyId:first.id,incoming:ordinary,afterDamage:ordinary,attack:{equipmentCard1061:'H014-007',isAttack:true}},
   ]);
   expect(cast.command.enemyEvents1074[1].attack.sacrificialPower1061).toBeUndefined();
   receipts.push(cast);
   expect(snapshot(JSON.parse(await fs.readFile(saveFile,'utf8')).state.game)).toEqual(settled);
   await open(owner,true);await join(owner,code,'Mordren');
   await expect.poll(()=>read(owner)).toEqual(settled);
  }else await restoreSolo(owner,settled);
  await info.attach('sacrificial-power-ordered-area-attacks',{body:JSON.stringify({prepared,settled,prompts:wire.prompts,receipts},null,2),
   contentType:'application/json'});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
