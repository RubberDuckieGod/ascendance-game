/* One actor-owned resolver for explicit Encounter effects in solo and native rooms. */
(()=>{
'use strict';
let installed=false,busy=false;
const boundRoom=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
const online=()=>boundRoom()&&mpConnected();
function install(){
 const R=window.ascEncounterEffects1070,searchGold=window.ascSearchTravelGold1061,scout=window.ascScoutPatrol1061;if(installed)return;
 if(!R||!window.ascPartyLoreLive1058||!window.ascBlightEncounter33624||!window.ascHealingSummons33627||!window.ascHotfix1067){setTimeout(install,50);return}installed=true;
 function applyEncounterAck(ack){
  const applying=window.ascApplyingRoom33621;window.ascApplyingRoom33621=true;
  try{
   if(ack.state)window.mpHandleMessage({type:'STATE',room:mpRoom,from:'SERVER',data:ack.state});
   if(ack.resource)window.mpHandleMessage({type:'RESOURCE_STATE',room:mpRoom,from:'SERVER',data:ack.resource});
   if(ack.heroState)window.mpHandleMessage({type:'HERO_STATE',room:mpRoom,from:'SERVER',data:ack.heroState});
   if(ack.exploration)window.ascExplorationApply33615?.(ack.exploration,'encounter-effect-1070');
   window.ascResourceLedger33621?.rebase?.();window.ascHeroLedger33621?.rebase?.('encounter-effect-1070');
  }finally{window.ascApplyingRoom33621=applying}
 }
 function encounterChoiceCurrent(matches){
  const game=g,round=game.round,phase=game.phase,scope=window.ascEnemyWorld1074.scope(game);
  const actor=controlledHero(),room=mpRoom,hosted=boundRoom();
  return ()=>g===game&&g.round===round&&g.phase===phase&&window.ascEnemyWorld1074.scope(g)===scope&&
   controlledHero()===actor&&mpRoom===room&&boundRoom()===hosted&&(!hosted||online()&&mpJoinReady)&&matches();
 }
 async function choosePlan(title,choices,resolve,current){
  const controller=new AbortController();
  const monitor=setInterval(()=>{if(!current())controller.abort()},100);
  try{
   for(let count=0;count<80;count++){
    if(!current()||controller.signal.aborted)return {cancelled:true};
    const out=resolve(choices);
    if(!out.choice)return out;
    const {key,label,options}=out.choice;
    const selected=await window.ascGameChoice.choose({title,message:label,
     options:options.map((option,id)=>({id,label:option.label})),
     cancelLabel:'Cancel',signal:controller.signal});
    if(selected===null||!current()||controller.signal.aborted)return {cancelled:true};
    const option=options[selected];
    if(!option)return {error:'Choose a listed option.'};
    choices[key]=option.value;
   }
   return {error:'Unresolved Encounter choices.'};
  }finally{clearInterval(monitor);controller.abort()}
 }
 function recordSearchGold(row,prior){
  const context=searchGold?.goldContext([row].filter(Boolean));
  if(context)window.ascHotfix1067.ledger(g,prior,context);
  const item=row?.loot?.itemId&&R.LOOT[row.loot.itemId];
  if(item)showLootNotice(`${row.hero} gained ${item.name}`,`${item.category} · ${item.rarity}`);
 }
 const before=window.resolveEnc;window.resolveEnc=async function(){
  let pending=typeof pEnc==='undefined'?null:pEnc;
  const scouting=window.ascPartyResourceExtras1058,offer=scouting?.enemyScoutsOffer(g,pending);
  if(offer){
   if(busy)return {pending:true};
   const room=boundRoom()?mpRoom:null,hero=controlledHero();
   if(hero!==offer.owner||room&&(!online()||pending.roomAuthority3305!==true||offer.owner!==mpRole)){
    log(room?'Reconnect as the searching Hero before choosing the Enemy Scouts draw.':
     'Return to the searching Hero before choosing the Enemy Scouts draw.');return {pending:true};
   }
   if(pending.truePaths33621?.chosen===null){
    log('Choose which True Paths roll to keep before settling Enemy Scouts.');return {pending:true};
   }
   if(!window.ascGameChoice)return {pending:true};
   const game=g,round=g.round,phase=g.phase,original=pending,serial=pending.encounterSerial33621;
   const cardId=pending.card?.id,socket=room?mpSocket:null;
   const current=()=>g===game&&g.round===round&&g.phase===phase&&controlledHero()===hero&&
    (boundRoom()?mpRoom:null)===room&&!!pEnc&&pEnc.card?.id===cardId&&pEnc.encounterSerial33621===serial&&
    pEnc.enemyScouts1061?.owner===hero&&(room?online()&&mpSocket===socket&&mpRole===hero&&
     pEnc.roomAuthority3305===true&&pEnc.roomHero3300===hero:pEnc===original);
   busy=true;
   try{
    const picked=await window.ascGameChoice.choose({title:'Enemy Scouts',
     message:'One Hero may draw 1 Hero card before setup.',
     options:[...offer.heroes.map(id=>({id,label:heroDisplayName(id)})),{id:'decline',label:'Decline the draw'}]});
    if(picked===null||!current()||pEnc.truePaths33621?.chosen===null)return {pending:true};
    const latest=scouting.enemyScoutsOffer(g,pEnc);
    if(!latest||latest.severity!==offer.severity||latest.count!==offer.count||
       picked!=='decline'&&!latest.heroes.includes(picked))return {pending:true};
    const recipient=picked==='decline'?null:picked;
    pending=pEnc;
    if(room){
     const ack=await window.ascExplorationCommand33615(scouting.enemyScoutsOp,{encounterSerial33621:serial,recipient},true);
     if(!current())return {pending:true};
     if(!ack||ack.rejected){log(ack?.reason||'The room did not save the Enemy Scouts choice.');return {pending:true}}
     applyEncounterAck(ack);
     if(!current())return {pending:true};
     pending=pEnc;
    }else{
     const choice=scouting.chooseEnemyScouts(g,pending,hero,recipient,'solo-enemy-scouts');
     if(choice.error){log(choice.error);return {pending:true}}
    }
   }finally{busy=false}
  }
  const localSearchGold=!boundRoom()&&searchGold?.linked(g,pending);
  if(!R.supports(pending,g)){
   if(!localSearchGold)return before.apply(this,arguments);
   const known=new Set(window.ascEnemyWorld1074.all(g,true).map(row=>row.uid));
   const result=await before.apply(this,arguments);
   if(pEnc!==pending&&!result?.error&&!result?.cancelled){
    const spawned=window.ascEnemyWorld1074.all(g).filter(row=>!known.has(row.uid)).map(row=>({roomEnemyId:row.uid}));
    const prior=g.goldLedger1067||window.ascHotfix1067.ledger(g);
    const linked=searchGold.bind(g,pending,spawned);
    recordSearchGold(linked.award,prior);
    if(linked.registered&&searchGold.wagonFollowUp(pending)){
     window.startEncounter('Search Card Follow-up',{...pending.origin,fixedSeverity:3,searchRewardFollowUp1061:pending.encounterSerial33621});
    }
    render();mpScheduleState();
   }
   return result;
  }
  if(busy)return {pending:true};if(pending.roomAuthority3305&&!online())return {error:'Reconnect before resolving this Encounter.'};
  const h=pending.roomHero3300||pending.hero||pending.origin?.hero||controlledHero();
  if(online()&&(!pending.roomAuthority3305||h!==mpRole))return {error:'Only the owning Hero may resolve this Encounter.'};
  busy=true;
  try{
   const current=encounterChoiceCurrent(()=>pEnc===pending);
   const canonical=online()&&window.ascHazardEncounterPending1070?.().find(row=>row.hero===h&&row.encounterSerial33621===pending.encounterSerial33621);
   const p={...pending,...canonical,hero:h,firstVisitTileKey:pending.firstVisitTileKey||(pending.source==='First Visit'&&pending.origin?pending.origin.x+','+pending.origin.y:null),encounterSerial33621:pending.encounterSerial33621||Number(g.mechanics33621?.encounterSerial||0)+1},choices={};
   const env={room:online(),boneOwnerAvailable1071:false,makeEnemy:id=>{const d=ENEMY_WORKBOOK_320[id];if(!d)return null;return {type:id,workbookId:id,enemyId:id,name:d.name,hp:Number(d.hp),max:Number(d.hp),armor:Number(d.armor),attack:Number(String(d.attack).split('/')[0])||1,move:Number(d.move),range:Number(d.range),behavior:d.behavior,conditions:[],traits:d.traits,abilities:d.abilities,enemyType:d.enemyType,difficulty:d.difficulty}}};
   const hostedScree=env.room&&p.card.id==='EN046';
   const preview=await choosePlan(p.card.name,choices,provided=>{
    const out=R.resolve(g,p,provided,env);
    // The room settles Mordren’s private protection before offering Vanish.
    if(hostedScree&&out.choice?.key==='cloak-vanish')return {screeVanishProbe1071:true};
    return out;
   },current);
   if(preview.cancelled||!current())return {cancelled:true};
   if(preview?.error||preview?.choice||!preview?.game&&!preview?.wardenPatrol&&!preview?.crownWhispers&&!preview?.floodedPassage&&!preview?.healingSpring&&!preview?.screeVanishProbe1071){
    const error=preview?.error||'Unresolved Encounter choices.';log(error);return {error}
   }
   let result;
   if(online()){
    const submit=(probe=false)=>window.ascExplorationCommand33615('ENCOUNTER_RESOLVE',{encounterChoices1070:choices,encounterSerial33621:p.encounterSerial33621,...(probe?{screeVanishProbe1071:true}:{})},true);
    let ack=await submit(hostedScree);
    const offered=ack?.result?.screeVanishChoice1071;
    if(offered){
     const selection=await choosePlan(p.card.name,choices,provided=>Object.hasOwn(provided,offered.key)?{}:{choice:offered},current);
     if(selection.cancelled||!current())return {cancelled:true};
     if(selection.error)return selection;
     ack=await submit();
    }
    if(!ack||ack.rejected){const error=ack?.reason||'The room did not commit this Encounter.';log(error);return {error}}
    applyEncounterAck(ack);
    result=ack.result;
    if(result?.screeWaiting1071){log('Wait for Mordren’s Falling Scree Reactions, then resolve the Encounter.');return result;}
    if(result?.wardenPatrolWaiting1061){log('Wait for the selected Hero to discard a card for Warden Patrol.');return result;}
    if(result?.crownWhispersWaiting1061){log('Wait for each Hero to finish their '+p.card.name+' choice.');return result;}
    if(result?.floodedPassageWaiting1061){log('Each Hero chooses how to cross Flooded Passage.');return result;}
    if(result?.healingSpringWaiting1061){log('Poisoned Heroes may choose whether to remove Poisoned.');return result;}
   }else{
    const old=g.goldLedger1067||window.ascHotfix1067.ledger(g);
    const costSource=localSearchGold?.searchId==='SD065'&&preview.result.tollPaid?'Encounter payment':'Encounter reward / cost';
    window.ascHotfix1067.ledger(preview.game,old,{source:costSource,hero:h,cardId:p.card.id,detail:p.card.name});
    Object.assign(g,preview.game);result=preview.result;
    if(localSearchGold||result.standaloneWagon){
     const linked=searchGold.bind(g,p,result.spawned,{standaloneWagon:result.standaloneWagon,tollPaid:result.tollPaid});
     recordSearchGold(linked.award,g.goldLedger1067);
    }
    if(p.firstVisitTileKey)window.ascFirstVisit1061?.finish?.(g,p.firstVisitTileKey);
    const vanishMoves=result.magmaVanishMoves1061||(result.cloakVanishMove1061?[result.cloakVanishMove1061]:[]);
    for(const {hero:mover,fromKey,toKey} of vanishMoves){
     const [x,y]=fromKey.split(',').map(Number),[tx,ty]=toKey.split(',').map(Number),from={x,y},to={x:tx,y:ty};
     const sources=window.ascPartyResourceSources1058,extras=window.ascPartyResourceExtras1058,die=n=>1+Math.floor(Math.random()*n);
     sources?.migrate(g);sources?.witnessStart(g,mover,from,to,die);
     extras?.entry(g,mover,from,to,die);extras?.escortArrival(g,mover);
     const dest=g.tiles[toKey],visit=window.ascFirstVisit1061;
     if(dest.visited&&visit?.catalog[dest.id]?.campaign)visit.entry(g,toKey,mover);
    }
   }
   if(pEnc===pending||pEnc?.card?.id===p.card.id)pEnc=null;
   if(!pEnc)document.querySelector('#encPanel')?.classList.add('hidden');
   if(!online()&&result.wagonFollowUpSuppressed1061)window.ascFirstVisitRuntime1061?.suppressWagonCache?.(g,p);
   if(!online()&&!result.wagonFollowUpSuppressed1061&&(result.standaloneWagon||localSearchGold&&searchGold.wagonFollowUp(p))&&!pEnc){
    const source=result.standaloneWagon?'Supply Wagon Wreck Follow-up':'Search Card Follow-up';
    window.startEncounter(source,{...p.origin,fixedSeverity:3,searchRewardFollowUp1061:p.encounterSerial33621});
   }
   for(const message of result?.messages||[])log(p.card.name+': '+message);
   log('Encounter resolved: '+p.card.id+' '+p.card.name+'.');render();if(!online())mpScheduleState();
   if(result?.guardedMerchant?.opened||p.card.id==='EN038'&&g.activeMerchant?.sourceCard==='EN038'){window.openInventoryScreen?.('merchant');window.switchInventoryScreen?.('merchant')}
   return result;
  }finally{busy=false;render()}
 };
 async function continueUndertow(){
  const actor=controlledHero(),row=R.undertow(g);
  if(!row||row.actor!==actor||busy||pLoc||pSearch||pEnc||boundRoom()&&!online())return;
  const choices={};
  busy=true;
  try{
   const current=encounterChoiceCurrent(()=>!pLoc&&!pSearch&&!pEnc&&R.undertow(g)?.serial===row.serial);
   const trial=await choosePlan('Undertow',choices,provided=>R.continueUndertow(g,actor,{serial:row.serial,choices:provided},{room:online()}),current);
   if(trial.cancelled||!current())return;
   if(trial.error){log(trial.error);return}
   let result=trial.result;
   if(online()){
    const ack=await window.ascExplorationCommand33615('UNDERTOW_CONTINUE_1070',{encounterSerial33621:row.serial,encounterChoices1070:choices},true);
    if(!ack||ack.rejected){log(ack?.reason||'The room did not continue Undertow.');return}
    applyEncounterAck(ack);result=ack.result;
   }else Object.assign(g,trial.game);
   for(const message of result?.messages||[])log('Undertow: '+message);
   if(!online())mpScheduleState();
  }finally{busy=false;render()}
 }
 function undertowControl(){
  const host=document.querySelector('#attack')?.parentElement;
  if(!host||!g)return;
  const row=R.undertow(g);
  let button=document.querySelector('[data-undertow-continue]');
  if(!row||row.actor!==controlledHero()){button?.remove();return}
  if(!button){
   button=document.createElement('button');button.dataset.undertowContinue='';
   button.type='button';button.textContent='Continue Undertow';
   button.onclick=continueUndertow;host.appendChild(button);
  }
  const waiting=R.undertowWaiting(g,row)||pLoc||pSearch||pEnc||
   row.entry&&window.ascFirstVisit1061?.blocking(g,row.entry.hero);
  button.disabled=!!(busy||waiting||boundRoom()&&!online());
 }
 const previousBusy=window.busy;
 window.busy=function(){return R.undertow(g)?.actor===controlledHero()||previousBusy.apply(this,arguments)};
 const pass=window.passHero32521;
 window.passHero32521=function(){
  if(R.undertow(g)?.actor===controlledHero()){log('Finish Undertow before passing.');return}
  return pass.apply(this,arguments);
 };
 const baseAction=window.ascMechanicsRules33621?.action;
 if(typeof baseAction==='function')window.ascMechanicsRules33621.action=function(game,h,op,cmd,ctx){
  const location=window.ascLocationQuestRules33627;
  if(op===location?.q027RelayOp)return location.useQ027RelayApproach(game,h,cmd,{actor:h,turnHero:h,commandId:'relay-route-'+Date.now(),random:Math.random});
  if(op==='CLEAR_BEAST_WEBS_1061')return R.clearSpiderWebs(game,h,cmd?.receipt);
  if(op==='CLEAR_ENCOUNTER_HAZARD')return R.clearHazard(game,h,cmd||{});
  if(op==='MOVE_ENCOUNTER_HAZARD')return R.moveHazard(game,h,cmd||{},{actor:h,commandId:'hazard-'+Date.now(),random:Math.random,...ctx});
  return baseAction.apply(this,arguments);
 };
 async function hazardAction(op,cmd,h){
  if(busy)return {error:'Finish the current Encounter first.'};busy=true;
  try{
   if(online())return await window.ascMechanics33621.command(op,cmd,h);
   const old=g.goldLedger1067||window.ascHotfix1067.ledger(g),result=await window.ascMechanics33621.command(op,cmd,h);
   if(result?.error){log(result.error);return result}
   if(result.moved){const [fx,fy]=result.from.split(',').map(Number),[x,y]=result.to.split(',').map(Number),S=window.ascPartyResourceSources1058,C=window.ascPartyResourceExtras1058,die=n=>1+Math.floor(Math.random()*n);S?.migrate?.(g);S?.witnessStart?.(g,h,{x:fx,y:fy},{x,y},die);C?.entry?.(g,h,{x:fx,y:fy},{x,y},die);C?.escortArrival?.(g,h)}
   window.ascHotfix1067.ledger(g,old,{source:'Encounter hazard',hero:h,cardId:result?.reward?'EN052':null,detail:op});mpScheduleState();return result;
  }finally{busy=false;render()}
 }
 function tileKeyFor(h){const p=heroPos(h);return p&&p.x+','+p.y}
 function destination(args){const x=args[0],y=args[1];if(typeof x==='string'&&x.includes(','))return x;if(x&&typeof x==='object'&&Number.isFinite(Number(x.x))&&Number.isFinite(Number(x.y)))return x.x+','+x.y;if(Number.isFinite(Number(x))&&Number.isFinite(Number(y)))return x+','+y;return null}
 let choosingHazard=false;
 async function chooseHazardOptions(current,choose){
  if(choosingHazard||busy||!current())return null;
  choosingHazard=true;
  const controller=new AbortController();
  const monitor=setInterval(()=>{if(!current())controller.abort()},100);
  try{
   const result=await choose(controller.signal);
   return current()&&!controller.signal.aborted?result:null;
  }finally{clearInterval(monitor);controller.abort();choosingHazard=false}
 }
 async function moveThroughHazard(h,from,to){
  const current=encounterChoiceCurrent(()=>tileKeyFor(h)===from&&g.phase==='Hero Phase'&&R.tax(g,from,to).cost>0);
  const entry=await chooseHazardOptions(current,async signal=>{
   const chosen={};
   if(g.tiles[to]?.id==='L043'){
    chosen.fog=await window.ascGameChoice.choose({title:'Foggy Meadow',message:'Choose a Hidden Movement benefit.',
     options:[{id:'Hidden',label:'Gain Hidden'},{id:'Armor',label:'Gain +1 Armor'}],signal});
    if(!chosen.fog||!current())return null;
   }
   const thorne=heroPos('Thorne');
   if(partyHeroes().includes('Thorne')&&!heroDefeated('Thorne')&&thorne&&thorne.x+','+thorne.y===to&&
      g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)
    chosen.wildGrowth=await window.ascGameChoice.confirm({title:'Wild Growth',acceptLabel:'Gain Regenerating',declineLabel:'Decline Wild Growth',signal});
   return chosen;
  });
  if(!entry||!current())return;
  const result=await hazardAction('MOVE_ENCOUNTER_HAZARD',{tileKey:to,entryChoices:{[h]:entry}},h);
  if(result?.moved){
   await window.ascHealingSummons33627?.resolvePassives?.(h);
   if(result.entryReceipt)await window.ascHealingSummons33627?.processEntry?.(result.entryReceipt);
  }
  return result;
 }
 for(const name of ['move','moveLyra','moveSeraphine','runtimeHeroMove']){
  const orig=window[name];if(typeof orig!=='function')continue;
  window[name]=function(){
   const h=name==='moveLyra'?'Lyra':name==='moveSeraphine'?'Seraphine':controlledHero();
   const to=destination(arguments),from=tileKeyFor(h);
   if(!to||!from||!R.tax(g,from,to).cost)return orig.apply(this,arguments);
   return moveThroughHazard(h,from,to);
  };
 }
 async function clearHazardToken(token,hero,site){
  const lastFracture=()=>{
   const row=g.encounterHazards1070?.[token.receipt];
   return row?.source==='EN052'&&row.tokens.length===1;
  };
  const current=encounterChoiceCurrent(()=>tileKeyFor(hero)===site&&g.phase==='Hero Phase'&&
   R.hazardsAt(g,site).some(option=>option.id===token.id&&option.receipt===token.receipt));
  if(!current()||choosingHazard||busy)return;
  let reward;
  if(lastFracture()){
   reward=await chooseHazardOptions(current,signal=>window.ascGameChoice.choose({title:'Fractures',
    message:'Choose the reward for clearing the last Fracture.',
    options:R.hazardClearRewardOptions1070(g,token),signal}));
   if(!reward||!current()||!lastFracture())return;
  }
  return hazardAction('CLEAR_ENCOUNTER_HAZARD',{tokenId:token.id,reward},hero);
 }
 function hazardUI(){
  try{
   const host=document.querySelector('#attack')?.parentElement;if(!host||!g)return;
   let panel=document.getElementById('encounterHazards1070');
   if(!panel){panel=document.createElement('div');panel.id='encounterHazards1070';host.appendChild(panel)}
   const hero=controlledHero(),site=tileKeyFor(hero),tokens=R.hazardsAt(g,site);
   panel.replaceChildren();
   for(const token of tokens){
    const line=document.createElement('div'),fire=token.kind==='cart-fire';
    line.textContent=fire?'Burning Cart Fire Token ':((token.kind==='cave-in'?'Cave-In':token.kind==='fracture'?'Fracture':'Flooded Passage')+' — movement +1 Action ');
    if(token.kind!=='flood-exit'){
     const clear=document.createElement('button');clear.type='button';
     clear.textContent=fire?'Extinguish Fire Token (1 Action)':'Clear (1 Action)';
     clear.disabled=busy||choosingHazard||g.phase!=='Hero Phase'||boundRoom()&&(!online()||hero!==mpRole);
     clear.onclick=()=>clearHazardToken(token,hero,site);
     line.appendChild(clear);
    }
    panel.appendChild(line);
   }
   panel.hidden=!tokens.length;
  }catch(error){console.warn('Encounter hazard UI',error)}
 }
 const ownerHazardViews=new WeakMap();
 const encounterOwnerButtons=new WeakMap();
 function ownerHazardUI(){
  const host=document.querySelector('#attack')?.parentElement;if(!host||!g)return;
  let panel=document.querySelector('.hazard-owner-choice1070');
  if(!panel){panel=document.createElement('div');panel.className='hazard-owner-choice1070';host.appendChild(panel)}
  const connected=online(),socket=connected?mpSocket:null;
  const rows=(connected?window.ascHazardEncounterPending1070?.()||[]:[]).map(pending=>{
   const ownerChoice=pending.wardenPatrol1061||pending.crownWhispers1061||pending.floodedPassage1061||pending.healingSpring1061;
   const options=ownerChoice?[]:R.hazardOwnerOptions(g,pending,mpRole);
   return {pending,ownerChoice,options,selected:pending.hazardChoices1070?.[mpRole]};
  });
  const signature=JSON.stringify([connected?mpRoom:null,connected?mpRole:null,g.round,g.phase,busy,
   rows.map(({pending,ownerChoice,options,selected})=>[
    pending.hero,pending.encounterSerial33621,pending.card.id,pending.card.name,pending.severity,ownerChoice,options,selected,
   ])]);
  const last=ownerHazardViews.get(panel);
  if(last&&last.socket===socket&&last.signature===signature)return;
  panel.replaceChildren();
  for(const {pending,options,selected} of rows){
   if(pending.wardenPatrol1061){wardenPatrolControl(panel,pending);continue}
   if(pending.crownWhispers1061){crownWhispersControls(panel,pending);continue}
   if(pending.floodedPassage1061){floodedPassageControls(panel,pending);continue}
   if(pending.healingSpring1061){healingSpringControls(panel,pending);continue}
   if(!options.length)continue;
   const line=document.createElement('div');line.textContent=pending.card.name+' · '+mpRole+' ';
   for(const option of options){
    if(option.value==='withdraw'&&selected!=='offer')continue;
    const button=document.createElement('button');button.type='button';button.textContent=option.label;
    if(pending.card.id==='EN046')button.dataset.screeBoneChoice1071='true';
    button.disabled=busy||selected===option.value||R.phoenixHeartEncounter?.(pending)&&options.some(value=>value.value===selected)||g.phase!=='Hero Phase';
    button.setAttribute('aria-pressed',String(selected===option.value));
    button.onclick=async()=>{
     busy=true;render();
     try{
      const ack=await window.ascExplorationCommand33615('HAZARD_OWNER_CHOICE_1070',{
       encounterActor:pending.hero,encounterSerial33621:pending.encounterSerial33621,choice:option.value,
      },true);
      if(!ack||ack.rejected)log(ack?.reason||'The room did not commit this choice.');
      else applyEncounterAck(ack);
     }finally{busy=false;render()}
    };
    line.appendChild(button);
   }
   panel.appendChild(line);
  }
  ownerHazardViews.set(panel,{socket,signature});
 }
 function wardenPatrolControl(panel,pending){
  const recipient=pending.wardenPatrol1061.recipient;
  encounterDiscardControl(panel,pending,recipient,{
   title:'Warden Patrol',status:`${heroDisplayName(recipient)} must discard one card.`,
   buttonLabel:'Choose a card to discard',message:'Choose one card to discard.',replyKey:'wardenPatrolReply1061',
   privateOffer:row=>row.wardenPatrol1061?.[R.wardenPatrolPrivateKey],
  });
 }
 function crownWhispersControls(panel,pending){
  const title=pending.card.name;
  const alternate=R.omenDiscardAlternative(pending)||'Lose Inspired';
  const message=alternate==='No effect'?'You may discard one card.':`Discard one card or ${alternate.toLowerCase()}.`;
  const buttonLabel=title==='The Crown Whispers'?'Answer Crown Whispers':`Answer ${title}`;
  for(const {hero,done} of pending.crownWhispers1061.recipients){
   if(done)continue;
   encounterDiscardControl(panel,pending,hero,{
    title,status:alternate==='Lose Inspired'?`${heroDisplayName(hero)} must choose one card or lose Inspired.`:
     `${heroDisplayName(hero)} must make their discard choice.`,
    buttonLabel,message,replyKey:'crownWhispersReply1061',
    privateOffer:row=>row.crownWhispers1061?.recipients.find(recipient=>recipient.hero===hero&&!recipient.done)?.[R.crownWhispersPrivateKey],
   });
  }
 }
 function floodedPassageControls(panel,pending){
  for(const {hero,done} of pending.floodedPassage1061.recipients){
   if(done)continue;
   encounterDiscardControl(panel,pending,hero,{
    title:'Flooded Passage',status:`${heroDisplayName(hero)} must choose how to cross.`,
    buttonLabel:'Choose how to cross',message:'Discard one Consumable or Crafting Material, or suffer 1 damage.',
    replyKey:'floodedPassageReply1061',
    privateOffer:row=>row.floodedPassage1061?.recipients.find(recipient=>recipient.hero===hero&&!recipient.done)?.[R.floodedPassagePrivateKey],
   });
  }
 }
 function healingSpringControls(panel,pending){
  for(const {hero,done} of pending.healingSpring1061.recipients){
   if(done)continue;
   encounterDiscardControl(panel,pending,hero,{
    title:'Healing Spring',status:`${heroDisplayName(hero)} may remove Poisoned.`,
    buttonLabel:'Choose whether to remove Poisoned',message:'Choose whether to remove Poisoned from your Hero.',
    replyKey:'healingSpringReply1061',
    privateOffer:row=>row.healingSpring1061?.recipients.find(recipient=>recipient.hero===hero&&!recipient.done)?.[R.healingSpringPrivateKey],
   });
  }
 }
 function ownsEncounterControl(button,hero){
  const offer=encounterOwnerButtons.get(button);
  return !!offer&&button.isConnected&&!button.disabled&&offer.recipient===hero&&offer.current();
 }
 function encounterDiscardControl(panel,pending,recipient,control){
  const privateOffer=control.privateOffer(pending);
  const line=document.createElement('div');
  line.textContent=`${control.title} · ${control.status} `;
  panel.appendChild(line);
  if(!privateOffer?.token||recipient!==mpRole)return;
  const button=document.createElement('button');button.type='button';button.textContent=control.buttonLabel;
  button.disabled=busy||g.phase!=='Hero Phase';
  const {token,options}=privateOffer;
  const room=mpRoom,socket=mpSocket,round=g.round,phase=g.phase,scope=window.ascEnemyWorld1074.scope(g);
  const current=()=>online()&&mpJoinReady&&mpRoom===room&&mpSocket===socket&&mpRole===recipient&&
   g?.round===round&&g.phase===phase&&window.ascEnemyWorld1074.scope(g)===scope&&
   window.ascHazardEncounterPending1070?.().some(row=>row.hero===pending.hero&&row.card?.id===pending.card?.id&&
    row.encounterSerial33621===pending.encounterSerial33621&&control.privateOffer(row)?.token===token);
  encounterOwnerButtons.set(button,{recipient,current});
  button.onclick=async()=>{
   if(busy||!current())return;
   const controller=new AbortController(),monitor=setInterval(()=>{if(!current())controller.abort()},100);
   busy=true;render();
   try{
    const selected=await window.ascGameChoice.choose({title:control.title,message:control.message,
     options:options.map((option,index)=>({id:String(index),label:option.label})),cancelLabel:'Choose later',signal:controller.signal});
    if(selected===null||!current()||!options[selected])return;
    const ack=await window.ascExplorationCommand33615('ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621,
     [control.replyKey]:{actor:pending.hero,token,discard:options[selected].value}},true);
    if(!ack||ack.rejected)log(ack?.reason||`The room did not save the ${control.title} choice.`);
    else applyEncounterAck(ack);
   }finally{clearInterval(monitor);controller.abort();busy=false;render()}
  };
  line.appendChild(button);
 }
 function settleSolo(completedRound){
  if(boundRoom())return [];
  const prior=g.goldLedger1067,awards=R.settleHazardCombat(g,{completedRound,
   drawLoot:(game,hero,tile)=>drawLootForHero(hero,{tile,tags:['Exploration']})?.id});
  const paid=awards.find(award=>award.gold>0);
  if(paid)window.ascHotfix1067.ledger(g,prior,{source:'Encounter reward',hero:paid.hero,cardId:paid.cardId,detail:paid.name});
  return awards;
 }
 let startingCrossing=false;
 function followCrossing(){
  if(startingCrossing||busy||g.phase!=='Hero Phase'||pEnc||pLoc||pSearch||boundRoom()&&!online())return;
  const offer=R.hazardFollowUp(g);if(!offer)return;
  const hero=R.hazardFollowUpHero(g,offer),position=hero&&heroPos(hero);
  if(!position||online()&&hero!==mpRole)return;
  startingCrossing=true;
  queueMicrotask(()=>{
   try{
    if(!online()&&!(g.encDeck?.length||g.encDiscard?.length)){
     R.completeHazardFollowUp(g,offer.id);log('Flooded Crossing: no further Travel Encounter remains.');mpScheduleState();return;
    }
    if(online()||g.campaign?.activeEvent!=='WE004')window.startEncounter('Flooded Crossing Follow-up',{...position,hero,crossingFollowUp1070:offer.id,searchRewardFollowUp1061:offer.serial});
    if(!online()){
     R.completeHazardFollowUp(g,offer.id);mpScheduleState();
    }
   }finally{startingCrossing=false}
  });
 }
 function sewerLootChoiceCurrent(hero,receipt,item){
  const round=g.round,room=mpRoom,socket=mpSocket,scope=window.ascEnemyWorld1074.scope(g),hosted=boundRoom();
  return ()=>g?.round===round&&g.phase==='Hero Phase'&&window.ascEnemyWorld1074.scope(g)===scope&&boundRoom()===hosted&&
   (!hosted||online()&&mpJoinReady&&mpRoom===room&&mpSocket===socket&&mpRole===hero)&&
   R.beastRewardOffers(g,hero).some(row=>row.id===receipt&&row.lootName===item&&row.loot);
 }
 async function claimBeast(h,receipt,choice){
  if(busy)return;
  busy=true;
  try{
   if(boundRoom()&&!online())return log('Reconnect to claim the Encounter reward.');
   const cmd={receipt,choice};
   const offer=R.beastRewardOffers(g,h).find(entry=>entry.id===receipt);
   if(!offer)return;
   if(choice==='loot'&&offer.recipients){
    const current=offer.lootName?sewerLootChoiceCurrent(h,receipt,offer.lootName):
     encounterChoiceCurrent(()=>R.beastRewardOffers(g,h).some(entry=>entry.id===receipt));
    cmd.recipient=await window.ascGameChoice.choose({title:offer.name,
     message:offer.lootName?`Choose a Hero to receive ${offer.lootName}.`:
      `Choose a Hero to receive the ${offer.lootType||'Crafting Material'}.`,
     options:offer.recipients.map(hero=>({id:hero,label:heroDisplayName(hero)})),cancelLabel:'Cancel'});
    if(cmd.recipient===null||!current())return;
   }
   let result;
   if(online())result=await window.ascMechanics33621.command('CLAIM_BEAST_ENCOUNTER_1061',cmd,h);
   else{
    const before=g.goldLedger1067||window.ascHotfix1067.ledger(g);
    result=R.claimBeastReward(g,h,cmd);
    if(!result.error){
     const reward=result.beastReward;
     window.ascHotfix1067.ledger(g,before,{source:'Encounter reward',hero:h,cardId:reward.cardId,detail:reward.name});
     mpScheduleState();
    }
   }
   if(result?.error)log(result.error);
  }finally{busy=false;render()}
 }
 let wolfPackPicker;
 function roomWolfPackLoss(){
  if(!online()||!mpJoinReady||g?.phase!=='Hero Phase'||window.ascRoomTurn33618?.state()?.resolving||
     window.ascEnemyImmediateWorker1074||!window.ascGameChoice)return null;
  return R.pendingWolfPackLoss(g,mpRole);
 }
 function roomWolfPackLossUI(){
  const loss=roomWolfPackLoss();
  if(wolfPackPicker&&(!loss||wolfPackPicker.lossId!==loss.id||wolfPackPicker.socket!==mpSocket)){
   wolfPackPicker.controller.abort();
   wolfPackPicker=null;
  }
  if(!loss||wolfPackPicker)return;
  const options=R.wolfPackConsumables(g,mpRole).map(({id,name,qty})=>({id,label:name,description:`${qty} carried`}));
  if(!options.length)return;
  const picker={lossId:loss.id,socket:mpSocket,controller:new AbortController(),hero:mpRole};
  wolfPackPicker=picker;
  queueMicrotask(async()=>{
   try{
    const itemId=await window.ascGameChoice.choose({title:'Wolf Pack — Discard a Consumable',
     message:`${heroDisplayName(picker.hero)} must discard one carried Consumable before recovering.`,
     options,cancelLabel:null,signal:picker.controller.signal});
    if(itemId===null||wolfPackPicker!==picker||picker.socket!==mpSocket||mpRole!==picker.hero||
       roomWolfPackLoss()?.id!==picker.lossId)return;
    const result=await window.ascMechanics33621.command(R.wolfPackDiscardOp,{lossId:picker.lossId,itemId},picker.hero);
    if(result?.error&&online()&&picker.socket===mpSocket)mpSend('REQUEST_STATE',{});
   }finally{
    if(wolfPackPicker===picker)wolfPackPicker=null;
   }
  });
 }
 const renderedBeastReward=new WeakMap();
 function beastRewardUI(){
  const host=document.querySelector('#attack')?.parentElement;if(!host||!g)return;
  let panel=document.getElementById('beastEncounterReward1061');
  if(!panel){panel=document.createElement('div');panel.id='beastEncounterReward1061';host.appendChild(panel)}
  const h=boundRoom()?mpRole:controlledHero(),offers=R.beastRewardOffers(g,h),webs=R.spiderWebs(g,h);
  const snapshot=JSON.stringify([h,mpRoom,g.round,g.phase,busy,online(),window.ascRoomTurn33618?.state()?.turnHero,
   heroActionCount(h),offers,webs.map(row=>row.id)]);
  if(renderedBeastReward.get(panel)===snapshot)return;
  renderedBeastReward.set(panel,snapshot);
  panel.replaceChildren();panel.hidden=!offers.length&&!webs.length;
  for(const offer of offers){
   const line=document.createElement('div');line.textContent=`${offer.name} reward `;
   const options=[['gold',`Gain ${offer.gold} Gold`],['loot',offer.lootLabel||'Draw one source-matched Loot card']];
   if(offer.unavailableLabel)options.push(['unavailable',offer.unavailableLabel]);
   for(const [choice,label] of options){
    if(choice==='gold'&&offer.gold==null)continue;
    const button=document.createElement('button');button.textContent=label;
    button.disabled=busy||g.phase!=='Hero Phase'||boundRoom()&&!online()||choice==='loot'&&!offer.loot||choice==='unavailable';
    if(offer.lootName){
     const current=sewerLootChoiceCurrent(h,offer.id,offer.lootName);
     encounterOwnerButtons.set(button,{recipient:h,current});
    }
    if(choice!=='unavailable')button.onclick=()=>claimBeast(h,offer.id,choice);
    line.appendChild(button);
   }
   panel.appendChild(line);
  }
  for(const row of webs){
   const button=document.createElement('button');button.textContent='Clear Spider Webs (1 Action)';
   button.disabled=busy||g.phase!=='Hero Phase'||boundRoom()&&(!online()||window.ascRoomTurn33618?.state()?.turnHero!==h)||heroActionCount(h)<1;
   button.onclick=()=>hazardAction('CLEAR_BEAST_WEBS_1061',{receipt:row.id},h);panel.appendChild(button);
  }
 }
 function scoutPatrolUI(){
  const host=document.getElementById('attack')?.parentElement;
  if(!host||!scout||typeof g==='undefined'||!g)return;
  let panel=host.querySelector('[data-scout-patrol-choice]');
  if(!panel){panel=document.createElement('div');panel.dataset.scoutPatrolChoice='';host.appendChild(panel)}
  const hero=boundRoom()?mpRole:controlledHero(),offer=scout.offer(g,hero);
  panel.replaceChildren();panel.hidden=!offer;
  if(!offer)return;
  const watchtower=offer.cardId==='EN022';
  const title=document.createElement('span');title.textContent=watchtower?
   'Watchtower Patrol · '+offer.cards.join(' → '):'Scout Patrol · top Encounter: '+offer.top;
  panel.appendChild(title);
  const orders=watchtower?(offer.cards.length===2?[['keep','Keep order'],['swap','Swap cards']]:[['keep','Continue']]):
   [['keep','Keep on top'],['bottom','Put on bottom']];
  for(const [choice,label] of orders){
   const button=document.createElement('button');
   button.type='button';button.textContent=label;
   button.disabled=busy||g.phase!=='Hero Phase'||boundRoom()&&!online();
   button.onclick=async()=>{
    if(busy)return;
    busy=true;render();
    const args={receipt:offer.id,expected:offer.expected,choice};
    try{
     if(online()){
      const ack=await window.ascExplorationCommand33615('SCOUT_PATROL_TOP_CARD_1061',args,true);
      if(ack&&!ack.rejected)applyEncounterAck(ack);
      else if(ack?.reason)log(ack.reason);
     }else{
      const result=scout.choose(g,hero,args);
      if(result.error)log(result.error);
      else mpScheduleState();
     }
    }finally{busy=false;render()}
   };
   panel.appendChild(button);
  }
 }
 const originalRender=window.render;if(typeof originalRender==='function')window.render=function(){
  if(typeof g!=='undefined'&&g&&!boundRoom()){
   window.ascMerchantTerrainRules33627?.completeGuardedOffer(g);
   const scoutPaid=scout?.settle(g).find(row=>row.gold>0);
   if(scoutPaid)window.ascHotfix1067.ledger(g,g.goldLedger1067,{source:'Encounter reward',hero:scoutPaid.hero,cardId:scoutPaid.cardId,detail:scoutPaid.name});
   const prior=g.goldLedger1067;
   const award=R.settleBeastRewards(g).find(result=>result.gold>0);
   if(award)window.ascHotfix1067.ledger(g,prior,{source:'Encounter reward',hero:award.hero,cardId:award.cardId,detail:award.name||'Beastmaster Hunt'});
   for(const row of searchGold?.settle(g)||[])recordSearchGold(row,g.goldLedger1067);
  }
  const result=originalRender.apply(this,arguments);hazardUI();beastRewardUI();roomWolfPackLossUI();scoutPatrolUI();undertowControl();ownerHazardUI();followCrossing();return result;
 };
 const originalBusy=window.busy;
 if(typeof originalBusy==='function')window.busy=function(){return scout?.watchtowerPending(g)||originalBusy.apply(this,arguments)};
 const button=document.getElementById('resolveEnc');if(button)button.onclick=()=>window.resolveEnc();
 async function useRelayApproach(hero,choice){
  const result=await hazardAction(window.ascLocationQuestRules33627.q027RelayOp,choice,hero);
  if(result?.moved){
   await window.ascHealingSummons33627?.resolvePassives?.(hero);
   if(result.entryReceipt)await window.ascHealingSummons33627?.processEntry?.(result.entryReceipt);
  }
  return result;
 }
 window.ascEncounterEffectsRuntime1070={ready:()=>installed,pending:()=>busy,settleSolo,useRelayApproach,ownsEncounterControl};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
