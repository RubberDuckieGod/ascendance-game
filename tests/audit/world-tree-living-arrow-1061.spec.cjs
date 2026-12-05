'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-world-tree-bow-'));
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
 page.removeAllListeners('dialog');
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascWorldTreeBow1061?.choose&&window.ascQuestTransition33626?.ready());
}
function arena({online=false,party=['Aldric','Lyra'],distance=3,cardId}={}){
 init('Q003',party);lobbyClose();
 const hero=party[0];
 g.campaign.instanceId32537='world-tree-bow-native';g.activeHero=hero;g.round=1;g.phase='Hero Phase';
 const origin=g.tiles['0,0'];origin.edges={E:true};origin.visited=true;origin.enc=false;origin.enemies=[];
 for(let i=1;i<=distance;i++)g.tiles[i+',0']={...structuredClone(origin),id:'L00'+(i+1),
  name:'Test Route '+i,edges:{W:true,E:i<distance},revealed:true};
 g.tiles[distance+',0'].enemies=[{...encounterEnemy320('E001'),name:'Bow target',hp:75,maxHp:75,armor:0}];
 g.equipped[hero]={Weapon:'EQ052',Armor:null,Shield:null,Offhand:null,Accessory:[]};
 for(const rarity of Object.keys(g.equipmentDecks))g.equipmentDecks[rarity]=g.equipmentDecks[rarity].filter(id=>id!=='EQ052');
 const archer=ascStatusRules33627.body(g,hero);delete archer.statusActivation33627;delete g.statusHeroes33627;
 archer.actions=3;
 if(cardId){
  const card=archer.deck.find(row=>row.id===cardId)||archer.hand.find(row=>row.id===cardId);
  if(!card)throw Error('Missing requested card '+cardId);
  archer.deck=archer.deck.filter(row=>row.uid!==card.uid);archer.hand=[card];
 }
 for(const h of party.slice(1)){
  const body=ascStatusRules33627.body(g,h);
  body.x=distance;body.y=0;body.hp=1;body.actions=3;
 }
 if(!online){render();return}
 g.adventureStarted32723=true;
 g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:null,
  started:{},actions:Object.fromEntries(party.map(h=>[h,3])),startSeqByHero:{},passed:{},activationSeq:0,seq:3};
 const state=serializableGameState();state.adventureStarted32723=true;return state;
}
function view(distance){
 const enemy=g.tiles[distance+',0'].enemies[0],activation=g.statusActivation33627;
 return {hp:enemy?.hp??0,rooted:ascStatusRules33627.has(enemy,'Rooted'),mode:activation?.livingArrow1061?.mode,
  token:activation?.livingArrow1061?.token,actions:g.actions,lyraHp:g.lyra.hp,
  equipment:equipmentAttack('Aldric'),range:equipmentRange('Aldric'),
  pending:ascHealingSummonsRules33627.passiveChoices(g,'Aldric').map(q=>q.type),round:g.round};
}
const read=(p,distance=3)=>p.evaluate(view,distance);
async function click(p,selector){
 const button=p.locator(selector);await expect(button).toBeEnabled({timeout:10000});
 await button.evaluate(node=>node.click());
}
async function join(p,code,hero){
 await p.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await p.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
}

test('EQ052 chooses each mode once per solo activation and Ancient Wisdom reaches a third connection',async({page})=>{
 await open(page);await page.evaluate(arena,{});
 const before=await read(page);
 expect(before).toMatchObject({hp:75,equipment:6,range:3,mode:null,actions:3});
 await expect(page.locator('#attack')).toBeDisabled();
 await click(page,'[data-living-arrow="thorn"]');
 await expect.poll(()=>read(page)).toMatchObject({mode:'thorn',actions:3,token:before.token});
 await expect(page.locator('[data-living-arrow]')).toHaveCount(0);
 await click(page,'#attack');
 const first=await read(page);
 await click(page,'#attack');
 const second=await read(page);
 expect(second).toMatchObject({actions:1,mode:'thorn',token:before.token});
 expect(before.hp-first.hp).toBe(first.hp-second.hp);
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Bow of the World Tree')));
 await expect.poll(()=>read(page)).toEqual(second);
 await page.evaluate(()=>{g.tiles['3,0'].enemies[0].conditions=['Stunned'];g.heroHand=[];g.lyra.hand=[];g.lyra.actions=0;g.passedHeroes32521={Lyra:true};render()});
 await click(page,'#pass32521');
 await expect.poll(()=>read(page),{timeout:15000}).toMatchObject({round:2,mode:null});
 const newTurn=await read(page);expect(newTurn.token).not.toBe(before.token);
 await click(page,'[data-living-arrow="vine"]');await click(page,'#attack');
 const vine=await read(page);expect(vine).toMatchObject({mode:'vine',rooted:true});
 expect(newTurn.hp-vine.hp).toBe(before.hp-first.hp-2);
});

test('EQ052 Bloom recovers an allied Hero through canonical room Attack and rejoins with its current mode',async({browser})=>{
 test.setTimeout(45000);
 const ctx=await browser.newContext(),other=await browser.newContext();
 try{
  const owner=await ctx.newPage(),peer=await other.newPage(),commands=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED','MECHANICS_COMMAND_REJECTED'].includes(packet.type))replies.push(packet)});
  });
  await Promise.all([open(owner),open(peer)]);
  const code='WORLDTREE'+Date.now(),file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(arena,{online:true});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await expect.poll(()=>read(owner)).toMatchObject({mode:null,actions:3,lyraHp:1});
  await click(owner,'[data-living-arrow="bloom"]');
  await expect.poll(()=>read(peer)).toMatchObject({mode:'bloom',actions:3,lyraHp:1});
  const before=await read(peer);
  await owner.evaluate(token=>mpSend('MECHANICS_COMMAND',{id:'forged-second-arrow',op:'CHOOSE_LIVING_ARROW_1061',hero:'Aldric',round:g.round,mode:'thorn',token}),before.token);
  await expect.poll(()=>replies.find(r=>r.data.id==='forged-second-arrow')?.type).toBe('MECHANICS_COMMAND_REJECTED');
  await click(owner,'#attack');
  await expect.poll(()=>commands.find(c=>c.enemyEvents1074.some(e=>e.attack?.livingArrow1061))).toBeTruthy();
  const command=commands.find(c=>c.enemyEvents1074.some(e=>e.attack?.livingArrow1061));
  await expect.poll(()=>replies.find(r=>r.data.id===command.id)).toMatchObject({type:'COMBAT_COMMAND_ACK'});
  await expect.poll(()=>read(peer)).toMatchObject({mode:'bloom',actions:2,lyraHp:3});
  const after=await read(peer);
  expect(after.hp).toBe(before.hp-command.enemyEvents1074[0].incoming);
  expect(JSON.parse(fs.readFileSync(file)).state.game.statusActivation33627.livingArrow1061).toMatchObject({mode:'bloom',token:before.token});
  await open(owner);await join(owner,code,'Aldric');
  await expect.poll(()=>read(owner)).toEqual(after);
  await owner.evaluate(packet=>mpSend('COMBAT_COMMAND',packet),command);
  await expect.poll(()=>replies.some(r=>r.data.id===command.id&&r.data.duplicate===true)).toBe(true);
  expect(await read(peer)).toEqual(after);
 }finally{await Promise.all([ctx.close(),other.close()])}
});

test('EQ052 Bloom holds the last paid room Attack for exactly one ally choice after rejoin',async({browser})=>{
 test.setTimeout(55000);
 const ctx=await browser.newContext(),other=await browser.newContext();
 try{
  const owner=await ctx.newPage(),peer=await other.newPage();
  await Promise.all([open(owner),open(peer)]);
  const code='WORLDTREECHOICE'+Date.now(),file=path.join(server.dir,code+'.json');
  const state=await owner.evaluate(arena,{online:true,party:['Aldric','Lyra','Seraphine'],distance:1});
  fs.writeFileSync(file,JSON.stringify({room:code,state}));
  await join(owner,code,'Aldric');await join(peer,code,'Lyra');
  await owner.evaluate(()=>ascRoomTurn33618.claim());
  await click(owner,'[data-living-arrow="bloom"]');
  for(let n=0;n<2;n++){
   await click(owner,'#attack');
   await expect.poll(()=>read(peer,1)).toMatchObject({actions:2-n,pending:['livingArrowBloom']});
   await click(owner,'[data-living-arrow-ally="Lyra"]');
   await expect.poll(()=>read(peer,1)).toMatchObject({lyraHp:3+n*2,pending:[]});
  }
  await click(owner,'#attack');
  await expect.poll(()=>read(peer,1)).toMatchObject({actions:0,lyraHp:5,pending:['livingArrowBloom'],round:1});
  await expect(owner.locator('#attack')).toBeDisabled();
  await expect(owner.locator('[data-living-arrow-ally="Aldric"]')).toHaveCount(0);
  await open(owner);await join(owner,code,'Aldric');
  await click(owner,'[data-living-arrow-ally="Seraphine"]');
  await expect.poll(()=>peer.evaluate(()=>({seraphine:g.seraphine.hp,lyra:g.lyra.hp,
   pending:ascHealingSummonsRules33627.passiveChoices(g,'Aldric').length,passed:ascRoomTurn33618.state().passed.Aldric})))
   .toEqual({seraphine:3,lyra:5,pending:0,passed:true});
 }finally{await Promise.all([ctx.close(),other.close()])}
});

test('EQ052 Living Arrow adds Thorn on a paid native Bow card and leaves a spell’s damage alone',async({page})=>{
 await open(page);
 const run=async(hero,id,mode)=>{
  await page.evaluate(({hero,id})=>{
   init('Q003',[hero]);lobbyClose();g.activeHero=hero;g.round=1;g.phase='Hero Phase';
   const origin=g.tiles['0,0'];origin.edges={E:true};origin.visited=true;origin.enc=false;origin.enemies=[];
   g.tiles['1,0']={...structuredClone(origin),id:'L002',name:'Target Location',edges:{W:true},revealed:true,
    enemies:[{...encounterEnemy320('E001'),name:'Card target',hp:40,maxHp:40,armor:0}]};
   g.equipped[hero]={Weapon:'EQ052',Armor:null,Shield:null,Offhand:null,Accessory:[]};
   const body=ascStatusRules33627.body(g,hero);
   body.actions=3;delete body.statusActivation33627;delete g.statusHeroes33627;
   const card=body.deck.find(row=>row.id===id)||body.hand.find(row=>row.id===id);
   if(!card)throw Error('Missing exact card '+id);
   body.deck=body.deck.filter(row=>row.uid!==card.uid);body.hand=[card];render();
  },{hero,id});
  await click(page,`[data-living-arrow="${mode}"]`);
  const name=hero==='Rowan'?/Hunter.s Shot/:/Arcane Bolt/;
  const card=page.locator('#runtimeHeroHand').getByRole('button',{name}).first();
  await expect(card).toBeEnabled();await card.evaluate(node=>node.click());
  const state=await page.evaluate(h=>({hp:g.tiles['1,0'].enemies[0]?.hp??0,actions:ascStatusRules33627.body(g,h).actions}),hero);
  expect(state.actions).toBe(2);return 40-state.hp;
 };
 const baseBow=await run('Rowan','H005-001','bloom'),thornBow=await run('Rowan','H005-001','thorn');
 expect(thornBow).toBe(baseBow+2);
 const baseSpell=await run('Vaelis','H004-001','bloom'),thornSpell=await run('Vaelis','H004-001','thorn');
 expect(thornSpell).toBe(baseSpell);
});

test('EQ052 room Thorn and Vine follow the authenticated paid Bow card across both clients',async({browser})=>{
 test.setTimeout(65000);
 const ctx=await browser.newContext(),other=await browser.newContext();
 try{
  const owner=await ctx.newPage(),peer=await other.newPage(),commands=[],replies=[];
  owner.on('websocket',socket=>{
   socket.on('framesent',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND')commands.push(packet.data)});
   socket.on('framereceived',({payload})=>{const packet=JSON.parse(String(payload));if(packet.type==='COMBAT_COMMAND_ACK'||packet.type==='COMBAT_COMMAND_REJECTED')replies.push(packet)});
  });
  for(const mode of ['thorn','vine']){
   await Promise.all([open(owner),open(peer)]);
   const code='WORLDTREECARD'+mode.toUpperCase()+Date.now(),file=path.join(server.dir,code+'.json');
   const state=await owner.evaluate(arena,{online:true,party:['Rowan','Lyra'],distance:1,cardId:'H005-001'});
   const knockedDown=mode==='vine';
   if(knockedDown)state.game.heroRuntimeStates.Rowan.conditions=['Knocked Down'];
   fs.writeFileSync(file,JSON.stringify({room:code,state}));
   await join(owner,code,'Rowan');await join(peer,code,'Lyra');
   await owner.evaluate(()=>ascRoomTurn33618.claim());
   await click(owner,`[data-living-arrow="${mode}"]`);
   if(knockedDown){
    const stand=owner.getByRole('button',{name:'Stand · 1 Action',exact:true});
    await expect(stand).toBeEnabled();await stand.evaluate(node=>node.click());
    await expect.poll(()=>peer.evaluate(()=>({
     down:ascStatusRules33627.has(runtimeHeroState('Rowan'),'Knocked Down'),
     actions:runtimeHeroState('Rowan').actions,
     mode:runtimeHeroState('Rowan').statusActivation33627?.livingArrow1061?.mode
    }))).toEqual({down:false,actions:2,mode:'vine'});
   }
   const shot=owner.locator('#runtimeHeroHand').getByRole('button',{name:/Hunter.s Shot/}).first();
   await expect(shot).toBeEnabled();await shot.evaluate(node=>node.click());
   const findCommand=()=>commands.find(c=>c.enemyEvents1074.some(e=>e.attack?.livingArrow1061?.mode===mode));
   await expect.poll(findCommand).toBeTruthy();
   const command=findCommand(),event=command.enemyEvents1074.find(e=>e.attack?.livingArrow1061);
   expect(event.attack.livingArrow1061).toMatchObject({mode,cardId:'H005-001',weaponId:'EQ052'});
   await expect.poll(()=>replies.find(r=>r.data.id===command.id)).toMatchObject({type:'COMBAT_COMMAND_ACK'});
   await expect.poll(()=>peer.evaluate(()=>({
    hp:g.tiles['1,0'].enemies[0]?.hp,rooted:ascStatusRules33627.has(g.tiles['1,0'].enemies[0],'Rooted'),
    actions:runtimeHeroState('Rowan').actions
   }))).toEqual({hp:75-event.incoming-(mode==='thorn'?2:0),rooted:mode==='vine',actions:knockedDown?1:2});
  }
 }finally{await Promise.all([ctx.close(),other.close()])}
});
