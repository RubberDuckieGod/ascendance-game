/* Ascendance v10.74 — pure, shared v10.59 Enemy ability rules.
 *
 * UMD: ascEnemyAbilities1074 / require('./enemy-abilities-v1074.js').
 * No DOM, random source, network, timers, or mutations of caller-owned data.
 * ctx.enemy = {id,uid,key,hp,maxHp,attack,armor,range,move,traits,keywords,
 *              conditions,state}; ctx.heroes/enemies use the same normalized
 * identity/location fields. ctx.tiles[key] = {id,terrain,traits,edges,
 * objectives:[{id,kind,hp,key}],pieces:[]}. An edge is a neighboring key or
 * {key,blocked,fractured,flooded,mirage}; blocked edges are not legal by default.
 * ctx.scope/encounter/activationToken/phaseToken distinguish receipt lifetimes.
 * ctx.quest.id, ctx.questState, ctx.questFlags, ctx.randomRoll (1..6),
 * ctx.target, ctx.choices[abilityKey], and ctx.attack are optional inputs.
 *
 * Event hooks return {effects:[],state:{...sourceEnemyState},...scalars}. Persist
 * state on the SOURCE Enemy after a hook, then apply effects in listed order.
 * Read-only armor, attackPenalty, heroArmor, entryCost and extraActivations
 * return numbers; pacifyAllowed returns a boolean. redirectTarget returns
 * {redirectUid,ability} with ctx.enemy set to the originally proposed target.
 * Stable uid is mandatory when several instances share a printed Enemy id.
 * attackMods: attackBonus, ignoreArmor; defense: armorBonus, attackPenalty,
 * damageReduction, damageOverride, minimumHp. The adapter applies armorBonus
 * BEFORE its normal Attack damage formula and damageReduction/Override AFTER.
 * defense takes {amount,isAttack,ranged,melee,attackerId,damageType,afterDamage}
 * and is called exactly once per incoming event; afterDamage is actual lost HP.
 * actionPlan: replaceBasic, attacks:[{targetId,attackerUid,attackBonus,
 * ignoreArmor,ability,followUp}], effects. Execute each through normal Hero
 * reaction/damage handling. afterDamage may emit a single follow-up attack;
 * ctx.attack.followUp prevents recursive Mauling Assault.
 * movement: movementBonus,ignoreEngagement,ignoreTerrain,ignoreFirstDifficult,
 * ignoreFlood,ignoreFirstFlood,passBlockedConnections (0/1),freeSpecialStep,
 * ignoreSpecialStepExtraCost,specialStepTerrain ('Difficult'|'Flooded'|null).
 * E078's one blocked-or-Difficult step waives extra cost but still costs 1
 * Movement; E094's one blocked-or-Flooded step costs 0. The same specialStep
 * receipt covers either branch, so a blocked crossing cannot be followed by
 * a second terrain waiver. unitMoved receives the actual chosen step metadata.
 * forcedMoveAllowed: allowed,reason. heroRecovery: amount.
 * objectiveDamage: amount (may become 0), effects. enemyDefeat is invoked once
 * for the defeated source; heroDefeat is broadcast to living Enemies.
 *
 * Effects always include sourceId,sourceUid,ability,stackingKey. Hero targets
 * use targetId; Enemy targets use targetUid. Location effects use key.
 * duration: endNextHeroActivation | startNextHeroActivation |
 * startNextSourceActivation | endSourceActivation | phase | round | encounter |
 * untilRemoved | untilNextVoluntaryMove | whileTethered | untilAttackOrEngaged.
 * A duration is stamped with round,phaseToken,activationToken by emit().
 * Named bonuses/penalties with the same stackingKey replace, never accumulate.
 *
 * EFFECT SCHEMA (adapter owns the actual state mutation and UI):
 * status {targetId|targetUid,status,duration,removalActionCost?,onApplied?}
 * removeStatus {targetId,statuses?:[],beneficial?:true,count?:1}
 * buff {targetId|targetUid,stat:attack|armor|movement|recovery,amount,duration,
 *       versusHeroId?}; heal {targetUid,amount}; damage {targetId,amount,
 *       damageType?,unavoidable?}
 * movePenalty {targetId,amount,nextMoveOnly:true,duration}
 * suppressDefense {targetId,duration}; suppressFreeMove {targetId,duration}
 * actionLoss {targetId,amount,timing:now|nextHeroTurnStartAfterGain}
 * discard {targetId,count}; endMovement {targetId,duration:round}
 * choice {targetId,prompt,options:[{id,label,effects:[concrete effects]}]}
 * moveHero|moveEnemy {targetId|targetUid,fromKey,toKey,ignoreEngagement?,
 *       ignoreTerrain?,noReactions?,forced?,maxSteps:1}
 * immediateAttack {attackerUid,targetId,attackBonus,followUp?,ignoreArmor?}
 * immediateActivation {targetUid}; setState {targetUid,values}
 * piece {kind,key,hp?,armor?,duration,hostile?,destructible?,...printed fields}
 * removePiece {pieceId?,key,kind,sourceUid?}
 * spawn {enemyId,count,key,definition?,summoned?,noXp?,noLoot?,duration?}
 * removeEnemy {targetUid}; expire {duration,targetUid?,stackingKey?}
 * tether {targetId,targetUid,status:Restrained,releasePrevious:true}; releaseTether
 * {targetId,targetUid}; quest {event,...}; pendingStatusRoll {targetUid,status,
 * threshold:5,sides:6,receiptKey}; preventStatus {targetId,status}.
 *
 * Constrict: apply status normally with Hero immunities/prevention. Only on
 * successful application call afterApply(ctx,effect,true); its tether plan then
 * replaces the previous victim. failed status application creates no tether.
 * heroActivationStart(ctx,hero), unitMoved(ctx,unit,fromKey), statusRemoved,
 * afterAttack, receivedDamage, phaseEnd and encounterEnd are supplementary
 * hooks for hazards/tethers, post-Attack movement, threshold events and cleanup.
 * Each piece keeps its sourceUid so those hooks can resolve ownership safely.
 * pieceEvent is global: call once per event with all pieces in ctx.tiles, even
 * after a creator dies. pieceEvent/pieceAction return state:null; never replace
 * an unrelated source's persisted state with their result.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ascEnemyAbilities1074=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';

 const VERSION='10.74';
 const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
 const num=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
 const eid=e=>String(e?.id||e?.enemyId||e?.workbookId||'');
 const uid=e=>String(e?.uid||e?.roomEnemyId3301||e?.instanceId||eid(e));
 const alive=e=>e&&num(e.hp,1)>0&&!e.defeated;
 const same=(a,b)=>!!a&&!!b&&String(a.key)===String(b.key);
 const words=x=>(Array.isArray(x)?x.join(' '):String(x||'')).toLowerCase();
 const tagged=(e,re)=>re.test(words([e?.traits,e?.keywords,e?.type,e?.enemyType]));
 const has=(e,status)=>(e?.conditions||[]).some(v=>words(typeof v==='string'?v:v?.name||v?.id)===words(status));
 const allEnemies=c=>(c.enemies||[c.enemy]).filter(alive);
 const others=c=>allEnemies(c).filter(e=>uid(e)!==uid(c.enemy));
 const heroes=c=>(c.heroes||[]).filter(h=>alive(h)&&h.targetable!==false&&!has(h,'Hidden')&&!has(h,'Stealthed')&&!has(h,'Stealth'));
 const allHeroes=c=>(c.heroes||[]).filter(alive);
 const here=(c,units,key=c.enemy.key)=>units.filter(e=>String(e.key)===String(key));
 const tile=(c,key=c.enemy.key)=>c.tiles?.[key]||{};
 const terrain=(c,key,re)=>re.test(words([tile(c,key).terrain,tile(c,key).traits,tile(c,key).name]));
 const round=c=>String(c.round??0);
 const phase=c=>String(c.phaseToken??(round(c)+':'+(c.phase||'World Phase')));
 const encounter=c=>String(c.encounter?.id??c.encounter??c.scope?.encounter??c.quest?.id??'encounter');
 const activation=c=>String(c.activationToken??c.enemy?.state?.activationSerial??0);
 const neighbors=(c,key,blocked=false)=>Array.from(new Set((tile(c,key).edges||tile(c,key).neighbors||[]).map(e=>typeof e==='string'?{key:e}:e).filter(e=>e&&e.key!=null&&(blocked||(!e.blocked&&!e.fractured))&&c.tiles?.[String(e.key)]&&tile(c,String(e.key)).revealed!==false).map(e=>String(e.key))));
 function distance(c,from,to,blocked=false){
  if(String(from)===String(to))return 0;
  const q=[[String(from),0]],seen=new Set([String(from)]);
  for(let i=0;i<q.length;i++){const [k,d]=q[i];for(const n of neighbors(c,k,blocked)){if(n===String(to))return d+1;if(!seen.has(n)){seen.add(n);q.push([n,d+1])}}}
  return Infinity;
 }
 const near=(c,a,b,n=1)=>distance(c,a.key,b.key)<=n;
 const inRange=(c,h)=>{const d=distance(c,c.enemy.key,h.key);return d<=(c.attackRange?.(c.enemy,c.enemy.key,h.key,d)??num(c.enemy.range))};
 const order=(a,b)=>String(a.id||uid(a)).localeCompare(String(b.id||uid(b)));
 const weakest=list=>list.slice().sort((a,b)=>num(a.hp)-num(b.hp)||order(a,b))[0];
 const strongest=list=>list.slice().sort((a,b)=>num(b.attack)-num(a.attack)||order(a,b))[0];
 const isAlone=(c,h)=>!allHeroes(c).some(a=>a.id!==h.id&&same(a,h));
 const isMelee=(c,target)=>c.attack?.melee!=null?!!c.attack.melee:c.attack?.ranged!=null?!c.attack.ranged:distance(c,c.enemy.key,target?.key)===0;
 function plan(c){return {effects:[],state:clone(c.enemy?.state||{})}}
 function receipt(p,key,value){p.state.receipts=p.state.receipts||{};if(p.state.receipts[key]===String(value))return false;p.state.receipts[key]=String(value);return true}
 const used=(c,key,value)=>c.enemy?.state?.receipts?.[key]===String(value);
 function effect(c,ability,type,fields={}){
  return {type,sourceId:eid(c.enemy),sourceUid:uid(c.enemy),ability:eid(c.enemy)+'.'+ability,stackingKey:eid(c.enemy)+'.'+ability,round:num(c.round),phaseToken:phase(c),activationToken:activation(c),...fields};
 }
 const emit=(p,c,ability,type,fields)=>{const e=effect(c,ability,type,fields);p.effects.push(e);return e};
 const heroStatus=(p,c,a,h,status,duration='endNextHeroActivation',extra={})=>emit(p,c,a,'status',{targetId:h.id,status,duration,...extra});
 const enemyBuff=(p,c,a,e,stat,amount,duration='phase',extra={})=>emit(p,c,a,'buff',{targetUid:uid(e),stat,amount,duration,...extra});
 const heroBuff=(p,c,a,h,stat,amount,duration='endNextHeroActivation',extra={})=>emit(p,c,a,'buff',{targetId:h.id,stat,amount,duration,...extra});
 const heal=(p,c,a,e,amount)=>emit(p,c,a,'heal',{targetUid:uid(e),amount});
 const damage=(p,c,a,h,amount,extra={})=>emit(p,c,a,'damage',{targetId:h.id,amount,...extra});
 const remove=(p,c,a,h,statuses)=>emit(p,c,a,'removeStatus',{targetId:h.id,statuses});
 const movePenalty=(p,c,a,h,duration='endNextHeroActivation')=>emit(p,c,a,'movePenalty',{targetId:h.id,amount:1,nextMoveOnly:true,duration});
 function objectiveList(c){const rows=Object.entries(c.tiles||{}).flatMap(([key,t])=>(t.objectives||[]).map(o=>({...o,key:o.key??key}))).concat(c.quest?.objectives||[]),seen=new Set();return rows.filter(o=>{const k=String(o.key)+':'+String(o.id??o.kind);if(seen.has(k))return false;seen.add(k);return o.active!==false&&!o.destroyed&&!o.completed&&(o.hp==null||num(o.hp)>0)})}
 function objectiveMatches(o,re){return re.test(words([o.kind,o.id,o.name,o.type]))}
 const guarding=(c,re=/.*/)=>objectiveList(c).some(o=>String(o.key)===String(c.enemy.key)&&objectiveMatches(o,re));
 function gate(c,q,re){
  if(c.quest?.id&&q&&c.quest.id!==q)return 0;
  const key=q+':'+re.source,gates=c.quest?.gates||{};
  if(gates[key]!=null)return Math.max(0,num(gates[key]));
  if(gates[q]!=null&&typeof gates[q]==='number')return Math.max(0,num(gates[q]));
  return objectiveList(c).filter(o=>objectiveMatches(o,re)).length;
 }
 const permits=(c,kind)=>(c.quest?.allowedPieces||[]).some(k=>words(k).replace(/[^a-z]/g,'')===words(kind).replace(/[^a-z]/g,''))||c.quest?.['allow'+kind]===true;
 function pieces(c,key,kind){return (tile(c,key).pieces||[]).filter(p=>p.kind===kind&&p.active!==false&&(p.hp==null||num(p.hp)>0))}
 const allPieces=c=>Object.entries(c.tiles||{}).flatMap(([key,t])=>(t.pieces||[]).filter(p=>p.active!==false).map(p=>({...p,key})));
 const ownedPieces=(c,kind)=>allPieces(c).filter(p=>p.kind===kind&&String(p.sourceUid)===uid(c.enemy));
 function choose(c,ability,options,prefer){
  if(!options.length)return null;const wanted=c.choices?.[ability]??c.choices?.[eid(c.enemy)+'.'+ability];
  return options.find(o=>String(o.id??o.key??uid(o))===String(wanted))||(prefer?prefer(options):options.slice().sort(order)[0]);
 }
 function destination(c,from,target,away=false,extra={}){
  let ns=neighbors(c,from,!!extra.ignoreBlocked);
  if(extra.unoccupied)ns=ns.filter(k=>!allEnemies(c).some(e=>String(e.key)===k)&&!allHeroes(c).some(h=>String(h.key)===k));
  if(extra.terrain){const preferred=ns.filter(k=>terrain(c,k,extra.terrain));if(preferred.length)ns=preferred}
  if(target)ns.sort((a,b)=>(away?-1:1)*(distance(c,a,target.key)-distance(c,b,target.key))||a.localeCompare(b));else ns.sort();
  return ns[0]??null;
 }
 function moveHero(p,c,a,h,to,extra={}){if(to!=null&&String(to)!==String(h.key))emit(p,c,a,'moveHero',{targetId:h.id,fromKey:h.key,toKey:to,maxSteps:1,forced:true,...extra})}
 function moveEnemy(p,c,a,e,to,extra={}){if(to!=null&&String(to)!==String(e.key))emit(p,c,a,'moveEnemy',{targetUid:uid(e),fromKey:e.key,toKey:to,maxSteps:1,...extra})}
 function firstTarget(c,range=num(c.enemy.range)){return heroes(c).filter(h=>distance(c,c.enemy.key,h.key)<=range).sort((a,b)=>distance(c,c.enemy.key,a.key)-distance(c,c.enemy.key,b.key)||order(a,b))[0]}
 function allyCommand(p,c,a,predicate,mode='either',adjacentOnly=false,rangeOverride=null){
  const list=others(c).filter(e=>predicate(e)&&(adjacentOnly?distance(c,c.enemy.key,e.key)===1:rangeOverride!=null?distance(c,c.enemy.key,e.key)<=rangeOverride:inRange(c,e)));
  const ally=choose(c,a,list);
  if(!ally)return;
  const targets=heroes(c).filter(h=>distance(c,ally.key,h.key)<=num(ally.range)).sort(order);
  const choice=c.choices?.[a+'.mode'];
  if(mode!=='move'&&targets.length&&choice!=='move'){
   emit(p,c,a,'immediateAttack',{attackerUid:uid(ally),targetId:targets[0].id,attackBonus:mode==='attackFull'?0:-1});
  }else{
   const target=heroes(c).slice().sort((x,y)=>distance(c,ally.key,x.key)-distance(c,ally.key,y.key)||order(x,y))[0];
   moveEnemy(p,c,a,ally,destination(c,ally.key,target),{commanded:true});
  }
 }
 function optionalChoice(p,c,a,h,options,prompt){emit(p,c,a,'choice',{targetId:h.id,prompt,options:options.map(o=>({...o,effects:o.effects.map(e=>effect(c,a,e.type,{targetId:h.id,...e}))}))})}
 function discardOrDamage(p,c,a,h,amount){optionalChoice(p,c,a,h,[{id:'discard',label:'Discard 1 card',effects:[{type:'discard',count:1}]},{id:'damage',label:'Suffer '+amount+' damage',effects:[{type:'damage',amount}]}],'Choose a card discard or damage.')}
 function phaseStart(c){
  const p=plan(c),id=eid(c.enemy);
  if(!receipt(p,'phaseStart',phase(c)))return p;
  if(id==='E008')for(const e of others(c).filter(e=>tagged(e,/goblin/)&&near(c,c.enemy,e)))enemyBuff(p,c,'BeatOfWar',e,'movement',1);
  if(id==='E019'){
   const ally=choose(c,'DarkRitual',others(c).filter(e=>tagged(e,/goblin/)&&near(c,c.enemy,e)));
   if(ally){const stat=c.choices?.['DarkRitual.stat']==='armor'?'armor':'attack';enemyBuff(p,c,'DarkRitual',ally,stat,2,'phase',{stackingKey:'E019.DarkRitual.'+stat})}
  }
  if(id==='E031'){
   const ally=choose(c,'BlessingOfTheWild',others(c).filter(e=>tagged(e,/beast/)&&near(c,c.enemy,e)),weakest);
   if(ally){heal(p,c,'BlessingOfTheWild',ally,2);enemyBuff(p,c,'BlessingOfTheWild',ally,'armor',1)}
  }
  if(id==='E047'){
   const h=weakest(heroes(c));
   if(h)p.state.markedTargetId=h.id;
  }
  if(id==='E049'&&receipt(p,'UnwillingVessel',round(c))){
   p.state.crownStrain=num(p.state.crownStrain)+1;
   emit(p,c,'UnwillingVessel','quest',{event:'crownStrain',amount:1,total:p.state.crownStrain,mayAdvance:p.state.crownStrain>=3});
  }
  return p;
 }
 function actionPlan(c,target){
  const p=plan(c),id=eid(c.enemy),h=target&&heroes(c).some(x=>x.id===target.id)&&inRange(c,target)?target:firstTarget(c);
  p.replaceBasic=false;p.attacks=[];
  const a=(hero,bonus=0,ability='BasicAttack',extra={})=>{if(hero)p.attacks.push({targetId:hero.id,attackerUid:uid(c.enemy),attackBonus:bonus,ability:id+'.'+ability,...extra})};
  const replace=()=>{p.replaceBasic=true};
  const use=ability=>c.choices?.[ability]!=='basic'&&c.choices?.[id+'.'+ability]!=='basic';
  const curses={E005:['CrudeHex',['Weakened']],E017:['VileHex',['Weakened','Vulnerable']],E019:['CurseOfWeakness',['Weakened','Vulnerable']],E035:['BlackWaxHex',['Weakened']],E081:['RootSnare',['Rooted']]};
  if(curses[id]&&h){const [name,statuses]=curses[id];if(use(name)&&statuses.some(s=>!has(h,s))){replace();for(const s of statuses)heroStatus(p,c,name,h,s)}}
  if(id==='E006'&&use('HoldTheLine')){
   const ally=choose(c,'HoldTheLine',others(c).filter(e=>same(e,c.enemy)&&tagged(e,/goblin/)&&!has(e,'Guarded')));
   if(ally){replace();emit(p,c,'HoldTheLine','status',{targetUid:uid(ally),status:'Guarded',duration:'startNextSourceActivation'})}
  }
  if(id==='E007'&&use('CrackTheWhip')){
   const ally=choose(c,'CrackTheWhip',others(c).filter(e=>same(e,c.enemy)&&tagged(e,/beast/)&&heroes(c).some(h=>distance(c,e.key,h.key)<=num(e.range))));
   if(ally){replace();const th=heroes(c).filter(h=>distance(c,ally.key,h.key)<=num(ally.range)).sort(order)[0];emit(p,c,'CrackTheWhip','immediateAttack',{attackerUid:uid(ally),targetId:th.id,attackBonus:0})}
  }
  if(id==='E008'&&use('RallyTheTribe')){
   const allies=others(c).filter(e=>same(e,c.enemy)&&tagged(e,/goblin/)).sort(order).slice(0,2);
   if(allies.length){replace();for(const e of allies)enemyBuff(p,c,'RallyTheTribe',e,'attack',1)}
  }
  const placements={E012:['SetSnare','Snare'],E014:['FireBomb','Fire'],E016:['ConstructBarricade','Barricade'],E023:['MassiveWeb','WebZone']};
  if(placements[id]){
   const [name,kind]=placements[id],keys=id==='E016'?[String(c.enemy.key)]:[String(c.enemy.key),...neighbors(c,c.enemy.key)];
   const choices=keys.filter(k=>!pieces(c,k,kind).length).map(key=>({key,id:key}));
   const preferred=h&&choices.find(x=>String(x.key)===String(h.key));
   const place=choose(c,name,choices,x=>preferred||x[0]);
   if(place&&use(name)){
    replace();const props={kind,key:place.key,duration:'encounter'};
    if(id!=='E014')props.maxPerLocation=1;
    if(id==='E012')Object.assign(props,{entryDamage:2,consumeOnEntry:true,endMovement:true});
    if(id==='E014')Object.assign(props,{entryDamage:2,activationDamage:2,damageType:'Fire'});
    if(id==='E016')Object.assign(props,{goblinArmor:2,entryActionCost:1,removalActionCost:1,forcedEntryFree:true});
    if(id==='E023')Object.assign(props,{endMovement:true,heroArmor:-1,removalActionCost:1});
    emit(p,c,name,'piece',props);
   }
  }
  if(id==='E022'&&use('WebShot')){
   const th=target&&heroes(c).some(x=>x.id===target.id)&&near(c,c.enemy,target)?target:firstTarget(c,1);
   if(th&&!has(th,'Rooted')){replace();heroStatus(p,c,'WebShot',th,'Rooted','endNextHeroActivation',{removalActionCost:1})}
  }
  if(id==='E026'&&use('EchoScreech')&&here(c,allHeroes(c)).length){
   replace();for(const th of here(c,allHeroes(c)))heroBuff(p,c,'EchoScreech',th,'attack',-1);
  }
  if(id==='E030'){
   replace();const local=here(c,heroes(c));
   if(c.choices?.SweepingHeads===true||local.length>2){for(const th of local)a(th,0,'SweepingHeads')}
   else if(h){a(h,0,'ManyHeads');const second=heroes(c).find(x=>x.id===c.choices?.['ManyHeads.secondTarget']&&inRange(c,x))||h;a(second,0,'ManyHeads')}
  }
  if(id==='E031'&&use('NaturesWrath')){
   const keys=Object.keys(c.tiles||{}).filter(key=>distance(c,c.enemy.key,key)<=num(c.enemy.range)&&here(c,allHeroes(c),key).length);
   const selected=choose(c,'NaturesWrath',keys.map(key=>({id:key,key})),list=>list.slice().sort((a,b)=>here(c,allHeroes(c),b.key).length-here(c,allHeroes(c),a.key).length||a.key.localeCompare(b.key))[0]);
   if(selected){replace();for(const th of here(c,allHeroes(c),selected.key)){damage(p,c,'NaturesWrath',th,3,{damageType:'Nature'});if(terrain(c,selected.key,/forest/))heroStatus(p,c,'NaturesWrath',th,'Rooted')}}
  }
  if(id==='E038'&&h&&num(h.actions)>-1&&num(h.actions)<=1&&use('Arrest')){replace();heroStatus(p,c,'Arrest',h,'Restrained')}
  if(id==='E046'&&h&&use('CommandKneel')&&!used(c,'CommandKneel',encounter(c))){
   receipt(p,'CommandKneel',encounter(c));replace();optionalChoice(p,c,'CommandKneel',h,[{id:'discard',label:'Discard 1 card',effects:[{type:'discard',count:1}]},{id:'stunned',label:'Become Stunned',effects:[{type:'status',status:'Stunned',duration:'endNextHeroActivation'}]}],'Discard 1 card or become Stunned.');
  }
  if(id==='E048'&&use('ShatterFaith')){
   replace();for(const th of here(c,allHeroes(c)))emit(p,c,'ShatterFaith','removeStatus',{targetId:th.id,beneficial:true,count:1});
   a(strongest(heroes(c).filter(th=>inRange(c,th))),0,'ShatterFaith');
  }
  if(id==='E053'&&use('SetCharge')&&!used(c,'SetCharge',encounter(c))&&!pieces(c,c.enemy.key,'Charge').length){
   replace();receipt(p,'SetCharge',encounter(c));emit(p,c,'SetCharge','piece',{kind:'Charge',key:c.enemy.key,duration:'encounter',dueRound:num(c.round)+1,createdPhase:phase(c),detonationDamage:2,structuralHazard:true,maxPerLocation:1});
  }
  if(id==='E055'&&use('RunePulse')&&!used(c,'RunePulse',encounter(c))&&here(c,allHeroes(c)).length){
   replace();receipt(p,'RunePulse',encounter(c));for(const th of here(c,allHeroes(c))){damage(p,c,'RunePulse',th,1,{unavoidable:true});remove(p,c,'RunePulse',th,['Guarded'])}
  }
  if(id==='E072'&&h&&use('ChokingSpores')){replace();remove(p,c,'ChokingSpores',h,['Guarded']);heroBuff(p,c,'ChokingSpores',h,'attack',-1)}
  if(id==='E079'&&use('BloomBurst')&&here(c,allHeroes(c)).length){replace();for(const th of here(c,allHeroes(c)))damage(p,c,'BloomBurst',th,1,{unavoidable:true})}
  if(id==='E085'&&use('CommandFlowering')&&!used(c,'CommandFlowering',encounter(c))){
   const key=neighbors(c,c.enemy.key).find(k=>terrain(c,k,/blighted|hollow/));
   if(key){replace();receipt(p,'CommandFlowering',encounter(c));emit(p,c,'CommandFlowering','spawn',{enemyId:'E069',count:1,key})}
  }
  if(id==='E091'&&h&&use('SaltCurse')){replace();remove(p,c,'SaltCurse',h,['Guarded']);heroBuff(p,c,'SaltCurse',h,'recovery',-1)}
  if(id==='E098'&&h&&use('Undertow')){const to=destination(c,h.key,null,false,{terrain:/flood|sea/});if(to){replace();moveHero(p,c,'Undertow',h,to)}}
  const multi={E050:['Crownstorm',false],E066:['FurnaceSweep',true],E068:['MoltenCrown',false],E082:['SweepingLimbs',true],E084:['CathedralSweep',true],E087:['FloweringStorm',false],E106:['CrushingTide',false],E121:['SolarBreath',true],E123:['ZenithSweep',true],E125:['CoronaStorm',false]};
  if(multi[id]){
   const [name,local]=multi[id],list=heroes(c).filter(th=>local?same(th,c.enemy):inRange(c,th)).sort((a,b)=>(a.id===h?.id?-1:b.id===h?.id?1:order(a,b)));
   if(list.length&&use(name)){replace();for(const th of list.slice(0,2))a(th,-1,name)}
  }
  if(id==='E102'&&!h&&!here(c,heroes(c)).length){const th=firstTarget(c,1);if(th){replace();a(th,-1,'Reach',{range:1})}}
  if(!p.replaceBasic){
   const wolf=c.spiritWolf&&inRange(c,c.spiritWolf)?c.spiritWolf:null;
   const visibleInRange=hero=>(c.allowInvisibleTargets||!has(hero,'Invisible'))&&inRange(c,hero);
   // Printed Hero priorities and replacement abilities are resolved first.
   // A reachable, visible Wolf also means an Invisible Hero is not alone.
   const basic=wolf&&(!h||!visibleInRange(h))?heroes(c).filter(visibleInRange).sort((a,b)=>
    distance(c,c.enemy.key,a.key)-distance(c,c.enemy.key,b.key)||order(a,b))[0]:h;
   if(basic)a(basic);
   else if(wolf)a(wolf,0,'BasicAttack',{targetKind:'spiritWolf'});
  }
  return p;
 }
 function attackMods(c,target){
  const p=plan(c),id=eid(c.enemy),en=c.enemy,s=p.state,local=others(c).filter(e=>same(e,en)),moved=num(s.moved??en.movedThisActivation),first=num(s.attackCount)===0;
  const targetIsHero=target&&target.kind!=='spiritWolf';
  p.attackBonus=0;p.ignoreArmor=0;p.damageBonus=0;
  const add=(n,a)=>{p.attackBonus+=n;(p.abilities||(p.abilities=[])).push(id+'.'+a)};
  if(id==='E001'&&!local.length)add(1,'RecklessAssault');
  if(id==='E002'&&local.some(e=>tagged(e,/goblin/)))add(1,'VolleyFire');
  if(id==='E004'){add(local.filter(e=>tagged(e,/goblin/)).length,'Swarm');if(target&&distance(c,en.key,target.key)>0)p.attackBonus+=1}
  if(id==='E009'&&num(en.hp)<=4)add(2,'BloodFrenzy');
  if(id==='E013'&&moved>=2)add(2,'RideDown');
  if(id==='E020'&&others(c).some(e=>tagged(e,/beast/)&&near(c,en,e)))add(1,'PackHunter');
  if(id==='E024'&&moved>=2)add(2,'BoarCharge');
  if(id==='E025'&&num(en.hp)<=10)add(2,'TerritorialFury');
  if(id==='E033'){if(local.some(e=>tagged(e,/criminal|cult/)))add(1,'MobTactics');if(targetIsHero&&isAlone(c,target)&&!used(c,'CheapShot',activation(c))){add(1,'CheapShot');receipt(p,'CheapShot',activation(c))}}
  if(id==='E034'&&!moved)add(1,'TakeTheShot');
  if(id==='E036'&&targetIsHero&&!allEnemies(c).some(e=>uid(e)!==uid(en)&&same(e,target))&&!used(c,'HiddenBlade',encounter(c))){add(2,'HiddenBlade');receipt(p,'HiddenBlade',encounter(c))}
  if(id==='E037'&&has(target,'Guarded'))p.ignoreArmor+=1;
  if(id==='E039'&&first&&s.beganUnderground&&s.beganUnengaged)add(1,'FromBelow');
  if(id==='E041'&&targetIsHero&&terrain(c,target.key,/open ground/))add(1,'Deadeye');
  if(id==='E044'&&s.challengeTargetId===target?.id)add(1,'HollowChallenge');
  if(id==='E047'){
   if(s.markedTargetId===target?.id)add(2,'ChooseTheVictim');
   if(targetIsHero&&isAlone(c,target)&&!used(c,'ExecutionersOpening',round(c))){p.ignoreArmor+=1;receipt(p,'ExecutionersOpening',round(c))}
  }
  if(id==='E051'&&local.some(e=>eid(e)==='E051'))add(1,'PackHunger');
  if(id==='E052'&&moved>0)add(1,'CrushingLunge');
  if(id==='E057'&&targetIsHero&&allPieces(c).some(x=>String(x.key)===String(target.key)&&/cave.?in|fracture/i.test(x.kind)))add(1,'MiningSwing');
  if(id==='E058'&&s.fracturedStalkerAttack1070)add(1,'BrokenDeepsFracture');
  if(id==='E058'&&!used(c,'FromTheDark',encounter(c))){if(s.beganUnengaged)add(1,'FromTheDark');receipt(p,'FromTheDark',encounter(c))}
  if(id==='E065'&&target&&(target.discardedThisRound===true||String(target.discardedRound)===round(c)))add(1,'EchoOfFailure');
  if(id==='E069'&&local.some(e=>eid(e)==='E069'))add(1,'Swarm');
  if(id==='E070'){if(first&&local.some(e=>tagged(e,/beast|blighted/)))add(1,'Rotfang');if(moved>=2)p.ignoreArmor+=1}
  if(id==='E073'&&targetIsHero&&isAlone(c,target)&&!used(c,'BriarShot',encounter(c))){p.ignoreArmor+=1;receipt(p,'BriarShot',encounter(c))}
  if(id==='E078'&&moved>0)add(1,'AntlerRend');
  if(id==='E088'&&local.some(e=>tagged(e,/drowned/)))add(1,'Swarm');
  if(id==='E089'&&moved>=2)add(1,'ReefLeap');
  if(id==='E090'&&first&&s.enteredHeroLocation)p.ignoreArmor+=1;
  if(id==='E093'&&!here(c,allHeroes(c)).length&&!has(en,'Stunned')&&!has(en,'Rooted'))add(1,'BlackpowderShot');
  if(id==='E096'&&local.some(e=>eid(e)==='E096'))add(1,'Choir');
  if(id==='E101'&&target&&terrain(c,target.key,/coast|sea|storm/))add(1,'ArcFlash');
  if(id==='E107'&&moved>=2)add(1,'DuneRush');
  if(id==='E109'&&terrain(c,en.key,/solar|heat/))add(1,'SunfireBlade');
  if(id==='E112'){if(target&&terrain(c,target.key,/desert|solar/))p.ignoreArmor+=1;if(!here(c,allHeroes(c)).length)add(1,'HighGround')}
  const auraTotals=new Map();
  for(const source of others(c)){
   const sid=eid(source),d=distance(c,en.key,source.key);let name=null,amount=1;
   if(sid==='E006'&&d===0&&tagged(en,/goblin/))name='CommandTheWarband';
   if(sid==='E010'&&d<=1&&tagged(en,/goblin/))name='ForTheTribe';
   if(sid==='E032'&&d<=1&&tagged(en,/goblin/)){name='KingOfTheHorde';amount=d===0?2:1}
   if(sid==='E046'&&d<=1&&tagged(en,/cult|veil/))name='VoiceOfTheCrown';
   if(sid==='E054'&&d===0&&tagged(en,/ashen compact/)&&terrain(c,source.key,/forge/))name='StokeTheRelay';
   if(sid==='E067'&&d<=1&&tagged(en,/ashen compact|construct/))name='ForgeLord';
   if(sid==='E085'&&d<=1&&tagged(en,/blighted|spirit/))name='VoiceOfBloom';
   if(sid==='E099'&&d===0&&tagged(en,/drowned/))name='ChoirRise';
   if(sid==='E104'&&d<=1&&tagged(en,/drowned|sea/))name='CallTempest';
   if(name)auraTotals.set(sid+'.'+name,Math.max(auraTotals.get(sid+'.'+name)||0,amount));
  }
  for(const value of auraTotals.values())p.attackBonus+=value;
  if(tagged(en,/goblin/)&&pieces(c,en.key,'TribalTotem').some(x=>num(x.hp)>0))p.attackBonus+=1;
  if(id==='E029'&&targetIsHero)for(const e of others(c).filter(e=>tagged(e,/beast/)&&near(c,en,e)))enemyBuff(p,c,'CoordinatedHunt',e,'attack',1,'phase',{versusHeroId:target.id,stackingKey:'E029.CoordinatedHunt.'+target.id});
  if(id==='E004')emit(p,c,'ScoutAhead','removeStatus',{targetUid:uid(en),statuses:['Hidden']});
  if(c.preview){p.state=clone(c.enemy.state||{});p.effects=[]}
  return p;
 }
 function armor(c,attack={}){
  const en=c.enemy,id=eid(en),local=others(c).filter(e=>same(e,en));let bonus=0;
  if(id==='E018'&&local.some(e=>tagged(e,/leader|boss/)))bonus++;
  if(id==='E040'&&attack.isAttack&&!used(c,'BoneDiscipline',round(c))&&local.some(e=>tagged(e,/undead/)))bonus++;
  if(id==='E066'&&c.quest?.id==='Q033'){
   if(gate(c,'Q033',/forge.?node/)>0)bonus++;
   else if((c.quest.objectives||[]).some(o=>objectiveMatches(o,/forge.?node/)))bonus-=2;
  }
  if(id==='E084')bonus+=gate(c,'Q045',/feeding.?root/);
  if(id==='E123')bonus+=Math.floor(gate(c,'Q069',/eclipse.?anchor/)/2);
  const names=new Set();
  for(const source of others(c)){
   const sid=eid(source),d=distance(c,en.key,source.key);
   if(sid==='E038'&&d===0&&tagged(en,/cult/)&&tagged(en,/leader|boss/))names.add('ShieldTheConspiracy');
   if(sid==='E048'&&d<=1&&tagged(en,/cult/))names.add('FirstMask');
   if(sid==='E059'&&d===0&&tagged(en,/ashen compact/))names.add('ShieldWall');
   if(sid==='E060'&&d===0&&tagged(en,/ashen compact/))names.add('IronDiscipline');
  }
  bonus+=names.size;
  if(tagged(en,/goblin/)&&pieces(c,en.key,'Barricade').length)bonus+=2;
  return bonus;
 }
 function attackPenalty(c,attack={}){
  const id=eid(c.enemy);
  if(id==='E110'&&attack.isAttack&&!used(c,'Afterimage',round(c)))return 1;
  if(id==='E115'&&attack.isAttack&&attack.attackerKind!=='enemy'&&!used(c,'ForeseenBlow',round(c)))return 1;
  return 0;
 }
 function redirectTarget(c,attack={}){
  if(attack.redirected||!attack.isAttack||!tagged(c.enemy,/leader|boss/))return {redirectUid:null};
  const guard=others(c).filter(e=>eid(e)==='E018'&&same(e,c.enemy)&&!has(e,'Hidden')&&!has(e,'Stealthed')&&!has(e,'Stealth')).sort((a,b)=>num(b.hp)-num(a.hp)||uid(a).localeCompare(uid(b)))[0];
  return {redirectUid:guard?uid(guard):null,ability:guard?'E018.ShieldTheChieftain':null};
 }
 const FLOORS={
  E050:['Q024',/crown.?ward/,1,'EternalVessel'],E056:['Q027',/relay.?anchor/,12,'RelayBound'],
  E060:['Q030',/chain.?lock/,14,'ChainBound'],E067:['Q036',/mountain.?ward/,14,'WorldforgeHarness'],
  E068:['Q036',/mountain.?ward/,18,'EternalForge'],E074:['Q039',/root.?vein/,12,'VeinBound'],
  E077:['Q042',/thorn.?ward/,13,'WardBound'],E086:['Q048',/bloom.?root/,15,'BloomBound'],
  E087:['Q048',/bloom.?root/,20,'EndlessRoot'],E097:['Q051',/bell.?lock/,13,'LockBound'],
  E100:['Q054',/choir.?bell/,14,'BellBound'],E105:['Q060',/deep.?chain/,16,'DeepBound'],
  E106:['Q060',/deep.?chain/,1,'EndlessDeep'],E115:['Q063',/solar.?seal/,15,'SealBound'],
  E120:['Q066',/mirror.?ward/,16,'WardBound'],E124:['Q072',/solar.?crown.?ward/,18,'CrownBound'],
  E125:['Q072',/solar.?crown.?ward/,1,'CrownEternal']
 };
 function defense(c,attack={}){
  const p=plan(c),id=eid(c.enemy),amount=Math.max(0,num(attack.amount));
  p.damageReduction=0;p.damageOverride=null;p.minimumHp=0;
  if(id==='E061'&&/fire/i.test(String(attack.damageType||''))){p.damageOverride=0;return p}
  const floor=FLOORS[id];if(floor&&gate(c,floor[0],floor[1])>0)p.minimumHp=Math.min(num(c.enemy.hp),floor[2]);
  const reduce=(a,n,condition=true,scope=round(c))=>{if(condition&&amount>0&&receipt(p,a,scope))p.damageReduction+=n};
  if(id==='E015')reduce('VeteranWarrior',2,!!attack.isAttack);
  if(id==='E024'&&amount>0&&/world|enemy/i.test(c.phase||'')){
   const phaseId=phase(c);if(p.state.thickHidePhase!==phaseId){p.state.thickHidePhase=phaseId;p.state.thickHideEvents=0}
   if(num(p.state.thickHideEvents)<2){p.state.thickHideEvents=num(p.state.thickHideEvents)+1;p.damageReduction++}
  }
  if(id==='E031'&&attack.isAttack&&amount>0&&receipt(p,'EtherealForm',round(c)))p.damageOverride=0;
  if(id==='E044')reduce('TombGuard',2,guarding(c));
  if(id==='E049')reduce('FracturedWill',2,attack.isAttack&&amount>=5);
  if(id==='E055')reduce('AnchoredFrame',2,guarding(c,/relay.?anchor|forge/));
  if(id==='E059')reduce('BraceTheLine',1,guarding(c));
  if(id==='E062')reduce('ForgedPlate',1);
  if(id==='E075'&&attack.isAttack&&attack.melee&&receipt(p,'BriarArmor',round(c)))p.damageReduction++;
  if(id==='E080')reduce('HollowGuard',2,guarding(c));
  if(id==='E082')reduce('ThornCarapace',2);
  if(id==='E092')reduce('BarnaclePlate',2);
  if(id==='E108'&&attack.isAttack&&attack.ranged&&receipt(p,'GlassCarapace',round(c)))p.damageReduction++;
  if(id==='E110'&&attack.isAttack)receipt(p,'Afterimage',round(c));
  if(id==='E111')reduce('BuriedFrame',2);
  if(id==='E115'&&attack.isAttack&&attack.attackerKind!=='enemy')receipt(p,'ForeseenBlow',round(c));
  if(id==='E117')reduce('SunforgedPlate',2);
  if(id==='E119')reduce('RoyalGuard',2,guarding(c,/ward|crown/));
  if(id==='E122')reduce('EclipsePlate',2);
  return p;
 }
 function receivedDamage(c,attack={}){
  const p=plan(c),id=eid(c.enemy),amount=Math.max(0,num(attack.afterDamage??attack.amount)),attacker=allHeroes(c).find(h=>h.id===attack.attackerId);
  if(amount>0&&/fire/i.test(String(attack.damageType||'')))p.state.fireSinceActivation=true;
  if(id==='E032'&&num(c.enemy.hp)>0&&num(c.enemy.hp)<=14&&!p.state.lastStand){
   p.state.lastStand=true;emit(p,c,'TheKingsLastStand','immediateActivation',{targetUid:uid(c.enemy)});
  }
  if(id==='E040'&&amount>0&&attack.isAttack&&others(c).some(e=>same(e,c.enemy)&&tagged(e,/undead/)))receipt(p,'BoneDiscipline',round(c));
  if(id==='E036'&&attack.isAttack&&attack.completed!==false&&!c.quest?.preventEnemyMove&&!used(c,'Vanish',encounter(c))){
   const to=destination(c,c.enemy.key,attacker,true);if(to){receipt(p,'Vanish',encounter(c));moveEnemy(p,c,'Vanish',c.enemy,to,{ignoreEngagement:true,free:true})}
  }
  if(id==='E047'&&amount>0&&!used(c,'SmokeAndMirrors',round(c))){
   const to=destination(c,c.enemy.key,attacker,true);if(to){receipt(p,'SmokeAndMirrors',round(c));moveEnemy(p,c,'SmokeAndMirrors',c.enemy,to,{ignoreEngagement:true,free:true})}
  }
  if(id==='E066'&&attack.isAttack&&amount>=6&&receipt(p,'Overheat',round(c)))for(const h of here(c,allHeroes(c)))damage(p,c,'Overheat',h,1);
  if(id==='E071'&&amount>=5&&receipt(p,'SporeBurst',round(c)))for(const h of here(c,allHeroes(c)))discardOrDamage(p,c,'SporeBurst',h,1);
  if(id==='E116'&&amount>=5&&attacker&&receipt(p,'GlassBody',round(c)))damage(p,c,'GlassBody',attacker,1);
  if(id==='E120'&&attack.isAttack&&amount>=6&&attacker&&receipt(p,'NoonReflection',round(c)))damage(p,c,'NoonReflection',attacker,1);
  return p;
 }
 function afterDamage(c,target,amount){
  const p=plan(c),id=eid(c.enemy);if(!target||num(amount)<=0||target.kind==='boneServant'||target.boneServant)return p;
  if(id==='E011')emit(p,c,'DirtyTricks','suppressDefense',{targetId:target.id,duration:'startNextHeroActivation'});
  if(id==='E020')movePenalty(p,c,'HamstringBite',target);
  if(id==='E021'&&num(c.enemy.state?.moved)>=2)heroStatus(p,c,'SavagePounce',target,'Knocked Down','untilRemoved');
  if(id==='E022')heroStatus(p,c,'VenomousBite',target,'Poisoned','untilRemoved');
  if(id==='E023'){
   const poisoned=c.attack?.targetWasPoisoned??has(target,'Poisoned');heroStatus(p,c,'ParalyzingVenom',target,'Poisoned','untilRemoved');
   if(poisoned)heroStatus(p,c,'ParalyzingVenom',target,'Stunned');
  }
  if(id==='E024'&&num(c.enemy.state?.moved)>=2)moveHero(p,c,'BoarCharge',target,destination(c,target.key));
  if(id==='E025'&&!c.attack?.followUp&&!used(c,'MaulingAssault',activation(c))){receipt(p,'MaulingAssault',activation(c));emit(p,c,'MaulingAssault','immediateAttack',{attackerUid:uid(c.enemy),targetId:target.id,attackBonus:-1,followUp:true})}
  if(id==='E027'){
   heroStatus(p,c,'VenomousFangs',target,'Poisoned','untilRemoved');
   heroStatus(p,c,'Constrict',target,'Restrained','whileTethered',{removalActionCost:1,onApplied:'Constrict',stackingKey:'E027.Constrict.'+uid(c.enemy)});
  }
  if(id==='E028')heroStatus(p,c,'RendingClaws',target,'Bleeding','untilRemoved');
  if(id==='E029'){heroStatus(p,c,'CripplingBite',target,'Vulnerable');movePenalty(p,c,'CripplingBite',target)}
  if((id==='E010'||id==='E032')&&isMelee(c,target))moveHero(p,c,id==='E010'?'CrushingBlow':'CrushingCommand',target,destination(c,target.key));
  if(id==='E034')emit(p,c,'SuppressingBolt','suppressFreeMove',{targetId:target.id,duration:'endNextHeroActivation'});
  if(id==='E039')heroStatus(p,c,'FilthBite',target,'Poisoned');
  if(id==='E041')movePenalty(p,c,'PinningShot',target);
  if(id==='E042')emit(p,c,'ColdTouch','actionLoss',{targetId:target.id,amount:1,timing:'nextHeroTurnStartAfterGain',duration:'startNextHeroActivation'});
  if(id==='E045')remove(p,c,'UnmakeCourage',target,['Inspired','Guarded']);
  if(id==='E056'&&permits(c,'CaveIn')&&receipt(p,'Hammerfall',round(c)))emit(p,c,'Hammerfall','piece',{kind:'CaveIn',key:target.key,duration:'encounter'});
  if(id==='E074')remove(p,c,'RottingSlam',target,['Inspired']);
  if(id==='E077'&&receipt(p,'GraspingCrown',round(c)))heroStatus(p,c,'GraspingCrown',target,'Rooted');
  if(id==='E080'&&has(target,'Inspired'))emit(p,c,'SpiritLash','discard',{targetId:target.id,count:1});
  if(id==='E083')emit(p,c,'WitheringTouch','removeStatus',{targetId:target.id,beneficial:true,count:1});
  if(id==='E086'&&receipt(p,'WitherBlessing',round(c)))remove(p,c,'WitherBlessing',target,['Guarded','Inspired']);
  if(id==='E092')movePenalty(p,c,'CrushingGrip',target,'untilNextVoluntaryMove');
  if(id==='E100'&&receipt(p,'CrushingChorus',round(c)))remove(p,c,'CrushingChorus',target,['Guarded']);
  if(id==='E102')movePenalty(p,c,'Grapple',target);
  if(id==='E105'&&receipt(p,'BlackTideCutlass',round(c)))remove(p,c,'BlackTideCutlass',target,['Inspired']);
  if(id==='E108')heroBuff(p,c,'VenomTail',target,'recovery',-1);
  if(id==='E124'&&receipt(p,'SunfallBrand',round(c)))remove(p,c,'SunfallBrand',target,['Guarded','Inspired']);
  return p;
 }
 function veilStepBeforeAttack(c,target){
  const p=plan(c),from=c.enemy.key;
  if(eid(c.enemy)!=='E045'||p.state.specialStepUsed||num(p.state.attackCount)>0||!target||
     !here(c,allHeroes(c)).length||c.blockers?.some(piece=>piece.key===from&&piece.hp>0)||
     actionPlan(c,target).attacks.length)return p;
  const reachable=heroes(c).filter(hero=>Number.isFinite(distance(c,from,hero.key)));
  if(reachable.length===1&&reachable[0].id===target.id&&neighbors(c,from).includes(String(target.key))){
   moveEnemy(p,c,'VeilStep',c.enemy,target.key,{ignoreEngagement:true,ignoreTerrain:true,specialStep:true,preAttackVeilStep:true});
  }
  return p;
 }
 function afterAttack(c,target){
  const p=plan(c),id=eid(c.enemy),damageDone=num(c.attack?.damage??c.attack?.afterDamage),local=here(c,heroes(c)).filter(h=>h.id!==target?.id);
  p.state.attackCount=num(p.state.attackCount)+1;
  const nearest=heroes(c).slice().sort((a,b)=>distance(c,c.enemy.key,a.key)-distance(c,c.enemy.key,b.key)||order(a,b))[0];
  const leave=(a,extra={})=>moveEnemy(p,c,a,c.enemy,destination(c,c.enemy.key,nearest,true),extra);
  if(id==='E013'&&damageDone>0&&isMelee(c,target))leave('HitAndRun',{ignoreEngagement:true,noReactions:true});
  if(id==='E026'&&damageDone>0)leave('FlybyAttack',{ignoreEngagement:true});
  if(id==='E045'&&!p.state.specialStepUsed){leave('VeilStep',{ignoreEngagement:true,ignoreTerrain:true,specialStep:true});if(p.effects.length)p.state.specialStepUsed=true}
  if(id==='E053')leave('CutAndRun');
  if(id==='E058'){
   delete p.state.fracturedStalkerAttack1070;
   if(!local.length)leave('SlipAway');
  }
  if(id==='E073'&&!here(c,heroes(c)).length)leave('FadeToGreen');
  if(id==='E089'&&!here(c,heroes(c)).length&&terrain(c,c.enemy.key,/coast|sea/))leave('Submerge');
  if(id==='E052'&&target&&num(c.attack?.beforeArmor)>=4&&permits(c,'CaveIn'))emit(p,c,'Stonebreaker','piece',{kind:'CaveIn',key:target.key,duration:'encounter'});
  return p;
 }
 function forcedMoveAllowed(c){
  const p=plan(c),id=eid(c.enemy),byHero=c.forcedMove?.byHero!==false;p.allowed=true;
  const block=a=>{p.allowed=false;p.reason=id+'.'+a};
  if(['E084','E095','E103','E114','E123'].includes(id))block('Immovable');
  if(!byHero)return p;
  if(id==='E062'&&terrain(c,c.enemy.key,/forge|worldforge/))block('ProgrammedGuard');
  if(id==='E075'&&guarding(c))block('RootedStance');
  if(id==='E111'&&guarding(c))block('GuardianProtocol');
  if(tagged(c.enemy,/goblin/)&&allEnemies(c).some(e=>eid(e)==='E018'&&same(e,c.enemy)))block('E018.HoldTheLine');
  const once={E057:'Stonebound',E071:'Massive',E090:'SaltGrip'};
  if(once[id]&&p.allowed&&receipt(p,once[id],round(c)))block(once[id]);
  if(p.allowed&&others(c).some(e=>eid(e)==='E064'&&same(e,c.enemy))&&receipt(p,'E064.HoldTheLine',round(c)))block('E064.HoldTheLine');
  return p;
 }
 function objectiveDamage(c,obj={}){
  const p=plan(c),id=eid(c.enemy),amount=Math.max(0,num(obj.amount??c.attack?.amount));
  p.amount=amount;p.damageBonus=0;p.armorBonus=0;
  const byEnemy=c.attackerKind==='enemy'||c.attack?.attackerKind==='enemy';
  if(byEnemy){
   if(c.quest?.id==='Q052'&&id==='E095'&&String(obj.key)===String(c.enemy.key)&&objectiveMatches(obj,/breakwater.?section/)&&amount>0&&receipt(p,'SeawallGuard',round(c)))p.amount=0;
   else if(id==='E016'&&/objective|structure|destructible/i.test(words([obj.kind,obj.type])||'objective')){p.damageBonus=2;p.amount+=2}
   return p;
  }
  const hero=allHeroes(c).find(h=>h.id===(obj.attackerId??c.attack?.attackerId??c.attackerId));
  if(id==='E038'&&String(obj.key)===String(c.enemy.key))p.armorBonus=1;
  const guards={E095:[/breakwater/,'SeawallGuard'],E103:[/chain|anchor/,'ChainGuard'],E114:[/seal|ward/,'SealGuard']};
  if(guards[id]&&String(obj.key)===String(c.enemy.key)&&objectiveMatches(obj,guards[id][0])&&amount>0&&receipt(p,guards[id][1],round(c)))p.amount=0;
  if(id==='E063'&&hero&&amount>0&&String(obj.key)===String(c.enemy.key)&&receipt(p,'ResonantWard',round(c)))damage(p,c,'ResonantWard',hero,1);
  return p;
 }
 function objectiveAfterDamage(c,obj={}){
  const p=plan(c),id=eid(c.enemy),amount=Math.max(0,num(obj.afterDamage??obj.amount));
  const hero=allHeroes(c).find(h=>h.id===(obj.attackerId??c.attack?.attackerId??c.attackerId));
  const pulses={E068:[/mountain.?ward/,'Heartquake',null],E087:[/bloom.?root/,'FeedingPulse','L161'],E106:[/chain/,'Heartshock','L198'],E125:[/ward/,'BurningHalo','L235']};
  if(pulses[id]&&amount>0&&objectiveMatches(obj,pulses[id][0])&&receipt(p,pulses[id][1],round(c))){
   const [re,a,location]=pulses[id],victim=location?choose(c,a,allHeroes(c).filter(h=>tile(c,h.key).id===location)):hero;
   if(victim)damage(p,c,a,victim,1);
  }
  return p;
 }
 function heroRecovery(c,h,amount){
  const p=plan(c),id=eid(c.enemy);p.amount=Math.max(0,num(amount));if(!same(h,c.enemy)||p.amount<=0)return p;
  if(id==='E079')p.amount=Math.max(0,p.amount-1);
  if(id==='E099'&&(c.heroes||[]).some(x=>x.id===h.id)&&receipt(p,'FuneralVerse',round(c)))p.amount=Math.max(0,p.amount-1);
  if(id==='E118'&&receipt(p,'EclipseVeil',round(c)))p.amount=Math.max(0,p.amount-1);
  return p;
 }
 function heroEntry(c,h){
  const p=plan(c),id=eid(c.enemy);if(!same(h,c.enemy))return p;
  if(id==='E003'&&/hero/i.test(c.phase||''))enemyBuff(p,c,'BraceForCharge',c.enemy,'armor',1,'startNextSourceActivation');
  if(id==='E004')emit(p,c,'ScoutAhead','removeStatus',{targetUid:uid(c.enemy),statuses:['Hidden']});
  if(id==='E011'&&!c.noMovementReactions&&!used(c,'SmokeBomb',encounter(c))){
   const to=destination(c,c.enemy.key,h,true,{unoccupied:true});
   if(to){receipt(p,'SmokeBomb',encounter(c));moveEnemy(p,c,'SmokeBomb',c.enemy,to,{ignoreEngagement:true,free:true})}
  }
  if(id==='E050'&&receipt(p,'FracturedReality',round(c)))damage(p,c,'FracturedReality',h,1);
  if(id==='E117')heroBuff(p,c,'HeatCore',h,'recovery',-1,'round');
  return p;
 }
 function heroActivationStart(c,h){
  const p=plan(c);
  if(eid(c.enemy)==='E027'&&p.state.constrictTargetId===h.id){
   if(same(h,c.enemy)&&has(h,'Restrained')&&alive(h)&&alive(c.enemy))damage(p,c,'Constrict',h,1);
   else return releaseConstrict(c,p);
  }
  return p;
 }
 function releaseConstrict(c,p=plan(c)){
  if(p.state.constrictTargetId){emit(p,c,'Constrict','releaseTether',{targetId:p.state.constrictTargetId,targetUid:uid(c.enemy),status:'Restrained',stackingKey:'E027.Constrict.'+uid(c.enemy)});p.state.constrictTargetId=null}
  return p;
 }
 function afterApply(c,effectRecord,success){
  const p=plan(c);
  if(!success||effectRecord?.onApplied!=='Constrict'||eid(c.enemy)!=='E027')return p;
  const h=allHeroes(c).find(h=>h.id===effectRecord.targetId);
  if(!h||!same(h,c.enemy)||!alive(c.enemy))return p;
  if(p.state.constrictTargetId&&p.state.constrictTargetId!==h.id)releaseConstrict(c,p);
  p.state.constrictTargetId=h.id;
  emit(p,c,'Constrict','tether',{targetId:h.id,targetUid:uid(c.enemy),status:'Restrained',releasePrevious:true,stackingKey:'E027.Constrict.'+uid(c.enemy)});
  return p;
 }
 function statusRemoved(c,unit,status){
  const p=plan(c);
  if(eid(c.enemy)==='E027'&&unit?.id===p.state.constrictTargetId&&words(status)==='restrained')return releaseConstrict(c,p);
  return p;
 }
 function unitMoved(c,unit,fromKey,moveInfo={}){
  const p=plan(c),id=eid(c.enemy);
  if(uid(unit)===uid(c.enemy)){
   p.state.moved=num(p.state.moved)+1;
   if(moveInfo.ignoredDifficult)p.state.difficultIgnored=true;
   if(moveInfo.ignoredFlood)p.state.floodIgnored=true;
   if(moveInfo.specialStep)p.state.specialStepUsed=true;
   if(here(c,heroes(c)).length){p.state.enteredHeroLocation=true;if(id==='E004')emit(p,c,'ScoutAhead','removeStatus',{targetUid:uid(c.enemy),statuses:['Hidden']})}
   if(id==='E061'&&fromKey!=null)emit(p,c,'BurningTrail','piece',{kind:'BurningTrail',key:fromKey,entryDamage:1,consumeOnEntry:true,duration:'round'});
   if(id==='E011'&&here(c,heroes(c)).length&&!used(c,'SmokeBomb',encounter(c))){
    const to=destination(c,c.enemy.key,null,false,{unoccupied:true});if(to){receipt(p,'SmokeBomb',encounter(c));moveEnemy(p,c,'SmokeBomb',c.enemy,to,{ignoreEngagement:true,free:true})}
   }
  }
  if(id==='E027'&&p.state.constrictTargetId){
   const victim=allHeroes(c).find(h=>h.id===p.state.constrictTargetId);
   if(!victim||!same(victim,c.enemy)||!has(victim,'Restrained'))releaseConstrict(c,p);
  }
  return p;
 }
 const BENEFICIAL=new Set(['guarded','inspired','blessed','protected','barrier','resolute','hidden','stealth','stealthed','empowered','focused','regeneration','ward','unstoppable','coldproof','shockproof','venomproof','consecrated','steadfast','true sight']);
 function statusApplication(c,unit,status){
  const p=plan(c),id=eid(c.enemy);p.allowed=true;
  if(id==='E122'&&unit?.id!==id&&same(unit,c.enemy)&&words(status)==='inspired'&&!unit.immuneToEnemyAuras&&!unit.immuneToBlackSunAura&&!(unit.immunities||[]).includes('BlackSunAura')){
   p.allowed=false;emit(p,c,'BlackSunAura','preventStatus',{targetId:unit.id,status:'Inspired'});
  }
  const harmful=c.statusHarmful??!BENEFICIAL.has(words(status));
  if(id==='E109'&&uid(unit)===uid(c.enemy)&&harmful&&!used(c,'Zeal',encounter(c))){
   if(c.randomRoll==null){p.needsRoll=true;p.allowed=null;emit(p,c,'Zeal','pendingStatusRoll',{targetUid:uid(c.enemy),status,threshold:5,sides:6,receiptKey:'Zeal'})}
   else {receipt(p,'Zeal',encounter(c));p.allowed=num(c.randomRoll)<5}
  }
  return p;
 }
 function enemyDefeat(c,attacker){
  const p=plan(c),id=eid(c.enemy);
  if(id==='E027')releaseConstrict(c,p);
  if(id==='E069'&&receipt(p,'RotCloud',round(c))){const h=choose(c,'RotCloud',here(c,heroes(c)));if(h&&!has(h,'Guarded'))damage(p,c,'RotCloud',h,1)}
  if(id==='E116'&&permits(c,'Shard'))emit(p,c,'ShardStep','piece',{kind:'Shard',key:c.enemy.key,duration:'encounter',questDefined:true});
  if(eid(attacker)==='E009'){
   const to=destination(c,attacker.key);if(to)emit(p,c,'WildSwing','moveEnemy',{sourceId:'E009',sourceUid:uid(attacker),ability:'E009.WildSwing',stackingKey:'E009.WildSwing',targetUid:uid(attacker),fromKey:attacker.key,toKey:to,maxSteps:1});
  }
  return p;
 }
 function heroDefeat(c,h){
  const p=plan(c),id=eid(c.enemy);
  if(id==='E017'&&has(h,'Weakened')&&has(h,'Vulnerable'))heal(p,c,'DarkRitual',c.enemy,3);
  if(id==='E027'&&p.state.constrictTargetId===h.id)releaseConstrict(c,p);
  if((id==='E009'||id==='E037')&&String(c.attackerUid??c.attack?.attackerUid)===uid(c.enemy)){
   const next=heroes(c).filter(x=>x.id!==h.id).sort((a,b)=>distance(c,c.enemy.key,a.key)-distance(c,c.enemy.key,b.key)||order(a,b))[0];
   const to=destination(c,c.enemy.key,id==='E037'?next:null);if(to)moveEnemy(p,c,id==='E009'?'WildSwing':'BrutalAdvance',c.enemy,to);
  }
  return p;
 }
 function activationEnd(c){
  const p=plan(c),id=eid(c.enemy);
  emit(p,c,'ActivationExpiry','expire',{duration:'endSourceActivation'});
  if(id==='E010'&&others(c).filter(e=>tagged(e,/goblin/)).length<3&&!used(c,'CallReinforcements',encounter(c))){
   const key=destination(c,c.enemy.key);if(key){receipt(p,'CallReinforcements',encounter(c));emit(p,c,'CallReinforcements','spawn',{enemyId:'E001',count:2,key})}
  }
  if(id==='E032'&&others(c).filter(e=>tagged(e,/goblin/)).length<3&&!used(c,'CallTheHorde',round(c))){
   const throne=Object.entries(c.tiles||{}).find(([key,t])=>/throne room/i.test(String(t.name||''))||t.id===c.quest?.throneRoomId);
   if(throne){receipt(p,'CallTheHorde',round(c));const archer=here(c,allHeroes(c)).length>0;emit(p,c,'CallTheHorde','spawn',{enemyId:archer?'E002':'E001',variant:'Elite',printedName:archer?'Elite Goblin Archer':'Elite Goblin Raider',count:1,key:throne[0]})}
  }
  return p;
 }
 function phaseEnd(c){const p=plan(c);emit(p,c,'PhaseExpiry','expire',{duration:'phase',phaseToken:phase(c)});return p}
 function encounterEnd(c){
  const p=plan(c);if(eid(c.enemy)==='E027')releaseConstrict(c,p);
  emit(p,c,'EncounterExpiry','expire',{duration:'encounter',encounter:encounter(c)});
  return p;
 }
 const extraActivations=c=>eid(c.enemy)==='E032'&&c.enemy.state?.lastStand?2:1;
 const heroArmor=(c,h)=>pieces(c,h.key,'WebZone').length?-1:0;
 const entryCost=(c,h,key,options={})=>options.forced?0:pieces(c,key,'Barricade').length?1:0;
 function pacifyAllowed(c){return ['E081','E094'].includes(eid(c.enemy))&&(c.quest?.canPacify===true||(c.quest?.pacifiableEnemies||[]).includes(eid(c.enemy))||(c.quest?.pacifiableEnemies||[]).includes(uid(c.enemy)))}
 function pieceEvent(c,event,h){
  const p={effects:[],state:null};
  for(const piece of allPieces(c)){
   const source={...c,enemy:{id:piece.sourceId||'',uid:piece.sourceUid||'',key:piece.key,state:{}}};
   const a=piece.ability?.split('.').slice(1).join('.')||piece.kind;
   const del=()=>emit(p,source,a,'removePiece',{pieceId:piece.id,key:piece.key,kind:piece.kind,sourceUid:piece.sourceUid});
   if(event==='encounterEnd'&&piece.duration==='encounter'){del();continue}
   if(event==='phaseStart'&&piece.kind==='TribalTotem'&&num(piece.hp)>0)for(const e of allEnemies(c).filter(e=>tagged(e,/goblin/)&&String(e.key)===String(piece.key)))heal(p,source,'TotemOfTheTribe',e,1);
   if(event==='phaseEnd'){
    if(piece.kind==='Charge'&&num(c.round)>=num(piece.dueRound,Infinity)){for(const hero of here(c,allHeroes(c),piece.key))damage(p,source,'SetCharge',hero,2,{hazard:piece.structuralHazard===true});del()}
    continue;
   }
   if(event==='roundEnd'&&piece.duration==='round'){del();continue}
   if(!h||String(h.key)!==String(piece.key))continue;
   if(event==='heroEntry'){
    if(piece.kind==='Snare'){damage(p,source,'SetSnare',h,2);emit(p,source,'SetSnare','endMovement',{targetId:h.id,duration:'round'});del()}
    if(piece.kind==='Fire')damage(p,source,'FireBomb',h,2,{damageType:'Fire'});
    if(piece.kind==='WebZone')emit(p,source,'MassiveWeb','endMovement',{targetId:h.id,duration:'round'});
    if(piece.kind==='BurningTrail'){damage(p,source,'BurningTrail',h,1);del()}
   }
   if(event==='heroActivationStart'&&piece.kind==='Fire')damage(p,source,'FireBomb',h,2,{damageType:'Fire'});
  }
  if(event==='encounterEnd')for(const e of (c.enemies||[]).filter(e=>e.summoned&&e.duration==='encounter'))p.effects.push({type:'removeEnemy',targetUid:uid(e),sourceUid:e.sourceUid,sourceId:e.sourceId,ability:'Summoned.EncounterEnd',stackingKey:'Summoned.EncounterEnd'});
  return p;
 }
 function pieceAction(c,h,piece,action='remove'){
  const p={effects:[],state:null,allowed:false,cost:0};
  if(!piece||String(h.key)!==String(piece.key)||num(h.actions)<1||action!=='remove'||!['Barricade','WebZone'].includes(piece.kind))return p;
  p.allowed=true;p.cost=1;
  const source={...c,enemy:{id:piece.sourceId||'',uid:piece.sourceUid||'',key:piece.key,state:{}}};
  emit(p,source,piece.kind,'actionLoss',{targetId:h.id,amount:1,timing:'now'});
  emit(p,source,piece.kind,'removePiece',{pieceId:piece.id,key:piece.key,kind:piece.kind,sourceUid:piece.sourceUid});
  return p;
 }
 function movement(c){
  const id=eid(c.enemy),s=c.enemy.state||{},p={movementBonus:0,ignoreEngagement:false,ignoreTerrain:false,ignoreFirstDifficult:false,ignoreFlood:false,ignoreFirstFlood:false,passBlockedConnections:0,freeSpecialStep:false,ignoreSpecialStepExtraCost:false,specialStepTerrain:null};
  if(id==='E025'&&num(c.enemy.hp)<=10)p.movementBonus+=1;
  if(others(c).some(e=>eid(e)==='E007'&&near(c,c.enemy,e))&&tagged(c.enemy,/beast/))p.movementBonus+=1;
  if(['E026','E042','E083'].includes(id))p.ignoreEngagement=true;
  if(['E042','E101','E121'].includes(id))p.ignoreTerrain=true;
  if(['E040','E051','E107'].includes(id))p.ignoreFirstDifficult=!s.difficultIgnored;
  if(id==='E088')p.ignoreFirstFlood=!s.floodIgnored;
  if(id==='E098')p.ignoreFlood=true;
  if(['E065','E078','E094','E110'].includes(id)&&!s.specialStepUsed)p.passBlockedConnections=1;
  if(id==='E078'&&!s.specialStepUsed){p.ignoreSpecialStepExtraCost=true;p.specialStepTerrain='Difficult'}
  if(id==='E094'&&!s.specialStepUsed){p.freeSpecialStep=true;p.specialStepTerrain='Flooded'}
  if(id==='E045'&&!s.specialStepUsed){p.blinkStep=true;p.ignoreEngagementForSpecialStep=true;p.ignoreTerrainForSpecialStep=true}
  if(id==='E102'&&!here(c,heroes(c)).length)p.effectiveRange=1;
  return p;
 }
 function activationStart(c){
  const p=plan(c),id=eid(c.enemy),token=c.activationToken??(num(p.state.activationSerial)+1);
  if(!receipt(p,'activationStart',token))return p;
  p.state.activationSerial=num(p.state.activationSerial)+1;p.state.moved=0;p.state.attackCount=0;
  p.state.beganUnengaged=!allHeroes(c).some(h=>same(h,c.enemy));
  p.state.beganUnderground=terrain(c,c.enemy.key,/underground|crypt|sewer/);
  p.state.enteredHeroLocation=false;p.state.specialStepUsed=false;p.state.difficultIgnored=false;p.state.floodIgnored=false;
  emit(p,c,'SourceActivationExpiry','expire',{duration:'startNextSourceActivation'});
  if(id==='E003')emit(p,c,'BraceForCharge','expire',{targetUid:uid(c.enemy),stackingKey:'E003.BraceForCharge'});
  if(id==='E004'&&p.state.beganUnengaged)emit(p,c,'ScoutAhead','status',{targetUid:uid(c.enemy),status:'Hidden',duration:'untilAttackOrEngaged'});
  const healers={E005:[/goblin/,'TribalBlessing',1],E054:[/construct|ashen compact/,'FieldRepair',2],E072:[/blighted|plant/,'FungalMend',2],E091:[/drowned/,'BrineMend',2],E113:[/construct|cinder/,'SolarMend',2]};
  if(healers[id]){const [re,a,n]=healers[id],ally=choose(c,a,others(c).filter(e=>same(e,c.enemy)&&tagged(e,re)),weakest);if(ally)heal(p,c,a,ally,n)}
  if(id==='E021')for(const e of others(c).filter(e=>tagged(e,/beast/)&&near(c,c.enemy,e)))enemyBuff(p,c,'AlphasHowl',e,'attack',1);
  if(id==='E030'){if(!p.state.fireSinceActivation)heal(p,c,'Regenerate',c.enemy,3);p.state.fireSinceActivation=false}
  if(id==='E035'){const e=choose(c,'VeiledChant',others(c).filter(e=>tagged(e,/cult/)&&near(c,c.enemy,e)));if(e)enemyBuff(p,c,'VeiledChant',e,'attack',1)}
  if(id==='E043'){
   if(allEnemies(c).filter(e=>eid(e)==='E040').length<2&&receipt(p,'RaiseTheFallen',encounter(c)))emit(p,c,'RaiseTheFallen','spawn',{enemyId:'E040',count:1,key:choose(c,'RaiseTheFallen',[{key:c.enemy.key},...neighbors(c,c.enemy.key).filter(k=>terrain(c,k,/crypt/)).map(key=>({key}))]).key});
   const ally=choose(c,'BoneWard',others(c).filter(e=>same(e,c.enemy)&&tagged(e,/undead/)));
   if(ally)enemyBuff(p,c,'BoneWard',ally,'armor',1,'startNextSourceActivation');
  }
  if(id==='E044'){
   const local=here(c,heroes(c)),h=strongest(local.length?local:heroes(c).filter(h=>near(c,c.enemy,h)));
   p.state.challengeTargetId=h?.id||null;
  }
  if(id==='E048'){
   const foci=c.quest?.id==='Q021'?c.questState?.counters?.focus:undefined;
   const ritualRemains=foci==null?objectiveList(c).some(o=>objectiveMatches(o,/ritual/)):num(foci)>0;
   if(ritualRemains)for(const h of here(c,allHeroes(c)))damage(p,c,'RitualPulse',h,1,{unavoidable:true});
  }
  if(id==='E049'){
   const ally=choose(c,'RoyalCommand',others(c).filter(e=>distance(c,c.enemy.key,e.key)===1&&tagged(e,/cult|corrupt.*guard|guard.*corrupt/)));
   if(ally){const h=heroes(c).slice().sort((a,b)=>distance(c,ally.key,a.key)-distance(c,ally.key,b.key)||order(a,b))[0],to=destination(c,ally.key,h);moveEnemy(p,c,'RoyalCommand',ally,to,{commanded:true});if(h&&to!=null&&distance(c,to,h.key)<=num(ally.range))emit(p,c,'RoyalCommand','immediateAttack',{attackerUid:uid(ally),targetId:h.id,attackBonus:0})}
  }
  const decrees={E050:'SovereignsDecree',E068:'HeartsDecree',E087:'Rootmind',E106:'DeepPulse',E125:'SolarGravity'};
  if(decrees[id]){
   const a=decrees[id],hs=heroes(c).filter(h=>inRange(c,h));
   if(c.choices?.[a]==='move'&&hs.length){const h=choose(c,a+'.target',hs);moveHero(p,c,a,h,destination(c,h.key))}
   else for(const h of allHeroes(c).filter(h=>inRange(c,h))){if(id==='E068')remove(p,c,a,h,['Guarded']);else heroBuff(p,c,a,h,'attack',-1)}
  }
  if(id==='E056')allyCommand(p,c,'CommandTheForge',e=>['E053','E054','E055'].includes(eid(e)),'move',false,1);
  if(id==='E060'){
   const h=choose(c,'ReelIn',heroes(c).filter(h=>distance(c,c.enemy.key,h.key)===1));
   if(h&&!has(h,'Immovable'))moveHero(p,c,'ReelIn',h,c.enemy.key);
  }
  if(id==='E063'){const ally=choose(c,'HeartstoneChannel',others(c).filter(e=>tagged(e,/construct|ashen compact/)&&inRange(c,e)));if(ally)enemyBuff(p,c,'HeartstoneChannel',ally,'attack',1,'endSourceActivation')}
  if(id==='E064')allyCommand(p,c,'CompactOrders',e=>tagged(e,/ashen compact/),'move',true);
  const commands={E067:['CommandTheCore',e=>!tagged(e,/boss|legendary/)],E077:['ThornCommand',e=>tagged(e,/thorned circle|spirit/),'move'],E086:['VerdantCommand',e=>tagged(e,/plant|spirit|thorned circle/)],E100:['DrownedHymn',e=>tagged(e,/drowned/)],E105:['AdmiralsOrder',e=>tagged(e,/drowned|sea/)],E115:['BurningProphecy',()=>true],E120:['MirrorCommand',()=>true],E124:['RoyalDecree',e=>tagged(e,/solar|cinder/)]};
  if(commands[id]){const [a,pred,mode]=commands[id];allyCommand(p,c,a,pred,mode||'either')}
  if(id==='E074'&&allEnemies(c).filter(e=>eid(e)==='E069').length<2)emit(p,c,'Broodcall','spawn',{enemyId:'E069',count:1,key:c.enemy.key});
  if(id==='E076'){
   const patch=choose(c,'AshenGrowth',allPieces(c).filter(x=>/blight.?patch/i.test(x.kind)&&distance(c,c.enemy.key,x.key)<=num(c.enemy.range)));
   if(patch)for(const h of here(c,allHeroes(c),patch.key))damage(p,c,'AshenGrowth',h,1);
   const ally=choose(c,'CinderWard',others(c).filter(e=>same(e,c.enemy)&&tagged(e,/thorned circle/)));if(ally)enemyBuff(p,c,'CinderWard',ally,'armor',1,'startNextSourceActivation');
  }
  if(id==='E096'&&guarding(c,/bell/)){const h=choose(c,'ResonantToll',here(c,heroes(c)));if(h)discardOrDamage(p,c,'ResonantToll',h,1)}
  if(id==='E097'){
   const h=choose(c,'DrowningToll',here(c,heroes(c)));if(h){if(has(h,'Inspired'))remove(p,c,'DrowningToll',h,['Inspired']);else damage(p,c,'DrowningToll',h,1)}
   if(!allEnemies(c).some(e=>eid(e)==='E096'))emit(p,c,'SummonThrall','spawn',{enemyId:'E096',count:1,key:c.enemy.key});
  }
  if(id==='E103'){const h=choose(c,'ChainLash',heroes(c).filter(h=>distance(c,c.enemy.key,h.key)===1));if(h)moveHero(p,c,'ChainLash',h,c.enemy.key)}
  if(id==='E104'&&permits(c,'Gale')||id==='E104'&&permits(c,'Flood')){
   const key=destination(c,c.enemy.key);if(key!=null&&receipt(p,'StormSurge',encounter(c)))emit(p,c,'StormSurge','piece',{kind:permits(c,'Gale')?'Gale':'Flood',key,duration:'encounter'});
  }
  if(id==='E118'){const ally=choose(c,'BlackBlessing',others(c).filter(e=>tagged(e,/cinder|solar/)&&inRange(c,e)));if(ally)enemyBuff(p,c,'BlackBlessing',ally,'attack',1,'startNextSourceActivation')}
  if(id==='E113'){const h=choose(c,'Crownscar',heroes(c).filter(h=>inRange(c,h)));if(h){remove(p,c,'Crownscar',h,['Inspired']);heroBuff(p,c,'Crownscar',h,'attack',-1)}}
  if(id==='E019'&&!ownedPieces(c,'TribalTotem').length&&receipt(p,'TotemOfTheTribe',encounter(c)))emit(p,c,'TotemOfTheTribe','piece',{kind:'TribalTotem',key:c.enemy.key,hp:5,maxHp:5,armor:0,hostile:true,destructible:true,canMove:false,canAttack:false,duration:'encounter'});
  if(id==='E023'){
   const ns=neighbors(c,c.enemy.key);if(ns.length&&receipt(p,'BroodCall',encounter(c)))for(let i=0;i<2;i++)emit(p,c,'BroodCall','spawn',{enemyId:'E023_SPIDERLING',count:1,key:ns[i%ns.length],summoned:true,noXp:true,noLoot:true,duration:'encounter',definition:{id:'E023_SPIDERLING',name:'Spiderling',hp:2,maxHp:2,armor:0,attack:1,attackDice:'1d6',range:0,move:1,traits:'Summoned; Beast; Spider',behavior:'nearest'}});
  }
  if(id==='E028'&&allHeroes(c).some(h=>near(c,c.enemy,h))&&receipt(p,'TerrifyingRoar',encounter(c)))for(const h of allHeroes(c).filter(h=>near(c,c.enemy,h)))optionalChoice(p,c,'TerrifyingRoar',h,[{id:'action',label:'Discard 1 Action Token',effects:[{type:'actionLoss',amount:1,timing:'now'}]},{id:'damage',label:'Suffer 2 damage',effects:[{type:'damage',amount:2}]}],'Discard 1 Action Token or suffer 2 damage.');
  return p;
 }
 const source=Object.freeze({workbook:'Ascendance_v10.59_Command_Bone_Servant.xlsx',sha256:'bfbfc744b657a74422c53830d503adf32356d1a7b4701034a4985b9e5d36eb0b',sheet:'Enemies',abilityColumn:'O'});
 const contractText=
  'E001 RecklessAssault:attackMods\n'+
  'E002 VolleyFire:attackMods\n'+
  'E003 BraceForCharge:heroEntry,activationStart\n'+
  'E004 ScoutAhead:activationStart,attackMods,heroEntry,unitMoved Swarm:attackMods\n'+
  'E005 CrudeHex:actionPlan TribalBlessing:activationStart\n'+
  'E006 CommandTheWarband:attackMods HoldTheLine:actionPlan\n'+
  'E007 ReleaseTheBeasts:movement CrackTheWhip:actionPlan\n'+
  'E008 BeatOfWar:phaseStart RallyTheTribe:actionPlan\n'+
  'E009 BloodFrenzy:attackMods WildSwing:heroDefeat,enemyDefeat\n'+
  'E010 ForTheTribe:attackMods CrushingBlow:afterDamage CallReinforcements:activationEnd\n'+
  'E011 DirtyTricks:afterDamage SmokeBomb:heroEntry,unitMoved\n'+
  'E012 SetSnare:actionPlan,pieceEvent PreparedGround:pieceEvent\n'+
  'E013 RideDown:attackMods HitAndRun:afterAttack\n'+
  'E014 FireBomb:actionPlan,pieceEvent Pyromaniac:pieceEvent\n'+
  'E015 ChallengeTheStrongest:behavior VeteranWarrior:defense\n'+
  'E016 ConstructBarricade:actionPlan,armor,entryCost,pieceAction DemolitionExpert:objectiveDamage\n'+
  'E017 VileHex:actionPlan DarkRitual:heroDefeat\n'+
  'E018 ShieldTheChieftain:armor,redirectTarget HoldTheLine:forcedMoveAllowed\n'+
  'E019 DarkRitual:phaseStart CurseOfWeakness:actionPlan TotemOfTheTribe:activationStart,pieceEvent,attackMods\n'+
  'E020 PackHunter:attackMods HamstringBite:afterDamage\n'+
  'E021 AlphasHowl:activationStart SavagePounce:afterDamage\n'+
  'E022 WebShot:actionPlan VenomousBite:afterDamage\n'+
  'E023 BroodCall:activationStart,pieceEvent MassiveWeb:actionPlan,pieceEvent,heroArmor,pieceAction ParalyzingVenom:afterDamage\n'+
  'E024 BoarCharge:attackMods,afterDamage ThickHide:defense\n'+
  'E025 MaulingAssault:afterDamage TerritorialFury:attackMods,movement\n'+
  'E026 FlybyAttack:movement,afterAttack EchoScreech:actionPlan\n'+
  'E027 Constrict:afterDamage,afterApply,heroActivationStart,statusRemoved,unitMoved,enemyDefeat,heroDefeat VenomousFangs:afterDamage\n'+
  'E028 RendingClaws:afterDamage TerrifyingRoar:activationStart\n'+
  'E029 CoordinatedHunt:attackMods CripplingBite:afterDamage\n'+
  'E030 ManyHeads:actionPlan Regenerate:activationStart,receivedDamage SweepingHeads:actionPlan\n'+
  'E031 NaturesWrath:actionPlan BlessingOfTheWild:phaseStart EtherealForm:defense\n'+
  'E032 KingOfTheHorde:attackMods CallTheHorde:activationEnd CrushingCommand:afterDamage TheKingsLastStand:receivedDamage,extraActivations\n'+
  'E033 MobTactics:attackMods CheapShot:attackMods\n'+
  'E034 TakeTheShot:attackMods SuppressingBolt:afterDamage\n'+
  'E035 VeiledChant:activationStart BlackWaxHex:actionPlan\n'+
  'E036 HiddenBlade:attackMods Vanish:receivedDamage\n'+
  'E037 BreakTheLine:attackMods BrutalAdvance:heroDefeat\n'+
  'E038 ShieldTheConspiracy:armor,objectiveDamage Arrest:actionPlan\n'+
  'E039 FromBelow:activationStart,attackMods FilthBite:afterDamage\n'+
  'E040 BoneDiscipline:armor,receivedDamage RelentlessMarch:movement,unitMoved\n'+
  'E041 PinningShot:afterDamage Deadeye:attackMods\n'+
  'E042 EtherealDrift:movement ColdTouch:afterDamage\n'+
  'E043 RaiseTheFallen:activationStart BoneWard:activationStart\n'+
  'E044 HollowChallenge:activationStart,attackMods TombGuard:defense\n'+
  'E045 VeilStep:veilStepBeforeAttack,movement,unitMoved,afterAttack UnmakeCourage:afterDamage\n'+
  'E046 VoiceOfTheCrown:attackMods CommandKneel:actionPlan\n'+
  'E047 ChooseTheVictim:phaseStart,attackMods SmokeAndMirrors:receivedDamage ExecutionersOpening:attackMods\n'+
  'E048 FirstMask:armor RitualPulse:activationStart ShatterFaith:actionPlan\n'+
  'E049 UnwillingVessel:phaseStart RoyalCommand:activationStart FracturedWill:defense\n'+
  'E050 SovereignsDecree:activationStart Crownstorm:actionPlan EternalVessel:defense FracturedReality:heroEntry\n'+
  'E051 StoneSkitter:movement,unitMoved PackHunger:attackMods\n'+
  'E052 CrushingLunge:attackMods Stonebreaker:afterAttack\n'+
  'E053 SetCharge:actionPlan,pieceEvent CutAndRun:afterAttack\n'+
  'E054 FieldRepair:activationStart StokeTheRelay:attackMods\n'+
  'E055 AnchoredFrame:defense RunePulse:actionPlan\n'+
  'E056 RelayBound:defense Hammerfall:afterDamage CommandTheForge:activationStart\n'+
  'E057 Stonebound:forcedMoveAllowed MiningSwing:attackMods\n'+
  'E058 FromTheDark:activationStart,attackMods SlipAway:afterAttack\n'+
  'E059 ShieldWall:armor BraceTheLine:defense\n'+
  'E060 ChainBound:defense ReelIn:activationStart IronDiscipline:armor\n'+
  'E061 LivingFlame:defense BurningTrail:unitMoved,pieceEvent\n'+
  'E062 ForgedPlate:defense ProgrammedGuard:forcedMoveAllowed\n'+
  'E063 HeartstoneChannel:activationStart ResonantWard:objectiveDamage\n'+
  'E064 CompactOrders:activationStart HoldTheLine:forcedMoveAllowed\n'+
  'E065 EchoOfFailure:attackMods RememberedPath:movement,unitMoved\n'+
  'E066 NodeFedArmor:armor FurnaceSweep:actionPlan Overheat:receivedDamage\n'+
  'E067 ForgeLord:attackMods WorldforgeHarness:defense CommandTheCore:activationStart\n'+
  'E068 HeartsDecree:activationStart MoltenCrown:actionPlan EternalForge:defense Heartquake:objectiveAfterDamage\n'+
  'E069 RotCloud:enemyDefeat Swarm:attackMods\n'+
  'E070 Rotfang:attackMods Pounce:attackMods\n'+
  'E071 SporeBurst:receivedDamage Massive:forcedMoveAllowed\n'+
  'E072 ChokingSpores:actionPlan FungalMend:activationStart\n'+
  'E073 BriarShot:attackMods FadeToGreen:afterAttack\n'+
  'E074 VeinBound:defense Broodcall:activationStart RottingSlam:afterDamage\n'+
  'E075 BriarArmor:defense RootedStance:forcedMoveAllowed\n'+
  'E076 AshenGrowth:activationStart CinderWard:activationStart\n'+
  'E077 WardBound:defense ThornCommand:activationStart GraspingCrown:afterDamage\n'+
  'E078 BetweenTrees:movement,unitMoved AntlerRend:attackMods\n'+
  'E079 SporeField:heroRecovery BloomBurst:actionPlan\n'+
  'E080 HollowGuard:defense SpiritLash:afterDamage\n'+
  'E081 BoundWill:pacifyAllowed RootSnare:actionPlan\n'+
  'E082 ThornCarapace:defense SweepingLimbs:actionPlan\n'+
  'E083 WitheringTouch:afterDamage Drift:movement\n'+
  'E084 FeedingArmor:armor CathedralSweep:actionPlan DeepRoots:forcedMoveAllowed\n'+
  'E085 VoiceOfBloom:attackMods CommandFlowering:actionPlan\n'+
  'E086 BloomBound:defense VerdantCommand:activationStart WitherBlessing:afterDamage\n'+
  'E087 Rootmind:activationStart FloweringStorm:actionPlan EndlessRoot:defense FeedingPulse:objectiveAfterDamage\n'+
  'E088 Waterlogged:movement,unitMoved Swarm:attackMods\n'+
  'E089 ReefLeap:attackMods Submerge:afterAttack\n'+
  'E090 BoardingRush:unitMoved,attackMods SaltGrip:forcedMoveAllowed\n'+
  'E091 SaltCurse:actionPlan BrineMend:activationStart\n'+
  'E092 BarnaclePlate:defense CrushingGrip:afterDamage\n'+
  'E093 BlackpowderShot:attackMods WaterloggedPowder:attackMods\n'+
  'E094 PhaseDeck:movement,unitMoved OldOrders:pacifyAllowed\n'+
  'E095 Anchored:forcedMoveAllowed SeawallGuard:objectiveDamage\n'+
  'E096 ResonantToll:activationStart Choir:attackMods\n'+
  'E097 LockBound:defense DrowningToll:activationStart SummonThrall:activationStart\n'+
  'E098 Undertow:actionPlan PhaseCurrent:movement\n'+
  'E099 ChoirRise:attackMods FuneralVerse:heroRecovery\n'+
  'E100 BellBound:defense DrownedHymn:activationStart CrushingChorus:afterDamage\n'+
  'E101 StormGlide:movement ArcFlash:attackMods\n'+
  'E102 Grapple:afterDamage Reach:movement,actionPlan\n'+
  'E103 ChainGuard:objectiveDamage Anchored:forcedMoveAllowed ChainLash:activationStart\n'+
  'E104 CallTempest:attackMods StormSurge:activationStart\n'+
  'E105 DeepBound:defense AdmiralsOrder:activationStart BlackTideCutlass:afterDamage\n'+
  'E106 DeepPulse:activationStart CrushingTide:actionPlan EndlessDeep:defense Heartshock:objectiveAfterDamage\n'+
  'E107 DuneRush:attackMods Sandstep:movement,unitMoved\n'+
  'E108 GlassCarapace:defense VenomTail:afterDamage\n'+
  'E109 SunfireBlade:attackMods Zeal:statusApplication\n'+
  'E110 FalseStep:movement,unitMoved Afterimage:attackPenalty,defense\n'+
  'E111 BuriedFrame:defense GuardianProtocol:forcedMoveAllowed\n'+
  'E112 Sunshot:attackMods HighGround:attackMods\n'+
  'E113 Crownscar:activationStart SolarMend:activationStart\n'+
  'E114 SealGuard:objectiveDamage TombAnchor:forcedMoveAllowed\n'+
  'E115 SealBound:defense BurningProphecy:activationStart ForeseenBlow:attackPenalty,defense\n'+
  'E116 GlassBody:receivedDamage ShardStep:enemyDefeat\n'+
  'E117 SunforgedPlate:defense HeatCore:heroEntry\n'+
  'E118 BlackBlessing:activationStart EclipseVeil:heroRecovery\n'+
  'E119 RoyalGuard:defense Challenge:behavior\n'+
  'E120 WardBound:defense MirrorCommand:activationStart NoonReflection:receivedDamage\n'+
  'E121 Skyfire:movement SolarBreath:actionPlan\n'+
  'E122 EclipsePlate:defense BlackSunAura:statusApplication\n'+
  'E123 AnchorArmor:armor ZenithSweep:actionPlan Immovable:forcedMoveAllowed\n'+
  'E124 CrownBound:defense RoyalDecree:activationStart SunfallBrand:afterDamage\n'+
  'E125 SolarGravity:activationStart CoronaStorm:actionPlan CrownEternal:defense BurningHalo:objectiveAfterDamage';
 const contracts=Object.freeze(Object.fromEntries(contractText.split('\n').map(line=>{
  const [id,...clauses]=line.split(' ');return [id,Object.freeze({id,sourceCell:'Enemies!O'+(num(id.slice(1))+1),clauses:clauses.map(x=>{const [key,hooks]=x.split(':');return {key:id+'.'+key,hooks:hooks.split(',')}})})];
 })));
 const interpretations=Object.freeze([
  {id:'E032',clause:'KingOfTheHorde',decision:'Both printed sentences apply: +2 in the same Location, +1 connected; duplicate sources do not stack the same named aura.'},
  {id:'E032',clause:'CallTheHorde',decision:'Elite Raider/Archer uses E001/E002 base chassis plus printed Elite variant label. Workbook defines no separate variant chassis or stat conversion.'},
  {id:'E024',clause:'ThickHide',decision:'The first two positive damage events in an Enemy/World Phase each receive 1 prevention; the workbook does not explicitly define damage events versus damage points.'},
  {id:'E036',clause:'HiddenBlade',decision:'First qualifying Attack is once per encounter because the printed clause supplies no shorter reset.'},
  {id:'timing',clause:'Unqualified active clauses',decision:'Active clauses without a printed timing execute once at activation start; an Attack is replaced only when the clause says instead, or expressly provides its alternative multiattack.'}
 ]);
 return Object.freeze({VERSION,source,contracts,interpretations,phaseStart,activationStart,actionPlan,attackMods,afterDamage,veilStepBeforeAttack,afterAttack,armor,attackPenalty,defense,redirectTarget,receivedDamage,movement,forcedMoveAllowed,objectiveDamage,objectiveAfterDamage,heroRecovery,heroEntry,heroActivationStart,unitMoved,statusApplication,afterApply,statusRemoved,enemyDefeat,heroDefeat,activationEnd,phaseEnd,encounterEnd,extraActivations,heroArmor,entryCost,pacifyAllowed,pieceEvent,pieceAction});
});
