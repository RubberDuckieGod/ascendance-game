const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');

let server;
test.beforeAll(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-cleansing-smoke-'));
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();
  listener.on('error',reject);
  listener.listen(0,'127.0.0.1',()=>{const chosen=listener.address().port;listener.close(()=>resolve(chosen))});
 });
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>log=(log+chunk).slice(-10000));
 const url=`http://127.0.0.1:${port}/`;
 server={directory,url,async close(){
  if(child.exitCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited}
  fs.rmSync(directory,{recursive:true,force:true});
 }};
 await expect.poll(async()=>{
  if(child.exitCode!==null)throw Error(log);
  try{return (await fetch(url+'health')).ok}catch{return false}
 },{timeout:15000}).toBe(true);
});
test.afterAll(async()=>server?.close());

async function open(page){
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascHealingSummons33627&&ascStatus33627?.ready()&&ascEnemyRuntime1074?.ready(),null,{timeout:20000});
}
function prepare(room){
 init('Q003',['Asha','Aldric','Rowan']);
 lobbyClose();
 g.activeHero='Asha';g.round=3;g.phase='Hero Phase';
 const S=ascStatusRules33627,asha=S.body(g,'Asha'),target=S.body(g,'Aldric'),neighbor=S.body(g,'Rowan');
 const tile=g.tiles['0,0'];
 Object.assign(tile,{enemies:[],visited:true,enc:false,firstVisitUsed:true,firstVisitTriggered:true,edges:{E:true},traits:[]});
 g.tiles['1,0']={...structuredClone(tile),id:'L001',name:'Cleansing Smoke adjacent Location',edges:{W:true}};
 const card=HERO_RUNTIME_CARDS.Asha.find(row=>row.id==='H016-012');
 Object.assign(asha,{x:0,y:0,hp:6,actions:room?1:3,conditions:['Weakened','Guarded'],discard:[],
  hand:['cleansing-smoke-1','cleansing-smoke-2'].map(uid=>({...card,uid}))});
 Object.assign(target,{hp:8,conditions:['SE001',{name:'SE003',source:'fixture-wound'},'Frozen','Inspired'],statusDurations33628:{}});
 S.recordApplication(target,'Bleeding',{round:3,token:'aldric-prior-activation'});
 S.recordApplication(target,'Frozen',{round:3,token:'aldric-prior-activation'});
 S.recordApplication(target,'Inspired',{round:3,token:'previous-inspiration'});
 Object.assign(neighbor,{x:1,y:0,hp:6,conditions:['Burning']});
 if(room)g.adventureStarted32723=true;
 render();
 if(!room)return;
 const saved=serializableGameState();
 saved.adventureStarted32723=true;
 saved.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:'Asha',
  started:{Asha:true,Aldric:false,Rowan:false},actions:{Asha:1,Aldric:0,Rowan:0},
  startSeqByHero:{Asha:1,Aldric:0,Rowan:0},activationSeq:1,seq:4};
 return saved;
}
const play=page=>page.locator('#runtimeHeroHand').getByRole('button',{name:'Cleansing Smoke · 1',exact:true}).first().click({timeout:10000});
function read(game=g){
 const S=ascStatusRules33627,asha=S.body(game,'Asha'),target=S.body(game,'Aldric'),neighbor=S.body(game,'Rowan');
 return {actions:asha.actions,hand:asha.hand.map(card=>card.uid),discard:asha.discard.map(card=>card.uid),
  actor:asha.conditions.map(S.name),target:target.conditions.map(S.name),adjacent:neighbor.conditions.map(S.name),
  durations:Object.keys(target.statusDurations33628||{}).sort(),health:[asha.hp,target.hp,neighbor.hp]};
}
function choose(page,answers,prompts){
 page.on('dialog',dialog=>{
  const message=dialog.message();
  prompts.push(message);
  if(dialog.type()!=='prompt')return dialog.dismiss();
  const choice=answers.shift();
  if(!choice)return dialog.dismiss();
  const option=message.split('\n').find(line=>line.includes(choice));
  return option?dialog.accept(option.match(/^\s*(\d+)/)[1]):dialog.dismiss();
 });
}
async function connect(page,code,hero){
 await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpFreshNewGame32529=false;mpConnect()},{code,hero});
 await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1',null,{timeout:16000});
}
function captureRoom(){
 window.cleanseRequests=[];window.cleanseReplies=[];
 const send=mpSend,receive=mpHandleMessage;
 mpSend=function(type,data){
  if(type==='MECHANICS_COMMAND'&&data?.cardId==='H016-012')cleanseRequests.push(structuredClone(data));
  return send.apply(this,arguments);
 };
 mpHandleMessage=function(packet){
  if(packet.type==='MECHANICS_COMMAND_ACK'||packet.type==='MECHANICS_COMMAND_REJECTED')cleanseReplies.push(packet);
  return receive.apply(this,arguments);
 };
}

test('H016-012 Cleansing Smoke removes one chosen harmful Status from a Hero here',async({page})=>{
 test.setTimeout(60000);
 const answers=[],prompts=[];
 await open(page);await page.evaluate(prepare,false);choose(page,answers,prompts);
 const initial=await page.evaluate(read);
 expect(initial).toEqual({actions:3,hand:['cleansing-smoke-1','cleansing-smoke-2'],discard:[],
  actor:['Weakened','Guarded'],target:['Poisoned','Bleeding','Frozen','Inspired'],adjacent:['Burning'],
  durations:['Bleeding','Frozen','Inspired'],health:[6,8,6]});
 answers.push(null);
 await play(page);
 expect(prompts).toHaveLength(1);
 expect(await page.evaluate(read)).toEqual(initial);
 answers.push('Sir Aldric',null);
 await play(page);
 expect(prompts).toHaveLength(3);
 expect(await page.evaluate(read)).toEqual(initial);
 answers.push('Sir Aldric','Bleeding');
 await play(page);
 const expected={...initial,actions:2,hand:['cleansing-smoke-2'],discard:['cleansing-smoke-1'],
  target:['Poisoned','Frozen','Inspired'],durations:['Frozen','Inspired']};
 await expect.poll(()=>page.evaluate(read)).toEqual(expected);
 expect(prompts[0]).toMatch(/Asha Spiritwalker[\s\S]*Sir Aldric/);
 expect(prompts[0]).not.toContain('Rowan');
 expect(prompts[2]).toMatch(/Poisoned[\s\S]*Bleeding/);
 expect(prompts[2]).not.toContain('Frozen');
 expect(prompts[2]).not.toContain('Inspired');
 await page.evaluate(()=>{
  const S=ascStatusRules33627;
  S.remove(S.body(g,'Asha'),'Weakened');
  S.body(g,'Aldric').conditions.push('Cursed');
  render();
 });
 const noLocalTarget=await page.evaluate(read);
 await play(page);
 expect(await page.evaluate(read)).toEqual(noLocalTarget);
 expect(prompts).toHaveLength(5);
 await page.evaluate(()=>{
  const target=ascStatusRules33627.body(g,'Aldric');
  target.hp=0;target.conditions=['Bleeding','Inspired'];target.statusDurations33628={};
  g.campaign.heroFates.Aldric={status:'Downed',quest:'Q003',day:1};
  render();
 });
 const downed=await page.evaluate(read);
 expect(downed.health).toEqual([6,0,6]);
 await play(page);
 await expect.poll(()=>page.evaluate(read)).toEqual({...downed,actions:1,hand:[],discard:['cleansing-smoke-1','cleansing-smoke-2'],
  target:['Inspired']});
 expect(prompts).toHaveLength(5);
});

test('H016-012 Cleansing Smoke charges one Action and one exact card in the shared room',async({browser})=>{
 test.setTimeout(90000);
 const actorContext=await browser.newContext(),peerContext=await browser.newContext();
 const actor=await actorContext.newPage(),peer=await peerContext.newPage();
 const code=`CLEANSINGSMOKE${Date.now()}`,filename=path.join(server.directory,code+'.json');
 const prompts=[],peerPrompts=[];
 try{
  await open(actor);await open(peer);
  const saved=await actor.evaluate(prepare,true);
  fs.writeFileSync(filename,JSON.stringify({room:code,state:saved}));
  await actor.evaluate(captureRoom);
  await connect(actor,code,'Asha');await connect(peer,code,'Aldric');
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Asha',null,{timeout:10000});
  choose(actor,['Sir Aldric','Bleeding'],prompts);choose(peer,[],peerPrompts);
  const initial=await actor.evaluate(read);
  expect(initial).toMatchObject({actions:1,hand:['cleansing-smoke-1','cleansing-smoke-2'],discard:[],
   target:['Poisoned','Bleeding','Frozen','Inspired'],durations:['Bleeding','Frozen','Inspired']});
  await play(actor);
  const expected={...initial,actions:0,hand:['cleansing-smoke-2'],discard:['cleansing-smoke-1'],
   target:['Poisoned','Frozen','Inspired'],durations:['Frozen','Inspired']};
  await Promise.all([actor,peer].map(page=>expect.poll(()=>page.evaluate(read),{timeout:15000}).toEqual(expected)));
  const request=await actor.evaluate(()=>cleanseRequests[0]);
  expect(request).toMatchObject({op:'PLAY_HEAL_SUMMON',hero:'Asha',cardId:'H016-012',cardUid:'cleansing-smoke-1',targetHero:'Aldric',condition:'Bleeding'});
  const ack=await actor.evaluate(id=>cleanseReplies.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&packet.data.id===id),request.id);
  expect(ack?.data?.result).toMatchObject({cardId:'H016-012',cost:1,targetHero:'Aldric',removed:'Bleeding'});
  await actor.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Asha===true,null,{timeout:10000});
  const disk=async()=>actor.evaluate(read,JSON.parse(fs.readFileSync(filename,'utf8')).state.game);
  expect(await disk()).toEqual(expected);
  expect(prompts).toHaveLength(2);
  expect(peerPrompts).toEqual([]);
  await actor.evaluate(request=>mpSend('MECHANICS_COMMAND',request),request);
  await actor.waitForFunction(id=>cleanseReplies.filter(packet=>packet.data.id===id).length===2,request.id,{timeout:12000});
  expect(await disk()).toEqual(expected);
  await peer.reload({waitUntil:'domcontentloaded'});
  await peer.waitForFunction(()=>window.ascHealingSummons33627&&ascStatus33627?.ready(),null,{timeout:20000});
  await connect(peer,code,'Aldric');
  await expect.poll(()=>peer.evaluate(read),{timeout:12000}).toEqual(expected);
  expect(await disk()).toEqual(expected);
 }finally{await Promise.allSettled([actorContext.close(),peerContext.close()])}
});
