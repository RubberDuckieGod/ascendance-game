const {expect,test}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
let host;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-native-defensive-slash-'));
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

function fixture({online=false,adjacent=false,multiple=false,hidden=false,cardId='H001-003',protectedHit=true}={}){
 init('Q003',online?['Aldric','Lyra']:['Aldric']);
 g.adventureStarted32723=true;
 g.phase='Hero Phase';g.round=2;g.activeHero='Aldric';g.actions=online?1:3;g.armorBuff=2;
 g.equipped.Aldric={Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Offhand:null,Accessory:[]};
 const card=ALDRIC_CARDS.find(row=>row.id===cardId);
 g.heroHand=[{...card,uid:'own-defensive-slash'}];g.heroDeck=[];g.heroDiscard=[];
 if(online){g.lyraHand=[];g.lyraDeck=[];g.lyraDiscard=[];g.lyra.actions=3}
 const tile=g.tiles['0,0'];Object.assign(tile,{enemies:[],enc:false,edges:{N:1,E:1,S:1,W:1}});
 const enemy=encounterEnemy320('E001');
 Object.assign(enemy,{hp:6,max:6,armor:aldricBaseAttackValue()-1,conditions:hidden?['Hidden']:protectedHit?['Protected']:[]});
 if(adjacent)g.tiles['1,0']={...tile,id:'L001',name:'Forest Path',enemies:[enemy]};
 else tile.enemies.push(enemy);
 if(multiple)tile.enemies.push(encounterEnemy320('E001'));
 if(online){
  g.roomAuthority3300={version:'3.36.21',round:2,phase:'Hero Phase',turnHero:'Aldric',seq:4,activationSeq:1,
   started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},passed:{Aldric:false,Lyra:false},actions:{Aldric:1,Lyra:3}};
  lobbyClose();const state=serializableGameState();state.adventureStarted32723=true;return state;
 }
 lobbySetMultiplayerControls('local','DEFENSIVE-SLASH-SOLO','Aldric');lobbyClose();render();
}
function view(){
 const enemy=g.tiles['0,0'].enemies[0]||g.tiles['1,0']?.enemies[0];
 return {hp:enemy?.hp,protected:ascStatusRules33627.has(enemy,'Protected'),
  stunned:ascStatusRules33627.has(enemy,'Stunned'),stunDuration:enemy?.statusDurations33628?.Stunned?.duration??null,
  oldArmor:g.armorBuff,slash:ascStatusRules33627.defensiveSlashArmor1061(g,'Aldric'),armor:aldricArmor(),
  actions:g.actions,round:g.round,turn:window.ascRoomTurn33618?.state()?.turnHero??null,
  hand:g.heroHand.filter(card=>card.uid==='own-defensive-slash').length,
  discard:g.heroDiscard.filter(card=>card.uid==='own-defensive-slash').length};
}
const clickSlash=page=>page.locator('#hand').getByRole('button',{name:/^Defensive Slash/}).click();
const look=page=>page.evaluate(view);
const check=(page,expected)=>expect.poll(()=>look(page),{timeout:15000}).toMatchObject(expected);
async function claim(page,hero,round){
 await page.waitForFunction(({hero,round})=>{
  const turn=ascRoomTurn33618.state();
  return turn?.round===round&&turn.phase==='Hero Phase'&&!turn.resolving&&(!turn.turnHero||turn.turnHero===hero)&&!turn.passed?.[hero];
 },{hero,round});
 expect(await page.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
 await check(page,{turn:hero,round});
}
async function closeTurn(page){
 expect(await page.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
}

test('H001-003 grants additive Armor after a Protected zero-damage hit, survives a local save, and expires on Aldric’s real next turn',async({page})=>{
 test.setTimeout(60000);
 await open(page);await page.evaluate(fixture,{});
 const before=await look(page);
 await clickSlash(page);
 await check(page,{hp:6,protected:false,oldArmor:2,slash:1,armor:before.armor+1,actions:2,hand:0,discard:1});
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Defensive Slash')));
 await check(page,{hp:6,oldArmor:2,slash:1,armor:before.armor+1,actions:2,discard:1});
 await page.locator('#pass32521').click({timeout:8500});
 const decline=page.locator('#declineReaction');
 if(await decline.isVisible())await decline.click();
 await check(page,{round:3,slash:0});
});

for(const {label,values} of [
 {label:'canceling the local target choice',values:{multiple:true}},
 {label:'an Enemy in another Location',values:{adjacent:true}},
 {label:'a Hidden Enemy',values:{hidden:true}},
]){
 test(`H001-003 preserves the exact card, Action and Armor after ${label}`,async({page})=>{
  await open(page);await page.evaluate(fixture,values);
  const before=await look(page);
  await clickSlash(page);
  expect(await look(page)).toEqual(before);
  expect(before).toMatchObject({hand:1,actions:3,slash:0,oldArmor:2});
 });
}

test('H001-003 commits the exact last Action in two clients and expires only on Aldric’s next room turn',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  const frames=[];
  actor.on('websocket',socket=>socket.on('framereceived',({payload})=>{
   const packet=JSON.parse(payload.toString());
   if(packet.type.startsWith('COMBAT_COMMAND_'))frames.push(packet);
  }));
  await Promise.all([open(actor),open(peer)]);
  const room='DEFENSIVESLASH'+randomUUID().toUpperCase(),state=await actor.evaluate(fixture,{online:true});
  const file=path.join(host.dir,room+'.json');fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(actor,room,'Aldric');await connect(peer,room,'Lyra');
  await check(actor,{turn:'Aldric',actions:1,slash:0,oldArmor:2});
  const before=(await look(actor)).armor;
  await clickSlash(actor);
  const settled={hp:6,protected:false,slash:1,armor:before+1,actions:0,hand:0,discard:1};
  await check(actor,settled);await check(peer,settled);
  expect(frames.some(packet=>packet.type==='COMBAT_COMMAND_ACK'&&packet.data.applied?.some(row=>row.hpBefore===6&&row.hpAfter===6))).toBe(true);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.defensiveSlash1061?.attacks).toEqual([expect.objectContaining({cardUid:'own-defensive-slash'})]);
  await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');
  await check(peer,settled);
  await claim(peer,'Lyra',2);
  await check(actor,{slash:1,turn:'Lyra',round:2});
  await closeTurn(peer);
  await check(actor,{slash:1,round:3});
  await claim(peer,'Lyra',3);
  await check(actor,{slash:1,turn:'Lyra',round:3});
  await closeTurn(peer);
  await claim(actor,'Aldric',3);
  await check(actor,{slash:0,turn:'Aldric',round:3});
  await check(peer,{slash:0,turn:'Aldric',round:3});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});

const clickPommel=page=>page.locator('#hand').getByRole('button',{name:/^Pommel Strike/}).click();
const pommelDuration='Until the end of its next activation.';

test('H001-004 native Pommel Strike applies and expires Stunned after one damaging local Attack',async({page})=>{
 await open(page);await page.evaluate(fixture,{cardId:'H001-004',protectedHit:false});
 await clickPommel(page);
 await check(page,{hp:5,stunned:true,stunDuration:pommelDuration,actions:2,hand:0,discard:1,oldArmor:2,slash:0});
 await page.evaluate(()=>applyLoadedSave(buildSaveFile('Pommel Strike')));
 await check(page,{hp:5,stunned:true,stunDuration:pommelDuration});
 await page.locator('#pass32521').click({timeout:8500});
 await check(page,{hp:5,stunned:false,round:3,stunDuration:null});
});

test('H001-004 native Pommel Strike consumes its one Action and exact card without Stunned when Protected prevents all damage',async({page})=>{
 await open(page);await page.evaluate(fixture,{cardId:'H001-004'});
 await clickPommel(page);
 await check(page,{hp:6,protected:false,stunned:false,stunDuration:null,actions:2,hand:0,discard:1,oldArmor:2,slash:0});
});

test('H001-004 native two-client last-Action Pommel Strike and its expiry agree after peer rejoin',async({browser})=>{
 test.setTimeout(90000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [actor,peer]=await Promise.all(contexts.map(context=>context.newPage()));
 try{
  await Promise.all([open(actor),open(peer)]);
  const room='POMMELSTRIKE'+randomUUID().toUpperCase();
  const state=await actor.evaluate(fixture,{online:true,cardId:'H001-004',protectedHit:false});
  const file=path.join(host.dir,room+'.json');fs.writeFileSync(file,JSON.stringify({room,state}));
  await connect(actor,room,'Aldric');await connect(peer,room,'Lyra');
  await check(actor,{turn:'Aldric',actions:1,stunned:false});
  await clickPommel(actor);
  const committed={hp:5,stunned:true,stunDuration:pommelDuration,actions:0,hand:0,discard:1,slash:0};
  await check(actor,committed);await check(peer,committed);
  const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  expect(disk.tiles['0,0'].enemies[0].statusDurations33628.Stunned.duration).toBe(pommelDuration);
  await peer.reload({waitUntil:'domcontentloaded'});await connect(peer,room,'Lyra');
  await check(peer,committed);
  await claim(peer,'Lyra',2);
  await closeTurn(peer);
  for(const page of [actor,peer])await check(page,{hp:5,stunned:false,round:3,stunDuration:null});
 }finally{await Promise.allSettled(contexts.map(context=>context.close()))}
});
