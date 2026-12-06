'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');

let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-wand-curses-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port,url=`http://127.0.0.1:${port}/`;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let tail='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>tail=(tail+data).slice(-12000));
 server={dir,url,child};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(tail);
  try{return (await fetch(url+'health')).ok}catch(_){return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>{
 if(!server)return;
 const {child,dir}=server;
 if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}
 fs.rmSync(dir,{recursive:true,force:true});
});

async function open(page){
 const prompts=[];
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>{
  if(dialog.type()==='prompt'){
   const hex=dialog.message().includes('Wand of Curses — Hex');
   if(hex)prompts.push(dialog.message());
   return hex?dialog.dismiss():dialog.accept('1');
  }
  return dialog.dismiss();
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascHealingSummons33627?.play);
 return prompts;
}
function setup({room=false,enemyId='E001',enemyHp=36,ward=false,wand=true}={}){
 const hero='Rowan';
 init('Q003',room?[hero,'Lyra']:[hero]);
 lobbyClose();
 g.activeHero=g.turnHero=hero;
 const origin=g.tiles['0,0'];
 Object.assign(origin,{visited:true,enc:false,edges:{E:true},enemies:[]});
 const enemy=encounterEnemy320(enemyId);
 Object.assign(enemy,{hp:enemyHp,max:36,move:2,attack:0,armor:3,conditions:ward?['Ward']:[]});
 g.tiles['1,0']={...structuredClone(origin),id:'L003',name:'Target Location',edges:{W:true},visited:true,
  revealed:true,enemies:[enemy]};
 const epic=g.equipmentDecks.Epic;
 if(!epic.includes('EQ073'))throw Error('Expected the physical Epic Wand.');
 epic.splice(epic.indexOf('EQ073'),1);
 g.equipped[hero]={Weapon:wand?'EQ073':'EQ045',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 if(!wand)g.inventory[hero].push({key:'equipment:EQ073',kind:'equipment',id:'EQ073',qty:1});
 const body=ascStatusRules33627.body(g,hero),hand=[...body.hand,...body.deck,...body.discard];
 const mark=hand.find(card=>card.id==='H005-007');
 if(!mark?.uid)throw Error('Expected Predator’s Mark in the printed deck.');
 // Isolate the Wand and Mark from unrelated Reactions introduced by the opening-hand refill.
 const opening=[mark,...hand.filter(card=>card!==mark&&card.speed==='Action').slice(0,4)];
 Object.assign(body,{actions:3,hp:20,hand:opening,deck:hand.filter(card=>!opening.includes(card)),discard:[]});
 if(room){
  const lyraCards=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard];
  g.lyraHand=lyraCards.filter(card=>card.speed==='Action').slice(0,5);
  g.lyraDeck=lyraCards.filter(card=>!g.lyraHand.includes(card));
  g.lyraDiscard=[];
 }
 render();
 if(!room)return;
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{[hero]:true,Lyra:false},
  actions:{[hero]:3,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function inspect(game=g){
 const world=ascEnemyWorld1074,status=ascStatusRules33627;
 const entry=world.all(game).find(row=>row.key!=='0,0')||world.all(game)[0];
 const {en,uid,key}=entry||{};
 return {hp:en?.hp,location:key,ward:status.has(en,'Ward'),marked:status.has(en,'Marked'),
  actions:status.body(game,'Rowan').actions,round:game.round,
  hex:world.state(game).effects.find(effect=>effect.sourceId==='EQ073')??null,
  used:world.state(game).receipts.wandCurseHex1061?.Rowan??null,
  modifiers:en?Object.fromEntries(world.wandCurseStats.map(stat=>[stat,world.buffs(game,uid,stat)])):null,
  combat:en&&game===g?{armor:effArmor(en),attackBonus:world.attackMods(game,en,'Rowan',{preview:true}).attackBonus}:null};
}
async function click(button){await expect(button).toBeEnabled();await button.evaluate(element=>element.click());}
async function mark(page){
 const target=await page.evaluate(()=>{
  const row=ascHealingSummonsRules33627.rowanMarkTargets(g)[0];
  return row&&`${row.en.name} — ${row.t.name}`;
 });
 expect(target).toBeTruthy();
 await click(page.locator('#runtimeHeroHand').getByRole('button',{name:/Predator.s Mark/}).first());
 await page.getByRole('dialog',{name:'Predator’s Mark: choose an Enemy',exact:true})
  .getByRole('button',{name:target,exact:true}).click();
}
async function join(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpConnected()&&mpJoinReady&&document.body.dataset.ascAdventureActive==='1');
}

const hexPicker=page=>page.getByRole('dialog',{name:'Wand of Curses',exact:true});
const hexLabel={attack:'−2 Attack',armor:'−2 Armor',movement:'−2 Movement'};
for(const stat of Object.keys(hexLabel)){
 test(`EQ073 solo Hex applies only −2 ${stat} and expires after the Enemy activation`,async({page})=>{
  const prompts=await open(page);
  await page.evaluate(setup);
  const before=await page.evaluate(inspect);
  await click(page.locator('#attack'));
  const picker=hexPicker(page);
  await expect(picker).toContainText('until the end of its next activation.');
  await expect(picker.getByRole('button')).toHaveText(Object.values(hexLabel));
  const staged=await page.evaluate(inspect);
  expect(staged).toMatchObject({actions:2,hex:null,used:null});
  expect(staged.hp).toBeLessThan(before.hp);
  await page.keyboard.press('Escape');
  await expect(picker).toBeVisible();
  expect(await page.evaluate(inspect)).toEqual(staged);
  await picker.getByRole('button',{name:hexLabel[stat],exact:true}).click();
  await expect(picker).toHaveCount(0);
  const during=await page.evaluate(inspect);
  expect(during.hp).toBe(staged.hp);
  expect(during).toMatchObject({hp:expect.any(Number),actions:2,used:1,hex:{sourceHero:'Rowan',stat,amount:-2}});
  expect(during.hp).toBeLessThan(36);
  expect(during.modifiers).toEqual({...{attack:0,armor:0,movement:0},[stat]:-2});
  expect(during.combat).toEqual({armor:before.combat.armor-(stat==='armor'?2:0),
   attackBonus:before.combat.attackBonus-(stat==='attack'?2:0)});
  await click(page.locator('#attack'));
  await expect(picker).toHaveCount(0);
  expect(prompts).toEqual([]);
  expect((await page.evaluate(inspect)).hex).toEqual(during.hex);
  await click(page.locator('#pass32521'));
  try{await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase')}
  catch(error){
   const pending=await page.evaluate(()=>({round:g.round,phase:g.phase,
    choice:document.querySelector('dialog.asc-game-choice[open] h2')?.textContent,
    hand:runtimeHeroState('Rowan').hand.map(card=>card.id),log:g.adventureLog.slice(0,8)}));
   throw Error(`${error.message}\nHex expiry after actual Enemy phase: ${JSON.stringify(pending)}`);
  }
  const ended=await page.evaluate(inspect);
  expect(ended).toMatchObject({hex:null,used:1});
  if(stat==='movement')expect(ended.location).toBe('1,0');
 });
}

test('EQ073 authenticated Hex and exact Predator’s Mark survive room rejoin',async({browser},info)=>{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 const commands=[],responses=[];
 try{
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const m=JSON.parse(String(payload));if(m.type==='COMBAT_COMMAND')commands.push(m.data)});
   socket.on('framereceived',({payload})=>{const m=JSON.parse(String(payload));if(m.type==='COMBAT_COMMAND_ACK')responses.push(m.data)});
  });
  const [prompts,peerPrompts]=await Promise.all([open(owner),open(peer)]);
  const code=`HEX${randomUUID()}`.toUpperCase(),file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(setup,{room:true,enemyId:'E114',ward:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Rowan');await join(peer,code,'Lyra');
  await mark(owner);
  await expect.poll(()=>peer.evaluate(inspect)).toMatchObject({actions:2,marked:true,ward:true,hex:null,used:null});
  const before=await peer.evaluate(inspect),commandsAt=commands.length;
  await click(owner.locator('#attack'));
  const picker=hexPicker(owner);
  await expect(picker).toContainText('until the end of its next activation.');
  await expect(hexPicker(peer)).toHaveCount(0);
  expect(commands).toHaveLength(commandsAt);
  expect(await peer.evaluate(inspect)).toEqual(before);
  const staged=await owner.evaluate(inspect);
  expect(staged.hp).toBeLessThan(before.hp);
  expect(staged).toMatchObject({actions:1,hex:null,used:null});
  await picker.getByRole('button',{name:hexLabel.armor,exact:true}).click();
  await expect(picker).toHaveCount(0);
  await expect.poll(()=>commands.find(command=>command.enemyEvents1074.some(event=>event.attack?.wandCurseHex1061))).toBeTruthy();
  const command=commands.find(command=>command.enemyEvents1074.some(event=>event.attack?.wandCurseHex1061));
  await expect.poll(()=>responses.find(reply=>reply.id===command.id)).toBeTruthy();
  await expect.poll(()=>peer.evaluate(inspect)).toMatchObject({actions:1,used:1,marked:true,ward:true,
   hex:{sourceHero:'Rowan',stat:'armor',amount:-2},modifiers:{attack:0,armor:-2,movement:0}});
  const after=await peer.evaluate(inspect);
  expect(after.hp).toBe(staged.hp);
  expect(prompts).toEqual([]);expect(peerPrompts).toEqual([]);
  await owner.evaluate(command=>mpSend('COMBAT_COMMAND',command),command);
  await expect.poll(()=>responses.some(reply=>reply.id===command.id&&reply.duplicate)).toBe(true);
  await open(owner);await join(owner,code,'Rowan');
  await expect.poll(()=>owner.evaluate(inspect)).toEqual(after);
  const saved=await owner.evaluate(inspect,JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  expect(saved).toEqual({...after,combat:null});
  await owner.evaluate(()=>ascRoomTurn33618.end());
  await peer.evaluate(()=>ascRoomTurn33618.claim());
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Lyra');
  await peer.evaluate(()=>ascRoomTurn33618.end());
  for(const page of [owner,peer])await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
  const expired=await peer.evaluate(inspect);
  expect(expired).toMatchObject({hex:null,used:1});
  expect(await owner.evaluate(inspect)).toEqual(expired);
  await info.attach('ward-mark-and-hex',{body:JSON.stringify({after,expired,command}),contentType:'application/json'});
 }finally{await Promise.all(contexts.map(context=>context.close()))}
});

test('EQ073 a lethal first Basic Attack uses Hex without offering a penalty',async({page})=>{
 const prompts=await open(page);
 await page.evaluate(setup,{enemyHp:1});
 await click(page.locator('#attack'));
 await expect(hexPicker(page)).toHaveCount(0);
 const settled=await page.evaluate(()=>({
  remaining:g.tiles['1,0'].enemies.filter(enemy=>enemy.hp>0).length,
  actions:ascStatusRules33627.body(g,'Rowan').actions,
  used:ascEnemyWorld1074.state(g).receipts.wandCurseHex1061?.Rowan,
  effects:ascEnemyWorld1074.state(g).effects.filter(effect=>effect.sourceId==='EQ073'),
 }));
 expect(settled).toEqual({remaining:0,actions:2,used:1,effects:[]});
 expect(prompts).toEqual([]);
});

test('EQ073 Lingering Curse distinguishes an equipped Wand, a carried Wand, and a Standard Enemy',async({page})=>{
 await open(page);
 for(const scenario of [{enemyId:'E032',wand:true,passes:true},{enemyId:'E032',wand:false,passes:false},
  {enemyId:'E109',wand:true,passes:false}]){
  await page.evaluate(setup,{...scenario,ward:true});
  await mark(page);
  await expect.poll(()=>page.evaluate(inspect)).toMatchObject({actions:2,marked:scenario.passes,used:null});
  if(scenario.enemyId!=='E109')expect((await page.evaluate(inspect)).ward).toBe(scenario.passes);
 }
});
