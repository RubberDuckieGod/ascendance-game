(()=>{
'use strict';
const V='3.36.12';
let installed=false;
// Card-scoped first-damaging-card effects persist for every target of this cast,
// but the normal per-Round receipt is still consumed exactly once.
let equipmentCardCast1085=null;
// Combat snapshots can replace the Hero body while a follow-up is resolving.
const equipmentFollowupsInFlight=new Set();
let basicWeaponFollowUp1061=null,waitingWeaponFollowUp1061=null;
const HARMFUL=(globalThis.ascStatusDefinitions33628?.rows||[]).filter(row=>row.Type==='Harmful').map(row=>row.Name);
function G(){try{return globalThis.__ascGetGame?.()||globalThis.g}catch(_){return globalThis.g||null}}
function st(h){try{return globalThis.searchHeroState?.(h)||(h==='Aldric'?G():h==='Lyra'?G()?.lyra:h==='Seraphine'?G()?.seraphine:globalThis.runtimeHeroState?.(h))||null}catch(_){return null}}
function es(h){let s=st(h);if(!s)return{};return s.equipmentLoot33612||(s.equipmentLoot33612={})}
function pos(h){try{return globalThis.heroPos?.(h)||{x:9999,y:9999}}catch(_){return{x:9999,y:9999}}}
function kxy(x,y){return `${x},${y}`}
function logx(s){try{globalThis.log?.(s)}catch(_){}}
function renderx(){try{globalThis.render?.();globalThis.mpScheduleState?.()}catch(_){}}
function eq(h,id){try{return !!globalThis.heroHasEquipped?.(h,id)}catch(_){return false}}
function ids(h){try{return globalThis.equippedDefinitions?.(h)?.map(x=>x.id)||[]}catch(_){return[]}}
function wdef(h){try{return globalThis.heroWeaponDef?.(h)||null}catch(_){return null}}
function item(h,id){try{return globalThis.heroInventory?.(h)?.find(x=>x.kind==='loot'&&x.id===id&&Number(x.qty||0)>0)||null}catch(_){return null}}
function partyItem(id){for(const h of (globalThis.partyHeroes?.()||[])){let row=item(h,id);if(row)return{h,row}}return null}
function hereHeroes(h,includeSelf=true){let p=pos(h),fates=G()?.campaign?.heroFates||{};return (globalThis.partyHeroes?.()||[]).filter(x=>(includeSelf||x!==h)&&String(fates?.[x]?.status||'')!=='Dead').filter(x=>{let q=pos(x);return p.x===q.x&&p.y===q.y})}
function choose(list,label,fmt=x=>String(x)){if(!list?.length)return null;if(list.length===1)return list[0];let raw=prompt(`${label}\n`+list.map((x,i)=>`${i+1}. ${fmt(x)}`).join('\n'));if(raw===null)return null;return list[parseInt(raw,10)-1]||null}
function cname(x){return typeof x==='string'?x:x?.name}
function harmfulEnemy(en){return !!(en?.conditions||[]).some(x=>HARMFUL.includes(cname(x)))}
function tags(x){return String([x?.name,x?.type,x?.family,x?.traits,x?.keywords,x?.damage,x?.rules].flat().filter(Boolean).join(' ')).toLowerCase()}
function apprenticeWandSpell(h,c){return !!globalThis.ascStatusRules33627?.wearWeapon(G(),h,'EQ069')&&/\bSpell\b/i.test(c?.traits||'')}
function enemyTags(en){return String([en?.name,en?.type,en?.family,en?.traits].flat().filter(Boolean).join(' ')).toLowerCase()}
function tileRef(t){for(const [k,v] of Object.entries(G()?.tiles||{}))if(v===t){let [x,y]=k.split(',').map(Number);return{k,t:v,x,y}}return null}
function enemyRef(en){try{return globalThis.findE?.(en)||null}catch(_){return null}}
function dist(a,b){try{return globalThis.graphDistance?.(a.x,a.y,b.x,b.y)??globalThis.distance?.(a.x,a.y,b.x,b.y)??999}catch(_){return999}}
function curTile(h){let p=pos(h);return G()?.tiles?.[kxy(p.x,p.y)]||null}
function sameLoc(a,b){let p=pos(a),q=pos(b);return p.x===q.x&&p.y===q.y}
function naturalTile(h){let t=curTile(h);return /(forest|woods|grove|swamp|plains|river|nature)/i.test(String([t?.name,t?.terrain,...(t?.traits||[])].join(' ')))}
function encKey(){let gg=G();return gg?.activeEncounter320?.token||`${gg?.campaign?.currentQuest||'QUEST'}:${gg?.campaign?.day??0}:${gg?.campaign?.questAttempt??gg?.campaign?.attempt??0}`}
function markOnce(h,key,scope='round'){if(scope==='round'&&key==='eq121'&&globalThis.ascMechanicsRules33621?.markEquipmentRound1086)return globalThis.ascMechanicsRules33621.markEquipmentRound1086(G(),h,key);let s=es(h),v=scope==='round'?Number(G()?.round||0):encKey(),k=`${key}:${scope}`;if(s[k]===v||key==='eq069'&&used(h,key,scope))return false;s[k]=v;return true}
function markCardOnce1085(h,c,key){
 const frame=equipmentCardCast1085;
 if(!frame||frame.hero!==h||!c||!frame.card||String(frame.card.id||'')!==String(c.id||''))return markOnce(h,key,'round');
 if(!frame.uses.has(key))frame.uses.set(key,markOnce(h,key,'round'));
 return frame.uses.get(key);
}
function used(h,key,scope='round'){
 if(scope==='round'&&key==='eq121'&&globalThis.ascMechanicsRules33621?.equipmentRoundUsed1086)return globalThis.ascMechanicsRules33621.equipmentRoundUsed1086(G(),h,key);
 const game=G(),v=scope==='round'?Number(game?.round||0):encKey();
 if(key==='eq069'&&scope==='round'&&game&&globalThis.ascApprenticeWand1061.used(game,h,v))return true;
 return es(h)[`${key}:${scope}`]===v;
}
function heroHp(h){try{return Number(globalThis.heroCurrentHp?.(h)??st(h)?.hp??0)}catch(_){return 0}}
function heroMax(h){try{return Number(globalThis.heroMaxHp?.(h)??st(h)?.maxHp??1)}catch(_){return 1}}
function setHeroHp(h,v){let gg=G(),s=st(h);v=Math.max(0,Number(v||0));if(h==='Aldric')gg.hp=v;else if(s)s.hp=v}
function addActions(h,n){const b=h==='Aldric'?G():st(h);if(!b)return;const v=globalThis.ascStatusRules33627.additionalActions(b,n);b.actions=Math.max(0,Number(b.actions||0)+v)}
function removeLootRow(h,key){try{return globalThis.consumeLootEntry?.(h,key,1)}catch(_){return false}}
function consumeThrowableLoot(h,key,id){
 if(!removeLootRow(h,key))return;
 const boundRoom=typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
 if(!boundRoom&&['LT016','LT019','LT020'].includes(id))(G().lootDiscard??=[]).push(id);
}
const legacyCleanseDiscards=new Set(['LT004','LT005','LT006','LT008','LT013','LT014']);
function finishItem(h,key,c,msg,alreadyConsumed=false){
 if(!alreadyConsumed&&removeLootRow(h,key)&&legacyCleanseDiscards.has(c.id))(G().lootDiscard??=[]).push(c.id);
 logx(`ITEM: ${globalThis.heroDisplayName?.(h)||h} uses ${c.name}. ${msg} ${c.name} discarded.`);
 renderx();
}
function heal(h,n,label){let before=heroHp(h);globalThis.healHeroBy?.(h,n,label);return Math.max(0,heroHp(h)-before)}
function clearNegative(h){for(const n of HARMFUL)try{globalThis.removeHeroCondition?.(h,n)}catch(_){}}
function selectHero(h,label,filter=()=>true){return choose(hereHeroes(h,true).filter(filter),label,x=>`${globalThis.heroDisplayName?.(x)||x} — ${heroHp(x)}/${heroMax(x)} HP`)}
function enemiesInRange(h,maxRange=Number(globalThis.equipmentRange?.(h)||0)){
 const p=pos(h),tiles=G()?.tiles||{},from=tiles[kxy(p.x,p.y)],out=[];
 for(const [k,t] of Object.entries(tiles)){
  const [x,y]=k.split(',').map(Number),d=dist(p,{x,y});
  const range=globalThis.caveRangedAttackRange?.(h,maxRange,from,t)??maxRange;
  if(d<=range)for(const en of (globalThis.livingEnemies?.(t)||[]))out.push({en,t,x,y,dist:d});
 }
 return out;
}
function directEnemy(h,q,n,label,damageType='',finaleEquipment1061){if(!q?.en||q.en.hp<=0)return 0;let before=q.en.hp;const world=globalThis.ascEnemyWorld1074,credited=world?.flamingLongswordCopy(G(),h)||world?.steelBattleAxe(G(),h)||world?.bloodletterAxe(G(),h);if(globalThis.ascStatusRules33627)globalThis.ascStatusRules33627.damage(q.en,n,{damageType,...(credited?{attackerId:h,isAttack:false,weaponAttack:false}:{}),...(label==='Equipment bonus damage'?{equipmentRider1061:true}:{}),...(finaleEquipment1061?{isAttack:false,finaleEquipment1061}:{})});else q.en.hp=Math.max(0,q.en.hp-Number(n||0));let d=before-q.en.hp;if(d>0)logx(`${label}: ${q.en.name} suffers ${d} damage.`);if(q.en.hp<=0){try{globalThis.recordKill32521?.(h,q.en,label)}catch(_){};try{q.t.enemies=q.t.enemies.filter(x=>x!==q.en)}catch(_){};logx(`${q.en.name} is Defeated by ${globalThis.heroDisplayName?.(h)||h}.`);try{globalThis.q001AfterEnemyDefeat?.()}catch(_){}}return d}
function equipmentAttackRiders(h,q,mods){
 if(mods?.post)directEnemy(h,q,mods.post,'Equipment bonus damage');
 if(mods?.firebolt)directEnemy(h,q,1,'Equipment bonus damage','Fire');
}
function freeBasic33612(h,q,label='Equipment free Attack',finalDamageMod=0,previous,namedBasic=false){
 if(!q?.en||q.en.hp<=0)return false;
 const resolve=sharedDamage=>resolveFreeBasic(h,q,label,finalDamageMod,sharedDamage);
 return globalThis.ascEnemyRuntime1074?.withEtchedEquipmentAttack?.(h,label,q.en,previous,resolve,namedBasic)??resolve(false);
}
function equipmentFollowUpActivation1061(hero){
 const game=G(),status=globalThis.ascStatusRules33627;
 if(game.roomAuthority3300)return status.activationToken(game,hero);
 return status.body(game,hero)?.statusActivation33627?.start||status.activationToken(game,hero);
}
function equipmentFollowUpState1061(game,hero){
 const body=globalThis.ascStatusRules33627.body(game,hero);
 if(!body)return {};
 return body.equipmentLoot33612??={};
}
function twinStrikeUsed1061(hero){
 const game=G(),state=equipmentFollowUpState1061(game,hero),activation=equipmentFollowUpActivation1061(hero);
 if(globalThis.ascTwinfangFlurry1061?.used(game,hero)||state.eq041Turn1061===activation||!state.eq041Turn1061&&state['eq041:round']===Number(game.round||0))return true;
 const payment=game.enemyRules1074?.heroActionSpends?.[hero],room=game.roomAuthority3300;
 return !!room&&payment?.activation===[globalThis.ascEnemyWorld1074.scope(game),game.round,hero,room.startSeqByHero?.[hero]||0].join(':')&&
  payment.etchedFollowups1061?.EQ041===true;
}
function rapidShotUsed1061(hero){
 const game=G(),state=equipmentFollowUpState1061(game,hero),activation=equipmentFollowUpActivation1061(hero);
 if(state.eq048Turn1061===activation)return true;
 const room=game.roomAuthority3300,payment=game.enemyRules1074?.heroActionSpends?.[hero];
 if(room&&payment?.activation===[globalThis.ascEnemyWorld1074.scope(game),game.round,hero,room.startSeqByHero?.[hero]||0].join(':')&&
    payment.etchedFollowups1061?.EQ048===true)return true;
 if(!room&&!state.eq048Turn1061&&state['eq048:round']===Number(game.round||0)){
  // Old solo saves can only identify the Round that spent this use.
  state.eq048Turn1061=activation;
  return true;
 }
 return false;
}
function basicWeaponFollowUpKind1061(hero,card){
 const game=G(),status=globalThis.ascStatusRules33627;
 if(game?.phase!=='Hero Phase'||!globalThis.ascGameChoice)return null;
 if(card){
  if(globalThis.ascEnemyWorld1074.glaiveSweepingArcCard1061(hero,card.id)&&status?.wearWeapon(game,hero,'EQ035'))
   return 'glaive-sweeping-arc';
  if(hero==='Rowan'&&globalThis.ascEnemyHeroAttack1074?.paidRecurveBowCard1061(card.id)&&card.speed==='Action'&&Number(card.cost)===1&&
     status?.wearWeapon(game,hero,'EQ048')&&!globalThis.ascEquipmentInstances1061?.weaponEtchingDamage(game,hero,'EQ048'))
   return 'recurve-bow';
  if(hero==='Lyra'&&card.id==='H002-006'&&status?.wearWeapon(game,hero,'EQ048')&&
     !globalThis.ascEquipmentInstances1061?.weaponEtchingDamage(game,hero,'EQ048')&&!rapidShotUsed1061(hero))return 'recurve-bow';
  const hosted=typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
  const paid=globalThis.ascHealingSummonsRules33627?.grandReceipt(game,hero);
  return !hosted&&hero==='Mira'&&card.id==='H010-001'&&paid?.card.uid===card.uid&&
   status?.wearWeapon(game,hero,'EQ011')?'vanguard-cleave':null;
 }
 if(status?.wearWeapon(game,hero,'EQ035'))return 'glaive-sweeping-arc';
 if(status?.wearWeapon(game,hero,'EQ011'))return 'vanguard-cleave';
 if(status?.wearWeapon(game,hero,'EQ041')&&!twinStrikeUsed1061(hero))return 'twinfang-blades';
 if(status?.wearWeapon(game,hero,'EQ048')&&!rapidShotUsed1061(hero))return 'recurve-bow';
 return null;
}
function runBasicWeaponFollowUp1061(hero,resolve,followUp){
 const prior=basicWeaponFollowUp1061;
 const game=G(),paid=followUp.card&&globalThis.ascHealingSummonsRules33627?.grandReceipt(game,hero);
 const attempt={game,hero,followUp,paid};
 basicWeaponFollowUp1061=attempt;
 try{
  const result=resolve();
  if(attempt.recurveCardShot)return chooseBasicRapidShot1061(hero,attempt.recurveCardShot.primary,attempt,attempt.recurveCardShot.attack);
  return result;
 }finally{basicWeaponFollowUp1061=prior}
}
function resolveRapidShot1061(hero,target,previous,namedBasic=false){
 const game=G(),activation=equipmentFollowUpActivation1061(hero),inFlight=hero+':EQ048';
 const paidAttack=namedBasic?game.pendingWeaponAttack33621:null;
 equipmentFollowUpState1061(game,hero).eq048Turn1061=activation;
 equipmentFollowupsInFlight.add(inFlight);
 try{return freeBasic33612(hero,target,'Rapid Shot',-1,previous,namedBasic)}
 finally{
  // The second shot records its own damage event. Keep the paid Attack attached to the opening target.
  if(paidAttack?.enemyId)game.pendingWeaponAttack33621=paidAttack;
  equipmentFollowupsInFlight.delete(inFlight);
  equipmentFollowUpState1061(game,hero).eq048Turn1061=activation;
 }
}
function resolveTwinStrike1061(hero,target,previous,namedBasic=false){
 const inFlight=hero+':EQ041',activation=equipmentFollowUpActivation1061(hero);
 equipmentFollowUpState1061(G(),hero).eq041Turn1061=activation;
 equipmentFollowupsInFlight.add(inFlight);
 try{freeBasic33612(hero,target,'Twin Strike',-1,previous,namedBasic)}
 finally{equipmentFollowupsInFlight.delete(inFlight);equipmentFollowUpState1061(G(),hero).eq041Turn1061=activation}
 if(!namedBasic&&globalThis.ascHealingSummonsRules33627?.ordinaryFreeMoves1061(G(),hero).length&&
    confirm('Twinfang Blades — Flurry: Move 1 connected Location for free?'))freeMove(hero,'Flurry',1);
}
function chooseBasicTwinStrike1061(hero,primary,attempt){
 const status=globalThis.ascStatusRules33627;
 const available=()=>curTile(hero)===primary.t&&globalThis.livingEnemies?.(primary.t).includes(primary.en)&&
  !status.isConcealed(primary.en)?[primary]:[];
 return chooseBasicWeaponAttack1061(hero,primary,attempt,{weapon:'EQ041',available,resolve:resolveTwinStrike1061,
  eligible:()=>!twinStrikeUsed1061(hero),title:'Twinfang Blades — Twin Strike',decline:'Decline Twin Strike',
  message:'Make a second Attack against the same Enemy at −1 Damage.'});
}
function resolveCleave1061(hero,target,previous,namedBasic=false){
 const inFlight=hero+':EQ011';
 equipmentFollowupsInFlight.add(inFlight);
 try{return freeBasic33612(hero,target,'Cleave',0,previous,namedBasic)}
 finally{equipmentFollowupsInFlight.delete(inFlight)}
}
function rapidShotTargets1061(hero,primary){
 const game=G(),status=globalThis.ascStatusRules33627;
 return globalThis.ascEnemyWorld1074.all(game,false).filter(({en,key})=>en!==primary&&!status.isConcealed(en)&&
  globalThis.ascGoblinbaneOil1061.equippedWeaponAttack(game,hero,{basic:true,tileKey:key})?.weaponId==='EQ048');
}
function chooseBasicRapidShot1061(hero,primary,attempt,retainedAttack){
 const available=()=>rapidShotTargets1061(hero,primary.en);
 return chooseBasicWeaponAttack1061(hero,primary,attempt,{weapon:'EQ048',available,resolve:resolveRapidShot1061,
  eligible:()=>!rapidShotUsed1061(hero),title:'Recurve Bow — Rapid Shot',
  message:'Choose a different Enemy for a second ranged Attack at −1 Damage.',retainedAttack});
}
function chooseThrowingKnifeRapidShot1061(primary,card){
 const attempt=basicWeaponFollowUp1061;
 if(attempt?.game!==G()||attempt.hero!=='Lyra'||attempt.followUp.weaponKind!=='recurve-bow'||
    attempt.followUp.card?.uid!==card.uid||!globalThis.ascEnemyRuntime1074?.rapidShotPrimaryHit1061('Lyra',primary.en))return;
 return chooseBasicRapidShot1061('Lyra',primary,attempt);
}
function cleaveTargets1061(hero,primary){
 const status=globalThis.ascStatusRules33627;
 if(!status?.wearWeapon(G(),hero,'EQ011')||curTile(hero)!==primary.t)return [];
 return (globalThis.livingEnemies?.(primary.t)||[]).filter(en=>en!==primary.en&&!status.isConcealed(en))
  .map(en=>({en,t:primary.t,dist:0}));
}
function chooseBasicCleave1061(hero,primary,attempt,retainedAttack){
 const available=()=>cleaveTargets1061(hero,primary);
 return chooseBasicWeaponAttack1061(hero,primary,attempt,{weapon:'EQ011',available,resolve:resolveCleave1061,
  eligible:()=>primary.en.hp<=0,title:'Greatsword of the Vanguard — Cleave',decline:'Decline Cleave',
  message:'Choose another Enemy in your Location for the additional Attack.',retainedAttack});
}
function holdsPaidCleaveDefeat1061(hero,card,primary){
 const attempt=basicWeaponFollowUp1061;
 return attempt?.game===G()&&attempt.hero===hero&&attempt.paid?.card.id===card?.id&&
  attempt.paid.card.uid===card.uid&&cleaveTargets1061(hero,primary).length>0;
}
function finishPaidCleave1061(hero,receipt,finish){
 const attempt=basicWeaponFollowUp1061;
 if(attempt?.game!==G()||attempt.hero!==hero||attempt.paid!==receipt||!attempt.cleave)return;
 const {primary,attack}=attempt.cleave;
 return chooseBasicCleave1061(hero,primary,attempt,attack).then(result=>result===false?false:finish(true));
}
function holdsGlaiveCard1061(hero,card){
 const attempt=basicWeaponFollowUp1061;
 return !!card?.uid&&attempt?.game===G()&&attempt.hero===hero&&attempt.followUp.weaponKind==='glaive-sweeping-arc'&&
  attempt.followUp.card?.uid===card.uid&&attempt.followUp.card?.id===card.id;
}
function chooseGlaiveCardSweepingArc1061(enemy,card){
 const hero='Lyra';
 if(!holdsGlaiveCard1061(hero,card))return;
 const hit=globalThis.ascEnemyRuntime1074.glaiveSweepingArcPrimary1061(hero,enemy);
 if(hit)return chooseGlaiveSweepingArc1061(hero,{en:enemy,t:hit.game.tiles[hit.tileKey]},basicWeaponFollowUp1061);
}
function chooseGlaiveSweepingArc1061(hero,primary,attempt){
 const game=attempt.game,world=globalThis.ascEnemyWorld1074,runtime=globalThis.ascEnemyRuntime1074;
 const hit=runtime.glaiveSweepingArcPrimary1061(hero,primary.en);
 if(!hit||!runtime.settleGlaiveSweepingArc1061(hero,primary.en,null))return;
 const {tileKey,event,copyId,card}=hit;
 const available=()=>world.glaiveSweepingArcTargets1061(game,tileKey,primary.en).map(en=>({en,t:primary.t}));
 return chooseBasicWeaponAttack1061(hero,primary,attempt,{weapon:'EQ035',available,
  eligible:()=>world.glaiveSweepingArcCopy1061(game,tileKey,event,card)===copyId,
  resolve:(_hero,target)=>runtime.settleGlaiveSweepingArc1061(hero,primary.en,target.en),
  title:'Glaive of the Eclipse — Sweeping Arc',decline:'Decline Sweeping Arc',
  message:'Choose another Enemy in the Attack target’s Location to deal 2 Damage.'});
}
async function chooseBasicWeaponAttack1061(hero,primary,{game,followUp,paid},rule){
 const world=globalThis.ascEnemyWorld1074,status=globalThis.ascStatusRules33627;
 const targets=rule.available();
 if(!targets.length||!followUp.isCurrent())return;
 const attack=rule.retainedAttack??globalThis.ascEnemyRuntime1074.retainBasicAttackFrame1061(target=>rule.resolve(hero,target,primary.en,true));
 const weaponCopy=()=>globalThis.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId;
 const copyId=weaponCopy(),origin=world.key(pos(hero)),scope=world.scope(game);
 const activation=status.activationToken(game,hero),actions=status.body(game,hero)?.actions,hp=primary.en.hp;
 const primaryTile=tileRef(primary.t)?.k,current=followUp.isCurrent;
 const hosted=typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
 const isCurrent=()=>current()&&world.scope(game)===scope&&world.key(pos(hero))===origin&&
  status.activationToken(game,hero)===activation&&status.body(game,hero)?.actions===actions&&
  (!paid||globalThis.ascHealingSummonsRules33627.grandReceipt(game,hero)===paid)&&
  status.wearWeapon(game,hero,rule.weapon)&&weaponCopy()===copyId&&rule.eligible()&&
  !status.actionError(status.body(game,hero))&&(!hosted||globalThis.ascRoomTurn33618?.canTakeNormalAction(hero))&&
  game.tiles[primaryTile]===primary.t&&primary.en.hp===hp&&
  (hp<=0||world.find(game,primary.en,false)?.key===primaryTile);
 if(!isCurrent())return;
 followUp.isCurrent=isCurrent;
 followUp.waiting=true;
 followUp.abandoned=true;
 waitingWeaponFollowUp1061=game;
 const monitor=setInterval(()=>{if(!followUp.isCurrent())followUp.controller.abort()},100);
 try{
  const id=await globalThis.ascGameChoice.choose({title:rule.title,message:rule.message,cancelLabel:rule.decline??'Keep first Attack',
   options:targets.map(({en,t},index)=>({id:String(index),label:en.name,description:`${t.name} · ${en.hp} Health`})),
   signal:followUp.controller.signal});
  if(!followUp.isCurrent()||followUp.controller.signal.aborted)return false;
  if(id!==null){
   const selected=targets[Number(id)];
   const target=selected&&rule.available().find(row=>row.en===selected.en&&row.t===selected.t);
   if(!target)return false;
   followUp.waiting=false;
   if(attack(target)===false&&rule.weapon==='EQ035')return false;
  }
  followUp.abandoned=false;
 }finally{
  clearInterval(monitor);
  if(followUp.abandoned)followUp.discardPayment?.();
 }
}
function resolveFreeBasic(h,q,label,finalDamageMod,sharedDamage){
 let fake={id:'BASIC-EQ',name:label,category:'Attack',rules:'Make a basic Attack.',keywords:'',traits:'',range:'Your Location'};
 try{if(globalThis.isRuntimeHero?.(h))return !!globalThis.runtimeHeroAttackEnemy?.(h,fake,q,Number(finalDamageMod||0),0)}catch(_){}
 let before=Number(q.en.hp||0),base=Number(globalThis.heroAttackValueFor?.(h)||0),ctx=baseExtraAttackMods(h,fake,q,true),av=base+Number(ctx.bonus||0),arm=Math.max(0,Number(globalThis.effArmor?.(q.en)??q.en.armor??0)-Number(ctx.ignore||0));
 const withoutBonus=av-arm+Number(finalDamageMod||0);
 let dmg=Math.max(0,withoutBonus);
 const weaponAttack=['EQ006','EQ009','EQ015','EQ024','EQ112'].includes(wdef(h)?.id)||globalThis.ascEnemyWorld1074?.steelDaggerEquipped(G(),h)===true;
 const world=globalThis.ascEnemyWorld1074,game=G(),attack={isAttack:true,attackerId:h,weaponAttack,whetstoneWeaponId:ctx.whetstoneWeaponId};
 const sundering=world?.steelBattleAxe?.(game,h),bloodletter=world?.bloodletterAxe(game,h);
 const guidingLight=world?.guidingLightOwner(game,h)||world?.guidingLightTarget(game,h,q.en,attack);
 if((ctx.whetstoneWeaponId||weaponAttack||sharedDamage||sundering||bloodletter||guidingLight)&&globalThis.ascStatusRules33627)
  dmg=globalThis.ascStatusRules33627.damage(q.en,dmg,{...attack,guidingLightBasis1061:{minimum:0,withoutBonus}});
 else q.en.hp=Math.max(0,q.en.hp-dmg);
 logx(`${label}: ${globalThis.heroDisplayName?.(h)||h} Attack ${av} − ${q.en.name} Armor ${arm}${finalDamageMod?` ${finalDamageMod>0?'+':''}${finalDamageMod} Damage modifier`:''} = ${dmg} damage.`);
 equipmentAttackRiders(h,q,ctx);let dead=q.en.hp<=0;if(dead){try{globalThis.recordKill32521?.(h,q.en,label)}catch(_){};try{q.t.enemies=q.t.enemies.filter(x=>x!==q.en)}catch(_){};logx(`${q.en.name} is Defeated by ${globalThis.heroDisplayName?.(h)||h}.`);try{globalThis.q001AfterEnemyDefeat?.()}catch(_){}}
 try{globalThis.equipmentAfterDamage321?.(h,q.en,Math.max(0,before-Number(q.en.hp||0)),dead)}catch(_){};afterExtraAttack(h,fake,q,Math.max(0,before-Number(q.en.hp||0)),dead,{...ctx,post:0,firebolt:false},true);return dead;
}
function moveEnemy(h,q,label){if(!q?.en||q.en.hp<=0)return false;let r=tileRef(q.t);if(!r)return false;let ns=(globalThis.neighbors?.(r.x,r.y)||[]).filter(n=>G()?.tiles?.[kxy(n.x,n.y)]);if(!ns.length)return false;let n=choose(ns,`${label}: choose connected Location for ${q.en.name}`,x=>G().tiles[kxy(x.x,x.y)].name);if(!n)return false;const destination=kxy(n.x,n.y);if(!globalThis.ascEnemyRuntime1074?.forceEnemy(q.en,destination,h))return false;logx(`${label}: ${q.en.name} moves to ${G().tiles[destination].name}.`);return true}
async function chooseKeepBack1061(hero,enemy){
 const game=G(),world=globalThis.ascEnemyWorld1074,source=world.find(game,enemy,false);
 const round=game.round,location=source?.key;
 const ready=()=>G()===game&&game.round===round&&game.phase==='Hero Phase'&&globalThis.controlledHero()===hero&&
  world.S.wearWeapon(game,hero,'EQ132')&&!used(hero,'eq132')&&world.find(game,enemy,false)?.key===location&&
  enemy.enteredLocRound33612===round&&enemy.enteredLocKey33612===world.key(pos(hero));
 if(!location||!ready()||!world.A.forcedMoveAllowed(world.context(game,enemy)).allowed)return;
 const destinations=world.edges(game,location).filter(edge=>world.openRevealedConnection(game,location,edge.key))
  .map(edge=>({id:edge.key,label:game.tiles[edge.key].name}));
 if(!destinations.length)return;
 const destination=await globalThis.ascGameChoice.choose({title:'Fighting Spear — Keep Back',
  message:`Choose a revealed Location to Push ${enemy.name}.`,options:destinations,cancelLabel:'Decline Push'});
 if(!destination||!ready()||!world.openRevealedConnection(game,location,destination))return;
 if(globalThis.ascEnemyRuntime1074.forceEnemy(enemy,destination,hero)){
  markOnce(hero,'eq132','round');
  logx(`Fighting Spear — Keep Back: ${enemy.name} moves to ${game.tiles[destination].name}.`);
 }
}
function freeMove(h,label,max=1){if(globalThis.heroMayMoveFree33621?.(h)===false)return false;let p=pos(h),steps=0;while(steps<max){let ns=(globalThis.neighbors?.(p.x,p.y)||[]).filter(n=>G()?.tiles?.[kxy(n.x,n.y)]);if(!ns.length)return;let n=choose(ns,`${label}: choose connected Location${steps?' (Cancel to stop)':''}`,x=>G().tiles[kxy(x.x,x.y)].name);if(!n)return;globalThis.enterHeroLocation?.(h,n.x,n.y,label,{freeMoveAction:true});p=pos(h);steps++;if(max>1&&!confirm(`${label}: move one more Location?`))break}}
function attackIsMelee(h,c,q){let cr=String(c?.range||'').toLowerCase();if(cr)return !/ranged|connected|\d/.test(cr);return !!q?.equipmentReach1061||Number(q?.dist??q?.d??0)===0&&Number(globalThis.equipmentRange?.(h)||0)===0}
function attackIsRanged(h,c,q){return !attackIsMelee(h,c,q)}
function fireCard(c){return /fire|flame|ember|burn/i.test(tags(c))}
function lightningCard(c){return /lightning|storm|spark|thunder/i.test(tags(c))}
function coldCard(c){return /cold|frost|ice/i.test(tags(c))}
function natureCard(c){return /nature|vine|root|grove|thorn/i.test(tags(c))}
function arcaneCard(c){return /arcane|spell|magic/i.test(tags(c))}
function damagingCard(c){return /attack|damage|damaging/i.test(String([c?.category,c?.rules,c?.keywords,c?.traits].filter(Boolean).join(' ')))}
function enemyArmor(en){try{return Number(globalThis.effArmor?.(en)||0)}catch(_){return Number(en?.armor||0)}}
function enemyIs(en,re){return re.test(enemyTags(en))}

// ---- Full 16-Hero Consumable runtime ----
const immediateConsumables33612=new Set(['LT009','LT013']);
const singleCleanses33612={LT004:'Bleeding',LT005:'Poisoned',LT006:'Burning',LT008:'Stunned'};
let cleanseChoicePending33612=false;
async function useCleanse33612(h,key,card,spend,cancel){
 if(cleanseChoicePending33612)return cancel('Finish the current item choice first.');
 const phoenix=card.id==='LT030';
 const removable=card.id==='LT014'?['Poisoned','Burning']:[singleCleanses33612[card.id]];
 const conditions=hero=>removable.filter(condition=>globalThis.heroHasCondition?.(hero,condition));
 const targets=()=>hereHeroes(h,true).filter(hero=>phoenix||conditions(hero).length);
 const available=targets();
 if(!available.length)return cancel(phoenix?'No Hero is available at this Location.':card.id==='LT014'?'No Poisoned/Burning Hero at this Location.':
  `No Hero at this Location has ${removable[0]}.`);
 const game=G(),round=game.round,phase=game.phase,encounter=encKey(),actor=globalThis.controlledHero?.();
 const world=globalThis.ascEnemyWorld1074,scope=world?.scope(game),{x,y}=pos(h);
 const roomKey=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'?mpRoom:null;
 const room=roomKey(),socket=room?mpSocket:null,turn=room?globalThis.ascRoomTurn33618?.state():null;
 const turnOwner=turn?.turnHero,turnActivation=turn?.activationSeq;
 const inventoryRow=()=>globalThis.heroInventory?.(h)?.find(item=>item.key===key);
 const original=inventoryRow();
 const current=()=>{
  const latestGame=G();
  if(!latestGame||(!room&&latestGame!==game)||world?.scope(latestGame)!==scope||latestGame.round!==round||
     latestGame.phase!==phase||encKey()!==encounter||roomKey()!==room||
     globalThis.controlledHero?.()!==actor||!globalThis.mpCanControl?.(h)||globalThis.heroDefeated?.(h))return false;
  const at=pos(h),held=inventoryRow();
  const quantity=Number(held?.qty);
  if(at.x!==x||at.y!==y||(!room&&held!==original)||held?.kind!=='loot'||held.id!==card.id||!Number.isInteger(quantity)||quantity<1)return false;
  if(!room)return true;
  const latest=globalThis.ascRoomTurn33618?.state();
  return mpSocket===socket&&mpJoinReady&&mpConnected()&&latest?.turnHero===turnOwner&&
   latest?.activationSeq===turnActivation;
 };
 let target=available[0],controller,monitor;
 const choose=async(message,options)=>{
  const picker=globalThis.ascGameChoice;
  if(!picker?.choose||!current())return null;
  if(!controller){
   controller=new AbortController();
   monitor=setInterval(()=>{if(!current())controller.abort()},100);
  }
  return picker.choose({title:card.name,message,options,cancelLabel:'Keep item',signal:controller.signal});
 };
 cleanseChoicePending33612=true;
 try{
  if(available.length>1)target=await choose('Choose a Hero at this Location.',available.map(hero=>({
   id:hero,label:globalThis.heroDisplayName?.(hero)||hero,
   description:phoenix?`${heroHp(hero)}/${heroMax(hero)} Health`:conditions(hero).join(', '),
  })));
  if(!target||!current()||!targets().includes(target))return cancel();
  if(phoenix){
   if(!spend()||!removeLootRow(h,key))return;
   const state=G(),fate=state.campaign?.heroFates?.[target];
   clearNegative(target);
   heal(target,3,card.name);
   if(heroHp(target)>0&&fate?.status==='Downed')fate.status='Survived';
   (state.lootDiscard??=[]).push(card.id);
   finishItem(h,key,card,`All negative Conditions removed from ${globalThis.heroDisplayName?.(target)||target}; recover up to 3 Health.`,true);
   return;
  }
  const eligible=conditions(target);
  let condition=eligible[0];
  if(eligible.length>1){
   const name=globalThis.heroDisplayName?.(target)||target;
   condition=await choose(`Choose one Condition to remove from ${name}.`,eligible.map(id=>({id,label:id})));
  }
  if(!condition||!current()||!targets().includes(target)||!conditions(target).includes(condition))return cancel();
  if(!spend())return;
  globalThis.removeHeroCondition?.(target,condition);
  finishItem(h,key,card,`${condition} removed from ${globalThis.heroDisplayName?.(target)||target}.`);
 }finally{clearInterval(monitor);controller?.abort();cleanseChoicePending33612=false}
}
async function useTargetedConsumable33612(h,key,card,spend,cancel){
 const id=card.id,connected=id!=='LT018'&&id!=='LT020';
 const resolve=await globalThis.chooseItemEnemy(h,key,card,connected),target=resolve?.();
 if(!target)return cancel();
 if(!spend())return;
 consumeThrowableLoot(h,key,id);
 if(id==='LT016'){
  directEnemy(h,target,2,card.name,'Fire');
  if(target.en.hp>0)globalThis.addCond?.(target.en,'Burning');
 }else if(id==='LT017'){
  globalThis.addCond?.(target.en,'Slowed');
  target.en.slowedUntilActivation=true;
 }else if(id==='LT018')globalThis.addCond?.(target.en,'Stunned');
 else directEnemy(h,target,id==='LT020'?3:2,card.name);
 const message={LT016:'suffers 2 damage and gains Burning.',LT017:'gains Slowed until the end of its next activation.',
  LT018:'gains Stunned.',LT019:'suffers 2 damage.',LT020:'suffers 3 damage.'};
 finishItem(h,key,card,`${target.en.name} ${message[id]}`,true);
}
function installConsumables(){
 if(typeof globalThis.useConsumable!=='function')return;
 globalThis.useConsumable=function(h,key){
  try{globalThis.ensureLootState?.()}catch(_){}
  if(!globalThis.mpCanControl?.(h)){logx(`ITEM: You do not control ${h}.`);return}
  const row=globalThis.heroInventory?.(h)?.find(item=>item.key===key);
  const c=row&&globalThis.lootById?.(row.id),quantity=Number(row?.qty);
  if(row?.kind!=='loot'||!Number.isInteger(quantity)||quantity<1||!c?.consumable)return;
  if(globalThis.heroDefeated?.(h)){logx(`ITEM: ${globalThis.heroDisplayName?.(h)||h} is Downed and cannot activate an Item.`);return}
  const id=c.id;
  if(id==='LT012'){logx("ITEM: Traveler's Rations is tied to the Rest action. Rest is not defined as a normal Hero action in the current digital rules, so the card is preserved rather than consumed incorrectly.");return}
  if(id==='LT026'){logx('ITEM: Lockpick Set requires a Locked/simple-Trap Interact or Search hook. No current Quest/Location exposes that interaction, so the card and Action are preserved.');return}
  if(['LT023','LT024'].includes(id))return globalThis.ascMechanics33621?.useLightingLoot(h,key);
  if(['LT021','LT022'].includes(id))return globalThis.ascMechanics33621?.placeEntryLoot(h,key,id);
  if(id==='LT193')return globalThis.ascMechanics33621?.useGoblinbaneOil(h,key);
  if(id==='LT194')return globalThis.ascMechanics33621?.useWargHunterSalve(h,key);
  if(id==='LT192')return globalThis.ascMechanics33621?.useOwlbearFletching(h,key);
  if(id==='LT028')return globalThis.ascMechanics33621?.useWhetstone(h,key);
  if(id==='LT027')return globalThis.useScoutKit1061?.(h,key);
  const spend=()=>globalThis.itemSpendAction?.(h);
  const cancel=(msg='Item use cancelled; no Action or item was spent.')=>logx(`ITEM: ${msg}`);
  if(immediateConsumables33612.has(id)&&!spend())return;
  // Resolve every choice before spending, including an available free use.
  if(['LT001','LT002','LT003'].includes(id)){let n=id==='LT001'?2:id==='LT002'?4:6,target=selectHero(h,`${c.name}: choose injured/downed Hero`,x=>heroHp(x)<heroMax(x));if(!target)return cancel('No injured Hero at this Location.');if(!spend())return;let gain=heal(target,n,c.name);if(heroHp(target)>0&&G().campaign?.heroFates?.[target]?.status==='Downed')G().campaign.heroFates[target].status='Survived';finishItem(h,key,c,`${globalThis.heroDisplayName?.(target)||target} recovers ${gain} Health.`);return}
  if(singleCleanses33612[id]||id==='LT014'||id==='LT030')return useCleanse33612(h,key,c,spend,cancel);
  if(id==='LT009'){globalThis.addHeroCondition?.(h,'Inspired');es(h).focusTonicThroughRound=Number(G().round||0)+1;finishItem(h,key,c,'Gains Inspired through the end of the next turn.');return}
  if(id==='LT013'){globalThis.removeHeroCondition?.(h,'Bleeding');heal(h,1,c.name);finishItem(h,key,c,'Recovers 1 Health and removes Bleeding.');return}
  if(id==='LT015')return globalThis.ascMechanics33621?.command('SMOKE_BOMB_1061',{itemKey:key},h);
  if(['LT016','LT017','LT018','LT019','LT020'].includes(id))return useTargetedConsumable33612(h,key,c,spend,cancel);
  if(id==='LT025'){let p=pos(h),ns=(globalThis.neighbors?.(p.x,p.y)||[]).filter(n=>G().tiles[kxy(n.x,n.y)]),n=choose(ns,'Rope & Grapnel — choose connected revealed Location',x=>G().tiles[kxy(x.x,x.y)].name);if(!n)return cancel();if(!spend())return;removeLootRow(h,key);globalThis.enterHeroLocation?.(h,n.x,n.y,'ROPE & GRAPNEL');finishItem(h,key,c,'Moves ignoring terrain-based movement restrictions.',true);return}
  cancel(`${c.name}'s effect is not recognized by 3.36.12.`);
 };
}

// ---- Movement / range / static auras ----
function installMovementAndStats(){
 if(typeof globalThis.equipmentRange==='function'){const old=globalThis.equipmentRange;globalThis.equipmentRange=function(h){let n=Number(old.apply(this,arguments)||0);n+=globalThis.ascWorldTreeBow1061?.wisdom(G(),h)||0;return n}}
 if(typeof globalThis.equipmentAttack==='function'){const old=globalThis.equipmentAttack;globalThis.equipmentAttack=function(h){let n=Number(old.apply(this,arguments)||0);n+=globalThis.ascWorldTreeBow1061?.wisdom(G(),h)||0;for(const ally of (globalThis.partyHeroes?.()||[])){if(ally!==h&&!globalThis.heroDefeated?.(ally)&&sameLoc(h,ally)&&eq(ally,'EQ036')&&!es(ally).exhausted)n+=1}return n}}
 if(typeof globalThis.equipmentArmor==='function'){
  const old=globalThis.equipmentArmor;
  globalThis.equipmentArmor=function(h){
   let armor=Number(old.apply(this,arguments)||0);
   armor+=globalThis.ascEquipmentInstances1061?.eternalSteelArmor(G(),h)||0;
   armor+=globalThis.ascEnemyWorld1074?.ascendantWardArmor1061(G(),h)||0;
   const origin=pos(h);
   if(eq(h,'EQ089')&&globalThis.ascHealingSummonsRules33627?.consecrated(G(),kxy(origin.x,origin.y)))armor++;
   armor+=globalThis.ascEnemyWorld1074?.fortressPlateArmor(G(),h)||0;
   armor+=globalThis.ascEnemyWorld1074?.runedBattlerobesArmor(G(),h)||0;
   armor+=globalThis.ascEnemyWorld1074?.protectorsOathArmor1061(G(),h)||0;
   return armor;
  };
 }
 if(typeof globalThis.enterHeroLocation==='function'){const old=globalThis.enterHeroLocation;globalThis.enterHeroLocation=function(h,x,y,label='Move'){let before=pos(h),r=old.apply(this,arguments),after=pos(h);if(before.x!==after.x||before.y!==after.y){let s=es(h);if(s.moveRound!==G().round){s.moveRound=G().round;s.moveCount=0}s.moveCount=(s.moveCount||0)+1}return r}}
}

function dragonsteelAttack(hero,enemy){
 const game=G(),world=globalThis.ascEnemyWorld1074;
 if(!world?.dragonsteelLongsword(game,hero))return null;
 const runtime=globalThis.ascEnemyRuntime1074,source=runtime?.equipmentAttackSource();
 if(source?.attackerId===hero&&source.weaponAttack!==true)return null;
 const encounter=runtime?.dragonsteelWindow(hero,enemy);
 const selected=runtime?.basicDragonStrikeDecision1061(hero,enemy,encounter);
 if(encounter&&(selected??confirm('Dragonsteel Longsword — declare Dragon Strike for this Attack? (+3 Attack, ignore all Armor; once per Encounter)'))){
  runtime.selectDragonStrike(hero,enemy,encounter);
  return {bonus:3,ignore:Infinity,notes:['Dragon Strike +3 / ignore all Armor']};
 }
 return {bonus:0,ignore:2,notes:[]};
}

function baseExtraAttackMods(h,c,q,forBasic=false){
 let s=es(h),en=q?.en,bonus=0,ignore=0,post=0,notes=[];if(!en)return{bonus,ignore,post,notes};let melee=attackIsMelee(h,c,q),ranged=!melee,enc=encKey();
 if(forBasic&&typeof globalThis.equipmentAttackContext321==='function'){let x=globalThis.equipmentAttackContext321(h,en)||{};bonus+=Number(x.bonus||0);ignore=Math.max(ignore,Number(x.ignore||0));post+=Number(x.post||0)}
 const statusRules=globalThis.ascStatusRules33627,attackId=globalThis.ascEnemyRuntime1074?.equipmentAttackId?.();
 if(statusRules?.takeWornEdge(G(),h)){bonus+=1;notes.push('Worn Edge +1')}
 const dragonsteel=dragonsteelAttack(h,en);
 if(dragonsteel){bonus+=dragonsteel.bonus;ignore=Math.max(ignore,dragonsteel.ignore);notes.push(...dragonsteel.notes)}
 if(statusRules?.takeCleavingEdge(G(),h,attackId)){bonus+=1;notes.push('Cleaving Edge +1')}
 const bloodFrenzy=globalThis.ascEnemyWorld1074?.bloodFrenzy(G(),h,en)||0;
 if(bloodFrenzy){bonus+=bloodFrenzy;notes.push('Blood Frenzy +1')}
 if(eq(h,'EQ021')&&enemyArmor(en)>0)ignore=Math.max(ignore,1)
 if(eq(h,'EQ026')&&enemyArmor(en)>=3)ignore=99
 const quickDraw=statusRules?.takeIronDaggerQuickDraw(G(),h)||0;
 if(quickDraw){bonus+=quickDraw;notes.push(`Quick Draw +${quickDraw}`)}
 if(eq(h,'EQ039')&&harmfulEnemy(en)&&markOnce(h,'eq039','round'))bonus+=1
 if(eq(h,'EQ042')&&!globalThis.ascEnemyRuntime1074?.handles(en))
  post+=globalThis.ascShadowfangFadeAway1061?.strikeFromDarkness(G(),en,{attackerId:h,attackerKind:'hero',isAttack:true})||0;
 const deadlyAim=globalThis.ascStatusRules33627?.deadlyAim(G(),h)||0;
 if(deadlyAim){bonus+=deadlyAim;notes.push('Deadly Aim +1')}
 if(eq(h,'EQ050'))post+=1
 const deadeye=statusRules?.deadeye(G(),h)||0;
 if(deadeye){bonus+=deadeye;notes.push('Deadeye +2')}
 const equipmentSource=globalThis.ascEnemyRuntime1074?.equipmentAttackSource?.();
 if(eq(h,'EQ056')&&(!forBasic||!globalThis.ascEnemyRuntime1074?.handles(en)))
  ignore=Math.max(ignore,statusRules?.takeHeartseeker1061(G(),h)||0);
 if(eq(h,'EQ060'))ignore=99
 const firebolt=eq(h,'EQ062')&&(forBasic||c?.id==='BASIC-EQ'||c?.category==='Attack'&&
  /\b(?:make|suffers?) (?:a |one |1 )?basic Attack\b/i.test(c.rules||''));
 if(eq(h,'EQ064')&&s.chargedFocusRound===G().round){bonus+=1;delete s.chargedFocusRound}
 if(!forBasic&&apprenticeWandSpell(h,c)&&markCardOnce1085(h,c,'eq069'))bonus+=1
 if(!globalThis.ascEnemyRuntime1074?.handles(en))bonus+=globalThis.ascEnemyWorld1074?.takeVanguard(G(),h)||0;
 const brace=globalThis.ascEnemyWorld1074?.takeMilitiaSpearBrace(G(),h,en)||0;
 if(brace){bonus+=brace;notes.push('Militia Spear Brace +1')}
 const openingCut=globalThis.ascStatusRules33627?.takeOpeningCut(G(),h)||0;
 if(openingCut){bonus+=openingCut;notes.push('Opening Cut +3')}
 if(eq(h,'EQ121')&&!forBasic&&fireCard(c)&&damagingCard(c)&&!globalThis.ascEnemyRuntime1074?.handles(en)&&markCardOnce1085(h,c,'eq121'))post+=1
 if(statusRules?.takeRootedStance(G(),h,equipmentSource?.equipmentMelee1061??statusRules.meleeAttackSource(c,Number(q.d??q.dist??0)>0))){bonus+=1;notes.push('Rooted Stance +1')}
 const typedEnemy=globalThis.ascEnemyRuntime1074?.handles(en);
 if(!typedEnemy&&globalThis.ascEnemyWorld1074?.takeGuidingLight(G(),h,en,{isAttack:true})){bonus++;notes.push('Guiding Light +1')}
 if(!typedEnemy&&globalThis.ascEnemyWorld1074?.takeHexFocus(G(),h,en,{isAttack:true})){
  bonus++;notes.push('Hex Focus +1');
 }
 if(!typedEnemy&&globalThis.ascEnemyWorld1074?.takeSkirmishShot(G(),h,{isAttack:true})){
  bonus++;notes.push('Skirmish Shot +1');
 }
 if(!typedEnemy&&eq(h,'EQ128')&&s.eq128Enc!==enc){ignore=Math.max(ignore,1);s.eq128Enc=enc}
 const firstAttackBonus=globalThis.ascStatusRules33627?.takeFirstAttackWeaponBonus(G(),h)||0;
 if(firstAttackBonus){bonus+=firstAttackBonus;notes.push(wdef(h)?.id==='EQ127'?'Steady Aim +1':'Desperate Swing +1')}
 if(!typedEnemy&&eq(h,'EQ131')&&enemyArmor(en)>=2&&s.eq131Enc!==enc){ignore=Math.max(ignore,1);s.eq131Enc=enc}
 const world=globalThis.ascEnemyWorld1074;
 const basicSource=forBasic||['BASIC','BASIC-EQ'].includes(c?.id);
 const starterMelee=basicSource?melee:world?.starterMeleeCard(c,q.t===curTile(h));
 const cast=equipmentCardCast1085;
 const flashingBlades=cast?.hero===h&&cast.card===c&&h==='Lucien'&&c.id==='H015-004';
 const continuingFlashingBlades=flashingBlades&&cast.checkedSingleCombat;
 if(flashingBlades)cast.checkedSingleCombat=true;
 const starterBonuses=(world?.starterAttackBonuses(G(),h,en,{isAttack:true,melee:starterMelee})||[]).filter(id=>
  !(id==='EQ133'&&continuingFlashingBlades)&&
  (id!=='EQ143'||!typedEnemy||!globalThis.ascEnemyRuntime1074?.duelistTempoCard1061(h,c)));
 const deferredCounter=globalThis.ascEnemyRuntime1074?.deferStarterCounter1061?.(h,en);
 if(deferredCounter&&starterBonuses.includes(deferredCounter))starterBonuses.splice(starterBonuses.indexOf(deferredCounter),1);
 if(starterBonuses.length){
  world.recordStarterAttackBonuses(G(),h,starterBonuses,attackId);
  bonus+=starterBonuses.length;
  for(const id of starterBonuses)notes.push(world.starterAttackMessages[id]);
 }
 if(!forBasic&&world){
  const frame=equipmentCardCast1085;
  const sameCast=frame?.hero===h&&frame.card?.id===c?.id&&(!frame.card.uid||!c.uid||frame.card.uid===c.uid);
  let spellBonuses=sameCast?frame.starterSpellBonuses:undefined;
  if(!spellBonuses){
   spellBonuses=world.starterSpellBonuses(G(),h,c);
   world.recordStarterAttackBonuses(G(),h,spellBonuses,attackId);
   if(sameCast)frame.starterSpellBonuses=spellBonuses;
  }
  bonus+=spellBonuses.length;
  for(const id of spellBonuses)notes.push(world.starterAttackMessages[id]);
 }
 if(eq(h,'EQ141')&&s.spiritMarkTarget===en&&s.spiritMarkRound===G().round){bonus+=1;delete s.spiritMarkTarget;delete s.spiritMarkRound}
 const added=globalThis.ascMechanics33621?.attackMods(h,c,q);if(added){bonus+=added.bonus;post+=added.post}
 return{bonus,ignore,post,firebolt,notes,melee,ranged,before:en.hp,whetstoneWeaponId:added?.whetstoneWeaponId,nightEncounter:added?.nightEncounter};
}
function secondEnemy(q,exclude){let a=(globalThis.livingEnemies?.(q.t)||[]).filter(x=>x!==exclude);return a.length===1?a[0]:choose(a,'Choose another Enemy',x=>`${x.name} — ${x.hp} HP`)}
function afterExtraAttack(h,c,q,damage,dead,ctx,forBasic=false){let en=q?.en,s=es(h);if(!en)return;globalThis.ascMechanics33621?.afterAttack(h,c,q,damage,dead,ctx?.nightEncounter);let et=enemyTags(en),enc=encKey();
 equipmentAttackRiders(h,q,ctx);
 if(dead&&!en.enemyState1074?.defeatProcessed)globalThis.ascStatusRules33627?.armCleavingEdge(G(),h,globalThis.ascEnemyRuntime1074?.equipmentAttackId?.());
 if(damage>0&&eq(h,'EQ018')&&(G().phase!=='Hero Phase'||!globalThis.ascEnemyRuntime1074?.handles(en))){
  const other=secondEnemy(q,en);
  if(other&&markOnce(h,'eq018chain','round'))directEnemy(h,{en:other,t:q.t},1,'Stormcleaver — Chain Lightning','Lightning');
 }
 if(dead&&eq(h,'EQ018')&&(G().phase!=='Hero Phase'||!globalThis.ascEnemyRuntime1074?.handles(en))&&s.eq018CrashEnc!==enc&&
    !globalThis.ascEnemyRuntime1074?.ownsStormcleaverCounter1061(h,en)){
  s.eq018CrashEnc=enc;
  for(const other of (globalThis.livingEnemies?.(q.t)||[]))globalThis.addCond?.(other,'Staggered');
  logx('Stormcleaver — Thunder Crash: living Enemies in the defeated Enemy’s Location become Staggered.');
 }
 if(damage>0&&eq(h,'EQ032')){
  if(h==='Lucien'&&globalThis.ascHealingSummons33627?.playingPerfectFinaleAttack?.()){
   const rules=globalThis.ascHealingSummonsRules33627;
   if(rules.perfectFinaleSweepAvailable(G(),h)){
    const targets=(globalThis.livingEnemies?.(q.t)||[]).filter(target=>target!==en&&!globalThis.ascStatusRules33627.isConcealed(target));
    const other=targets.length===1?targets[0]:choose(targets,'Sweeping Strike: choose another Enemy',target=>target.name);
    if(other){
     directEnemy(h,{en:other,t:q.t},1,'Halberd — Sweeping Strike','Physical','EQ032');
     if(typeof mpMode==='undefined'||mpMode!=='remote'||!mpRoom)rules.markPerfectFinaleSweep(G(),h);
    }
   }
  }else if(markOnce(h,'eq032','round')){
   const other=secondEnemy(q,en);if(other)directEnemy(h,{en:other,t:q.t},1,'Halberd — Sweeping Strike');
  }
 }
 const namedGlaive=forBasic&&c.id==='BASIC'&&basicWeaponFollowUp1061?.hero===h&&
  basicWeaponFollowUp1061.game===G()&&basicWeaponFollowUp1061.followUp.weaponKind==='glaive-sweeping-arc';
 if(!namedGlaive&&eq(h,'EQ035')&&damage>0){let other=secondEnemy(q,en);if(other&&confirm(`Glaive of the Eclipse — Sweeping Arc: deal 2 damage to ${other.name}?`))directEnemy(h,{en:other,t:q.t},2,'Sweeping Arc')}
 if(dead&&eq(h,'EQ039')){logx("Assassin's Dirk — Silent Killer: move up to 2 connected Locations.");freeMove(h,'Silent Killer',2)}
 if(damage>0&&eq(h,'EQ042')&&!globalThis.ascEnemyRuntime1074?.handles(en)&&
    (typeof mpMode==='undefined'||mpMode!=='remote'||!mpRoom)&&globalThis.ascShadowfangFadeAway1061)
  globalThis.ascShadowfangFadeAway1061.arm(G(),h,{eventId:crypto.randomUUID(),damage});
 const namedStormBowAttack=(forBasic||globalThis.ascEnemyWorld1074?.stormBowPaidCard1061(c?.id))&&
  globalThis.ascEnemyRuntime1074?.handlesStormBowChainShot1061(h);
 if(damage>0&&eq(h,'EQ049')&&!namedStormBowAttack){
  if(markOnce(h,'eq049chain','round')){
   const other=secondEnemy(q,en);
   if(other)directEnemy(h,{en:other,t:q.t},1,'Storm Bow — Chain Shot','Lightning');
  }
  if(s.eq049LastEnemy===en&&s.eq049LastRound===G().round-1){
   globalThis.addCond?.(en,'Staggered');
   logx('Storm Bow — Static Charge: Staggered recorded.');
  }
  s.eq049LastEnemy=en;
  s.eq049LastRound=G().round;
 }
 if(damage>0&&eq(h,'EQ059')&&s.eq059Enc!==enc&&en.hp>0){
  const runtime=globalThis.ascEnemyRuntime1074,world=globalThis.ascEnemyWorld1074,game=G();
  const typedBasic=forBasic&&c.id==='BASIC'&&runtime?.handles(en);
  const receipt=game.enemyRules1074?.receipts?.cripplingShot1061?.[h];
  if(!typedBasic&&!(receipt&&receipt===world?.encounter(game))){
   s.eq059Enc=enc;
   globalThis.addCond?.(en,'Rooted');
   logx('Dragonkiller Crossbow — Crippling Shot: Movement becomes 0 through next activation (represented by Rooted).');
  }
 }
 if(damage>0&&eq(h,'EQ060')&&s.eq060Enc!==enc&&confirm("Heaven's Judgment — use once-per-encounter Judgment for +3 Radiant damage and suppress Reactions?")){s.eq060Enc=enc;directEnemy(h,q,3,"Heaven's Judgment",'Radiant');en.noReactionsUntilActivation33612=true}
 if(damage>0&&eq(h,'EQ062')&&!forBasic&&fireCard(c)&&en.hp>0)globalThis.addCond?.(en,'Burning')
 if(damage>0&&eq(h,'EQ063')){if(forBasic&&en.hp>0){globalThis.addCond?.(en,'Slowed');en.slowedUntilActivation=true}if(!forBasic&&coldCard(c)&&s.eq063Enc!==enc&&en.hp>0){s.eq063Enc=enc;globalThis.addCond?.(en,'Rooted')}}
 if(damage>0&&eq(h,'EQ064')&&lightningCard(c)){if(markOnce(h,'eq064chain','round')){let other=secondEnemy(q,en);if(other)directEnemy(h,{en:other,t:q.t},1,"Stormcaller's Staff — Chain Lightning",'Lightning')}s.chargedFocusRound=G().round}
 if(damage>0&&eq(h,'EQ066')&&natureCard(c)&&markOnce(h,'eq066','round')&&en.hp>0&&confirm('Staff of the Ancient Grove — Grasping Vines: Root target?'))globalThis.addCond?.(en,'Rooted')
 if(damage>0&&eq(h,'EQ071')&&arcaneCard(c)&&en.hp>0)globalThis.addCond?.(en,'Weakened')
 if(damage>0&&eq(h,'EQ075')&&fireCard(c))heal(h,1,'Wand of the Phoenix — Phoenix Flame')
 if(dead&&eq(h,'EQ117')){let allies=hereHeroes(h,false);let ally=choose(allies,"Captain's Warblade — choose ally to Move",x=>globalThis.heroDisplayName?.(x)||x);if(ally)freeMove(ally,'Commanding Strike',1)}
 if(dead&&!en.enemyState1074?.defeatProcessed&&globalThis.ascEnemyWorld1074?.nightglassFade(G(),h,q.t,en))logx('Nightglass Daggers — Fade: gains Hidden.');
 if(!globalThis.ascEnemyRuntime1074?.handles(en))globalThis.ascEnemyWorld1074?.recordGuidingLight(G(),h,en,damage);
 if(damage>0&&eq(h,'EQ132')&&en.hp>0&&en.enteredLocRound33612===G().round&&en.enteredLocKey33612===kxy(pos(h).x,pos(h).y)){
  const hosted=typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
  if(forBasic&&c.id==='BASIC'&&G().phase==='Hero Phase'&&globalThis.controlledHero()===h){
   if(!hosted)return chooseKeepBack1061(h,en);
   // The hosted paid Basic opens Keep Back from the room's accepted entry and hit.
   return;
  }
  if(markOnce(h,'eq132','round')&&confirm(`Fighting Spear — Keep Back: Push ${en.name}?`)){let ref=enemyRef(en);if(ref)moveEnemy(h,ref,'Keep Back')}
 }
 if(dead&&damage>0&&eq(h,'EQ011')&&!equipmentFollowupsInFlight.has(h+':EQ011')){
  const named=basicWeaponFollowUp1061;
  if(forBasic&&c.id==='BASIC'&&named?.hero===h&&named.game===G())return chooseBasicCleave1061(h,q,named);
  if(holdsPaidCleaveDefeat1061(h,c,q)){
   named.cleave={primary:q,attack:globalThis.ascEnemyRuntime1074.retainBasicAttackFrame1061(target=>resolveCleave1061(h,target,en,true))};
  }else{
   const [target]=cleaveTargets1061(h,q);
   if(target&&confirm(`Greatsword of the Vanguard — Cleave: make a free Attack against ${target.en.name}?`))
    resolveCleave1061(h,target,en);
  }
 }
 if(eq(h,'EQ047')&&sameLocEnemyCount(h)===0&&confirm('Elven Longbow — Graceful Shot: move to a connected revealed Location?'))freeMove(h,'Graceful Shot',1);
 if(dead&&!en.enemyState1074?.defeatProcessed&&globalThis.ascEnemyWorld1074?.shadowleatherFade(G(),h,en))
  logx(`Shadowleather Coat — Fade Away: ${globalThis.heroDisplayName?.(h)||h} gains Hidden.`);
 if(namedGlaive)return chooseGlaiveSweepingArc1061(h,q,basicWeaponFollowUp1061);
 if(en.hp>0&&globalThis.ascStatusRules33627?.wearWeapon(G(),h,'EQ041')&&
    !equipmentFollowupsInFlight.has(h+':EQ041')&&!twinStrikeUsed1061(h)){
  const named=basicWeaponFollowUp1061;
  if(forBasic&&c.id==='BASIC'&&named?.hero===h&&named.game===G()){
   if(damage>0||globalThis.ascEnemyRuntime1074?.twinfangPrimaryHit1061(h,en))return chooseBasicTwinStrike1061(h,q,named);
  }else if(damage>0){
   const savedPrimary=c.twinfangNamedPrimary1061===true&&globalThis.ascTwinfangFlurry1061?.precisionPrimaryEvent(G(),h,c,en);
   if(!savedPrimary&&confirm(`Twinfang Blades — Twin Strike: make a second Attack against ${en.name} for -1 Damage?`))
    resolveTwinStrike1061(h,q,en);
  }
 }
 if(eq(h,'EQ048')&&ctx?.ranged&&!equipmentFollowupsInFlight.has(h+':EQ048')&&!rapidShotUsed1061(h)){
  const named=basicWeaponFollowUp1061;
  if(h==='Rowan'&&globalThis.ascEnemyHeroAttack1074?.paidRecurveBowCard1061(c.id)&&named?.hero===h&&named.game===G()&&
     named.followUp.card?.uid===c.uid){
   if(globalThis.ascEnemyRuntime1074?.rapidShotPrimaryHit1061(h,en)){
    const attack=globalThis.ascEnemyRuntime1074.retainBasicAttackFrame1061(target=>resolveRapidShot1061(h,target,en,true));
    if(attack)named.recurveCardShot={primary:q,attack};
   }
   return;
  }
  if(forBasic&&c.id==='BASIC'&&named?.hero===h&&named.game===G()){
   if(damage>0||globalThis.ascEnemyRuntime1074?.rapidShotPrimaryHit1061?.(h,en))return chooseBasicRapidShot1061(h,q,named);
   return;
  }
  if(damage<=0)return;
  const targets=rapidShotTargets1061(h,en);
  if(targets.length&&confirm('Recurve Bow — Rapid Shot: make a second ranged Attack against a different target for -1 Damage?')){
   const target=choose(targets,'Rapid Shot — choose a different target',row=>`${row.en.name} — ${row.t.name}`);
   if(target)resolveRapidShot1061(h,target,en);
  }
 }
}

function installAttackPipeline(){
 globalThis.equipmentGrantedAttack33621=freeBasic33612;
 globalThis.equipmentDragonsteelAttack1061=dragonsteelAttack;
 globalThis.ascBasicWeaponFollowUp1061={kind:basicWeaponFollowUpKind1061,resolve:runBasicWeaponFollowUp1061,
  holdsPaidCleaveDefeat1061,finishPaidCleave1061,chooseThrowingKnifeRapidShot1061,holdsGlaiveCard1061,chooseGlaiveCardSweepingArc1061,
  waiting:game=>!!game&&waitingWeaponFollowUp1061===game,
  release:game=>{if(waitingWeaponFollowUp1061===game)waitingWeaponFollowUp1061=null}};
 // Basic Attack gets its own equipment channel so the combat log does not mislabel Equipment as a Hero Card.
 globalThis.equipmentBasicAttackMods33612=function(h,en,q){
  const ctx=baseExtraAttackMods(h,{id:'BASIC',name:'Basic Attack',category:'Attack'},q,true);
  q.equipmentBasicAttack33612={en,before:Number(en?.hp||0),ctx};
  return {bonus:ctx.bonus,ignore:ctx.ignore,notes:ctx.notes};
 };
 globalThis.equipmentBasicAttackAfter33612=function(h,en,dead,q){
  const rec=q.equipmentBasicAttack33612;
  if(!rec||rec.en!==en)return;
  delete q.equipmentBasicAttack33612;
  const damage=Math.max(0,rec.before-Number(en.hp||0));
  equipmentAttackRiders(h,q,rec.ctx);
  try{globalThis.equipmentAfterDamage321?.(h,en,Math.max(0,rec.before-Number(en.hp||0)),Number(en.hp||0)<=0)}catch(_){}
  return afterExtraAttack(h,{id:'BASIC',name:'Basic Attack',category:'Attack'},q,damage,Number(en.hp||0)<=0,{...rec.ctx,post:0,firebolt:false},true);
 };
 if(typeof globalThis.runtimeHeroAttackEnemy==='function'){const old=globalThis.runtimeHeroAttackEnemy;globalThis.runtimeHeroAttackEnemy=function(h,c,q,b=0,ig=0){let ctx=baseExtraAttackMods(h,c,q,false),before=Number(q?.en?.hp||0),r=old.call(this,h,c,q,Number(b||0)+ctx.bonus,Math.max(Number(ig||0),ctx.ignore)),damage=Math.max(0,before-Number(q?.en?.hp||0));equipmentAttackRiders(h,q,ctx);afterExtraAttack(h,c,q,damage,Number(q?.en?.hp||0)<=0,{...ctx,post:0,firebolt:false},false);return Number(q?.en?.hp||0)<=0||r};}
 // Effective enemy Armor honors temporary equipment debuffs.
 if(typeof globalThis.effArmor==='function'){const old=globalThis.effArmor;globalThis.effArmor=function(en){let n=Number(old.apply(this,arguments)||0),r=Number(G()?.round||0);if(en?.eq073PenaltyRound33612===r)n-=Number(en.eq073ArmorPenalty33612||0);return Math.max(0,n)}}
 // Track enemy activation / entry for cards that key off those events.
 if(typeof globalThis.enemyStartActivation322==='function'){const old=globalThis.enemyStartActivation322;globalThis.enemyStartActivation322=function(en,p){en.activatedRound33612=G()?.round;return old.apply(this,arguments)}}
 if(typeof globalThis.extraEnemyEntryReactionWindow==='function'){const old=globalThis.extraEnemyEntryReactionWindow;globalThis.extraEnemyEntryReactionWindow=async function(en,p){try{en.enteredLocRound33612=G()?.round;en.enteredLocKey33612=kxy(p.x,p.y);globalThis.ascEnemyWorld1074?.closeGuardEntry?.(G(),en,en.enteredLocKey33612)}catch(_){}return old.apply(this,arguments)}}
}

function installDefenseHealing(){
 // Apply Equipment protections to every damage source routed through the shared damage function.
 if(typeof globalThis.damageHeroBy==='function'){const old=globalThis.damageHeroBy;globalThis.damageHeroBy=function(h,n,label='Effect',damageOptions){n=Number(n||0);let s=es(h),txt=String(label||''),hp=heroHp(h);
   const status=globalThis.ascStatusRules33627;
   const scopedDamage=status?.currentHeroDamageOptions?.(status.body(G(),h));
   const declaredType=damageOptions?.damageType??scopedDamage?.damageType;
   const canPrevent=damageOptions?.preventDamage??scopedDamage?.preventDamage;
   const unavoidable=damageOptions?.unavoidable??scopedDamage?.unavoidable;
   const robe=G()?.equipped?.[h]?.Armor;
   // Older effect handlers only pass a label. Typed damage uses the shared resolver.
   if(n>0&&(robe==='EQ096'||robe==='EQ135')&&!declaredType&&canPrevent!==false&&!unavoidable&&
      !status?.magicalArmorUsed1061(G(),h,robe)&&/magic|magical|arcane|fire|cold|frost|lightning|radiant|shadow|element/i.test(txt)&&
      markOnce(h,robe.toLowerCase(),'round')){
    const runic=robe==='EQ096';
    n=Math.max(0,n-(runic?2:1));
    logx(runic?'Runed Battlerobes — Runic Ward: damage reduced by 2.':"Initiate's Robes — Spellguard: damage reduced by 1.");
   }
   if(scopedDamage?.weatheredSource1061===undefined){
    const source=damageOptions?.weatheredSource1061??/hazard|environment|beast|wolf|bear|spider|warg|owlbear/i.test(txt);
    n=status?.weatheredDamage1061?.(G(),h,n,{...scopedDamage,...damageOptions,weatheredSource1061:source,log:logx})??n;
   }
   const ownEffect=scopedDamage?.ownEffectHero1061;
   if(ownEffect){
    const reduced=status.heatSinkReduction1061(G(),h,n,ownEffect);
    if(reduced<n)logx('Ember Charm — Heat Sink: self-damage reduced by 1.');
    n=reduced;
   }
   n=status?.steadfastPrayerDamage1061?.(G(),h,n,{...scopedDamage,...damageOptions,log:logx})??n;
   const protectorSaves=n===hp&&globalThis.ascStatusRules33627?.knightPlateProtectorReady1061(G(),h,damageOptions);
   let fatal=n>=hp&&hp>0&&!protectorSaves;
   if(fatal&&!status?.bladeResolveReady1061?.(G(),h,{...scopedDamage,...damageOptions})){let prevented=false;
    if(eq(h,'EQ050')&&!used(h,'EQ050death','enc')){
     markOnce(h,'EQ050death','enc');n=Math.max(0,hp-1);prevented=true;
     logx(`${globalThis.equipmentById?.('EQ050')?.name||'EQ050'}: defeat prevented; ${globalThis.heroDisplayName?.(h)||h} remains at 1 Health.`);
    }
    const ancientScales=status?.ancientScalesReady1061(G(),h,{...scopedDamage,...damageOptions});
    if(!prevented&&!ancientScales&&eq(h,'EQ075')&&!s.eq075CampaignSpent&&confirm("Wand of the Phoenix — Rebirth: discard this Equipment to recover to 50% Health instead of being Defeated?")){s.eq075CampaignSpent=true;n=0;let slot=G()?.equipped?.[h];if(slot){for(const k of ['Weapon','Offhand','Shield','Armor'])if(slot[k]==='EQ075')slot[k]=null;if(Array.isArray(slot.Accessory))slot.Accessory=slot.Accessory.filter(x=>x!=='EQ075')}setHeroHp(h,Math.max(1,Math.ceil(heroMax(h)/2)));clearNegative(h);prevented=true;logx('Wand of the Phoenix — Rebirth: recovered to 50% Health and removed negative Conditions.')}
    let ph=partyItem('LT157');if(!prevented&&!ancientScales&&ph&&!G()?.campaign?.phoenixHeartSpent33612&&confirm('Phoenix Heart — prevent this Defeat and restore the Hero to full Health?')){G().campaign=G().campaign||{};G().campaign.phoenixHeartSpent33612=true;n=0;setHeroHp(h,heroMax(h));prevented=true;logx('Phoenix Heart: Defeat prevented; Hero restored to full Health. Treasure marked spent for this Campaign.')}
   }
   return old.call(this,h,n,label,damageOptions);
  }}
 // Healing triggers: Staff of Renewal and Pilgrim's Holy Symbol.
 if(typeof globalThis.healHeroBy==='function'){
  const old=globalThis.healHeroBy;
  globalThis.healHeroBy=function(target,n,label='Effect'){
   if(eq(target,'EQ099')&&/\bRest\b/i.test(String(label)))n=Number(n||0)+1;
   const owner=globalThis.ascStatusRules33627?.currentHealingOwner?.(G(),target);
   const before=heroHp(target),result=old.call(this,target,n,label),gained=Math.max(0,heroHp(target)-before);
   // Null marks neutral recovery. Only an absent context uses the legacy acting Hero fallback.
   const game=G(),healer=owner===undefined?(game?.equipmentLootActingHero33612||globalThis.controlledHero?.()):owner;
   if(gained>0&&healer&&healer!==target&&eq(healer,'EQ065')){
    old.call(this,target,2,'Staff of Renewal — Healing Surge');
    logx('Staff of Renewal — Healing Surge: +2 additional Health.');
   }
   if(gained>0&&globalThis.ascHealingSummonsRules33627?.grantSteadfastPrayer1061(game,target,healer))
    logx("Pilgrim's Holy Symbol — Steadfast Prayer: healed ally gains +1 Armor against the next damage source this round.");
   return result;
  };
 }
 // Equipment defensive riders that know the attacking Enemy/range.
 if(typeof globalThis.runtimeHeroReactionWindow==='function'){
  const old=globalThis.runtimeHeroReactionWindow;
  globalThis.runtimeHeroReactionWindow=async function(en,target,die,atk,raw,range,options){
   const out=await old.apply(this,arguments)||{},hero=target?.id;
   if(!hero)return out;
   out.reduce=Number(out.reduce||0);
   out.armor=Number(out.armor||0);
   if(eq(hero,'EQ003')&&Number(range||0)===0&&markOnce(hero,'eq003','round'))out.reduce+=1;
   if(!options?.typedAttack&&!options?.closeGuardHandled1061){
    const game=G(),world=globalThis.ascEnemyWorld1074,suppressed=!!world?.heroEffects(game,hero,'suppressDefense').length;
    const armor=world?.closeGuardArmor?.(game,hero,en,{armorSuppressed:suppressed})||0;
    if(world?.spendCloseGuard?.(game,hero,en)&&armor){
     out.armor+=armor;
     logx('Brigandine Vest — Close Guard: +1 Armor against this Enemy Attack.');
    }
   }
   return out;
  };
 }
 // Enemy post-damage riders.
 if(typeof globalThis.enemyAfterDamage322==='function'){const old=globalThis.enemyAfterDamage322;globalThis.enemyAfterDamage322=function(en,p,target,dmg,context){let r=old.apply(this,arguments),h=target?.id;if(!context?.vanishManaged1061&&h&&dmg>0&&eq(h,'EQ108')&&!used(h,'eq108','enc')&&!globalThis.ascCloakVanish1061?.spent(G(),h,en)){markOnce(h,'eq108','enc');globalThis.addHeroCondition?.(h,'Hidden');if(confirm('Cloak of Vanishing — Vanish: move to a connected revealed Location?'))freeMove(h,'Vanish',1)}return r}}
}

const activeEquipmentAbilities33612={
 EQ020:{name:'Worldsplitter — Earthshatter',label:'Earthshatter',rule:'earthshatter1061',receipt:'earthshatter'},
 EQ027:{name:'Titan’s Maul — Earthquake',label:'Earthquake',rule:'earthquake1061',receipt:'earthquake'},
 EQ051:{name:'Starfall Longbow — Falling Star'},
 EQ120:{name:'Starfall Staff — Starfall'},
};
let activeEquipmentChoice33612=false;
function finishAreaEquipment33612(game,world,hero,result,name){
 if(result.error){logx(result.error);return false}
 for(const hit of result.enemyDamage.filter(row=>row.removed)){
  const found=world.find(game,hit.enemyId);
  if(!found)continue;
  (globalThis.recordKill32521||globalThis.creditKill3259)?.(hero,found.en,name);
  found.t.enemies=found.t.enemies.filter(enemy=>enemy!==found.en);
  globalThis.q001AfterEnemyDefeat?.();
 }
 renderx();return true;
}
async function usePhysicalAreaEquipment33612(hero,prompt,equipment){
 const game=G(),world=globalThis.ascEnemyWorld1074,ability=world[equipment.rule],claim=ability.ready(game,hero);
 const {name,label,receipt}=equipment;
 if(!claim){logx(name+' requires an in-range Enemy and an unused Encounter ability.');return false}
 const round=game.round,activationSeq=game.roomAuthority3300?.activationSeq;
 const message=receipt==='earthquake'?
  'Deal 3 Physical Damage to each Enemy in your Location and connected Locations. Knock Down survivors.':
  `At ${game.tiles[claim.origin].name}, deal 4 Physical Damage to every Enemy and Knock Down survivors.`;
 const accepted=await prompt.confirm({title:name,message,acceptLabel:'Use '+label,declineLabel:'Cancel'});
 if(!accepted||G()!==game||game.round!==round||game.roomAuthority3300?.activationSeq!==activationSeq||
    globalThis.controlledHero?.()!==hero)return false;
 if(typeof mpMode!=='undefined'&&mpMode==='remote'&&mpRoom){
  if(!globalThis.mpConnected?.()){logx('Reconnect before using '+label+'.');return false}
  return !!(await globalThis.ascMechanics33621?.command(ability.op,{...claim,activationSeq},hero))?.[receipt];
 }
 const result=ability.cast(game,hero,claim,{commandId:crypto.randomUUID(),log:logx});
 return finishAreaEquipment33612(game,world,hero,result,name);
}
async function useFallingStar33612(hero,prompt){
 const game=G(),world=globalThis.ascEnemyWorld1074,bow=world.fallingStarLongbow1061,ready=bow.ready(game,hero);
 if(!ready){logx('Starfall Longbow — Falling Star is unavailable.');return false}
 const round=game.round,activationSeq=game.roomAuthority3300?.activationSeq;
 const choices=bow.choices(game,hero);
 if(!choices.length)return false;
 const tileKey=await prompt.choose({title:activeEquipmentAbilities33612.EQ051.name,
  message:'Choose a Location. Deal 4 Radiant Damage to each Enemy there.',
  options:choices.map(({tileKey,label,targets})=>({id:tileKey,label,
   description:`${targets.length} Enem${targets.length===1?'y':'ies'}`})),cancelLabel:'Cancel'});
 const selected=choices.find(row=>row.tileKey===tileKey);
 if(!selected||G()!==game||game.round!==round||game.roomAuthority3300?.activationSeq!==activationSeq||
    globalThis.controlledHero?.()!==hero)return false;
 const claim={...ready,tileKey,targets:selected.targets,activationSeq};
 if(typeof mpMode!=='undefined'&&mpMode==='remote'&&mpRoom){
  if(!globalThis.mpConnected?.()){logx('Reconnect before using Falling Star.');return false}
  return !!(await globalThis.ascMechanics33621?.command(bow.op,claim,hero))?.fallingStar;
 }
 const result=bow.cast(game,hero,claim,{commandId:crypto.randomUUID(),log:logx});
 return finishAreaEquipment33612(game,world,hero,result,activeEquipmentAbilities33612.EQ051.name);
}
async function useStarfallStaff33612(hero,prompt){
 const game=G(),world=globalThis.ascEnemyWorld1074,staff=world.starfallStaff1061,ready=staff.ready(game,hero);
 if(!ready){logx('Starfall Staff — Starfall is unavailable.');return false}
 const round=game.round,turn=game.roomAuthority3300?.activationSeq;
 const options=staff.choices(game,hero).map(({tileKey,label,count})=>({id:tileKey,label,
  description:`${count} Enem${count===1?'y':'ies'}`}));
 if(!options.length)return false;
 const tileKey=await prompt.choose({title:activeEquipmentAbilities33612.EQ120.name,
  message:'Choose a Location. Roll once and deal damage to each Enemy there using the roll, Weapon Bonus, and their Armor. The Location becomes Arcane through the end of the next Round.',
  options,cancelLabel:'Cancel'});
 if(!tileKey||G()!==game||game.round!==round||game.roomAuthority3300?.activationSeq!==turn||globalThis.controlledHero?.()!==hero)return false;
 const claim={copy:ready.copy,encounter:ready.encounter,origin:ready.origin,tileKey};
 if(typeof mpMode!=='undefined'&&mpMode==='remote'&&mpRoom){
  if(!globalThis.mpConnected?.()){logx('Reconnect before using Starfall.');return false}
  return !!(await globalThis.ascMechanics33621?.command(staff.op,claim,hero))?.starfall;
 }
 const result=staff.cast(game,hero,claim,{roll:1+Math.floor(Math.random()*6),commandId:crypto.randomUUID(),log:logx});
 return finishAreaEquipment33612(game,world,hero,result,activeEquipmentAbilities33612.EQ120.name);
}
async function activeEquipmentAbility33612(h,id){
 if(!Object.hasOwn(activeEquipmentAbilities33612,id)||activeEquipmentChoice33612)return false;
 if(!eq(h,id)||globalThis.heroDefeated?.(h)){logx('EQUIPMENT: ability cannot be used by this Hero.');return false}
 const game=G();
 if(game?.phase!=='Hero Phase'){logx('EQUIPMENT: active abilities may be used during the Hero Phase.');return false}
 const prompt=globalThis.ascGameChoice;
 if(!prompt){logx('EQUIPMENT: choices are still loading.');return false}
 activeEquipmentChoice33612=true;
 try{
  const physical=activeEquipmentAbilities33612[id];
  if(physical.rule)return await usePhysicalAreaEquipment33612(h,prompt,physical);
  if(id==='EQ051')return await useFallingStar33612(h,prompt);
  return await useStarfallStaff33612(h,prompt);
 }finally{activeEquipmentChoice33612=false}
}
function installActiveEquipmentUI(){
 globalThis.activateEquipment33612=activeEquipmentAbility33612;
 if(typeof globalThis.renderInventory!=='function')return;const old=globalThis.renderInventory;globalThis.renderInventory=function(){let r=old.apply(this,arguments);try{let h=globalThis.controlledHero?.();for(const id of Object.keys(activeEquipmentAbilities33612)){if(!eq(h,id))continue;let def=globalThis.equipmentById?.(id);for(const card of document.querySelectorAll('#equippedList .invCard')){if(!def||!card.textContent.includes(def.name)||card.querySelector(`[data-active-eq="${id}"]`))continue;let box=card.querySelector('.invActions')||(()=>{let x=document.createElement('div');x.className='invActions';card.appendChild(x);return x})(),b=document.createElement('button');b.textContent='Use Ability';b.dataset.activeEq=id;b.onclick=()=>activeEquipmentAbility33612(h,id);box.prepend(b)}}}catch(e){logx(`EQUIPMENT UI: ${e}`)}return r}
}

function installStatusAndCardHooks(){
 // Track the acting Hero while a card resolves so status-driven accessories know who caused the status.
 if(typeof globalThis.playExtraCard==='function'){
  const old=globalThis.playExtraCard;
  globalThis.playExtraCard=function(c){
   const h=globalThis.controlledHero?.(),game=G();
   const wandSpell=apprenticeWandSpell(h,c)&&c?.uid&&st(h)?.hand?.some(card=>card.uid===c.uid);
   game.equipmentLootActingHero33612=h;
   const priorCast=equipmentCardCast1085;
   equipmentCardCast1085={hero:h,card:c,uses:new Map()};
   try{return old.apply(this,arguments)}
   finally{
    equipmentCardCast1085=priorCast;game.equipmentLootActingHero33612=null;
    const body=st(h);
    if(wandSpell&&G()===game&&!body?.hand?.some(card=>card.uid===c.uid)&&body?.discard?.some(card=>card.uid===c.uid)){
     markOnce(h,'eq069','round');
     if(!globalThis.mpConnected?.()||typeof mpMode==='undefined'||mpMode!=='remote'){
      const wand=globalThis.ascApprenticeWand1061;
      wand.record(game,h,wand.firstCast(game,h,c));
     }
    }
   }
  };
 }
 if(typeof globalThis.addEnemyStatus==='function'){const old=globalThis.addEnemyStatus;globalThis.addEnemyStatus=function(en,n){let h=G()?.equipmentLootActingHero33612||globalThis.controlledHero?.(),r=old.apply(this,arguments);if(h&&eq(h,'EQ141')&&!globalThis.ascEnemyWorld1074?.spiritMarkSpent(G(),h)&&markOnce(h,'eq141','round')){let s=es(h);s.spiritMarkTarget=en;s.spiritMarkRound=G().round;logx(`Carved Totem — Spirit Mark: next Attack against ${en.name} this round gains +1 Attack.`)}return r}}
 // Field Toolkit: device/object Hero-card effects cost 1 less once per round.
 if(typeof globalThis.extraCardActionCost32611==='function'){const old=globalThis.extraCardActionCost32611;globalThis.extraCardActionCost32611=function(h,c,s){let cost=Number(old.apply(this,arguments));let device=/device|object|turret|trap|snare|totem|servant|ward|repair|place|interact/i.test(String([c?.name,c?.rules,c?.traits,c?.keywords,c?.category].filter(Boolean).join(' ')));if(eq(h,'EQ144')&&device&&!used(h,'eq144','round')&&cost>0){c._fieldToolkit33612=true;cost=Math.max(0,cost-1)}return cost}}
 // Consume Field Toolkit only after the card leaves hand / resolves.
 if(typeof globalThis.discardExtraCard==='function'){const old=globalThis.discardExtraCard;globalThis.discardExtraCard=function(h,c){let r=old.apply(this,arguments);if(c?._fieldToolkit33612){delete c._fieldToolkit33612;markOnce(h,'eq144','round');logx('Field Toolkit — Prepared Hands: Action Cost reduced by 1.')}return r}}
}

function installCompatibilityHooks(){
 // Route legacy H001-H003 damage through the same authoritative damage pipeline used by expanded Heroes.
 // This is what lets Equipment/Relic prevention, defeat prevention, and Hero-card damage reactions see the hit.
 if(typeof globalThis.damageHero==='function'&&typeof globalThis.damageHeroBy==='function'){
  const old=globalThis.damageHero;
  globalThis.damageHero=function(q,d,{typedAttack=false}={}){
   const h=q?.id;
   if(h&&!typedAttack)d=globalThis.ascStatusRules33627?.woodenBuckler1061(G(),h,d,{isAttack:true,log:logx})??d;
   if(h&&['Aldric','Lyra','Seraphine'].includes(h))return globalThis.damageHeroBy(h,d,'ENEMY ATTACK');
   return old.call(this,q,d);
  };
 }
 // Guarded is the shared condition name; Aldric's oldest armor calculator still reads the legacy "Guard" name.
 if(typeof globalThis.aldricArmor==='function'){
  const old=globalThis.aldricArmor;
  globalThis.aldricArmor=function(){let v=Number(old.apply(this,arguments)||0);try{if(globalThis.heroHasCondition?.('Aldric','Guarded')&&!globalThis.heroHasCondition?.('Aldric','Guard'))v+=1}catch(_){}return v};
 }

}

function installRoundHooks(){
 if(typeof globalThis.endTurn==='function'){const old=globalThis.endTurn;globalThis.endTurn=async function(){let before=Number(G()?.round||0);let r=await old.apply(this,arguments);if(Number(G()?.round||0)!==before){for(const h of (globalThis.partyHeroes?.()||[])){if(eq(h,'EQ066')&&naturalTile(h))heal(h,1,'Staff of the Ancient Grove — Nature’s Blessing');let s=es(h);if(s.focusTonicThroughRound!=null&&Number(s.focusTonicThroughRound)<Number(G().round||0)){try{globalThis.removeHeroCondition?.(h,'Inspired')}catch(_){}delete s.focusTonicThroughRound}}for(const t of Object.values(G()?.tiles||{}))for(const en of (t.enemies||[])){if(en.eq072ArmorPenaltyRound33612<Number(G().round||0)){delete en.eq072ArmorPenalty33612;delete en.eq072ArmorPenaltyRound33612}if(en.eq073PenaltyRound33612<Number(G().round||0)){delete en.eq073ArmorPenalty33612;delete en.eq073AttackPenalty33612;delete en.eq073MovePenalty33612;delete en.eq073PenaltyRound33612}}}return r}}
}

function installRelicsCrafting(){
 // LT159 Crystal of Creation is intentionally NOT auto-wired here: the crafting engine validates and consumes
 // materials in separate paths. Enabling only recipe eligibility would allow a false-positive craft and then
 // consume the wrong materials. Keep the item intact until a single authoritative material-substitution hook exists.
 globalThis.ascEquipmentLootParity33612=()=>{const channel=!!globalThis.ascendanceEquipmentAutoHitAudit33613?.().corrected?.includes('EQ116');return {build:V,fullEffectCertification:false,equipmentRows:typeof EQUIPMENT_CARDS!=='undefined'?EQUIPMENT_CARDS.length:144,equipmentRuntimeCovered:globalThis.ascMechanics33621?144:137+Number(channel),equipmentRuleBlocked:globalThis.ascMechanics33621?0:7-Number(channel),consumables:30,consumablesOperational:globalThis.ascMechanics33621?30:28,consumablesRuleBlocked:globalThis.ascMechanics33621?0:2,fullRosterConsumables:true,basicAttackEquipmentPipeline:true,starterEquipment121_144:true,relicLegendaryHooks:['LT149','LT157'],relicLegendaryRuleBlocked:globalThis.ascMechanics33621?[]:['LT150','LT159'],knownRuleBlocks:globalThis.ascMechanics33621?[]:['LT012 Rest action','LT026 Locked/Trap interaction','LT150 extra Hero turn semantics','LT159 crafting material substitution','EQ013 terrain/structure adjacency','EQ025 Stagger Save','EQ044 Advantage + extra full turn','EQ055 Rapid Fire/reload action semantics','EQ068 encounter stance + generic Ability cooldown','EQ103 authoritative Travel Severity reroll',...(channel?[]:['EQ116 Hero attack-die reroll'])]}};
}

function install(){if(installed)return;if(typeof globalThis.heroHasEquipped!=='function'||typeof globalThis.useConsumable!=='function'||typeof globalThis.runtimeHeroAttackEnemy!=='function')return setTimeout(install,250);installed=true;installConsumables();installMovementAndStats();installAttackPipeline();installDefenseHealing();installActiveEquipmentUI();installStatusAndCardHooks();installCompatibilityHooks();installRoundHooks();installRelicsCrafting();
 function mark(){try{globalThis.ASCENDANCE_BUILD=V;document.documentElement.dataset.ascendanceBuild=V;let e=document.querySelector('.frontVersion32714');if(e)e.textContent='v'+V}catch(_){}}
 mark();setTimeout(mark,250);setTimeout(mark,1800);setTimeout(mark,5200);setTimeout(mark,8200);let markerTimer=setInterval(mark,500);setTimeout(()=>clearInterval(markerTimer),15000);logx('3.36.12 EQUIPMENT + LOOT PARITY: full-roster Consumable and Equipment/Relic audit layer loaded.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,60));else setTimeout(install,60);setTimeout(install,1400);
})();
