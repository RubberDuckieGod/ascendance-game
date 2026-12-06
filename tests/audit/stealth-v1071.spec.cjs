const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

// Every scenario has a fresh save and browser context. Multiplayer scenarios
// exercise the normal browser commands and a real room server, not a mock bus.
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-stealth1071-'));
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const s of [child.stdout,child.stderr])s.on('data',d=>output=(output+d).slice(-16000));
 const url='http://127.0.0.1:'+port+'/';
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(output);try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);
 server={dir,url,close:async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}};
});
test.afterAll(async()=>{await server?.close()});

async function open(page){
 page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('1'):dialog.dismiss());
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascStatus33627?.ready()&&window.ascBattlefieldSupportRuntime1071?.ready()&&window.ascEncounterEffectsRuntime1070?.ready());
 await page.evaluate(()=>{window.stealthPackets=[];const receive=mpHandleMessage;mpHandleMessage=function(message){stealthPackets.push(message);return receive.apply(this,arguments)}});
}
function fixture(options={}){
 const actor=options.actor||'Lyra',party=options.bone?['Lyra','Mordren']:['Lyra','Aldric'];if(actor!=='Lyra')party[0]=actor;
 init('Q003',party);
 const origin=g.tiles['0,0'];Object.assign(origin,{id:'L003',name:'Concealment origin',terrain:'Road',enemies:[],visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'None.',ongoing:'None.',reveal:'None.',edges:{E:true}});
 g.tiles={'0,0':origin,'1,0':{...structuredClone(origin),id:'L004',name:'Concealment middle',edges:{W:true,E:true}},'2,0':{...structuredClone(origin),id:'L005',name:'Concealment end',edges:{W:true}}};
 g.round=3;g.phase='Hero Phase';g.activeHero=actor;g.actions=3;g.hp=12;g.hero={x:0,y:0};g.conditions=[];g.asc329={bone:options.bone?{'0,0':1}:{},totem:{},used:{},turn:{},round:{}};
 g.heroCreatedPieces3294=[];g.heroCreatedPiecesMigrated3294=true;
 for(const h of party){
  const b=ascStatusRules33627.body(g,h);Object.assign(b,{actions:3,hp:h==='Aldric'?12:8,conditions:[],stealth:false});if(h!=='Aldric')Object.assign(b,{x:0,y:0});
  g.levels[h]=1;g.xp[h]=0;g.equipped[h]={Weapon:null,Offhand:null,Armor:null,Accessory:[]};
 }
 const body=ascStatusRules33627.body(g,actor);
 if(options.conceal!=='none'){
  if(actor==='Lyra'&&options.conceal!=='hidden')body.stealth=true;
  if(actor!=='Lyra'||options.conceal==='hidden'||options.conceal==='both')body.conditions.push('Hidden');
  if(options.conceal==='both')body.conditions.push('Stealth',{name:'Stealthed'});
 }
 if(options.rooted)body.conditions.push('Rooted');
 if(options.allHidden)for(const h of party.filter(h=>h!==actor))ascStatusRules33627.body(g,h).conditions=['Hidden'];
 const enemy={id:'AUDIT-STEALTH-ENEMY',type:'audit',name:'Concealment sentinel',hp:options.lethal?1:40,maxHp:40,max:40,armor:options.zeroDamage?999:0,attack:2,move:1,range:0,behavior:'Aggressive',conditions:options.zeroDamage?['Barrier']:[],activatedRound:3};
 origin.enemies=[enemy];
 if(options.openingTargets)origin.enemies.push({...structuredClone(enemy),id:'AUDIT-OPENING-TARGET',name:'Opening target'});
 if(options.secondEnemy)g.tiles['1,0'].enemies=[{...structuredClone(enemy),id:'AUDIT-STEALTH-SECOND',name:'Second sentinel'}];
 if(actor==='Lyra'){
  const all=[...g.lyraHand,...g.lyraDeck,...g.lyraDiscard],ids=options.cards||[];
  g.lyraHand=ids.map(id=>{const card=all.find(c=>c.id===id);if(!card)throw Error('Missing test card '+id);return card});
  g.lyraDeck=all.filter(c=>!g.lyraHand.some(chosen=>chosen.uid===c.uid));g.lyraDiscard=[];
 }
 lobbyClose();render();
 if(options.noActions)body.actions=0;
 render();
 const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
 save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:actor,started:{[party[0]]:true,[party[1]]:false},actions:{[party[0]]:options.noActions?0:3,[party[1]]:0},startSeqByHero:{[party[0]]:1,[party[1]]:0},passed:{[party[0]]:false,[party[1]]:false},activationSeq:1,seq:4};
 save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};
 return {save,party,actor};
}
async function setup(browser,options={},multi=false){
 const contexts=[],pages=[];
 for(let i=0;i<(multi?2:1);i++){const c=await browser.newContext();contexts.push(c);const page=await c.newPage();pages.push(page);await open(page)}
 const code='STEALTH'+Date.now()+Math.floor(Math.random()*100000),{save,party,actor}=await pages[0].evaluate(fixture,options);
 if(multi){
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  for(let i=0;i<2;i++){await pages[i].evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero:party[i]});await pages[i].waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1')}
  await pages[0].waitForFunction(h=>ascRoomTurn33618.state()?.turnHero===h,actor);
 }else await pages[0].evaluate(h=>{lobbySetMultiplayerControls('local','LOCALSTEALTH',h);g.activeHero=h;render()},actor);
 return {pages,actor,party,close:()=>Promise.allSettled(contexts.map(c=>c.close()))};
}
function snapshot(h='Lyra'){
 const b=ascStatusRules33627.body(g,h),p=heroPos(h);
 return {x:p.x,y:p.y,actions:heroActionCount(h),stealth:!!b.stealth,conditions:(b.conditions||[]).map(ascStatusRules33627.name).sort(),concealed:ascStatusRules33627.isConcealed(b)};
}
async function read(page,h){return page.evaluate(snapshot,h)}
async function move(page,h,x){await page.evaluate(({h,x})=>{if(h==='Lyra')return moveLyra(x,0);if(h==='Aldric')return move(x,0);return runtimeHeroMove(x,0)},{h,x})}
async function finish(page,h){await page.evaluate(()=>ascRoomTurn33618.claim());await page.waitForFunction(h=>ascRoomTurn33618.state()?.turnHero===h,h);await page.evaluate(()=>ascRoomTurn33618.end())}

for(const multi of [false,true])for(const actor of ['Lyra','Mira'])test(`${multi?'Two clients':'Solo'}: ${actor==='Lyra'?'Stealthed Lyra':'a Hidden non-Lyra Hero'} pays for engaged movement and retains concealment`,async({browser})=>{
 const room=await setup(browser,{actor,secondEnemy:true},multi);
 try{
  const page=room.pages[0],before=await read(page,actor);
  await move(page,actor,1);
  for(const p of room.pages)await expect.poll(()=>read(p,actor)).toEqual({...before,x:1,actions:2});
  await move(page,actor,2);
  for(const p of room.pages)await expect.poll(()=>read(p,actor)).toEqual({...before,x:2,actions:1});
  if(multi){
   const peer=room.pages[1];await peer.evaluate(()=>{stealthPackets=[];mpSocket.close()});await peer.waitForFunction(()=>!mpConnected());await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&stealthPackets.some(m=>m.type==='ROOM_STATE'));
   await expect.poll(()=>read(peer,actor)).toEqual({...before,x:2,actions:1});
  }else{await page.evaluate(()=>{applySerializedGameState(serializableGameState());render()});expect(await read(page,actor)).toEqual({...before,x:2,actions:1})}
 }finally{await room.close()}
});

test('Solo: concealment does not grant free movement or bypass Rooted; visible engaged Heroes remain blocked',async({browser})=>{
 for(const options of [{conceal:'none'},{rooted:true},{noActions:true}]){
  const room=await setup(browser,options);
  try{const page=room.pages[0],before=await read(page,'Lyra');await move(page,'Lyra',1);expect(await read(page,'Lyra')).toEqual(before)}finally{await room.close()}
 }
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: all concealed Heroes cannot be targeted even at the enemy Location or during its actual activation`,async({browser})=>{
 const room=await setup(browser,{allHidden:true},multi);
 try{
  const page=room.pages[0],before=await page.evaluate(()=>({lyra:g.lyra.hp,aldric:g.hp}));
  for(const p of room.pages)expect(await p.evaluate(()=>({same:heroCandidates(0,0).map(h=>h.id),adjacent:heroCandidates(1,0).map(h=>h.id),target:chooseEnemyTarget(g.tiles['0,0'].enemies[0],0,0)?.id||null}))).toEqual({same:[],adjacent:[],target:null});
  if(multi){await finish(page,'Lyra');await finish(room.pages[1],'Aldric')}else await page.evaluate(()=>endTurn());
  for(const p of room.pages)await expect.poll(()=>p.evaluate(()=>({round:g.round,lyra:g.lyra.hp,aldric:g.hp})),{timeout:15000}).toEqual({round:4,...before});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: a Basic Attack consumes all concealment even when it deals zero damage`,async({browser})=>{
 const room=await setup(browser,{conceal:'both',zeroDamage:true},multi);
 try{
  const page=room.pages[0];await page.locator('#attack').click();
  for(const p of room.pages)await expect.poll(()=>p.evaluate(()=>({stealth:!!g.lyra.stealth,concealed:ascStatusRules33627.isConcealed(g.lyra),conditions:g.lyra.conditions.map(ascStatusRules33627.name),actions:heroActionCount('Lyra'),enemy:g.tiles['0,0'].enemies[0].hp}))).toEqual({stealth:false,concealed:false,conditions:[],actions:2,enemy:40});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Backstab keeps its Stealth bonus before revealing Lyra`,async({browser})=>{
 const room=await setup(browser,{conceal:'both',cards:['H002-002']},multi);
 try{
  const page=room.pages[0],before=await page.evaluate(()=>({base:lyraAttackValue(),hp:g.tiles['0,0'].enemies[0].hp}));
  await page.evaluate(()=>playLyraCard(g.lyraHand.find(c=>c.id==='H002-002')));
  for(const p of room.pages)await expect.poll(()=>p.evaluate(()=>({concealed:ascStatusRules33627.isConcealed(g.lyra),hp:g.tiles['0,0'].enemies[0].hp,discarded:g.lyraDiscard.filter(c=>c.id==='H002-002').length,actions:heroActionCount('Lyra')}))).toEqual({concealed:false,hp:before.hp-before.base-2,discarded:1,actions:2});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: a non-attack utility card preserves Hidden and Stealth`,async({browser})=>{
 const room=await setup(browser,{conceal:'both',cards:['H002-013']},multi);
 try{
  const page=room.pages[0],before=await read(page,'Lyra');await page.evaluate(()=>playLyraCard(g.lyraHand.find(c=>c.id==='H002-013')));
  for(const p of room.pages)await expect.poll(()=>read(p,'Lyra')).toEqual({...before,actions:2});
  expect(await page.evaluate(()=>hasCond(g.tiles['0,0'].enemies[0],'Exposed'))).toBe(true);
 }finally{await room.close()}
});

function openingState(){
 const S=ascStatusRules33627;
 return {actions:heroActionCount('Lyra'),conditions:g.lyra.conditions.map(S.name).sort(),stealth:g.lyra.stealth,
  hand:g.lyraHand.map(card=>card.uid),deck:g.lyraDeck.slice(0,2).map(card=>card.uid),
  discarded:g.lyraDiscard.filter(card=>card.id==='H002-013').map(card=>card.uid),
  targets:['0,0','1,0'].flatMap(key=>g.tiles[key].enemies.map(enemy=>
   ({name:enemy.name,hp:enemy.hp,exposed:S.has(enemy,'Exposed'),source:enemy.statusDurations33628?.Exposed?.source||null}))),
 };
}
for(const multi of [false,true])for(const conceal of ['hidden','both'])
test(`Native Create Opening ${multi?'room':'solo'} pays one card, selects one Enemy and uses ${conceal==='both'?'Stealth':'Hidden only'}`,async({browser},info)=>{
 const room=await setup(browser,{conceal,cards:['H002-013'],openingTargets:true,secondEnemy:true},multi);
 try{
  const [page,peer]=room.pages;
  await page.waitForFunction(()=>window.ascHealingSummons33627);
  const requests=[];let cancel=true;
  page.removeAllListeners('dialog');page.on('dialog',dialog=>{
   const message=dialog.message();requests.push(message);
   return message.startsWith('Create Opening:')&&!cancel?dialog.accept('2'):dialog.dismiss();
  });
  const state=(p=page)=>p.evaluate(openingState),button=page.locator('#lyraHand').getByRole('button',{name:/^Create Opening/});
  const before=await state();await button.click();
  expect(requests.at(-1)).toContain('Opening target');expect(requests.at(-1)).not.toContain('Second sentinel');
  expect(await state()).toEqual(before);
  cancel=false;await button.click();
  const drawn=conceal==='both',expected={...before,actions:2,hand:drawn?[before.deck[0]]:[],discarded:before.hand,
   deck:drawn?before.deck.slice(1):before.deck,
   targets:before.targets.map(row=>row.name==='Opening target'?{...row,exposed:true,source:'H002-013'}:row)};
  const check=p=>expect.poll(async()=>{
   const observed=await state(p);
   return {...observed,deck:observed.deck.slice(0,1)};
  }).toEqual({...expected,deck:expected.deck.slice(0,1)});
  for(const p of room.pages)await check(p);
  await expect(button).toHaveCount(0);
  if(peer){
   await peer.evaluate(()=>{stealthPackets=[];mpSocket.close()});await peer.waitForFunction(()=>!mpConnected());
   await peer.evaluate(()=>mpConnect());await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&stealthPackets.some(m=>m.type==='ROOM_STATE'));
   await check(peer);
  }else{
   await page.evaluate(()=>applyLoadedSave(buildSaveFile('Create Opening save')));
   await check(page);
  }
  await info.attach('create-opening-receipt',{body:JSON.stringify({before,after:await state(),requests}),contentType:'application/json'});
 }finally{await room.close()}
});

test('Solo: Uncanny Reflexes reaction Attack removes Hidden and Stealth',async({browser})=>{
 const room=await setup(browser,{conceal:'none',cards:['H002-010']});
 try{
  const page=room.pages[0];page.removeAllListeners('dialog');page.on('dialog',dialog=>dialog.dismiss());
  await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
  const before=await page.evaluate(()=>({enemyHp:g.tiles['0,0'].enemies[0].hp,heroHp:g.lyra.hp,
   cardUid:g.lyraHand.find(card=>card.id==='H002-010').uid,actions:heroActionCount('Lyra')}));
  const resolving=page.evaluate(async()=>{
   g.phase='Enemy Phase';g.hero.x=1;
   const enemy=g.tiles['0,0'].enemies[0],hp=g.lyra.hp;
   const afterAttack=window.lyraUncannyAfter1061,random=Math.random;
   let beforeCounter=null;
   window.lyraUncannyAfter1061=function(attacker,reaction){
    if(reaction?.counter){
     // Lyra must be visible at declaration. Give her concealment after the Enemy Attack to test the deferred counter's reveal.
     g.lyra.stealth=true;g.lyra.conditions.push('Hidden','Stealth',{name:'Stealthed'});
     beforeCounter={tookDamage:hp-g.lyra.hp,concealed:ascStatusRules33627.isConcealed(g.lyra)};
    }
    return afterAttack.apply(this,arguments);
   };
   Math.random=()=>0;
   try{await ascEnemyRuntime1074.resolveAttack(enemy,{id:'Lyra',name:'Lyra',x:0,y:0},{attackBonus:-10})}
   finally{window.lyraUncannyAfter1061=afterAttack;Math.random=random}
   return beforeCounter;
  });
  const declare=async()=>{
   const dialog=page.getByRole('dialog',{name:'Uncanny Reflexes',exact:true});
   await expect(dialog).toBeVisible();
   expect(await page.evaluate(uid=>({hp:g.lyra.hp,held:g.lyraHand.some(card=>card.uid===uid),
    discard:g.lyraDiscard.filter(card=>card.uid===uid).length,actions:heroActionCount('Lyra')}),before.cardUid))
    .toEqual({hp:before.heroHp,held:true,discard:0,actions:before.actions});
   await dialog.getByRole('button',{name:'After this Attack, make a basic Attack against the attacker if legal',exact:true}).click();
  };
  const [observed]=await Promise.all([resolving,declare()]);
  expect(observed).toEqual({tookDamage:1,concealed:true});
  expect(await page.evaluate(uid=>({concealed:ascStatusRules33627.isConcealed(g.lyra),
   discard:g.lyraDiscard.filter(card=>card.uid===uid).length,actions:heroActionCount('Lyra')}),before.cardUid))
   .toEqual({concealed:false,discard:1,actions:before.actions-1});
  expect(await page.evaluate(()=>g.tiles['0,0'].enemies[0].hp)).toBeLessThan(before.enemyHp);
 }finally{await room.close()}
});

for(const multi of [false,true])for(const card of ['H002-016','H002-020'])test(`${multi?'Two clients':'Solo'}: ${card==='H002-016'?'Hit and Run':'Death from the Shadows'} may explicitly grant new Stealth after its killing Attack`,async({browser})=>{
 const room=await setup(browser,{conceal:'both',cards:[card],lethal:true},multi);
 try{
  await room.pages[0].evaluate(id=>playLyraCard(g.lyraHand.find(c=>c.id===id)),card);
  for(const p of room.pages)await expect.poll(()=>p.evaluate(id=>({stealth:!!g.lyra.stealth,hidden:heroHasCondition('Lyra','Hidden'),enemies:g.tiles['0,0'].enemies.length,discard:g.lyraDiscard.filter(c=>c.id===id).length}),card)).toEqual({stealth:true,hidden:false,enemies:0,discard:1});
 }finally{await room.close()}
});

test('Solo: a Bone Servant remains an enemy target when its allied Heroes are concealed',async({browser})=>{
 const room=await setup(browser,{bone:true,allHidden:true});
 try{
  const page=room.pages[0],before=await page.evaluate(()=>({lyra:g.lyra.hp,mordren:runtimeHeroState('Mordren').hp}));
  expect(await page.evaluate(()=>ascBattlefieldSupport1071.pieces(g)[0].hp)).toBe(2);
  await page.evaluate(()=>endTurn());
  await expect.poll(()=>page.evaluate(()=>({round:g.round,lyra:g.lyra.hp,mordren:runtimeHeroState('Mordren').hp,bones:ascBattlefieldSupport1071.pieces(g).length}))).toEqual({round:4,...before,bones:0});
 }finally{await room.close()}
});
