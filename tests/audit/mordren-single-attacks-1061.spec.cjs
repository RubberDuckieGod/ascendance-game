'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-mordren-single-attacks-'));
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

const touchTarget='Touch-site Raider',touchDecoy='Touch-site Archer';
const drainTarget='Two-connection Archer',leaderTarget='Protected Chieftain',guardTarget='Intercepting Bodyguard';
const concealedTarget='Hidden Archer',farTarget='Three-connection Archer',blockedTarget='Blocked-route Archer';
async function open(page,reload=false){
 if(reload)await page.reload({waitUntil:'domcontentloaded'});
 else await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatus33627?.ready()&&window.ascRoomTurn33618);
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{
  lobbySetMultiplayerControls('remote',code,hero);
  mpFreshNewGame32529=false;
  if(!mpConnected())mpConnect();
 },{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}
function seed({online,prevented,names,apprenticeWand=false}){
 const hero='Mordren',party=online?[hero,'Aldric']:[hero];
 if(online)init('Q003',party);
 else{
  document.getElementById('lobbyScenario').value='Q003';
  document.getElementById('lobbyNewHero').value=hero;
  document.getElementById('lobbyNewMode').value='solo';
  lobbyBeginNew();
  window.ascQuestCinematics1059?.close();
  // Keep the local round open while Mordren spends all three Actions. The
  // normal save loader immediately resumes the World Phase of a finished party.
  if(!addPartyHero('Aldric'))throw Error('The local party needs an unpassed Hero for the save check.');
  Object.assign(g,{actions:3,hp:heroMaxHp('Aldric'),hero:{x:3,y:0}});
 }
 const source=g.tiles['0,0'];
 const tile=(name,edges)=>({...structuredClone(source),id:'L004',name,edges,traits:[],terrain:'Road',
  revealed:true,visited:true,revealResolved:true,enc:false,enemies:[],special:'None.',reveal:'None.',ongoing:'None.'});
 const enemy=(id,name,armor=1,hp=20,conditions=[])=>({...encounterEnemy320(id),name,armor,hp,max:hp,maxHp:hp,conditions});
 const origin=tile('Spell origin',{E:true,S:true}),middle=tile('Open middle',{W:true,E:true});
 const limit=tile('Spell range limit',{W:true,E:true}),outside=tile('Beyond spell range',{W:true});
 const blocked=tile('Blocked crossing',{N:true});
 origin.enemies=[enemy('E001',names.touchTarget),enemy('E002',names.touchDecoy)];
 middle.enemies=[enemy('E039',names.concealedTarget,1,20,['Hidden'])];
 limit.enemies=prevented?[enemy('E010',names.leaderTarget),enemy('E018',names.guardTarget,20,6,['Protected'])]:
  [enemy('E002',names.drainTarget)];
 outside.enemies=[enemy('E002',names.farTarget)];
 blocked.enemies=[enemy('E002',names.blockedTarget)];
 g.tiles={'0,0':origin,'1,0':middle,'2,0':limit,'3,0':outside,'0,1':blocked};
 g.blockedConnections={'0,0>0,1':true};
 g.equipped[hero]={Weapon:apprenticeWand?'EQ069':null,Offhand:null,Armor:null,Accessory:[]};
 g.inventory[hero]=[];
 const mordren=runtimeHeroState(hero),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
 const copies=cards.filter(card=>card.id==='H014-003'),life=cards.filter(card=>card.id==='H014-008');
 if(copies.length!==2||life.length!==1||new Set([...copies,...life].map(card=>card.uid)).size!==3)
  throw Error('Expected two physical Deathly Touch copies and one physical Life Drain card.');
 Object.assign(mordren,{x:0,y:0,hp:heroMaxHp(hero)-2,actions:3,conditions:[],hand:[...copies,...life],
  deck:cards.filter(card=>!copies.includes(card)&&!life.includes(card)),discard:[]});
 Object.assign(g,{round:3,phase:'Hero Phase',activeHero:hero,turnHero:hero,adventureStarted32723:true,adventureLog:[]});
 g.campaign.downtime=false;
 if(online)g.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:hero,started:{Mordren:true,Aldric:false},
  actions:{Mordren:3,Aldric:0},startSeqByHero:{Mordren:1,Aldric:0},passed:{Mordren:false,Aldric:false},activationSeq:1,seq:4};
 lobbyClose();render();
 const state=serializableGameState();
 state.adventureStarted32723=true;state.game.adventureStarted32723=true;
 state.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 return {state,touchUids:copies.map(card=>card.uid),drainUid:life[0].uid};
}
function snapshot(game=g){
 const hero=game.heroRuntimeStates.Mordren;
 const enemies=Object.entries(game.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>[
  enemy.name,{key,hp:enemy.hp,id:enemy.roomEnemyId3301??null,conditions:enemy.conditions||[]},
 ]));
 return {round:game.round,phase:game.phase,hp:hero.hp,actions:hero.actions,
  hand:hero.hand.map(card=>card.uid),discard:hero.discard.map(card=>card.uid),
  quickCast:game.enemyRules1074?.apprenticeWandCasts1061?.Mordren??null,
  enemies:Object.fromEntries(enemies)};
}
function observeCommands(page){
 const commands=[],replies=[];
 page.on('websocket',socket=>{
  for(const [direction,record] of [['framesent',commands],['framereceived',replies]])
   socket.on(direction,({payload})=>{
    let packet;
    try{packet=JSON.parse(String(payload))}catch{return}
    if(/^COMBAT_COMMAND(?:$|_ACK$|_REJECTED$)/.test(packet.type))record.push(packet);
   });
 });
 return {commands,replies};
}
function spellTarget(page,title){
 return page.getByRole('dialog',{name:`${title}: choose an Enemy`,exact:true});
}
function targetButton(dialog,name){
 return dialog.getByRole('button',{name:new RegExp(`^${name}\\b`)});
}
async function checkRoomCast(wire,before,{name,actual=name,cardUid,cardId,incoming,damage,ranged}){
 const {id:selectedEnemyId}=before.enemies[name],{id:enemyId}=before.enemies[actual];
 const claim={cardUid,selectedEnemyId};
 expect(selectedEnemyId).toEqual(expect.any(String));expect(enemyId).toEqual(expect.any(String));
 const sent=()=>wire.commands.find(packet=>packet.data?.weaponAttack33621?.mordrenSpell1061?.cardUid===cardUid);
 await expect.poll(sent,{message:'the paid spell must send its chosen physical card and Enemy together'}).toBeTruthy();
 const command=sent().data;
 expect(command.weaponAttack33621.mordrenSpell1061).toMatchObject(claim);
 expect(command.enemyEvents1074).toMatchObject([{enemyId,incoming,afterDamage:damage,attack:{
  attackerId:'Mordren',attackerKind:'hero',equipmentCard1061:cardId,equipmentCardUid1061:cardUid,isAttack:true,ranged,
 }}]);
 await expect.poll(()=>wire.replies.find(packet=>packet.data?.id===command.id)).toBeTruthy();
 const reply=wire.replies.find(packet=>packet.data?.id===command.id);
 expect(reply.type,reply.data.reason).toBe('COMBAT_COMMAND_ACK');
 return {claim,event:command.enemyEvents1074[0],reply:reply.type};
}

for(const online of [false,true])for(const prevented of [false,true])test(
 `${online?'Room':'Solo'}: Deathly Touch pays the chosen copy and Life Drain ${prevented?'cannot heal through an intercepted and prevented Attack':'heals after its two-connection Attack'}`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages;
 const wire=observeCommands(owner),choices=[];
 const touchChoice=spellTarget(owner,'Deathly Touch'),drainChoice=spellTarget(owner,'Life Drain');
 const names={touchTarget,touchDecoy,drainTarget,leaderTarget,guardTarget,concealedTarget,farTarget,blockedTarget};
 try{
  await Promise.all(pages.map(page=>open(page)));
  const {state,touchUids,drainUid}=await owner.evaluate(seed,{online,prevented,names});
  const [first,second]=touchUids,code='MORDRENSPELL'+Date.now()+Math.floor(Math.random()*10000);
  const saveFile=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(saveFile,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const hand=owner.locator('#runtimeHeroHand');
  const touch=hand.getByRole('button',{name:'Deathly Touch · 1',exact:true});
  const drain=hand.getByRole('button',{name:'Life Drain · 2',exact:true});
  const before=await owner.evaluate(snapshot);
  expect(before).toMatchObject({round:3,phase:'Hero Phase',actions:3,hand:[first,second,drainUid],discard:[]});
  const baseAttack=()=>owner.evaluate(()=>heroAttackValueFor('Mordren'));
  await expect(touch).toHaveCount(2);
  await touch.nth(1).click();
  await expect(targetButton(touchChoice,touchTarget)).toBeVisible();
  await expect(targetButton(touchChoice,touchDecoy)).toBeVisible();
  for(const name of [drainTarget,leaderTarget,guardTarget,concealedTarget,farTarget,blockedTarget])
   await expect(targetButton(touchChoice,name)).toHaveCount(0);
  choices.push(await touchChoice.getByRole('button').allTextContents());
  await touchChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of pages)expect(await page.evaluate(snapshot)).toEqual(before);
  expect(wire.commands).toEqual([]);

  const touchDamage=await baseAttack()+3-1;
  await touch.nth(1).click();
  await targetButton(touchChoice,touchTarget).click();
  const receipts=[];
  if(peer)receipts.push(await checkRoomCast(wire,before,{name:touchTarget,cardUid:second,cardId:'H014-003',
   incoming:touchDamage,damage:touchDamage,ranged:false}));
  const afterTouch={...before,actions:2,hand:[first,drainUid],discard:[second],enemies:{...before.enemies,
   [touchTarget]:{...before.enemies[touchTarget],hp:before.enemies[touchTarget].hp-touchDamage}}};
  for(const page of pages)await expect.poll(()=>page.evaluate(snapshot)).toEqual(afterTouch);

  await drain.click();
  await expect(targetButton(drainChoice,prevented?leaderTarget:drainTarget)).toBeVisible();
  for(const name of [concealedTarget,farTarget,blockedTarget])await expect(targetButton(drainChoice,name)).toHaveCount(0);
  choices.push(await drainChoice.getByRole('button').allTextContents());
  await drainChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of pages)expect(await page.evaluate(snapshot)).toEqual(afterTouch);
  expect(wire.commands).toHaveLength(online?1:0);

  const selected=prevented?leaderTarget:drainTarget,actual=prevented?guardTarget:drainTarget;
  const drainIncoming=prevented?1:await baseAttack()+2-1,drainDamage=prevented?0:drainIncoming;
  await drain.click();
  await targetButton(drainChoice,selected).click();
  if(peer)receipts.push(await checkRoomCast(wire,before,{name:selected,actual,cardUid:drainUid,cardId:'H014-008',
   incoming:drainIncoming,damage:drainDamage,ranged:true}));
  const final={...afterTouch,hp:before.hp+Number(!prevented),actions:0,hand:[first],discard:[second,drainUid],
   enemies:{...afterTouch.enemies,[actual]:{...before.enemies[actual],
    hp:before.enemies[actual].hp-drainDamage,conditions:[]}}};
  for(const page of pages)await expect.poll(()=>page.evaluate(snapshot)).toEqual(final);
  if(peer){
   expect(wire.commands).toHaveLength(2);
   const disk=JSON.parse(await fs.readFile(saveFile,'utf8')).state.game;
   expect(snapshot(disk)).toEqual(final);
   await open(owner,true);await join(owner,code,'Mordren');
  }else{
   const saved=await owner.evaluate(()=>buildSaveFile('Mordren’s two Spells'));
   expect(snapshot(saved.state.game)).toEqual(final);
   await open(owner,true);
   await owner.evaluate(payload=>{
    lobbySetMultiplayerControls('local','','Mordren');
    applyLoadedSave(payload);
    lobbyClose();
   },saved);
  }
  await expect.poll(()=>owner.evaluate(snapshot)).toEqual(final);
  await info.attach('mordren-attack-custody-and-damage',{contentType:'application/json',
   body:JSON.stringify({before,afterTouch,final,choices,receipts},null,2)});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

for(const online of [false,true])for(const drainFirst of [false,true])test(
 `${online?'Room':'Solo'}: EQ069 adds one Attack to the first ${drainFirst?'Life Drain':'Deathly Touch'} and remembers it through reload`,async({browser},info)=>{
 const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
 const pages=await Promise.all(contexts.map(context=>context.newPage())),[owner,peer]=pages;
 const wire=observeCommands(owner);
 const names={touchTarget,touchDecoy,drainTarget,leaderTarget,guardTarget,concealedTarget,farTarget,blockedTarget};
 try{
  await Promise.all(pages.map(page=>open(page)));
  const {state,touchUids,drainUid}=await owner.evaluate(seed,{online,apprenticeWand:true,names});
  const code='MORDRENQUICK'+Date.now()+Math.floor(Math.random()*10000),file=path.join(server.dir,code+'.json');
  if(peer){
   await fs.writeFile(file,JSON.stringify({room:code,state}));
   await join(owner,code,'Mordren');await join(peer,code,'Aldric');
   await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
  }
  const before=await owner.evaluate(snapshot);
  expect(before).toMatchObject({round:3,actions:3,quickCast:null,discard:[]});
  const baseAttack=await owner.evaluate(()=>heroAttackValueFor('Mordren'));
  const touch={name:touchTarget,cardUid:touchUids[1],cardId:'H014-003',label:'Deathly Touch · 1',copy:1,ranged:false,cost:1,bonus:3};
  const drain={name:drainTarget,cardUid:drainUid,cardId:'H014-008',label:'Life Drain · 2',copy:0,ranged:true,cost:2,bonus:2};
  const spells=drainFirst?[drain,touch]:[touch,drain],states=[],receipts=[];
  let expected=before;
  for(const [index,spell] of spells.entries()){
   const damage=baseAttack+spell.bonus-1+Number(index===0);
   await owner.locator('#runtimeHeroHand').getByRole('button',{name:spell.label,exact:true}).nth(spell.copy).click();
   await targetButton(spellTarget(owner,spell.label.split(' · ')[0]),spell.name).click();
   if(peer)receipts.push(await checkRoomCast(wire,before,{...spell,incoming:damage,damage}));
   expected={...expected,actions:expected.actions-spell.cost,hp:expected.hp+Number(spell===drain),
    hand:expected.hand.filter(uid=>uid!==spell.cardUid),discard:[...expected.discard,spell.cardUid],
    enemies:{...expected.enemies,[spell.name]:{...expected.enemies[spell.name],hp:expected.enemies[spell.name].hp-damage}},
    quickCast:{cardId:spells[0].cardId,cardUid:spells[0].cardUid,round:before.round},
   };
   for(const page of pages)await expect.poll(()=>page.evaluate(snapshot)).toEqual(expected);
   states.push(expected);
   if(index===0){
    if(peer){
     expect(snapshot(JSON.parse(await fs.readFile(file,'utf8')).state.game)).toEqual(expected);
     await open(owner,true);await join(owner,code,'Mordren');
     await owner.evaluate(()=>ascRoomTurn33618.claim());
     await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mordren');
    }else{
     const saved=await owner.evaluate(()=>buildSaveFile('Mordren’s Quick Cast'));
     expect(snapshot(saved.state.game)).toEqual(expected);
     await open(owner,true);
     await owner.evaluate(payload=>{
      lobbySetMultiplayerControls('local','','Mordren');
      applyLoadedSave(payload);
      lobbyClose();
     },saved);
    }
    await expect.poll(()=>owner.evaluate(snapshot)).toEqual(expected);
   }
  }
  await info.attach('eq069-mordren-first-cast',{contentType:'application/json',body:JSON.stringify({before,baseAttack,states,receipts},null,2)});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
