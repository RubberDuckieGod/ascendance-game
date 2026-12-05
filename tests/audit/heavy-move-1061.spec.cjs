'use strict';
const {test,expect}=require('@playwright/test');
async function open(page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascStatusRules33627?.moveActionsUsed);
}
async function fixture(page,{room=null,armor='EQ091',difficult=false}={}){
 await page.evaluate(({room,armor,difficult})=>{
  const original=init;
  const setup=()=>{
   const tile=(id,name,edges,traits=[])=>({...structuredClone(g.tiles['0,0']),id,name,edges,traits,terrain:'Forest',revealed:true,visited:true,enc:false,firstVisitUsed:true,firstVisitTriggered:true,enemies:[]});
   g.tiles={'0,0':tile('L000','Start',{E:true},difficult?['Difficult Terrain']:[]),
    '1,0':tile('L001','Crossroads',{W:true,E:true}),'2,0':tile('L003','End',{W:true,E:true}),'3,0':tile('L004','Far End',{W:true})};
   g.equipped.Aldric={Weapon:'EQ001',Armor:armor,Shield:null,Accessory:[]};g.pool=[];
  };
  if(room){
   init=function(){const result=original.apply(this,arguments);setup();return result};
   init('Q003',['Aldric']);lobbySetMultiplayerControls('remote',room,'Aldric');mpFreshNewGame32529=true;mpConnect();return;
  }
  init('Q003',['Aldric']);setup();lobbyClose();g.round=3;g.phase='Hero Phase';g.activeHero='Aldric';g.actions=4;render();
 },{room,armor,difficult});
}
const local=page=>page.evaluate(()=>({x:g.hero.x,actions:g.actions,count:ascStatusRules33627.moveActionsUsed(g,'Aldric'),prepared:!!g.difficultPrepared}));
async function move(page,x){await page.locator(`.tile[data-key="${x},0"] .tname`).click();}
async function joined(page){await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(member=>member.hero===mpRole));}
async function join(page,room,hero){await page.evaluate(({room,hero})=>{lobbySetMultiplayerControls('remote',room,hero);mpConnect()},{room,hero});await joined(page);}
async function claim(page){
 let last=0;
 await expect.poll(()=>{
  const claim=Date.now()-last>=1500;if(claim)last=Date.now();
  return page.evaluate(claim=>{const turn=window.ascRoomTurn33618.state();if(claim&&turn&&!turn.turnHero&&!turn.passed.Aldric)window.ascRoomTurn33618.claim();return turn?.turnHero;},claim);
 },{timeout:35000}).toBe('Aldric');
}
async function canonical(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const saved=mpHandleMessage,timeout=setTimeout(()=>{mpHandleMessage=saved;reject(Error('Missing room snapshot'));},8000);
  mpHandleMessage=function(packet){const handled=saved.apply(this,arguments);if(packet.type==='ROOM_STATE'&&packet.room===mpRoom){
   clearTimeout(timeout);mpHandleMessage=saved;const state=packet.data.game;
   resolve({x:state.hero.x,actions:state.actions,count:state.statusActivation33627?.moveActions1061,prepared:!!state.difficultPrepared});
  }return handled;};
  mpSend('REQUEST_STATE',{});
 }));
}

test('Both Heavy Armors permit two ordinary Move Actions and block a third without spending Actions',async({page})=>{
 await open(page);
 for(const armor of ['EQ091','EQ092']){
  await fixture(page,{armor});
  await move(page,1);await expect.poll(()=>local(page)).toEqual({x:1,actions:3,count:1,prepared:false});
  await move(page,2);await expect.poll(()=>local(page)).toEqual({x:2,actions:2,count:2,prepared:false});
  await move(page,3);await expect.poll(()=>local(page)).toEqual({x:2,actions:2,count:2,prepared:false});
  await expect(page.locator('#log')).toContainText('Heavy Armor allows at most two Move Actions each turn.');
 }
});

test('Two real room clients persist the two Difficult Terrain Heavy Armor Actions, and the room rejects a third',async({browser},info)=>{
 test.setTimeout(95000);
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage())),pages=[owner,peer],frames=[];
 const code=`HEAVYMOVE-${Date.now()}`;
 try{
  for(const [index,page] of pages.entries())page.on('websocket',socket=>{
   for(const event of ['framesent','framereceived'])socket.on(event,f=>{
    const m=JSON.parse(String(f.payload));
    if(/^(TURN|HERO)_/.test(m.type))frames.push({index,event,type:m.type,data:m.data});
   });
  });
  await Promise.all(pages.map(open));
  await fixture(owner,{room:code,armor:'EQ092',difficult:true});await joined(owner);await join(peer,code,'Lyra');
  for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
  await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(member=>member.ready).length)).toBe(2);
  await owner.evaluate(()=>partyStart32716());
  for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&!!ascRoomTurn33618.state());
  await claim(owner);
  await expect.poll(()=>canonical(owner)).toEqual({x:0,actions:3,count:0,prepared:false});
  await move(owner,1);
  await expect.poll(()=>canonical(peer),{timeout:12000}).toEqual({x:0,actions:2,count:1,prepared:true});
  await move(owner,1);
  const moved={x:1,actions:1,count:2,prepared:false};
  await expect.poll(()=>canonical(peer),{timeout:12000}).toEqual(moved);
  await open(owner);await join(owner,code,'Aldric');await claim(owner);
  await expect.poll(()=>local(owner),{timeout:12000}).toEqual(moved);
  await move(owner,2);
  await expect(owner.locator('#log')).toContainText('Heavy Armor allows at most two Move Actions each turn.');
  const requestId='ordinary-move-after-limit';
  await owner.evaluate(id=>mpSend('HERO_COMMAND',{id,hero:'Aldric',round:g.round,
   sourceHash1074:ascEnemyCatalog1074.source.sha256,changes:[{hero:'Aldric',to:{x:2,y:0}}],
   enemyMoves1074:[{hero:'Aldric',fromKey:'1,0',toKey:'2,0',forced:false,surcharge:0,entryHpDelta:0,ordinaryPaid1061:true}]}),requestId);
  await expect.poll(()=>frames.find(frame=>frame.type==='HERO_COMMAND_REJECTED'&&frame.data.id===requestId)?.data.reason).toMatch(/at most two/);
  await expect.poll(()=>canonical(peer)).toEqual(moved);
 }finally{
  await info.attach('room-movement-receipts',{body:JSON.stringify(frames),contentType:'application/json'});
  await Promise.allSettled(contexts.map(context=>context.close()));
 }
});
