'use strict';
const { test, expect } = require('@playwright/test');
const {randomUUID} = require('node:crypto');

function prepare(mode) {
  const rowan=runtimeHeroState('Rowan'), cards=[...rowan.hand,...rowan.deck,...rowan.discard];
  const hunt=cards.find(card=>card.id==='H005-019'), shot=cards.find(card=>card.id===(mode==='ricochet'?'H005-006':'H005-001'));
  if(!hunt?.uid||!shot?.uid)throw Error('Missing Master’s Hunt or Hunter’s Shot from the actual Hero Deck.');
  const others=cards.filter(card=>card.category!=='Attack'&&card!==hunt).slice(0,3);
  const hand=[hunt,shot,...others];
  Object.assign(rowan,{x:0,y:0,actions:3,conditions:[],hand,deck:cards.filter(card=>!hand.includes(card)),discard:[]});
  const start=g.tiles['0,0'];
  g.tiles={};
  for(let x=0;x<=4;x++)g.tiles[`${x},0`]={...structuredClone(start),id:x?'L001':'L000',name:`Hunt Location ${x}`,
    revealed:true,revealResolved:true,visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'None.',ongoing:'None.',enemies:[],
    edges:{E:x<4,W:x>0}};
  const enemy=(name,hp,marked,armor=0)=>Object.assign(encounterEnemy320('E001'),{
    name,hp,max:hp,armor,conditions:marked?['Marked']:[],markedUntilRound:marked?g.round:0,
  });
  g.tiles['3,0'].enemies.push(enemy('Hunt quarry',mode==='survives'?40:1,mode!=='out-of-range',99));
  g.tiles['1,0'].enemies.push(enemy('Follow-up target',40,mode!=='out-of-range'));
  if(['ricochet','cancel-target'].includes(mode))g.tiles['2,0'].enemies.push(enemy('Second target',40,false));
  g.tiles['4,0'].enemies.push(enemy('Beyond range',30,true));
  g.activeHero='Rowan';render();
}

function state() {
  const r=runtimeHeroState('Rowan');
  return {actions:r.actions,hand:r.hand.map(card=>card.uid),deck:r.deck.map(card=>card.uid),discard:r.discard.map(card=>card.uid),
    quarry:g.tiles['3,0'].enemies[0]?.hp??0,follow:g.tiles['1,0'].enemies[0]?.hp??0,second:g.tiles['2,0'].enemies[0]?.hp??0,beyond:g.tiles['4,0'].enemies[0]?.hp??0};
}

async function join(page,code,hero){
  await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
  await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&ascendancePartyLobby32759().players.some(player=>player.hero===mpRole));
}

for(const [online,mode] of [[false,'lethal'],[false,'decline'],[false,'survives'],[false,'out-of-range'],[false,'cancel-target'],[false,'ricochet'],[true,'ricochet'],[true,'lethal'],[true,'decline'],[true,'survives']]){
  test(`H005-019 Master’s Hunt ${mode} resolves its printed paid/waived Attacks in ${online?'two clients':'solo'}`,async({browser},info)=>{
    test.setTimeout(75000);
    const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
    const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
    const pages=[owner,peer].filter(Boolean),frames=[],prompts=[],errors=[];
    try{
      owner.on('dialog',dialog=>{
        prompts.push(dialog.message());
        if(dialog.type()!=='prompt')return dialog.dismiss();
        if(/immediately play one Attack/.test(dialog.message()))return mode==='decline'?dialog.dismiss():dialog.accept('1');
        if(mode==='cancel-target'&&/^Hunter.s Shot/.test(dialog.message()))return dialog.dismiss();
        const quarry=dialog.message().split('\n').find(line=>line.includes('Hunt quarry'));
        return dialog.accept(quarry?.match(/^\s*(\d+)/)?.[1]||'1');
      });
      owner.on('websocket',socket=>{
        for(const [event,direction] of [['framesent','sent'],['framereceived','received']])socket.on(event,({payload})=>{
          const message=JSON.parse(String(payload));
          if(/^(TURN|COMBAT|RESOURCE)_/.test(message.type))frames.push({direction,...message});
        });
      });
      for(const page of pages){
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto('/',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.ascMastersHunt1061&&window.ascEnemyRuntime1074?.ready());
      }
      if(peer){
        const code=`HUNT${randomUUID()}`;
        await owner.evaluate(({code,source,mode})=>{
          const original=init;
          init=function(){const result=original.apply(this,arguments);(0,eval)(`(${source})`)(mode);return result;};
          init('Q003',['Rowan','Aldric']);lobbySetMultiplayerControls('remote',code,'Rowan');mpFreshNewGame32529=true;mpConnect();
        },{code,source:prepare.toString(),mode});
        await owner.waitForFunction(()=>mpJoinReady&&mpConnected());
        await join(peer,code,'Aldric');
        for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
        await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
        await owner.evaluate(()=>partyStart32716());
        for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
        await owner.evaluate(()=>ascRoomTurn33618.claim());
        await owner.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Rowan');
      }else{
        await owner.evaluate(({source,mode})=>{
          init('Q003',['Rowan','Aldric']);lobbySetMultiplayerControls('local','HUNT','Rowan');lobbyClose();
          (0,eval)(`(${source})`)(mode);
        },{source:prepare.toString(),mode});
      }
      const before=await owner.evaluate(state), [hunt,shot,...others]=before.hand;
      const ordinaryAttack=await owner.evaluate(()=>heroAttackValueFor('Rowan'));
      const original=owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Master.s Hunt/});
      await original.click();
      const expected=mode==='lethal'?{actions:1,quarry:0,discard:[hunt,shot],hand:[...others,before.deck[0]],deck:before.deck.slice(1),beyond:30}:
        mode==='ricochet'?{actions:1,quarry:0,discard:[hunt,shot],hand:others,deck:before.deck,beyond:30}:
        ['decline','cancel-target'].includes(mode)?{actions:1,quarry:0,discard:[hunt],hand:[shot,...others],follow:40,beyond:30}:
        mode==='survives'?{actions:1,quarry:40-ordinaryAttack-3-1,discard:[hunt],hand:[shot,...others],follow:40,beyond:30}:before;
      for(const page of pages)await expect.poll(()=>page.evaluate(state),{timeout:8000}).toMatchObject(expected);
      expect(prompts.filter(prompt=>/immediately play one Attack/.test(prompt))).toHaveLength(['lethal','decline','ricochet','cancel-target'].includes(mode)?1:0);
      if(['lethal','ricochet'].includes(mode))expect((await owner.evaluate(state)).follow).toBeLessThan(40);
      if(mode==='ricochet')expect((await owner.evaluate(state)).second).toBeLessThan(40);
      if(mode==='survives')expect((await owner.evaluate(state)).quarry).toBeLessThan(40);
      if(peer){
        const sent=frames.find(frame=>frame.type==='COMBAT_COMMAND'&&frame.data.weaponAttack33621?.mastersHunt1061);
        expect(sent?.data.weaponAttack33621.mastersHunt1061).toMatchObject({originalUid:hunt,followUid:['lethal','ricochet'].includes(mode)?shot:null});
        const ack=()=>frames.find(frame=>frame.type==='COMBAT_COMMAND_ACK'&&frame.data.id===sent.data.id&&frame.data.mastersHunt1061);
        await expect.poll(ack).toBeTruthy();
        expect(ack().data.mastersHunt1061).toMatchObject({originalUid:hunt,paid:2,followUid:['lethal','ricochet'].includes(mode)?shot:null});
        await owner.evaluate(command=>mpSend('COMBAT_COMMAND',command),sent.data);
        await expect.poll(()=>frames.some(frame=>frame.type==='COMBAT_COMMAND_ACK'&&frame.data.id===sent.data.id&&frame.data.duplicate)).toBe(true);
        for(const page of pages)await expect.poll(()=>page.evaluate(state)).toMatchObject(expected);
      }
      expect(errors).toEqual([]);
    }finally{
      await info.attach('masters-hunt-evidence',{body:JSON.stringify({prompts,frames,errors,state:await Promise.all(pages.map(page=>page.evaluate(state).catch(error=>String(error))))}),contentType:'application/json'});
      await Promise.all(contexts.map(context=>context.close()));
    }
  });
}
