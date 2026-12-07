// Diagnostic + regression gate: the same printed Encounter branch is exercised
// through the actual offline resolver and through two native WebSocket clients.
// A passing branch check is not a certification of every optional choice,
// failure trigger, victory reward, or later campaign-scaling clause.
const {test,expect}=require('@playwright/test');
const R=require('../../public/encounter-deck-rules-33624.js');
const all=[...new Map(R.catalog({}).map(c=>[c.id,c])).values()];
const bands=[1,3,5,7];
const campaignOf=c=>R.cardCampaign(c);
function prepare({card,campaign,severity}){
 g.gold=1000;g.reputation=0;g.hp=8;g.actions=3;g.hero.x=0;g.hero.y=0;g.conditions=['Weakened'];
 if(g.partyHeroes.includes('Rowan'))Object.assign(runtimeHeroState('Rowan'),{x:0,y:0,hp:5,actions:3,conditions:['Poisoned']});
 g.campaign.activeEvent='WE'+String(4*(campaign-1)+1).padStart(3,'0');
 g.campaign.c3Instability=2;g.campaign.c4Blight=2;g.campaign.c5Doomtide=2;g.campaign.c6Sunfall=2;
 const printedSites={
  EN004:['L001','L003'],
  EN009:['L001','L003'],
  EN012:['L001','L003'],
  EN037:['L076','L077'],
  EN040:['L082','L080'],
  EN064:['L138','L136'],
  EN065:['L147','L150'],
  EN084:['L180','L181'],
  EN094:['L208','L209'],
  EN105:['L226','L221'],
 };
 const sites=printedSites[card.id];
 if(sites){
  const [origin,destination]=sites.map(id=>LOCS.find(tile=>tile.id===id));
  if(!origin?.edges.E||!destination?.edges.W||ascMerchantTerrainRules33627.eligibleEncounterIndex([card],origin)!==0)
   throw Error(`${card.id} requires its printed Travel terrain and a connected Location.`);
  const occupied=tile=>({...structuredClone(tile),revealed:true,visited:true,revealResolved:true,enc:false,enemies:[]});
  g.tiles={'0,0':occupied(origin),'1,0':occupied(destination)};
  g.pool=g.pool.filter(tile=>!sites.includes(tile.id));
 }else{
  const t=g.tiles['0,0'];
  Object.assign(t,{visited:true,enc:false,enemies:[],traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},special:'None.',ongoing:'None.',reveal:'None.'});
  g.tiles={'0,0':t,'1,0':{...structuredClone(t),id:'L003',name:'Audit adjacent',edges:{W:1},enemies:[]}};
 }
 g.activeEncounter320=null;g.encDiscard=[];g.encDeck=[{...card,fixedSeverity:severity},...ascEncounterDeckRules33624.catalog(g).filter(c=>c.id!==card.id).slice(0,4)];
 g.searchEncounterAfter=null;g.forceNextEncounterSeverity320=null;g.skipNextTravelEncounter320=false;
 g.lootDeck=(g.lootDeck||[]).slice().sort();for(const v of Object.values(g.equipmentDecks||{}))if(Array.isArray(v))v.sort();
 g.activeHero='Aldric';g.phase='Hero Phase';g.round=1;
 render();lobbyClose();
}
function measure(){
 const heroes=Object.fromEntries([...partyHeroes()].sort().map(h=>{const b=ascStatusRules33627.body(g,h),pos=heroPos(h),hand=h==='Aldric'?g.heroHand:runtimeHeroState(h).hand,disc=h==='Aldric'?g.heroDiscard:runtimeHeroState(h).discard;return [h,{hp:b.hp,actions:heroActionCount(h),position:[pos.x,pos.y],conditions:(b.conditions||[]).map(ascStatusRules33627.name).sort(),hand:hand.length,discard:disc.length,items:(g.inventory?.[h]||[]).reduce((sum,x)=>sum+Number(x.qty||0),0)}]}));
 const enemies=Object.entries(g.tiles).flatMap(([tile,t])=>(t.enemies||[]).map(e=>({tile,id:e.workbookId||e.enemyId||e.type||e.id,hp:e.hp,max:e.max??e.maxHp,conditions:(e.conditions||[]).map(ascStatusRules33627.name).sort()}))).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const liveEnemies=Object.values(g.tiles).flatMap(tile=>tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0);
 const scoutPatrol=Object.values(g.scoutPatrol1061?.entries||{}).filter(row=>row.card?.id==='EN003'||row.cardId==='EN003').map(row=>({
  card:row.card?.id||null,stage:row.stage,hero:row.hero,
  bound:row.enemyIds?.length||0,unique:new Set(row.enemyIds||[]).size,
  liveBound:(row.enemyIds||[]).filter(id=>liveEnemies.some(enemy=>enemy.roomEnemyId3301===id||enemy.enemyUid1074===id)).length,
  defeated:row.defeatedIds?.length||0,escaped:row.escapedIds?.length||0
 }));
 const boundSpirit={reputation:Number(g.campaign?.factionReputation3342?.spiritCourt||0),
  held:Object.values(g.partyResourceSources1058?.battles||{}).filter(row=>row.cardId==='EN065'&&row.card?.id==='EN065').length};
 return {gold:Number(g.gold||0),reputation:Number(g.reputation||0),resources:ascPartyResources1058.balances(g),heroes,enemies,discard:g.encDiscard.map(c=>c.id),deck:g.encDeck.map(c=>c.id),pending:pEnc?.card?.id||null,boundSpirit,scoutPatrol};
}
async function ready(page,errors){
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascWorkbookParity33628?.ready&&window.ascEncounterDeck33624&&window.ascBlightEncounter33624&&window.ascPartyLoreLive1058&&window.ascFirstVisitRuntime1061?.ready()&&window.ascHotfix1067&&window.ascEncounterEffectsRuntime1070?.ready());
}
async function setup(browser,scenario,mode){
 const contexts=[],pages=[],errors=[],prompts=[],nonOwnerPrompts=[],code='ENMATRIX'+Date.now()+Math.floor(Math.random()*1e8);
 try{
  for(let i=0;i<(mode==='multiplayer'?2:1);i++){const context=await browser.newContext();contexts.push(context);const page=await context.newPage();pages.push(page);page.on('dialog',d=>{const msg=d.message();if(i){nonOwnerPrompts.push(msg);return d.dismiss()}prompts.push(msg);if(/not automated|manually/i.test(msg))return d.dismiss();return d.type()==='prompt'?d.accept('1'):d.accept()});await ready(page,errors)}
  const actor=pages[0],quest={EN064:'Q039',EN065:'Q043'}[scenario.card.id]||'Q'+String((scenario.campaign-1)*12+1).padStart(3,'0');
  await actor.evaluate(({scenario,mode,quest,code,prepare})=>{const old=init;init=function(){const out=old.apply(this,arguments);(0,eval)('('+prepare+')')(scenario);return out};init(quest,mode==='multiplayer'?['Aldric']:['Aldric','Rowan']);lobbySetMultiplayerControls(mode==='multiplayer'?'remote':'local',code,'Aldric');lobbyClose();if(mode==='multiplayer'){mpFreshNewGame32529=true;mpConnect()}},{scenario,mode,quest,code,prepare:prepare.toString()});
  if(mode==='multiplayer'){
   await actor.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Aldric'));
   const peer=pages[1];await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Rowan');mpConnect()},code);await peer.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(p=>p.hero==='Rowan'));
   for(const page of pages)await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
   await expect.poll(()=>actor.evaluate(()=>ascendancePartyLobby32759().players.filter(p=>p.ready).length)).toBe(2);
   await actor.evaluate(()=>partyStart32716());for(const page of pages)await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
   await actor.evaluate(()=>ascRoomTurn33618.claim());await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }
  prompts.length=0;nonOwnerPrompts.length=0;
  return {actor,pages,errors,prompts,nonOwnerPrompts,close:()=>Promise.allSettled(contexts.map(c=>c.close()))}
 }catch(error){await Promise.allSettled(contexts.map(c=>c.close()));throw error}
}
async function run(browser,scenario,mode){
 let room=null,output={mode,error:null};
 try{
  room=await setup(browser,scenario,mode);const {actor,pages}=room;
  const declineLocationFeature=async(page,id)=>{
   const arrival=page.locator(`#firstVisitDialog1061[data-first-visit-feature1061="${id}"]`);
   if(!await arrival.isVisible())return;
   await arrival.getByRole('button',{name:/^(Decline this feature|No eligible option — continue)$/}).click();
   await expect(arrival).toBeHidden();
  };
  const locationFeature={EN037:'L076',EN064:'L138',EN065:'L147'}[scenario.card.id];
  if(locationFeature)for(const page of pages)await declineLocationFeature(page,locationFeature);
  const before=await actor.evaluate(measure);output.before=before;
  await actor.evaluate(({severity})=>startEncounter('Matrix fixed-severity audit',{x:0,y:0,hero:'Aldric',fixedSeverity:severity}),scenario);
  await actor.waitForFunction(({card,severity})=>pEnc?.card?.id===card.id&&Number(pEnc.severity??pEnc.roll)===severity,scenario,{timeout:8000});
  output.draw=await actor.evaluate(()=>({id:pEnc.card.id,severity:Number(pEnc.severity??pEnc.roll),text:pEnc.text}));
  await actor.evaluate(()=>{
   // Deterministic default choices. Never approve the manual-resolution
   // fallback. Native dialog decisions remain logged by the Playwright handler.
   Math.random=()=>0.31;
   const show=HTMLDialogElement.prototype.showModal;
   HTMLDialogElement.prototype.showModal=function(){show.call(this);const d=this;queueMicrotask(()=>{if(!d.open)return;const buttons=[...d.querySelectorAll('button')];const bottom=buttons.find(x=>/put on bottom/i.test(x.textContent));if(bottom)bottom.click();const ok=buttons.find(x=>!x.disabled&&/^(confirm|resolve|continue|ok)$/i.test(x.textContent.trim()));if(ok)ok.click()})};
  });
  try{
   const replying=actor.evaluate(()=>Promise.race([Promise.resolve(resolveEnc()),new Promise((_,reject)=>setTimeout(()=>reject(Error('Encounter resolver timeout')),10000))]))
    .catch(error=>({error:error.message}));
   if(scenario.card.id==='EN037'&&scenario.severity===5){
    const takeDamage=page=>page.getByRole('dialog',{name:'Flooded Passage',exact:true})
     .getByRole('button',{name:'Suffer 1 damage',exact:true}).click();
    if(mode==='multiplayer'){
     const opened=await replying;
     expect(opened?.floodedPassageWaiting1061).toBe(true);
     for(const page of pages){
      await declineLocationFeature(page,locationFeature);
      await page.getByRole('button',{name:'Choose how to cross',exact:true}).click();
      await takeDamage(page);
     }
    }else{
     const choice=actor.getByRole('dialog',{name:'Flooded Passage',exact:true});
     for(const hero of ['Aldric','Rowan']){
      await expect(choice).toContainText(hero);
      await takeDamage(actor);
     }
    }
   }
   if(scenario.card.id==='EN064'){
    const dialog=page=>page.getByRole('dialog',{name:'Healing Spring',exact:true});
    if(scenario.severity<=4)await dialog(actor).getByRole('button',{name:'Aldric',exact:true}).click();
    if(scenario.severity===7&&before.heroes.Rowan.conditions.includes('Poisoned')){
     const recipient=mode==='multiplayer'?pages[1]:actor;
     if(mode==='multiplayer'){
      const opened=await replying;
      expect(opened?.healingSpringWaiting1061).toBe(true);
      await declineLocationFeature(recipient,locationFeature);
      await recipient.getByRole('button',{name:'Choose whether to remove Poisoned',exact:true}).click();
     }
     const remove=dialog(recipient).getByRole('button',{name:'Remove Poisoned',exact:true});
     await remove.click().catch(async error=>{
      const context=await recipient.evaluate(()=>{
       const outstanding=window.ascHazardEncounterPending1070?.().find(row=>row.card?.id==='EN064');
       const entry=outstanding?.healingSpring1061?.recipients.find(row=>row.hero===mpRole);
       return {role:mpRole,hero:controlledHero(),phase:g.phase,round:g.round,connected:mpConnected(),
        ownerChoice:entry?{done:entry.done,hasOptions:!!entry[ascEncounterEffects1070.healingSpringPrivateKey]?.options?.length}:null,
        openDialogs:Array.from(document.querySelectorAll('dialog[open]'),node=>node.querySelector('h2')?.textContent||node.id)};
      });
      throw Error(`${error.message}\nHealing Spring owner state: ${JSON.stringify(context)}`);
     });
    }
   }
   if(scenario.card.id==='EN065'&&[3,7].includes(scenario.severity)){
    const choices=actor.getByRole('dialog',{name:'Bound Spirit',exact:true});
    await expect(choices.getByRole('button',{name:/^Fight (both Bound Dryads|the Bound Dryad)$/})).toBeVisible();
    if(mode==='multiplayer')await expect(pages[1].getByRole('dialog',{name:'Bound Spirit',exact:true})).toBeHidden();
    await choices.getByRole('button',{name:'Pacify one Bound Dryad',exact:true}).click();
   }
   const reply=await replying;
   if(reply?.error)output.error=String(reply.error);
   else if(reply?.cancelled)output.error='Encounter resolution unexpectedly cancelled';
   else if(reply?.pending)output.error='Encounter resolution unexpectedly returned pending';
  }catch(e){output.error=e.message}
  if(mode==='multiplayer'){
   // Wait for the actual room acknowledgement and actor/peer discard rather
   // than crediting a local animation as a committed result.
   await expect.poll(async()=>{
    const v=await pages[1].evaluate(measure);
    if(scenario.card.id==='EN003')return v.scoutPatrol.filter(row=>row.card==='EN003'&&row.stage==='combat').length;
    return v.discard.filter(id=>id===scenario.card.id).length+(scenario.card.id==='EN065'?v.boundSpirit.held:0);
   },{timeout:5000}).toBe(1).catch(()=>{});
   const read=async page=>page.evaluate(async()=>{const before=mpHandleMessage;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{mpHandleMessage=before;reject(Error('Room state response timeout'))},4500);mpHandleMessage=function(m){const out=before.apply(this,arguments);if(m?.room===mpRoom&&m.type==='ROOM_STATE'){clearTimeout(timer);mpHandleMessage=before;resolve(true)}return out};mpSend('REQUEST_STATE',{})})});
   // Wait for matching applied state, not just for a socket send to finish.
   await Promise.all(pages.map(read));
   const compared=v=>({gold:v.gold,reputation:v.reputation,resources:v.resources,heroes:v.heroes,enemies:v.enemies,discard:v.discard,deck:v.deck});
   await expect.poll(async()=>JSON.stringify(compared(await actor.evaluate(measure)))===JSON.stringify(compared(await pages[1].evaluate(measure))),{timeout:4000}).toBe(true).catch(()=>{});
  }
  output.after=await actor.evaluate(measure);
  output.peer=mode==='multiplayer'?await pages[1].evaluate(measure):null;
  output.manual=room.prompts.filter(m=>/not automated|manually/i.test(m));output.prompts=room.prompts.slice(0,20);output.nonOwnerPrompts=room.nonOwnerPrompts;output.pageErrors=room.errors;
 }catch(e){output.error=String(e?.message||e);if(room){output.prompts=room.prompts;output.manual=room.prompts.filter(m=>/not automated|manually/i.test(m));output.pageErrors=room.errors}}
 finally{await room?.close()}
 return output;
}
function delta(out){
 if(!out.before||!out.after)return null;const a=out.after,b=out.before;
 return {gold:a.gold-b.gold,reputation:a.reputation-b.reputation,lore:Number(a.resources.lore||0)-Number(b.resources.lore||0),evidence:Number(a.resources.evidence||0)-Number(b.resources.evidence||0),supply:Number(a.resources.supply||0)-Number(b.resources.supply||0),heroes:Object.fromEntries(Object.keys(a.heroes).sort().filter(h=>b.heroes[h]).map(h=>[h,{hp:a.heroes[h].hp-b.heroes[h].hp,actions:a.heroes[h].actions-b.heroes[h].actions,position:a.heroes[h].position,conditions:a.heroes[h].conditions,hand:a.heroes[h].hand-b.heroes[h].hand,discard:a.heroes[h].discard-b.heroes[h].discard,items:a.heroes[h].items-b.heroes[h].items}])),enemies:a.enemies};
}
function findings(scenario,out){
 const errors=[],{card,severity}=scenario;
 if(out.error)errors.push(out.error);if(out.manual?.length)errors.push('manual fallback');if(out.pageErrors?.length)errors.push('page error: '+out.pageErrors.join('; '));if(out.nonOwnerPrompts?.length)errors.push('non-owner prompt');
 if(!out.after)return errors.length?errors:['no after state'];
 if(out.after.pending===card.id)errors.push('Encounter left pending');
 if(card.id==='EN003'){
  const expected=[['E004'],['E004','E004'],['E001','E004','E004'],['E004','E004','E011']][bands.indexOf(severity)];
  for(const state of [out.after,out.peer].filter(Boolean)){
   // Combat is not victory: require the actual held card, bound live enemies,
   // unspent reward and preserved deck until the separately tested settlement.
   const count=expected.length,held={card:'EN003',stage:'combat',hero:'Aldric',bound:count,unique:count,liveBound:count,defeated:0,escaped:0};
   if(JSON.stringify(state.scoutPatrol)!==JSON.stringify([held])||state.discard.includes(card.id)||
      JSON.stringify(state.deck)!==JSON.stringify(out.before.deck.slice(1)))errors.push('Scout Patrol combat custody mismatch');
   if(JSON.stringify(state.enemies.map(e=>e.id).sort())!==JSON.stringify(expected))errors.push('Scout Patrol printed roster mismatch');
   if(state.gold!==out.before.gold||state.heroes.Aldric.items!==out.before.heroes.Aldric.items)errors.push('Scout Patrol reward before victory');
  }
 }else if(card.id==='EN065'){
  const expected=severity>=5?['E081','E083']:[];
  const held=Number(severity>=5),paid=Number(severity<5),pacified=Number([3,7].includes(severity));
  for(const state of [out.after,out.peer].filter(Boolean)){
   if(state.discard.filter(id=>id===card.id).length!==paid||state.boundSpirit.held!==held)errors.push('Bound Spirit card custody mismatch');
   if(JSON.stringify(state.enemies.map(e=>e.id).sort())!==JSON.stringify(expected))errors.push('Bound Spirit roster mismatch');
   if(state.resources.lore-out.before.resources.lore!==paid||
      state.boundSpirit.reputation-out.before.boundSpirit.reputation!==pacified)errors.push('Bound Spirit Lore or Spirit Court reward mismatch');
  }
 }else if(out.after.discard.filter(x=>x===card.id).length!==1)errors.push('Encounter discard count != 1');
 const text=card[['a','b','c','d'][bands.indexOf(severity)]],gold=text.match(/^(?:Gain\s+)?(\d+)\s+Gold\.?$/i);
 if(gold&&out.after.gold-out.before.gold!==Number(gold[1]))errors.push('printed Gold mismatch');
 if(/^\s*(?:(?:\d+\s*)?E\d{3})(?:\s*\+\s*(?:(?:\d+\s*)?E\d{3}))*\s*$/.test(text)){
  const expected=[...text.matchAll(/(?:(\d+)\s*)?(E\d{3})/g)].flatMap(m=>Array(Number(m[1]||1)).fill(m[2])).sort();
  const actual=out.after.enemies.map(e=>e.id).sort();if(JSON.stringify(expected)!==JSON.stringify(actual))errors.push('printed enemy group mismatch '+JSON.stringify({expected,actual}));
 }
 if(out.peer){const compare=v=>({gold:v.gold,reputation:v.reputation,resources:v.resources,heroes:v.heroes,enemies:v.enemies,discard:v.discard,deck:v.deck});if(JSON.stringify(compare(out.after))!==JSON.stringify(compare(out.peer)))errors.push('two-client state mismatch')}
 return errors;
}
for(const card of all)for(const severity of bands){
 const campaign=campaignOf(card),scenario={card,severity,campaign};
 test(`EN-MATRIX C${campaign} ${card.id} S${severity} ${card.name}: solo + two native clients`,async({browser},info)=>{
  test.setTimeout(90000);
  const solo=await run(browser,scenario,'solo'),multi=await run(browser,scenario,'multiplayer');
  const a=findings(scenario,solo),b=findings(scenario,multi),sd=delta(solo),md=delta(multi),parity=[];
  if(sd&&md&&JSON.stringify(sd)!==JSON.stringify(md))parity.push('solo/multiplayer outcome delta differs; review the attached evidence');
  const result={id:card.id,severity,soloFindings:a,multiplayerFindings:b,parityFindings:parity,soloDelta:sd,multiplayerDelta:md};
  console.log('EN1069 '+JSON.stringify(result));
  await info.attach('encounter-matrix-observation',{body:JSON.stringify({card,severity,solo,multi,result}),contentType:'application/json'});
  expect([...a.map(x=>'solo: '+x),...b.map(x=>'multiplayer: '+x),...parity],card.id+' severity '+severity).toEqual([]);
 });
}
