'use strict';
const { test, expect } = require('@playwright/test');
const {randomUUID} = require('node:crypto');

function prepare(mode,withEmber) {
  const rowan=runtimeHeroState('Rowan'), cards=[...rowan.hand,...rowan.deck,...rowan.discard];
  const ballista=mode.startsWith('ballista-'),quickShot=mode==='quick-shot';
  const shotId=quickShot?'H005-002':mode==='ricochet'||ballista?'H005-006':'H005-001';
  const hunt=cards.find(card=>card.id==='H005-019'), shot=cards.find(card=>card.id===shotId);
  if(!hunt?.uid||!shot?.uid)throw Error('Missing Master’s Hunt or the selected follow-up from the actual Hero Deck.');
  const others=cards.filter(card=>card.category!=='Attack'&&card!==hunt).slice(0,3);
  const hand=[hunt,shot,...others];
  Object.assign(rowan,{x:0,y:0,actions:3,conditions:[],hand,deck:cards.filter(card=>!hand.includes(card)),discard:[]});
  const start=g.tiles['0,0'];
  g.tiles={};
  for(let x=0;x<=4;x++)g.tiles[`${x},0`]={...structuredClone(start),id:x?'L001':'L000',name:`Hunt Location ${x}`,
    revealed:true,revealResolved:true,visited:true,firstVisitUsed:true,firstVisitTriggered:true,enc:false,traits:[],special:'None.',ongoing:'None.',enemies:[],
    edges:{E:x<4,W:x>0}};
  const enemy=(name,hp,marked,armor=0,id='E001')=>Object.assign(encounterEnemy320(id),{
    name,hp,max:hp,armor,conditions:marked?['Marked']:[],markedUntilRound:marked?g.round:0,
  });
  const quarry=enemy('Hunt quarry',mode==='survives'||ballista?40:1,mode!=='out-of-range',99,mode==='ballista-zero'?'E031':'E001');
  g.tiles['3,0'].enemies.push(quarry);
  if(ballista){
    const stock=g.equipmentDecks.Epic,index=stock.indexOf('EQ058');
    if(index<0)throw Error('The fixture needs the one stocked Arcane Ballista.');
    stock.splice(index,1);
    g.equipped.Rowan.Weapon='EQ058';
    (g.equippedInstances1061??={}).Rowan={Weapon:{id:'EQ058',instanceId:'hunt-native-ballista'}};
    quarry.conditions.push({name:'Barrier',remaining:2});
    if(mode==='ballista-lethal')quarry.hp=quarry.max=ascMastersHunt1061.damage(g,quarry)-1;
  }
  g.tiles['1,0'].enemies.push(enemy('Follow-up target',40,mode!=='out-of-range'&&!quickShot));
  if(quickShot){
    const concealed=enemy('Concealed follow-up',20,false);
    concealed.conditions=['Hidden'];
    g.tiles['1,0'].enemies.push(concealed);
    g.tiles['1,0'].edges.N={open:false};
    g.tiles['1,-1']={...structuredClone(g.tiles['1,0']),edges:{S:1},
      enemies:[enemy('Follow-up behind a closed connection',20,false)]};
  }
  if(['ricochet','cancel-target'].includes(mode))g.tiles['2,0'].enemies.push(enemy('Second target',40,false));
  g.tiles['4,0'].enemies.push(enemy('Beyond range',30,true));
  if(withEmber){
    const index=g.lootDeck.indexOf('LT147');
    if(index<0||g.lootDeck.lastIndexOf('LT147')!==index)throw Error('Expected the one physical Dragonfire Ember.');
    g.lootDeck.splice(index,1);addInventoryItem('Rowan','LT147','loot',1);
  }
  g.activeHero='Rowan';render();
}

function state() {
  const r=runtimeHeroState('Rowan'),ember=g.dragonfireEmber1061?.Rowan??null;
  const target=ember&&(g.tiles['3,0'].enemies[0]??g.tiles['1,0'].enemies[0]);
  return {actions:r.actions,hand:r.hand.map(card=>card.uid),deck:r.deck.map(card=>card.uid),discard:r.discard.map(card=>card.uid),
    quarry:g.tiles['3,0'].enemies[0]?.hp??0,follow:g.tiles['1,0'].enemies[0]?.hp??0,second:g.tiles['2,0'].enemies[0]?.hp??0,beyond:g.tiles['4,0'].enemies[0]?.hp??0,
    barrier:g.tiles['3,0'].enemies[0]?.conditions.find(row=>row.name==='Barrier')?.remaining,
    ...(g.tiles['1,-1']?{closed:g.tiles['1,-1'].enemies[0]?.hp,concealed:g.tiles['1,0'].enemies[1]?.hp}:{}),
    ballista:g.arcaneBallistaExhausted1061,ember,emberStock:g.lootDeck.filter(id=>id==='LT147').length,
    emberCopies:g.inventory.Rowan.find(row=>row.id==='LT147')?.qty??0,emberTarget:target?ascEnemyWorld1074.uid(g,target):null};
}

function huntReadiness(){
 const turn=ascRoomTurn33618.state(),unit=runtimeHeroState('Rowan');
 return {connected:mpConnected(),joined:mpJoinReady,owner:turn?.turnHero??null,phase:turn?.phase??null,
  gameOwner:g.roomAuthority3300?.turnHero??null,resolving:!!turn?.resolving,busy:!!busy(),
  canAct:ascRoomTurn33618.canTakeNormalAction('Rowan'),held:unit.hand.find(card=>card.id==='H005-019')?.uid??null};
}
async function claimReady(page,readiness){
 const start=page.getByRole('button',{name:'Start My Turn',exact:true});
 await expect.poll(async()=>{
  const live=await page.evaluate(huntReadiness);
  if(JSON.stringify(live)!==JSON.stringify(readiness.at(-1)))readiness.push(live);
  if(live.owner==='Rowan'&&live.gameOwner==='Rowan'&&live.joined&&live.canAct&&!live.busy&&live.held)return true;
  if(!live.owner&&live.phase==='Hero Phase'&&!live.resolving&&await start.isVisible()&&await start.isEnabled())
   await start.click({timeout:1000}).catch(()=>{});
  if(live.connected&&live.joined&&live.owner!==live.gameOwner)await page.evaluate(()=>mpSend('REQUEST_TURN_STATE',{}));
  return false;
 },{timeout:22000,intervals:[200,500,1000]}).toBe(true);
}
async function join(page,code,hero){
  await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
  await page.waitForFunction(()=>mpJoinReady&&mpConnected()&&ascendancePartyLobby32759().players.some(player=>player.hero===mpRole));
}

for(const [online,mode,withEmber=false] of [[false,'lethal'],[false,'decline'],[false,'survives'],[false,'out-of-range'],
  [false,'cancel-target'],[false,'ricochet'],[true,'ricochet'],[true,'lethal'],[true,'decline'],[true,'survives'],
  [false,'quick-shot'],[true,'quick-shot'],
  [false,'ballista-lethal'],[true,'ballista-lethal'],[true,'ballista-survives'],[true,'ballista-zero'],
  [false,'lethal',true],[true,'lethal',true],[false,'survives',true],[true,'survives',true]]){
  const quickShot=mode==='quick-shot';
  const title=quickShot?'H005-002 Master’s Hunt waives Quick Shot only against a legal visible target':
    withEmber?`LT147 Master’s Hunt adds Ember to ${mode==='lethal'?'the waived Hunter’s Shot':'its surviving paid opener'}`:
    `H005-019 Master’s Hunt ${mode} resolves its printed paid/waived Attacks`;
  test(`${title} in ${online?'two clients':'solo'}`,async({browser},info)=>{
    test.setTimeout(75000);
    const contexts=await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
    const [owner,peer]=await Promise.all(contexts.map(context=>context.newPage()));
    const pages=[owner,peer].filter(Boolean),frames=[],prompts=[],errors=[],readiness=[];
    try{
      owner.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
      owner.on('websocket',socket=>{
        for(const [event,direction] of [['framesent','sent'],['framereceived','received']])socket.on(event,({payload})=>{
          const message=JSON.parse(String(payload));
          if(/^(TURN|COMBAT|RESOURCE)_/.test(message.type)||message.type==='GAME_PATCH_3322')frames.push({direction,...message});
        });
      });
      for(const page of pages){
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto('/',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.ascMastersHunt1061&&window.ascEnemyRuntime1074?.ready());
      }
      if(peer){
        const code=`HUNT${randomUUID()}`;
        await owner.evaluate(({code,source,mode,withEmber})=>{
          const original=init;
          init=function(){const result=original.apply(this,arguments);(0,eval)(`(${source})`)(mode,withEmber);return result;};
          init('Q003',['Rowan','Aldric']);lobbySetMultiplayerControls('remote',code,'Rowan');mpFreshNewGame32529=true;mpConnect();
        },{code,source:prepare.toString(),mode,withEmber});
        await owner.waitForFunction(()=>mpJoinReady&&mpConnected());
        await join(peer,code,'Aldric');
        for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
        await expect.poll(()=>owner.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
        await owner.evaluate(()=>partyStart32716());
        for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
        await claimReady(owner,readiness);
      }else{
        await owner.evaluate(({source,mode,withEmber})=>{
          init('Q003',['Rowan','Aldric']);lobbySetMultiplayerControls('local','HUNT','Rowan');lobbyClose();
          (0,eval)(`(${source})`)(mode,withEmber);
        },{source:prepare.toString(),mode,withEmber});
      }
      const before=await owner.evaluate(state), [hunt,shot,...others]=before.hand;
      const ballista=mode.startsWith('ballista-');
      const ordinaryAttack=await owner.evaluate(()=>heroAttackValueFor('Rowan'));
      if(withEmber)expect(before).toMatchObject({ember:null,emberStock:0,emberCopies:1});
      const original=owner.locator('#runtimeHeroHand').getByRole('button',{name:/^Master.s Hunt/});
      const primary=owner.getByRole('dialog',{name:/Master.s Hunt: choose a Marked Enemy within 3 connections/});
      const follow=owner.getByRole('dialog',{name:/Master.s Hunt: play one Attack for 0 Actions/});
      const start=frames.length;
      await original.click();
      if(mode==='out-of-range')await expect(primary).toBeHidden();
      else{
        await expect(primary.getByRole('button',{name:'Beyond range',exact:true})).toHaveCount(0);
        const quarry=primary.getByRole('button',{name:'Hunt quarry',exact:true});
        await expect(quarry).toBeVisible({timeout:8000});
        if(peer&&mode==='ricochet'){
          const didReplace=await owner.evaluate(async()=>{
            const previous=g;
            mpSend('REQUEST_STATE',{});
            for(let tries=0;tries<80&&g===previous;tries++)await new Promise(resolve=>setTimeout(resolve,50));
            return g!==previous;
          });
          expect(didReplace).toBe(true);
          await expect(quarry).toBeVisible({timeout:5000});
        }
        await quarry.click({timeout:8000});
      }
      const offers=['lethal','decline','ricochet','cancel-target','quick-shot'].includes(mode);
      if(offers){
        await expect(follow).toBeVisible();
        expect(await owner.evaluate(state)).toMatchObject({quarry:0,follow:40});
        if(peer){
          await owner.evaluate(async()=>{
            mpSend('STATE',serializableGameState());mpScheduleState();
            await new Promise(resolve=>setTimeout(resolve,70));
          });
          expect(frames.slice(start).filter(frame=>frame.direction==='sent'&&
            (frame.type==='COMBAT_COMMAND'||frame.type==='GAME_PATCH_3322'||frame.data?.op==='ADJUST_ACTIONS'))).toEqual([]);
          expect(await peer.evaluate(state)).toMatchObject({actions:3,quarry:1,follow:40});
        }
        if(mode==='decline')await follow.getByRole('button',{name:'End Master’s Hunt',exact:true}).click();
        else{
          if(quickShot){
            const shots=follow.getByRole('button',{name:'Quick Shot',exact:true});
            if(peer)await expect(shots.first()).toHaveAccessibleDescription('Copy 1');
            await shots.first().click();
            const target=owner.getByRole('dialog',{name:'Quick Shot: choose an Enemy',exact:true});
            for(const name of ['Hunt quarry','Beyond range','Concealed follow-up','Follow-up behind a closed connection'])
              await expect(target.getByRole('button',{name,exact:true})).toHaveCount(0);
            await target.getByRole('button',{name:'Follow-up target',exact:true}).click();
          }else if(mode==='ricochet'){
            await follow.getByRole('button',{name:'Ricochet Arrow',exact:true}).click();
            await owner.getByRole('dialog',{name:'Ricochet Arrow: choose the first Enemy',exact:true})
              .getByRole('button',{name:'Follow-up target',exact:true}).click();
            const second=owner.getByRole('dialog',{name:'Ricochet Arrow: choose a second Enemy within 1 connection',exact:true});
            await expect(second.getByRole('button',{name:'Follow-up target',exact:true})).toHaveCount(0);
            await second.getByRole('button',{name:'Second target',exact:true}).click();
          }else{
            await follow.getByRole('button',{name:/Hunter.s Shot/,exact:true}).click();
            const target=owner.getByRole('dialog',{name:/Hunter.s Shot: choose an Enemy/});
            await expect(target.getByRole('button',{name:'Hunt quarry',exact:true})).toHaveCount(0);
            await target.getByRole('button',{name:mode==='cancel-target'?'Cancel Attack':'Follow-up target',exact:true}).click();
          }
        }
      }else await expect(follow).toBeHidden();
      const expected=ballista?{actions:1,quarry:mode==='ballista-lethal'?0:mode==='ballista-zero'?40:40-ordinaryAttack-3-1,
        discard:[hunt],hand:[shot,...others],follow:40,deck:before.deck,beyond:30,
        ...(mode==='ballista-lethal'?{}:{barrier:2}),ballista:{'EQ058:copy:hunt-native-ballista':true}}:
        quickShot?{actions:1,quarry:0,discard:[hunt,shot],hand:others,deck:before.deck,beyond:30,
          follow:40-Math.max(1,ordinaryAttack-1),closed:20,concealed:20}:
        mode==='lethal'?{actions:1,quarry:0,discard:[hunt,shot],hand:[...others,before.deck[0]],deck:before.deck.slice(1),beyond:30}:
        mode==='ricochet'?{actions:1,quarry:0,discard:[hunt,shot],hand:others,deck:before.deck,beyond:30}:
        ['decline','cancel-target'].includes(mode)?{actions:1,quarry:0,discard:[hunt],hand:[shot,...others],follow:40,beyond:30}:
        mode==='survives'?{actions:1,quarry:40-ordinaryAttack-3-1-Number(withEmber),discard:[hunt],hand:[shot,...others],follow:40,beyond:30}:before;
      if(withEmber)Object.assign(expected,{ember:{eventId:expect.any(String),enemyUid:expect.any(String)},emberStock:0,emberCopies:1});
      for(const page of pages)await expect.poll(()=>page.evaluate(state),{timeout:8000}).toMatchObject(expected);
      if(withEmber){
        const paid=await owner.evaluate(state);
        expect(paid.ember.enemyUid).toBe(paid.emberTarget);
      }
      expect(prompts).toEqual([]);
      if(['lethal','ricochet'].includes(mode))expect((await owner.evaluate(state)).follow).toBeLessThan(40);
      if(mode==='ricochet')expect((await owner.evaluate(state)).second).toBeLessThan(40);
      if(mode==='survives')expect((await owner.evaluate(state)).quarry).toBeLessThan(40);
      if(peer){
        const sent=frames.find(frame=>frame.type==='COMBAT_COMMAND'&&frame.data.weaponAttack33621?.mastersHunt1061);
        const playedFollow=['lethal','ricochet','quick-shot'].includes(mode)?shot:null;
        expect(sent?.data.weaponAttack33621.mastersHunt1061).toMatchObject({originalUid:hunt,followUid:playedFollow});
        if(quickShot){
          expect(sent.data.enemyEvents1074).toHaveLength(2);
          expect(sent.data.enemyEvents1074[1]).toMatchObject({incoming:Math.max(1,ordinaryAttack-1),
            attack:{equipmentCard1061:'H005-002',mastersHunt1061:shot}});
          expect(frames.filter(frame=>frame.direction==='sent'&&frame.type==='TURN_COMMAND'&&frame.data.op==='ADJUST_ACTIONS')).toEqual([]);
        }
        if(withEmber){
          const qualified=sent.data.enemyEvents1074.filter(event=>event.attack?.dragonfireEmber1061===true);
          expect(qualified).toHaveLength(1);
          expect(qualified[0].attack.equipmentCard1061).toBe(mode==='lethal'?'H005-001':'H005-019');
          expect(qualified[0].afterDamage-qualified[0].incoming).toBe(1);
          expect(frames.filter(frame=>frame.direction==='sent'&&frame.type==='TURN_COMMAND'&&frame.data.reason==='dragonfire-attack-payment')).toEqual([]);
        }
        if(ballista){
          expect(sent.data.enemyEvents1074).toHaveLength(1);
          expect(sent.data.enemyEvents1074[0].attack).toMatchObject({weaponId:'EQ058',weaponAttack:true,damageType:'Force',
            equipmentCard1061:'H005-019',arcaneBallista1061:{copy:'EQ058:copy:hunt-native-ballista',cardUid:hunt}});
          expect(frames.some(frame=>frame.direction==='sent'&&frame.type==='TURN_COMMAND'&&frame.data.reason==='arcane-ballista-attack-payment')).toBe(false);
        }
        const ack=()=>frames.find(frame=>frame.type==='COMBAT_COMMAND_ACK'&&frame.data.id===sent.data.id&&frame.data.mastersHunt1061);
        await expect.poll(ack).toBeTruthy();
        expect(ack().data.mastersHunt1061).toMatchObject({originalUid:hunt,paid:2,followUid:playedFollow});
        await owner.evaluate(command=>mpSend('COMBAT_COMMAND',command),sent.data);
        await expect.poll(()=>frames.some(frame=>frame.type==='COMBAT_COMMAND_ACK'&&frame.data.id===sent.data.id&&frame.data.duplicate)).toBe(true);
        for(const page of pages)await expect.poll(()=>page.evaluate(state)).toMatchObject(expected);
      }
      if(ballista&&!peer){
        await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
        expect(await owner.evaluate(state)).toMatchObject(expected);
      }
      expect(errors).toEqual([]);
    }finally{
      await info.attach('masters-hunt-evidence',{body:JSON.stringify({prompts,frames,errors,readiness,state:await Promise.all(pages.map(page=>page.evaluate(state).catch(error=>String(error))))}),contentType:'application/json'});
      await Promise.all(contexts.map(context=>context.close()));
    }
  });
}
