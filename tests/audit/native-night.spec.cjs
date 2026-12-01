const {test,expect}=require('@playwright/test');
for(const priorSpend of [0,2])test(`actual game clients: Night’s Whisper starts exactly one full extra turn after a lethal Basic Attack (${3-priorSpend} Actions remaining)`,async({browser},info)=>{
 test.setTimeout(45000);const contexts=[await browser.newContext(),await browser.newContext()],pages=await Promise.all(contexts.map(c=>c.newPage())),code=`NATIVE-NIGHT${priorSpend}-${Date.now()}`,errors=[],frames=[],volleys=[];
 try{
 for(const p of pages){p.on('websocket',ws=>{for(const [event,dir]of [['framesent','sent'],['framereceived','received']])ws.on(event,f=>{try{const m=JSON.parse(String(f.payload));if(/MECHANICS|COMBAT|TURN_COMMAND/.test(m.type))frames.push({client:pages.indexOf(p),dir,...m})}catch(_){}})});p.on('dialog',d=>d.dismiss());p.on('pageerror',e=>errors.push(e.message));await p.goto('/');await p.waitForFunction(()=>window.ascMechanics33621)}
 await pages[0].evaluate(code=>{const originalInit=init;init=function(){const out=originalInit.apply(this,arguments);g.equipped.Aldric={Weapon:'EQ044',Armor:null,Shield:null,Offhand:null,Accessory:[]};const en=encounterEnemy320('E001');en.hp=1;en.max=1;en.armor=0;g.tiles['0,0'].enemies=[en];return out};init('Q003',['Aldric']);lobbySetMultiplayerControls('remote',code,'Aldric');mpFreshNewGame32529=true;mpConnect()},code);
 await pages[0].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===mpRole));
 await pages[1].evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Lyra');mpConnect()},code);await pages[1].waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero===mpRole));
 for(const p of pages)await p.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));await expect.poll(()=>pages[0].evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(2);
 await pages[0].evaluate(()=>partyStart32716());await pages[0].waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');await pages[0].evaluate(()=>ascRoomTurn33618.claim());await pages[0].waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
 for(const p of pages)await expect(p.locator('#reactionOverlay')).toBeHidden();
 if(priorSpend){
  await pages[0].evaluate(spend=>mpSend('TURN_COMMAND',{id:'fixture-paid-actions-'+Date.now(),op:'ADJUST_ACTIONS',hero:'Aldric',round:g.round,delta:-spend,activationStartSeq1089:ascRoomTurn33618.state().startSeqByHero.Aldric}),priorSpend);
  for(const p of pages)await expect.poll(()=>p.evaluate(()=>heroActionCount('Aldric'))).toBe(3-priorSpend);
 }
 const before=await pages[0].evaluate(()=>g.heroHand.length),oldActivation=await pages[0].evaluate(()=>ascRoomTurn33618.state().startSeqByHero.Aldric);
 const at=frames.length;
 await expect(pages[0].locator('#attack')).toBeEnabled();await pages[0].locator('#attack').click();
 for(const p of pages){await expect.poll(()=>p.evaluate(()=>g.tiles['0,0'].enemies.length)).toBe(0);await expect.poll(()=>p.evaluate(()=>ascRoomTurn33618.state()?.startSeqByHero.Aldric)).toBe(2)}
 for(const p of pages){await expect.poll(()=>p.evaluate(()=>heroActionCount('Aldric'))).toBe(3);await expect.poll(()=>p.evaluate(()=>g.heroHand.length)).toBe(before+2)}
 const sent=frames.slice(at).filter(f=>f.client===0&&f.dir==='sent');
 expect(sent.some(f=>f.type==='COMBAT_COMMAND'&&f.data.weaponAttack33621)).toBe(true);
 // The compatibility payment must never target the newly created activation.
 for(const f of sent.filter(f=>f.type==='TURN_COMMAND'&&f.data.op==='ADJUST_ACTIONS'&&f.data.delta<0))expect(f.data.activationStartSeq1089).toBe(oldActivation);
 const id='late-previous-activation-'+Date.now();
 await pages[0].evaluate(({id,oldActivation})=>mpSend('TURN_COMMAND',{id,op:'ADJUST_ACTIONS',hero:'Aldric',round:g.round,delta:-1,activationStartSeq1089:oldActivation}),{id,oldActivation});
 await expect.poll(()=>frames.some(f=>f.type==='TURN_COMMAND_REJECTED'&&f.data?.id===id&&/earlier Hero activation/.test(f.data.reason))).toBe(true);
 for(const p of pages)expect(await p.evaluate(()=>heroActionCount('Aldric'))).toBe(3);expect(errors).toEqual([]);
 }finally{await info.attach('room-combat-trace',{body:JSON.stringify({errors,volleys,frames,states:await Promise.all(pages.map(p=>p.evaluate(()=>({hp:g?.tiles['0,0']?.enemies[0]?.hp,log:g?.adventureLog?.slice(-30),turn:ascRoomTurn33618.state(),debug:ascDebug3271.events.slice(-50)})).catch(e=>String(e))))},null,2),contentType:'application/json'});await Promise.race([Promise.allSettled(contexts.map(c=>c.close())),new Promise(r=>setTimeout(r,1000))])}
});
