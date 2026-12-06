const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {once}=require('node:events');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');

let server;
test.beforeAll(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-perfect-form-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','ignore','pipe']});
 let error='';
 child.stderr.on('data',chunk=>error=(error+chunk).slice(-8000));
 const url='http://127.0.0.1:'+port+'/';
 server={url,directory,async close(){
  if(child.exitCode===null&&child.signalCode===null){const exit=once(child,'exit');child.kill('SIGTERM');await exit}
  fs.rmSync(directory,{recursive:true,force:true});
 }};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(error);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>server?.close());

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascHealingSummons33627&&window.ascEnemyRuntime1074?.ready());
}
function prepare(room){
  init('Q003',['Kael','Aldric']);lobbyClose();g.activeHero='Kael';g.phase='Hero Phase';g.round=2;
  const target={...encounterEnemy320('E001'),name:'Perfect Form target',hp:60,max:60,maxHp:60,armor:0,conditions:[]};
  Object.assign(g.tiles['0,0'],{id:'L002',name:'Perfect Form clearing',visited:true,enc:false,enemies:[target],traits:[],ongoing:'None.'});
  g.equipped.Kael={Weapon:null,Shield:null,Offhand:null,Armor:null,Accessory:[]};
  g.inventory.Kael=[{key:'loot:LT150',kind:'loot',id:'LT150',qty:1}];
  const b=runtimeHeroState('Kael');
  if(room)g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Kael',
   started:{Kael:true,Aldric:false},actions:{Kael:6,Aldric:0},startSeqByHero:{Kael:1,Aldric:0},activationSeq:1,seq:4};
  ascStatusRules33627.heroStart(g,'Kael',{token:ascStatusRules33627.activationToken(g,'Kael')});
  const card=(id,uid)=>({...HERO_RUNTIME_CARDS.Kael.find(row=>row.id===id),uid});
  Object.assign(b,{x:0,y:0,actions:6,conditions:[],discard:[],
   hand:[card('H009-020','form'),card('H009-006','dragon-one'),card('H009-002','palm')],
   deck:[card('H009-003','draw-1'),card('H009-003','draw-2')]});
 render();
 if(room){
  g.adventureStarted32723=true;
  const saved=serializableGameState();saved.adventureStarted32723=true;return saved;
 }
}
function read(){
  const b=runtimeHeroState('Kael'),target=g.tiles['0,0'].enemies[0];
  const dragon=[...b.hand,...b.discard,...b.deck].find(card=>card.uid==='dragon-one');
  return {round:g.round,actions:b.actions,form:ascStatusRules33627.perfectForm(g,'Kael'),token:b.statusActivation33627.start,
   dragonCost:extraCardActionCost32611('Kael',dragon,b),
   hp:target.hp,deck:b.deck.length,discard:b.discard.map(c=>c.uid)};
}
const clickCard=(page,name)=>page.locator('#runtimeHeroHand button').filter({hasText:name}).first().click({noWaitAfter:true});
async function connect(page,room,hero){
 await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpFreshNewGame32529=false;mpConnect()},{room,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:16000});
}

function prepareOrdinaryKael({cardId,online}){
 const body=runtimeHeroState('Kael'),origin=g.tiles['0,0'];
 const selected=HERO_RUNTIME_CARDS.Kael.find(card=>card.id===cardId);
 if(selected?.cost!==2)throw Error('Expected the printed two-Action card.');
 body.actions=3;
 body.hand=[{...selected,uid:'physical-ordinary-kael-card'}];
 const armor=cardId==='H009-006'?3:0;
 const enemy=(name)=>({...encounterEnemy320('E001'),name,hp:60,max:60,maxHp:60,armor,conditions:[]});
 Object.assign(origin,{edges:{E:true},revealed:true,revealResolved:true,firstVisitUsed:true,
  enemies:[enemy('First local Raider'),enemy('Second local Raider')]});
 const outside=LOCS.find(tile=>tile.id==='L003');
 g.tiles['1,0']={...structuredClone(outside),edges:{W:true},revealed:true,visited:true,revealResolved:true,
  firstVisitUsed:true,enc:false,enemies:[enemy('Adjacent Raider')]};
 g.pool=g.pool.filter(tile=>tile.id!=='L003');
 if(online)g.roomAuthority3300.actions.Kael=3;
 else lobbySetMultiplayerControls('local','ORDINARYKAEL','Kael');
 render();
 const save=serializableGameState();
 if(online)save.adventureStarted32723=true;
 return {save,attack:extraAttack('Kael'),cost:selected.cost,armor};
}

function ordinaryKaelState(game=g){
 const body=game.heroRuntimeStates.Kael;
 const hp=Object.values(game.tiles).flatMap(tile=>tile.enemies).filter(enemy=>/Raider$/.test(enemy.name))
  .map(enemy=>[enemy.name,enemy.hp]);
 return {actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid),
  deck:body.deck.map(card=>card.uid),position:[body.x,body.y],form:!!ascStatusRules33627.perfectForm(game,'Kael'),
  hp:Object.fromEntries(hp)};
}

for(const online of [false,true])for(const scenario of [
 {id:'H009-004',name:'Twin Strike',targets:['Second local Raider','Second local Raider']},
 {id:'H009-006',name:'Dragon Fist',targets:['Second local Raider'],named:true},
 {id:'H009-007',name:'Cyclone Kick',targets:['First local Raider','Second local Raider']},
])test(`${scenario.id} pays and resolves ${scenario.name} without Perfect Form in ${online?'two clients':'solo'}`,async({page,browser},info)=>{
 test.setTimeout(65000);
 const other=online?await browser.newContext():null,peer=other?await other.newPage():null;
 const actors=[page,peer].filter(Boolean),code='ORDINARYKAEL'+randomUUID().slice(0,18).toUpperCase();
 const read=client=>client.evaluate(ordinaryKaelState);
 let acceptTwin=false;
 const nativePrompts=[];
 page.on('dialog',dialog=>{
  nativePrompts.push(dialog.message());
  const choice=dialog.message().match(/^\s*(\d+)\. Second local Raider\b/m)?.[1];
  return dialog.type()==='prompt'&&acceptTwin&&choice?dialog.accept(choice):dialog.dismiss();
 });
 try{
  await Promise.all(actors.map(open));
  await page.evaluate(prepare,online);
  const {save,attack,cost,armor}=await page.evaluate(prepareOrdinaryKael,{cardId:scenario.id,online});
  const file=path.join(server.directory,code+'.json');
  if(peer){fs.writeFileSync(file,JSON.stringify({room:code,state:save}));await connect(page,code,'Kael');await connect(peer,code,'Aldric')}
  await page.evaluate(()=>{
   window.ordinaryKaelHits=[];
   const resolve=runtimeHeroAttackEnemy;
   runtimeHeroAttackEnemy=function(hero,card,target){
    const before=target.en.hp,result=resolve.apply(this,arguments);
    if(hero==='Kael')ordinaryKaelHits.push({card:card.id,uid:card.uid,target:target.en.name,damage:before-target.en.hp});
    return result;
   };
  });
  const prior=await read(page);
  expect(prior).toEqual({actions:3,hand:['physical-ordinary-kael-card'],discard:[],deck:['draw-1','draw-2'],
   position:[0,0],form:false,hp:{'First local Raider':60,'Second local Raider':60,'Adjacent Raider':60}});
  if(scenario.id==='H009-004'){
   await clickCard(page,scenario.name);
   expect(await read(page)).toEqual(prior);
   expect(await page.evaluate(()=>ordinaryKaelHits)).toEqual([]);
   acceptTwin=true;
  }
  const targetChoice=page.getByRole('dialog',{name:'Dragon Fist: choose an Enemy',exact:true});
  if(scenario.named){
   await clickCard(page,scenario.name);
   await expect(targetChoice.getByRole('button',{name:'First local Raider',exact:true})).toBeVisible();
   await expect(targetChoice.getByRole('button',{name:'Adjacent Raider',exact:true})).toHaveCount(0);
   await targetChoice.getByRole('button',{name:'Cancel',exact:true}).click();
   await expect(targetChoice).toHaveCount(0);
   expect(await read(page)).toEqual(prior);
   expect(await page.evaluate(()=>ordinaryKaelHits)).toEqual([]);
  }
  await clickCard(page,scenario.name);
  if(scenario.named)await targetChoice.getByRole('button',{name:'Second local Raider',exact:true}).click();
  const damage=scenario.named?attack+2-Math.max(0,armor-2):attack;
  const expected={...prior,actions:3-cost,hand:[],discard:['physical-ordinary-kael-card'],hp:{...prior.hp}};
  for(const target of scenario.targets)expected.hp[target]-=damage;
  for(const client of actors)await expect.poll(()=>read(client)).toEqual(expected);
  const hits=await page.evaluate(()=>ordinaryKaelHits);
  expect(hits).toEqual(scenario.targets.map(target=>({card:scenario.id,uid:'physical-ordinary-kael-card',target,damage})));
  if(scenario.named)expect(nativePrompts).toEqual([]);
  if(peer){
   const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   expect(await page.evaluate(ordinaryKaelState,disk)).toEqual(expected);
   await open(peer);await connect(peer,code,'Aldric');
   await expect.poll(()=>read(peer)).toEqual(expected);
  }else{
   await page.evaluate(()=>applyLoadedSave(buildSaveFile('Kael’s paid attack')));
   await expect.poll(()=>read(page)).toEqual(expected);
  }
  await info.attach('kael-physical-card-and-attack-state',{body:JSON.stringify({prior,hits,expected}),contentType:'application/json'});
 }finally{await other?.close()}
});

test('H009-020 Perfect Form adds damage and draws at the printed cost until the same-round Orb extra turn',async({page})=>{
 test.setTimeout(75000);
 await open(page);
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.evaluate(prepare,false);
 const state=()=>page.evaluate(read);
 const click=(name,index=0)=>page.locator('#runtimeHeroHand button').filter({hasText:name}).nth(index).click();
 const before=await state();
 expect(before).toMatchObject({actions:6,form:false,dragonCost:2,hp:60,deck:2});
 const rules=await page.evaluate(()=>runtimeHeroState('Kael').hand.find(card=>card.id==='H009-020').rules);
 expect(rules).toContain('minimum 1');
 await click('Perfect Form');
 await expect.poll(state).toMatchObject({actions:3,form:true,dragonCost:1,hp:60,deck:2,discard:['form']});
 await click('Dragon Fist');
 const attacked=await state();
 expect(attacked).toMatchObject({actions:2,form:true,dragonCost:1,deck:1,discard:['form','dragon-one']});
 await click('Palm Strike');
 await expect.poll(state).toMatchObject({actions:1,form:true,deck:0,discard:['form','dragon-one','palm']});
 await page.evaluate(()=>{Math.random=()=>0});
 await page.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click();
 await page.waitForFunction(token=>runtimeHeroState('Kael').statusActivation33627.start!==token,before.token);
 const extra=await state();
 expect(extra).toMatchObject({round:before.round,actions:3,form:false,dragonCost:2,deck:1});
 await click('Dragon Fist');
 const finished=await state();
 expect(finished).toMatchObject({actions:1,form:false,deck:1,discard:['dragon-one']});
 expect(60-attacked.hp).toBe(extra.hp-finished.hp+1);
});

test('H009-020 Perfect Form preserves paid costs and exact activation expiry for both room clients',async({page,browser})=>{
 test.setTimeout(105000);
 const other=await browser.newContext(),peer=await other.newPage(),room='PERFECTFORM'+Date.now();
 for(const client of [page,peer])client.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 try{
  await Promise.all([open(page),open(peer)]);
  const saved=await page.evaluate(prepare,true);
  fs.writeFileSync(path.join(server.directory,room+'.json'),JSON.stringify({room,state:saved}));
  await connect(page,room,'Kael');await connect(peer,room,'Aldric');
  const check=async(client,partial)=>expect.poll(()=>client.evaluate(read),{timeout:15000}).toMatchObject(partial);
  const initial=await page.evaluate(read);
  expect(initial).toMatchObject({actions:6,form:false,dragonCost:2,hp:60,deck:2});
  await clickCard(page,'Perfect Form');
  const armed={actions:3,form:true,dragonCost:1,hp:60,deck:2,discard:['form']};
  await check(page,armed);await check(peer,armed);
  await page.evaluate(()=>{
   const send=mpSocket.send.bind(mpSocket),receive=mpHandleMessage;
   let wrongOnce=true;
   window.perfectFormWireProof=[];
   mpSocket.send=function(raw){
    const m=JSON.parse(raw),claim=m.data?.weaponAttack33621?.perfectFormAttack1061;
    if(m.type==='COMBAT_COMMAND'&&claim){
     perfectFormWireProof.push({type:m.type,id:m.data.id,claim:structuredClone(claim)});
     if(wrongOnce){wrongOnce=false;claim.cardUid='palm';return send(JSON.stringify(m))}
    }
    return send(raw);
   };
   mpHandleMessage=function(packet){
    if(packet.type==='COMBAT_COMMAND_REJECTED'||packet.data?.perfectFormAttack1061)
     perfectFormWireProof.push({type:packet.type,id:packet.data?.id,result:packet.data?.perfectFormAttack1061,reason:packet.data?.reason});
    return receive.apply(this,arguments);
   };
  });
  await clickCard(page,'Dragon Fist');
  await expect.poll(()=>page.evaluate(()=>perfectFormWireProof.some(row=>row.type==='COMBAT_COMMAND_REJECTED'&&row.reason.includes('physically')))).toBe(true);
  await check(page,armed);await check(peer,armed);
  await clickCard(page,'Dragon Fist');
  const dragon={actions:2,form:true,dragonCost:1,deck:1,discard:['form','dragon-one']};
  await check(page,dragon);await check(peer,dragon);
  await clickCard(page,'Palm Strike');
  const palm={actions:1,form:true,deck:0,discard:['form','dragon-one','palm']};
  await check(page,palm);await check(peer,palm);
  const wire=await page.evaluate(()=>perfectFormWireProof.filter(row=>row.result).map(row=>row.result));
  expect(wire).toEqual([
   {cardId:'H009-006',cardUid:'dragon-one',turn:initial.token,cost:1,drawn:1},
   {cardId:'H009-002',cardUid:'palm',turn:initial.token,cost:1,drawn:1}
  ]);
  const disk=JSON.parse(fs.readFileSync(path.join(server.directory,room+'.json'),'utf8')).state.game;
  expect(disk.heroRuntimeStates.Kael.deck).toHaveLength(0);
  expect(disk.enemyRules1074.perfectFormAttacks1061.map(row=>row.cardUid)).toEqual(['dragon-one','palm']);
  await page.getByRole('button',{name:'End turn / Orb of Ages',exact:true}).click({noWaitAfter:true});
  await page.waitForFunction(token=>runtimeHeroState('Kael').statusActivation33627.start!==token,initial.token);
  const extra={round:initial.round,actions:3,form:false,dragonCost:2,deck:1};
  await check(page,extra);await check(peer,extra);
 }catch(error){
  const diagnostic=await page.evaluate(()=>({
   wire:window.perfectFormWireProof,actions:runtimeHeroState('Kael').actions,
   room:ascRoomTurn33618.state(),recent:g.adventureLog?.slice(0,12)
  })).catch(()=>null);
  console.error('PERFECT_FORM_ROOM_DIAGNOSTIC '+JSON.stringify(diagnostic));
  throw error;
 }finally{await other.close()}
});

test('H009-020 Perfect Form draws once for Twin Strike and once for Cyclone Kick in a room',async({page,browser})=>{
 test.setTimeout(75000);
 const other=await browser.newContext(),peer=await other.newPage(),room='PERFECTFORMMULTI'+Date.now();
 let chooseTwin=false;
 page.on('dialog',dialog=>dialog.type()!=='prompt'||!chooseTwin?dialog.dismiss():dialog.accept('2'));
 try{
  await Promise.all([open(page),open(peer)]);
  const saved=await page.evaluate(prepare,true);
  const fixture=await page.evaluate(()=>{
   const card=(id,uid)=>({...HERO_RUNTIME_CARDS.Kael.find(row=>row.id===id),uid});
   const enemy={...encounterEnemy320('E002'),name:'Second Perfect Form target',hp:60,max:60,maxHp:60,armor:0,conditions:[]};
   return {hand:[card('H009-020','form'),card('H009-004','twin'),card('H009-007','cyclone')],enemy,attack:extraAttack('Kael')};
  });
  saved.game.heroRuntimeStates.Kael.hand=fixture.hand;
  saved.game.tiles['0,0'].enemies.push(fixture.enemy);
  fs.writeFileSync(path.join(server.directory,room+'.json'),JSON.stringify({room,state:saved}));
  await connect(page,room,'Kael');await connect(peer,room,'Aldric');
  await page.evaluate(()=>{
   const send=mpSocket.send.bind(mpSocket);
   window.perfectFormMultiWire=[];
   mpSocket.send=function(raw){
    const message=JSON.parse(raw),claim=message.data?.weaponAttack33621?.perfectFormAttack1061;
    if(message.type==='COMBAT_COMMAND'&&claim)perfectFormMultiWire.push({claim,events:message.data.enemyEvents1074});
    return send(raw);
   };
  });
  const state=client=>client.evaluate(()=>{
   const b=runtimeHeroState('Kael');
   return {actions:b.actions,deck:b.deck.length,discard:b.discard.map(card=>card.uid),hp:g.tiles['0,0'].enemies.map(en=>en.hp)};
  });
  const check=async (client,expected)=>expect.poll(()=>state(client),{timeout:15000}).toEqual(expected);
  await clickCard(page,'Perfect Form');
  const armed={actions:3,deck:2,discard:['form'],hp:[60,60]};
  await check(page,armed);await check(peer,armed);
  await clickCard(page,'Twin Strike');
  await check(page,armed);await check(peer,armed);
  expect(await page.evaluate(()=>perfectFormMultiWire)).toEqual([]);
  chooseTwin=true;
  await clickCard(page,'Twin Strike');
  const hit=fixture.attack+1;
  const twin={actions:2,deck:1,discard:['form','twin'],hp:[60,60-2*hit]};
  await check(page,twin);await check(peer,twin);
  await clickCard(page,'Cyclone Kick');
  const cyclone={actions:1,deck:0,discard:['form','twin','cyclone'],hp:[60-hit,60-3*hit]};
  await check(page,cyclone);await check(peer,cyclone);
  const wire=await page.evaluate(()=>perfectFormMultiWire);
  expect(wire.map(({claim})=>claim.cardUid)).toEqual(['twin','cyclone']);
  const targets=wire.map(({events})=>events.filter(row=>row.attack?.perfectFormCard1061).map(row=>row.enemyId));
  expect(targets[0]).toHaveLength(2);
  expect(targets[0][0]).toBe(targets[0][1]);
  expect(new Set(targets[1]).size).toBe(2);
  expect(targets[1]).toContain(targets[0][0]);
  const disk=JSON.parse(fs.readFileSync(path.join(server.directory,room+'.json'),'utf8')).state.game;
  expect(disk.enemyRules1074.perfectFormAttacks1061.map(row=>[row.cardUid,row.drawn])).toEqual([['twin',1],['cyclone',1]]);
 }catch(error){
  const diagnostic=await page.evaluate(()=>({wire:window.perfectFormMultiWire,recent:g.adventureLog?.slice(0,12)})).catch(()=>null);
  console.error('PERFECT_FORM_MULTI_DIAGNOSTIC '+JSON.stringify(diagnostic));
  throw error;
 }finally{await other.close()}
});
