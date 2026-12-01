// Shared first-Reveal receipts and the authored Q003 Vault Key / sealed armory.
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?()=>require('./enemy-world-v1074.js'):()=>root.ascEnemyWorld1074);if(node)module.exports=api;else root.ascLocationQuestRules33627=api})(globalThis,enemyWorld=>{
'use strict';
const keyId='LT118',questId='Q003',locationId='L017';
const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g?.lyra:h==='Seraphine'?g?.seraphine:g?.heroRuntimeStates?.[h]||g?.extraHeroes?.[h];
const pos=(g,h)=>h==='Aldric'?g?.hero:body(g,h);
const party=g=>Array.isArray(g?.partyHeroes)?g.partyHeroes:[];
const raider=en=>!!en&&(en.type==='Raider'||en.enemyId==='E001'||en.id==='E001'||/\bGoblin Raider\b/i.test(String(en.name||'')));
const qstate=g=>g?.campaign?.q003;
function active(g){
 const c=g?.campaign;if(!c||c.currentQuest!==questId||c.downtime===true||c.campaignEnded)return false;
 const status=c.questStatus?.[questId]||'Available',victory=c.afterQuestExplore32920;
 return status==='Available'||status==='Completed'&&victory?.active===true&&victory.quest===questId;
}
function append(g,message){g.adventureLog??=[];g.adventureLog.unshift(message);if(g.adventureLog.length>1000)g.adventureLog.length=1000}
function awardRaiderKey(g,hero,en,context={}){
 if(!active(g)||!raider(en))return {awarded:false};
 if(context.beforeHp!=null&&!(Number(context.beforeHp)>0)||Number(en.hp)>0&&!context.removed)return {awarded:false};
 g.campaign.q003??={};const q=qstate(g);
 if(q.vaultKeyClaimed3304||q.armoryOpened3304)return {awarded:false};
 g.partyQuestItems=Array.isArray(g.partyQuestItems)?g.partyQuestItems:[];
 const already=g.partyQuestItems.includes(keyId);
 if(!already)g.partyQuestItems.push(keyId);
 g.lootDeck=Array.isArray(g.lootDeck)?g.lootDeck.filter(id=>id!==keyId):[];
 g.lootDiscard=Array.isArray(g.lootDiscard)?g.lootDiscard.filter(id=>id!==keyId):[];
 q.vaultKeyClaimed3304=true;
 q.vaultKeyReceipt33627={item:keyId,hero:party(g).includes(hero)?hero:null,enemy:String(en.roomEnemyId3301||en.uid||en.locationQuestEnemyId33627||en.id||en.type||'E001'),round:Number(g.round||1)};
 append(g,'QUEST ITEM FOUND — LT118 Watchtower Vault Key. At Fallen Watchtower, spend 1 Action to open the sealed armory and draw 1 Equipment Card.');
 return {awarded:!already,item:keyId,receipt:copy(q.vaultKeyReceipt33627)};
}
function captureRaiders(g){return Object.values(g?.tiles||{}).flatMap(t=>(t.enemies||[]).filter(en=>raider(en)&&Number(en.hp)>0).map(en=>{if(!en.roomEnemyId3301&&!en.uid&&!en.locationQuestEnemyId33627){g.locationQuestEnemySeq33627=Number(g.locationQuestEnemySeq33627||0)+1;en.locationQuestEnemyId33627='LQE33627-'+g.locationQuestEnemySeq33627}return copy(en)}))}
function reconcileDefeats(before,after,hero){
 if(!before||!after||before.campaign?.currentQuest!==after.campaign?.currentQuest||String(before.campaign?.instanceId32537||'')!==String(after.campaign?.instanceId32537||''))return {awarded:false};
 const identity=en=>String(en.roomEnemyId3301||en.uid||en.locationQuestEnemyId33627||en.snareEnemyId33622||'');
 const live=Object.values(after.tiles||{}).flatMap(t=>(t.enemies||[]).filter(en=>Number(en.hp)>0));
 for(const en of captureRaiders(before))if(identity(en)&&!live.some(next=>identity(next)===identity(en))){const result=awardRaiderKey(after,hero,{...en,hp:0},{beforeHp:en.hp,removed:true});if(result.awarded)return result}
 return {awarded:false};
}
function armoryEligibility(g,h){
 if(!active(g))return {ok:false,reason:'The sealed armory is available during Q003 and its Victory Exploration.'};
 if(!party(g).includes(h)||!body(g,h))return {ok:false,reason:'A participating Hero is required.'};
 const q=qstate(g)||{};
 if(q.armoryOpened3304)return {ok:false,reason:'The sealed armory is already open.',opened:true,reward:copy(q.armoryReward33627||null)};
 if(Number(body(g,h).hp||0)<=0)return {ok:false,reason:'A Downed Hero cannot open the sealed armory.'};
 if(g.phase!=='Hero Phase'||g.passedHeroes32521?.[h])return {ok:false,reason:'Open the sealed armory during your Hero turn.'};
 const p=pos(g,h),at=Object.entries(g.tiles||{}).find(([,t])=>t.id===locationId);
 if(!at||!p||at[0]!==`${Number(p.x)||0},${Number(p.y)||0}`)return {ok:false,reason:'Move to Fallen Watchtower to open the sealed armory.'};
 if(!(g.partyQuestItems||[]).includes(keyId))return {ok:false,reason:'Defeat a Goblin Raider to find LT118 Watchtower Vault Key.'};
 if(Number(body(g,h).actions||0)-Number(body(g,h).attackOnlyActions||0)<1)return {ok:false,reason:'Opening the sealed armory requires 1 general Action.'};
 const choices=Object.entries(g.equipmentDecks||{}).flatMap(([rarity,ids])=>Array.isArray(ids)?ids.map((id,index)=>({id,rarity,index})):[]).filter(x=>/^EQ\d{3}$/.test(String(x.id)));
 if(!choices.length)return {ok:false,reason:'No Equipment Card remains. The key and Action are preserved.'};
 return {ok:true,tileKey:at[0],choices};
}
function openArmory(g,h,context={}){
 const allowed=armoryEligibility(g,h);if(!allowed.ok)return {error:allowed.reason,opened:!!allowed.opened};
 const roll=Number((context.random||Math.random)()),choice=allowed.choices[Math.min(allowed.choices.length-1,Math.max(0,Math.floor((Number.isFinite(roll)?roll:0)*allowed.choices.length)))];
 const def=typeof context.equipmentById==='function'?context.equipmentById(choice.id):null;
 if(typeof context.equipmentById==='function'&&!def)return {error:'The selected Equipment Card is unavailable. The key and Action are preserved.'};
 const q=qstate(g),s=body(g,h);s.actions=Number(s.actions||0)-1;
 g.partyQuestItems=g.partyQuestItems.filter(id=>id!==keyId);
 g.lootDeck=Array.isArray(g.lootDeck)?g.lootDeck.filter(id=>id!==keyId):[];g.lootDeck.push(keyId);
 g.lootDiscard=Array.isArray(g.lootDiscard)?g.lootDiscard.filter(id=>id!==keyId):[];
 g.equipmentDecks[choice.rarity].splice(choice.index,1);
 g.inventory??={};g.inventory[h]??=[];g.inventory[h].push({key:'equipment:'+choice.id,kind:'equipment',id:choice.id,qty:1});
 q.vaultKeyClaimed3304=true;q.armoryOpened3304=true;
 q.armoryReward33627={hero:h,item:choice.id,name:def?.name||choice.id,rarity:choice.rarity,round:Number(g.round||1),cost:1};
 append(g,`SEALED ARMORY OPENED — ${h} spends 1 Action, returns LT118 Watchtower Vault Key to the Loot Deck, and gains ${choice.id} — ${q.armoryReward33627.name}. Open Inventory to equip it.`);
 return {opened:true,cost:1,item:choice.id,reward:copy(q.armoryReward33627),resourceChanged:true,heroChanged:true,patchChanged:true};
}
function markReveal(g,k,h){
 const t=g?.tiles?.[k];if(!t)return null;
 t.revealResolved=true;
 if(!t.firstReveal33627)t.firstReveal33627={location:String(t.id||''),hero:party(g).includes(h)?h:null,round:Number(g.round||1)};
 return copy(t.firstReveal33627);
}
const lavaStatus=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
const lavaMechanics=()=>typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
const lavaBattlefield=()=>typeof module==='object'&&module.exports?require('./battlefield-support-v1071.js'):globalThis.ascBattlefieldSupport1071;
const heroLevel=(g,h)=>Number(g.levels?.[h]||1);
const elaraMiracle='Elara::Miracle',garrukRage='Garruk::Unbreakable Rage';
const angryToFall='Garruk::Too Angry to Fall';
const angryToFallLegacyKey=g=>`${g.campaign?.currentQuest||'quest'}:H012-014`;
const lavaDefeatCards={
 'H003-010':{hero:'Elara',name:'Intercession',cost:1},
 'H003-020':{hero:'Elara',name:'Divine Intervention',cost:2},
 'H012-014':{hero:'Garruk',name:'Too Angry to Fall',cost:1},
};
const lavaDamageCards={
 'H003-008':{hero:'Elara',name:"Guardian's Blessing",cost:1,range:'connected',inspired:true},
 'H006-017':{hero:'Seraphine',name:'Divine Intercession',cost:1,range:'allyHere'},
 'H010-017':{hero:'Mira',name:'Energy Shield',cost:1,range:'here'},
 'H012-013':{hero:'Garruk',name:'Ignore the Pain',cost:1,range:'self'},
 'H013-015':{hero:'Veyra',name:'Soul Shield',cost:1,range:'self'},
 'H014-012':{hero:'Mordren',name:'Bone Shield',cost:1,range:'self',bone:true},
 'H014-013':{hero:'Mordren',name:'Dead Interpose',cost:1,range:'here',bone:true},
 'H016-015':{hero:'Asha',name:'Protective Ancestor',cost:1,range:'here'},
};
const lavaCardSpec=id=>lavaDefeatCards[id]||lavaDamageCards[id];
function lavaCardZones(g,hero){
 if(hero==='Seraphine')return {owner:g,hand:'seraphineHand',discard:'seraphineDiscard'};
 return {owner:lavaStatus().body(g,hero),hand:'hand',discard:'discard'};
}
const lavaDefeatEquipment={EQ012:"Hero's Resolve",EQ050:'Rebirth',EQ094:'Ancient Scales'};
// L033 is both Fire damage and an Environmental Hazard in the workbook.
// Existing Equipment receipts share the same Round or Encounter across sources.
const lavaDamageEquipment=[
 {id:'EQ083',key:'eq083:round',reduction:1,exactDamage:1},
 {id:'EQ085',key:'eq085Enc',scope:'encounter',reduction:Infinity},
 {id:'EQ096',key:'eq096:round',reduction:2},
 {id:'EQ135',key:'eq135:round',reduction:1},
 {id:'EQ137',key:'eq137:round',reduction:1},
];
const lavaAllyProtection={id:'EQ092',key:'eq092:round',reduction:1};
function heroAbilityState(g){
 const runtime=g.heroAbilityRuntime3362??={};
 for(const key of ['round','quest','turn','buffs','counters','flags'])runtime[key]??={};
 return runtime;
}
const lavaVentScope=g=>`${g.campaign?.instanceId32537||''}:${g.campaign?.currentQuest||''}:${g.questTransitionAuthority33626?.epoch||0}`;
function lavaVentChoice(g){
 const receipt=g?.lavaVentReveal33627;
 return receipt&&receipt.scope===lavaVentScope(g)?receipt.choice:null;
}
function spendMiracleWeaver(g){
 const campaign=g.campaign??={},quest=campaign.currentQuest||'NONE';
 if(campaign.levelRuntime3360?.quest!==quest)campaign.levelRuntime3360={quest,hero:{},groupDamage:{},round:0,roundStart:{}};
 const state=campaign.levelRuntime3360;
 const elara=(state.hero??={}).Elara??={used:{},round:{},buff:{},turnStart:null};
 (elara.used??={}).miracleWeaver=true;
}
function sameLocation(g,a,b){
 const x=lavaStatus().position(g,a),y=lavaStatus().position(g,b);
 return !!x&&!!y&&x.x===y.x&&x.y===y.y;
}
function sameOrConnectedLocation(g,a,b){
 const world=enemyWorld(),status=lavaStatus(),from=world.key(status.position(g,a)),to=world.key(status.position(g,b));
 return !!g.tiles?.[from]&&!!g.tiles?.[to]&&(from===to||world.edges(g,from).some(edge=>edge.key===to&&!edge.blocked&&!edge.fractured));
}
function lavaEquipmentEncounter(g){
 return g.activeEncounter320?.token||`${g.campaign?.currentQuest||'QUEST'}:${g.campaign?.day??0}:${g.campaign?.questAttempt??g.campaign?.attempt??0}`;
}
function mitigationStamp(g,scope){return scope==='encounter'?lavaEquipmentEncounter(g):Number(g.round||1)}
function applyEquipmentDamageMitigation(g,owner,amount,protection,receipt){
 const {id,key,scope='round',reduction,exactDamage}=protection;
 const unit=lavaStatus().body(g,owner),stamp=mitigationStamp(g,scope);
 if(!amount||exactDamage!=null&&exactDamage!==amount||!lavaMechanics().equipped(g,owner,id)||unit.equipmentLoot33612?.[key]===stamp)return amount;
 (unit.equipmentLoot33612??={})[key]=stamp;
 (receipt.equipmentMitigation??=[]).push({owner,id,key,scope,stamp});
 return Math.max(0,amount-reduction);
}
function reduceLavaEquipmentDamage(g,h,amount,receipt){
 if(lavaMechanics().equipped(g,h,'EQ094'))amount=Math.max(0,amount-2);
 for(const protection of lavaDamageEquipment){
  amount=applyEquipmentDamageMitigation(g,h,amount,protection,receipt);
  if(!amount)return 0;
 }
 for(const ally of party(g)){
  if(ally===h||!(Number(lavaStatus().body(g,ally)?.hp)>0)||!sameLocation(g,h,ally))continue;
  amount=applyEquipmentDamageMitigation(g,ally,amount,lavaAllyProtection,receipt);
  if(!amount)return 0;
 }
 return amount;
}
function preventLavaDefeatWithEquipment(g,hero,receipt){
 const unit=lavaStatus().body(g,hero),encounter=lavaEquipmentEncounter(g),rules=lavaMechanics();
 const id=Object.keys(lavaDefeatEquipment).find(eq=>rules.equipped(g,hero,eq)&&unit.equipmentLoot33612?.[`${eq}death:enc`]!==encounter);
 if(!id)return false;
 (unit.equipmentLoot33612??={})[`${id}death:enc`]=encounter;
 unit.hp=1;
 receipt.equipmentSpent={id,encounter};
 receipt.savedBy=lavaDefeatEquipment[id];
 receipt.damage=0;
 return true;
}
function spendTooAngryToFall(g){
 heroAbilityState(g).quest[angryToFall]=true;
 const expansion=g.asc329??={bone:{},totem:{},used:{},turn:{},round:{}};
 (expansion.used??={})[angryToFallLegacyKey(g)]=true;
}
function lavaCard(g,cardId,target,uid=null){
 const spec=lavaCardSpec(cardId),unit=lavaStatus().body(g,spec.hero);
 if(!party(g).includes(spec.hero)||!(Number(unit?.hp)>0)||lavaStatus().has(unit,'Stunned'))return null;
 if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<spec.cost)return null;
 if(cardId==='H012-014'&&(target!=='Garruk'||g.heroAbilityRuntime3362?.quest?.[angryToFall]||g.asc329?.used?.[angryToFallLegacyKey(g)]))return null;
 if(cardId==='H003-010'&&!sameOrConnectedLocation(g,spec.hero,target))return null;
 if(cardId==='H003-020'&&(target==='Elara'||!g.tiles?.[enemyWorld()?.key(lavaStatus().position(g,target))]))return null;
 if(spec.range==='self'&&target!==spec.hero||spec.range==='connected'&&!sameOrConnectedLocation(g,spec.hero,target))return null;
 if((spec.range==='here'||spec.range==='allyHere')&&!sameLocation(g,spec.hero,target)||spec.range==='allyHere'&&target===spec.hero)return null;
 const {owner,hand}=lavaCardZones(g,spec.hero);
 return owner[hand]?.find(card=>card.id===cardId&&typeof card.uid==='string'&&card.uid&&(uid===null||card.uid===uid))||null;
}
function lavaBoneTargets(g,hero){
 const battlefield=lavaBattlefield(),key=enemyWorld().key(lavaStatus().position(g,hero));
 if(!key||!g.tiles?.[key]||!g.asc329?.bone?.[key])return [];
 return battlefield.reconcile(g).filter(piece=>piece.locationKey===key&&Number(piece.hp)>0);
}
function damageReactionChoices(g,target){
 const choices=[];
 for(const [id,spec] of Object.entries(lavaDamageCards)){
  const card=lavaCard(g,id,target);
  if(card&&(!spec.bone||lavaBoneTargets(g,target).length))choices.push({ability:spec.name,hero:spec.hero,cardId:id,cardUid:card.uid});
 }
 return choices;
}
function holdsPhoenixHeart(g,h){
 return party(g).includes(h)&&(g.inventory?.[h]||[]).some(row=>row.id==='LT157'&&row.kind==='loot'&&Number(row.qty)>0);
}
function phoenixWandSlot(g,hero){
 if(g.campaign?.phoenixWandSpent33627||!lavaMechanics().equipped(g,hero,'EQ075'))return null;
 if(party(g).some(h=>lavaStatus().body(g,h)?.equipmentLoot33612?.eq075CampaignSpent))return null;
 return ['Weapon','Offhand'].find(slot=>g.equipped?.[hero]?.[slot]==='EQ075')||null;
}
function lavaVentChoices(g,hero){
 const rt=heroAbilityState(g),choices=[];
 const elara=party(g).includes('Elara')&&Number(lavaStatus().body(g,'Elara')?.hp)>0;
 const elaraLevel=elara?heroLevel(g,'Elara'):0;
 if(hero==='Garruk'&&heroLevel(g,hero)>=12&&!rt.quest[garrukRage])choices.push({ability:'Unbreakable Rage',hero});
 const weaver=g.campaign?.levelRuntime3360;
 const weaverUsed=weaver?.quest===(g.campaign?.currentQuest||'NONE')&&weaver.hero?.Elara?.used?.miracleWeaver;
 if(elaraLevel>=15&&!weaverUsed)choices.push({ability:'Miracle Weaver',hero:'Elara'});
 for(const [cardId,spec] of Object.entries(lavaDefeatCards)){
  const card=lavaCard(g,cardId,hero);
  if(card)choices.push({ability:spec.name,hero:spec.hero,cardId,cardUid:card.uid});
 }
 const wandSlot=phoenixWandSlot(g,hero);
 if(wandSlot)choices.push({ability:'Wand of the Phoenix',hero,equipmentId:'EQ075',slot:wandSlot});
 const holder=party(g).find(h=>holdsPhoenixHeart(g,h));
 if(holder&&!g.campaign?.phoenixHeartSpent33612)choices.push({ability:'Phoenix Heart',hero:holder,itemId:'LT157'});
 if(elaraLevel>=6&&hero!=='Elara'&&!rt.quest[elaraMiracle]&&sameLocation(g,hero,'Elara'))choices.push({ability:'Miracle',hero:'Elara'});
 return choices;
}
function advanceLavaVentReveal(g,receipt){
 let next=receipt.remaining.shift();
 if(!next&&receipt.pendingDefeat){
  receipt.pendingDefeat=false;
  if(preventLavaDefeatWithEquipment(g,receipt.hero,receipt)){
   receipt.choice=null;
   return receipt;
  }
  receipt.remaining=lavaVentChoices(g,receipt.hero);
  next=receipt.remaining.shift();
 }
 if(next){
  const {ability,hero,cardId,cardUid,itemId,equipmentId}=next,target=receipt.hero,status=lavaStatus();
  const harmful=ability==='Miracle Weaver'?Array.from(new Set(status.conditions(status.body(g,target)).map(status.name).filter(status.isHarmful))):[];
  const spec=lavaCardSpec(cardId),cost=spec?` for ${spec.cost} Action${spec.cost===1?'':'s'}`:'';
  let use=[{id:'use',label:`Use ${ability}${cost}`,...(cardId?{requiresCard:true}:{})}];
  if(harmful.length)use=harmful.map(name=>({id:`use:${name}`,label:`Use ${ability} and remove ${name}`}));
  if(spec?.bone)use=lavaBoneTargets(g,target).map((piece,index)=>({
   id:`use:bone:${piece.id}`,
   label:`Use ${ability}${cost} and remove Bone Servant ${index+1} (${piece.hp} Health)`,
   requiresCard:true,
   boneId:piece.id,
  }));
  let action=`keep ${target} in play at 1 Health`;
  if(cardId&&lavaDamageCards[cardId])action=`prevent this Fire damage to ${target}`;
  else if(ability==='Miracle')action=`return ${target} to play at 3 Health after defeat`;
  else if(ability==='Miracle Weaver')action=`keep ${target} in play at 2 Health`;
  else if(itemId)action=`restore ${target} to full Health`;
  else if(equipmentId)action=`be discarded to restore ${target} to half Health after defeat`;
  receipt.choice={...next,id:`lava-vent:${receipt.id}:${ability}`,prompt:`Lava Vent — ${ability} can ${action}${cost}.`,options:[{id:'decline',label:`Decline ${ability}`},...use]};
  if(cardId)receipt.choice.hand=[{uid:cardUid,id:cardId,name:spec.name}];
 }else{
  const unit=lavaStatus().body(g,receipt.hero);
  unit.hp=receipt.afterHp??0;
  receipt.defeated=unit.hp<=0;
  if(!receipt.defeated)grantLavaVentBloodrage(g,receipt);
  receipt.choice=null;
 }
 return receipt;
}
function lavaVentRevealDamage(g,h,tileKey){
 const status=lavaStatus(),unit=status.body(g,h);
 if(g.tiles?.[tileKey]?.id!=='L033'||!party(g).includes(h))return null;
 const scope=lavaVentScope(g);
 const existing=g.lavaVentReveal33627;
 if(existing?.scope===scope)return existing.tileKey===tileKey&&existing.hero===h?existing:null;
 if(!(Number(unit?.hp)>0))return null;
 const before=Number(unit.hp),round=Number(g.round||1),id=`${scope}:${round}:${tileKey}:${h}`;
 const receipt=g.lavaVentReveal33627={id,scope,hero:h,tileKey,round,damage:0,defeated:false,choice:null,remaining:[]};
 const reduceDamage=incoming=>{
  const amount=reduceLavaEquipmentDamage(g,h,incoming,receipt);
  if(!amount||h!=='Garruk')return amount;
  const rt=heroAbilityState(g),fury='Garruk::Fury Sustained';
  if(heroLevel(g,h)>=7&&before<=status.maxHp(g,h)/2&&rt.round[fury]!==round){
   rt.round[fury]=round;
   receipt.roundProtection=fury;
   return amount-1;
  }
  const unchained='Garruk::Unchained Rage',firstUnchainedDamage=`${unchained} Damage`;
  if(Number(rt.buffs[unchained])>=round&&rt.round[firstUnchainedDamage]!==round){
   rt.round[firstUnchainedDamage]=round;
   receipt.roundProtection=firstUnchainedDamage;
   return amount-1;
  }
  if(Number(rt.buffs['Garruk::Avatar of Fury'])>=round||Number(unit.avatarCardUntilRound33611)>=round)return Math.max(0,Math.min(amount,before-1));
  return amount;
 };
 receipt.damage=status.damage(unit,1,{damageType:'Fire',reduceDamage});
 if(receipt.damage>0){
  receipt.afterHp=unit.hp;
  receipt.pendingDefeat=unit.hp<=0;
  // Keep the activation open while the owner decides whether to prevent defeat or revive.
  unit.hp=before;
  receipt.remaining=damageReactionChoices(g,h);
  return advanceLavaVentReveal(g,receipt);
 }
 grantLavaVentBloodrage(g,receipt);
 return receipt;
}
function grantLavaVentBloodrage(g,receipt){
 if(receipt.hero!=='Garruk'||receipt.damage<=0)return;
 const rt=heroAbilityState(g),name='Garruk::Bloodrage';
 if(rt.round[name]===receipt.round)return;
 const unit=lavaStatus().body(g,'Garruk');unit.bloodrageBonus=0;unit.bloodrageRound=receipt.round;
 rt.round[name]=receipt.round;rt.buffs[name]=heroLevel(g,'Garruk')>=4?3:2;
 receipt.bloodrageGranted=true;
}
function resolveLavaVentChoice(g,actor,id,optionId,cardUid=null){
 const receipt=g.lavaVentReveal33627,choice=lavaVentChoice(g);
 if(!choice||choice.id!==id||choice.hero!==actor||receipt.round!==Number(g.round||1))return null;
 const selection=choice.options.find(o=>o.id===optionId);
 if(!selection)return null;
 if(!choice.cardId&&cardUid!==null)return null;
 if(optionId==='decline')return cardUid===null?advanceLavaVentReveal(g,receipt):null;
 const status=lavaStatus(),target=receipt.hero,unit=status.body(g,target),rt=heroAbilityState(g);
 if(choice.cardId){
  if(cardUid!==choice.cardUid)return null;
  const card=lavaCard(g,choice.cardId,target,cardUid);
  if(!card)return null;
  const payer=status.body(g,actor),spec=lavaCardSpec(choice.cardId),{cost}=spec;
  if(spec.bone){
   const bone=lavaBoneTargets(g,target).find(piece=>piece.id===selection.boneId);
   if(!bone||!lavaBattlefield().remove(g,bone.locationKey,bone.id))return null;
   receipt.boneSacrificed=bone.id;
  }
  const {owner,hand,discard}=lavaCardZones(g,actor);
  payer.actions-=cost;
  (owner[discard]??=[]).push(owner[hand].splice(owner[hand].indexOf(card),1)[0]);
  receipt.cardSpent={hero:actor,id:choice.cardId,uid:cardUid,cost};
  if(!lavaDamageCards[choice.cardId])unit.hp=1;
  receipt.damage=0;
  if(spec.inspired){
   const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
   healing.grant(g,target,'Inspired',{actor},actor);
  }
  if(choice.cardId==='H012-014')spendTooAngryToFall(g);
  if(choice.cardId==='H003-010'||choice.cardId==='H003-020'){
   for(const condition of [...status.conditions(unit)])status.remove(unit,status.name(condition));
  }
  if(choice.cardId==='H003-020'){
   const world=enemyWorld(),position=status.position(g,actor),from=world.key(position),to=status.position(g,target);
   Object.assign(position,{x:to.x,y:to.y});
   receipt.enemyEntry=world.heroMoved(g,actor,from,{forced:true});
  }
 }else if(choice.equipmentId==='EQ075'){
  if(phoenixWandSlot(g,actor)!==choice.slot)return null;
  unit.hp=0;
  status.markHeroDefeated(g,target);
  g.equipped[actor][choice.slot]=null;
  g.campaign.phoenixWandSpent33627=true;
  (unit.equipmentLoot33612??={}).eq075CampaignSpent=true;
  unit.hp=Math.ceil(status.maxHp(g,target)/2);
  for(const condition of [...status.conditions(unit)]){
   const name=status.name(condition);
   if(status.isHarmful(name)||name==='Knocked Down')status.remove(unit,name);
  }
  delete g.campaign.heroFates[target];
  receipt.equipmentDiscarded={hero:actor,id:choice.equipmentId,slot:choice.slot};
  grantLavaVentBloodrage(g,receipt);
 }else if(choice.itemId==='LT157'){
  if(g.campaign?.phoenixHeartSpent33612||!holdsPhoenixHeart(g,actor))return null;
  (g.campaign??={}).phoenixHeartSpent33612=true;
  unit.hp=status.maxHp(g,target);
  receipt.damage=0;
 }else if(choice.ability==='Unbreakable Rage'){
  rt.quest[garrukRage]=true;
  rt.buffs[garrukRage]={startToken:unit.statusActivation33627?.start||status.activationToken(g,target)};
  unit.hp=1;
  receipt.damage=0;
 }else if(choice.ability==='Miracle Weaver'){
  spendMiracleWeaver(g);
  unit.hp=Math.min(status.maxHp(g,target),2);
  receipt.damage=0;
  if(optionId.startsWith('use:'))status.remove(unit,optionId.slice(4));
 }else{
  unit.hp=0;
  status.markHeroDefeated(g,target);
  rt.quest[elaraMiracle]=true;
  unit.hp=Math.min(status.maxHp(g,target),3);
  delete g.campaign.heroFates[target];
  grantLavaVentBloodrage(g,receipt);
 }
 receipt.choice=null;receipt.remaining=[];receipt.savedBy=choice.ability;
 receipt.pendingDefeat=false;
 return receipt;
}
const revealArmorLabels={
 L021:'Seat of Power',L043:'Blanketing Fog',L088:'Tempered Resolve',L091:'Defensible Ground',L100:'Tempered Resolve',
 L109:'Tempered Resolve',L112:'Defensible Ground',
 L115:'Tempered Resolve',L118:'Tempered Resolve',L121:'Tempered Resolve',L124:'Tempered Resolve',L162:'Stormbreak',
 L163:'Defensible Ground',L186:'Stormbreak',L192:'Stormbreak',L195:'Stormbreak',L198:'Stormbreak',
 L199:'Relentless Sun',L202:'Defensible Ground',L205:'Defensible Ground',L214:'Relentless Sun'
};
function grantRevealArmor(g,h,id){
 if(!Object.hasOwn(revealArmorLabels,id)||!party(g).includes(h)||!body(g,h))return false;
 return enemyWorld()?.apply(g,{type:'buff',targetId:h,stat:'armor',amount:1,duration:'startNextHeroActivation',
  stackingKey:'locationReveal:'+id,ability:revealArmorLabels[id]})??false;
}
const inspiredRevealIds=new Set(['L130','L145','L154','L166','L223','L229','L235']);
function clearLegacyInspiredMarkers(g,h){
 const markers=[g.rallyInspiredGranted,g.holdFastInspiredGranted,g.seraphine?.inspiredGranted].filter(grants=>grants?.[h]===true);
 for(const grants of markers)delete grants[h];
 return markers.length>0;
}
function grantRevealInspired(g,h,id){
 if(!inspiredRevealIds.has(id)||!party(g).includes(h))return false;
 const unit=body(g,h);
 if(!unit)return false;
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 const hasCondition=status.has(unit,'Inspired');
 // Retire the old cleanup markers so they cannot clear independent timed sources.
 const legacyMarked=clearLegacyInspiredMarkers(g,h);
 const legacyGrant=hasCondition?legacyMarked:unit.inspired===true;
 const timing={round:g.round,token:unit.statusActivation33627?.start||status.activationToken(g,h)};
 if(legacyGrant){
  const tracked=(unit.statusDurations33628?.Inspired?.sources||[]).filter(source=>source.source);
  if(tracked.length)unit.statusDurations33628.Inspired={...tracked.at(-1),sources:tracked};
  if(!hasCondition)(unit.conditions??=[]).push('Inspired');
  status.recordTemporaryApplication(unit,'Inspired',{...timing,wasPresent:tracked.length>0,source:'legacyInspiredFlag',
   duration:'Until the end of the round.'});
 }else if(!hasCondition)healing.grant(g,h,'Inspired',{actor:h},h);
 status.recordTemporaryApplication(unit,'Inspired',{...timing,wasPresent:hasCondition||legacyGrant,source:'locationReveal:'+id,
  duration:'Until the end of your next turn.'});
 return true;
}
function metadata(g){
 if(g?.campaign?.currentQuest!==questId)return null;
 const q=qstate(g)||{},out={quest:questId};
 for(const flag of ['vaultKeyClaimed3304','armoryOpened3304'])out[flag]=!!q[flag];
 for(const receipt of ['vaultKeyReceipt33627','armoryReward33627'])if(q[receipt])out[receipt]=copy(q[receipt]);
 return out;
}
function constrainKeyResources(g,res){
 if(g?.campaign?.currentQuest!==questId||!res)return res;
 const q=qstate(g)||{},owned=(!!q.vaultKeyClaimed3304||(g.partyQuestItems||[]).includes(keyId))&&!q.armoryOpened3304;
 res.partyQuestItems=(Array.isArray(res.partyQuestItems)?res.partyQuestItems:[]).filter(id=>id!==keyId);if(owned)res.partyQuestItems.push(keyId);
 res.lootDeck=(Array.isArray(res.lootDeck)?res.lootDeck:[]).filter(id=>id!==keyId);if(q.armoryOpened3304)res.lootDeck.push(keyId);
 res.lootDiscard=(Array.isArray(res.lootDiscard)?res.lootDiscard:[]).filter(id=>id!==keyId);
 return res;
}
function preserve(before,next,context={}){
 if(!next)return next;
 if(before?.campaign&&String(before.campaign.instanceId32537||'')===String(next.campaign?.instanceId32537||'')){
  for(const flag of ['phoenixHeartSpent33612','phoenixWandSpent33627'])if(before.campaign[flag])(next.campaign??={})[flag]=true;
 }
 const lava=before?.lavaVentReveal33627;
 if(!context.freshAttempt&&lava?.scope&&lava.scope===lavaVentScope(next)){
  next.lavaVentReveal33627=copy(lava);
  if(lava.savedBy==='Miracle')heroAbilityState(next).quest[elaraMiracle]=true;
  if(Number(next.round||1)===lava.round){
   if(lava.roundProtection)heroAbilityState(next).round[lava.roundProtection]=lava.round;
   if(lava.bloodrageGranted)heroAbilityState(next).round['Garruk::Bloodrage']=lava.round;
  }
  if(lava.cardSpent?.id==='H012-014')spendTooAngryToFall(next);
  if(lava.equipmentSpent?.encounter===lavaEquipmentEncounter(next)){
   const unit=lavaStatus().body(next,lava.hero);
   if(unit)(unit.equipmentLoot33612??={})[`${lava.equipmentSpent.id}death:enc`]=lava.equipmentSpent.encounter;
  }
  for(const mitigation of lava.equipmentMitigation||[]){
   const unit=lavaStatus().body(next,mitigation.owner);
   if(unit&&mitigation.stamp===mitigationStamp(next,mitigation.scope))(unit.equipmentLoot33612??={})[mitigation.key]=mitigation.stamp;
  }
  if(lava.savedBy==='Unbreakable Rage'){
   const rt=heroAbilityState(next),buff=before.heroAbilityRuntime3362?.buffs?.[garrukRage];
   rt.quest[garrukRage]=true;
   if(buff?.startToken)rt.buffs[garrukRage]=copy(buff);
   else delete rt.buffs[garrukRage];
  }
  if(lava.savedBy==='Miracle Weaver')spendMiracleWeaver(next);
 }else delete next.lavaVentReveal33627;
 if(!before||before.campaign?.currentQuest!==next.campaign?.currentQuest||String(before.campaign?.instanceId32537||'')!==String(next.campaign?.instanceId32537||''))return next;
 // Only the server's validated failed-Quest reset may start a fresh attempt
 // with the same campaign and Quest IDs. Completion also advances the Day,
 // so a Day change alone must not discard canonical receipts.
 if(context.freshAttempt===true)return next;
 if(context.phaseResult!==true)for(const h of party(before)){
  const sources=body(before,h)?.statusDurations33628?.Inspired?.sources;
  if(sources?.some(source=>source.source==='legacyInspiredFlag'))clearLegacyInspiredMarkers(next,h);
 }
 for(const [k,t]of Object.entries(next.tiles||{})){
  const old=before.tiles?.[k];if(!old||old.id!==t.id)continue;
  for(const field of ['revealingHero33627','revealedRound33627']){if(Object.prototype.hasOwnProperty.call(old,field))t[field]=copy(old[field]);else delete t[field]}
  if(old.revealResolved||old.firstReveal33627){t.revealResolved=true;if(old.firstReveal33627)t.firstReveal33627=copy(old.firstReveal33627);else delete t.firstReveal33627}
  else{delete t.firstReveal33627;if(Object.prototype.hasOwnProperty.call(old,'revealResolved'))t.revealResolved=!!old.revealResolved;else delete t.revealResolved}
 }
 if(before.campaign?.currentQuest===questId){
  const old=qstate(before)||{};next.campaign.q003??={};const q=qstate(next);for(const flag of ['vaultKeyClaimed3304','armoryOpened3304'])q[flag]=!!old[flag];for(const receipt of ['vaultKeyReceipt33627','armoryReward33627']){if(old[receipt])q[receipt]=copy(old[receipt]);else delete q[receipt]}
  if(context.phaseResult===true)reconcileDefeats(before,next,context.actor);
 }
 return next;
}

 // A Location Card is a single physical card per Quest. On-board, drawn,
 // temporarily skipped and explicitly discarded cards cannot re-enter the pool.
 const cardId=t=>String(typeof t==='string'?t:t?.id||'').trim().toUpperCase();
 function locationInPlay(g,t){const id=cardId(t);return !!id&&Object.values(g?.tiles||{}).some(x=>cardId(x)===id)}
 function reservedLocationIds(g,{localPending=null,skipped=[],pendingByHero={}}={}){
  const ids=new Set(Object.values(g?.tiles||{}).map(cardId).filter(Boolean));
  for(const t of [...(Array.isArray(g?.explorationDiscard3304)?g.explorationDiscard3304:[]),localPending,...(Array.isArray(skipped)?skipped:[])]){const id=cardId(t);if(id)ids.add(id)}
  for(const p of Object.values(pendingByHero||{})){if(p?.kind!=='explore')continue;for(const t of [p.tile,...(Array.isArray(p.skipped)?p.skipped:[])]){const id=cardId(t);if(id)ids.add(id)}}
  return ids
 }
 function repairLocationPool(g,context={}){
  if(!g||!Array.isArray(g.pool))return {changed:false,removed:[]};
  const used=reservedLocationIds(g,context),removed=[],keep=[];
  for(const t of g.pool){const id=cardId(t);if(id&&used.has(id)){removed.push(id);continue}if(id)used.add(id);keep.push(t)}
  if(removed.length)g.pool=keep;
  return {changed:removed.length>0,removed}
 }
 function placementIssue(g,t,key){
  if(!cardId(t))return 'A valid Location Card is required.';
  if(locationInPlay(g,t))return 'That Location is already in play and cannot be placed again.';
  if(Object.prototype.hasOwnProperty.call(g?.tiles||{},key))return 'That map position is already occupied.';
  return ''
 }

// Q001 World Phase is a party-wide effect, not one effect per Hero.
 function q001Active(g){const c=g?.campaign;return c?.currentQuest==='Q001'&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q001||'Available')==='Available'&&!!c.q001&&!c.q001.resolved}
 function claimQ001WorldPhase(g){if(!q001Active(g))return false;const q=g.campaign.q001,round=Number(g.round||1);if(Number(q.lastWorldRound1064||0)>=round)return false;q.lastWorldRound1064=round;return true}
 // Q001 objective Actions are committed by the room server together with the Action cost.
 function q001ObjectiveEligibility(g,h,kind){
  if(!q001Active(g)||!['villager','fire'].includes(kind))return {ok:false,reason:'This Stonebrook objective is unavailable.'};
  const b=body(g,h),p=pos(g,h),q=g.campaign.q001;
  if(!party(g).includes(h)||!b||Number(b.hp)<=0||g.phase!=='Hero Phase'||g.passedHeroes32521?.[h])return {ok:false,reason:'Start your living Hero’s turn first.'};
  if(!p||Number(p.x)!==0||Number(p.y)!==0||g.tiles?.['0,0']?.id!=='L000')return {ok:false,reason:'Your Hero must be in Stonebrook.'};
  if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<1)return {ok:false,reason:'This objective requires 1 general Action.'};
  if(kind==='villager'&&(!(Number(q.villagers)>0)||Number(q.rescued||0)>=4))return {ok:false,reason:'No unrescued Villagers remain.'};
  if(kind==='fire'&&!(Number(q.fires)>0))return {ok:false,reason:'No Fire Tokens remain.'};
  return {ok:true};
 }
 function spendQ001Objective(g,h,kind){
  const a=q001ObjectiveEligibility(g,h,kind);if(!a.ok)return {error:a.reason};
  const b=body(g,h),q=g.campaign.q001;b.actions=Number(b.actions)-1;
  if(kind==='villager'){q.villagers=Number(q.villagers)-1;q.rescued=Number(q.rescued||0)+1;append(g,'Q001 OBJECTIVE: '+h+' spends 1 Action to escort 1 Villager Token to safety. Rescued '+q.rescued+'/4.')}
  else{q.fires=Number(q.fires)-1;append(g,'Q001 OBJECTIVE: '+h+' spends 1 Action and removes 1 Fire Token. '+q.fires+' Fire Token(s) remain.')}
  return {kind,cost:1,rescued:Number(q.rescued||0),villagers:Number(q.villagers||0),lost:Number(q.lost||0),fires:Number(q.fires||0),patchChanged:true};
 }
 function preserveQ001Objectives(before,next){
  if(!q001Active(before)||next?.campaign?.currentQuest!=='Q001')return;
  const c=next.campaign,o=c.lastQuestOutcome;
  // Failed/retreated attempts intentionally reset; actual phase commits are validated separately.
  if(c.downtime===true&&o?.quest==='Q001'&&['Failed','Retreated'].includes(o.outcome)&&Number(c.day)>Number(before.campaign.day))return;
  const q=c.q001??={},old=before.campaign.q001;
  for(const f of ['rescued','villagers','lost','fires','lastWorldRound1064']){if(Object.prototype.hasOwnProperty.call(old,f))q[f]=copy(old[f]);else delete q[f]}
 }
 function enemyPortraitId(en,catalog={}){
  for(const v of [en?.workbookId,en?.cardId,en?.enemyId,en?.id,en?.type])if(/^E\d{3}$/i.test(String(v||'')))return String(v).toUpperCase();
  const aliases={Raider:'E001',Archer:'E002',Scout:'E004',Captain:'E006'};
  if(aliases[en?.type])return aliases[en.type];
  const name=String(en?.name||'').trim().toLowerCase();
  if(!name)return '';
  return Object.entries(catalog).find(([id,row])=>/^E\d{3}$/.test(id)&&String(row?.name||'').trim().toLowerCase()===name)?.[0]||'';
 }
 function validateQ001Round(before,next,round){if(!q001Active(before)||next?.campaign?.currentQuest!=='Q001')return null;const old=before.campaign.q001,q=next.campaign.q001;if(!q)return null;
  if(next.campaign.downtime&&Number(next.round||1)<Number(round||1))return null;
  if(Number(q.rescued||0)!==Number(old.rescued||0))return 'Q001 rescued Villagers may only change through a committed Hero objective action.';
  const losses=Number(q.lost||0)-Number(old.lost||0);if(!Number.isInteger(losses)||losses<0||losses>Number(old.villagers||0)||Number(q.villagers||0)!==Number(old.villagers||0)-losses)return 'Q001 Villager losses must preserve the party-wide token total.';
  const max=Number(old.fires||0)+(old.captainSpawned||Object.values(before.tiles||{}).some(t=>t?.id==='L006')||Number(old.lastWorldRound1064||0)>=Number(round)?0:1);
  if(Number(q.fires||0)>max)return 'Q001 allows only one party-wide pre-Captain Fire Token per round. Refresh before retrying.';return null
 }
 function preserveQ001WorldPhase(before,next){const old=before?.campaign?.q001,q=next?.campaign?.q001;if(!old||!q||before.campaign.currentQuest!=='Q001'||next.campaign.currentQuest!=='Q001')return;
  if(Number(old.lastWorldRound1064||0)>Number(q.lastWorldRound1064||0))q.lastWorldRound1064=old.lastWorldRound1064;
 }

 // Q002: exactly one general Action and one connected Wagon movement are a
 // single transaction. No Hero movement or client-authored Wagon relocation.
 function q002Active(g){const c=g?.campaign;return c?.currentQuest==='Q002'&&!c.downtime&&!c.campaignEnded&&(c.questStatus?.Q002||'Available')==='Available'&&!!c.q002&&!c.q002.resolved}
 const wagonKey=w=>Number(w.x)+','+Number(w.y);
 const wagonEdges={N:[0,-1,'S'],E:[1,0,'W'],S:[0,1,'N'],W:[-1,0,'E']};
 function q002WagonEligibility(g,h,{turnHero=h}={}){
  const fail=reason=>({ok:false,reason});
  if(!q002Active(g))return fail('The Merchant Caravan objective is unavailable.');
  const b=body(g,h),p=pos(g,h);
  if(!party(g).includes(h)||!b||Number(b.hp)<=0||g.phase!=='Hero Phase'||g.passedHeroes32521?.[h]||turnHero!==h)return fail('Start your living Hero’s turn before escorting a Wagon.');
  if((b.conditions||[]).some(c=>['Stunned','Knocked Down'].includes(typeof c==='string'?c:c?.name)))return fail('Resolve your movement-limiting Condition first.');
  if(!Number.isFinite(Number(b.actions))||Number(b.actions)-Number(b.attackOnlyActions||0)<1)return fail('Moving a Wagon requires 1 general Action.');
  const from=p&&wagonKey(p),tile=g.tiles?.[from];
  if(!tile)return fail('Your Hero must be in a revealed Location.');
  const wagons=(g.campaign.q002.wagons||[]).filter(w=>!w.rescued&&!w.destroyed&&Number(w.supply)>0&&wagonKey(w)===from);
  if(!wagons.length)return fail('Your Hero must share a Location with an active Wagon.');
  const dests=[];
  for(const [d,[dx,dy,op]] of Object.entries(wagonEdges)){
   const key=(Number(p.x)+dx)+','+(Number(p.y)+dy),dest=g.tiles?.[key],a=tile.edges?.[d],z=dest?.edges?.[op];
   if(dest&&dest.revealed!==false&&a&&z&&!a.blocked&&!z.blocked&&!a.fractured&&!z.fractured)dests.push({key,name:dest.name||dest.id||key});
  }
  if(!dests.length)return fail('No connected revealed Location is available for the Wagon.');
  return {ok:true,from,wagons:copy(wagons),destinations:dests};
 }
 function q002Victory(g){
  const wagons=g?.campaign?.q002?.wagons;
  return Array.isArray(wagons)&&wagons.length===2&&wagons.every(w=>w.rescued===true&&!w.destroyed&&wagonKey(w)==='0,0')&&g.tiles?.['0,0']?.id==='L000'&&wagons.reduce((n,w)=>n+Number(w.supply||0),0)>=4;
 }
 function moveQ002Wagon(g,h,cmd={},opts={}){
  const a=q002WagonEligibility(g,h,opts);if(!a.ok)return {error:a.reason};
  const chosen=a.wagons.find(w=>String(w.id)===String(cmd.wagonId)),destination=a.destinations.find(d=>d.key===cmd.to);
  if(cmd.from!==a.from||!chosen||!destination)return {error:'The Wagon or connection changed. Choose a Wagon in your Location and a connected destination.'};
  const wagon=g.campaign.q002.wagons.find(w=>String(w.id)===String(chosen.id)),[x,y]=destination.key.split(',').map(Number),b=body(g,h);
  b.actions=Number(b.actions)-1;wagon.x=x;wagon.y=y;
  if(destination.key==='0,0'&&g.tiles?.['0,0']?.id==='L000')wagon.rescued=true;
  append(g,'Q002 OBJECTIVE: '+h+' spends 1 Action to escort Wagon '+wagon.id+' to '+destination.name+(wagon.rescued?' — rescued with '+wagon.supply+' Supply.':'.'));
  return {cost:1,wagonId:wagon.id,from:a.from,to:destination.key,rescued:!!wagon.rescued,actions:b.actions,victory:q002Victory(g),patchChanged:true};
 }
 function preserveQ002Wagons(before,next){
  const a=before?.campaign,b=next?.campaign;
  if(a?.currentQuest!=='Q002'||b?.currentQuest!=='Q002'||String(a.instanceId32537||'')!==String(b.instanceId32537||''))return;
  const last=b.lastQuestOutcome;
  if(a.questStatus?.Q002!=='Completed'&&b.downtime===true&&last?.quest==='Q002'&&['Failed','Retreated'].includes(last.outcome)&&(b.history||[]).length===(a.history||[]).length+1&&Number(last.day)===Number(a.day))return;
  if(!Array.isArray(a.q002?.wagons))return;
  b.q002??={};b.q002.wagons=copy(a.q002.wagons);
  if(a.questStatus?.Q002==='Completed'){
   const dismiss=b.downtime===true&&b.afterQuestExploreDismissed32920?.Q002===true;
   for(const field of ['q002','q002RewardClaimed','lastQuestOutcome','history','day','afterQuestExplore32920','afterQuestExploreDismissed32920','downtime'])if(Object.prototype.hasOwnProperty.call(a,field))b[field]=copy(a[field]);
   b.questStatus??={};b.questStatus.Q002='Completed';
   if(dismiss&&a.afterQuestExplore32920?.active){b.afterQuestExplore32920.active=false;b.afterQuestExploreDismissed32920.Q002=true;b.downtime=true}
  }
 }
 function validateQ002Round(before,next){
  if(!q002Active(before)||next?.campaign?.currentQuest!=='Q002')return null;
  const a=before.campaign.q002.wagons||[],b=next.campaign.q002?.wagons;
  if(!Array.isArray(b)||a.length!==b.length)return 'Q002 Wagon count may only change through authored setup.';
  for(const w of a){
   const v=b.find(x=>String(x.id)===String(w.id));
   if(!v||wagonKey(v)!==wagonKey(w)||!!v.rescued!==!!w.rescued||!Number.isInteger(Number(v.supply))||Number(v.supply)<0||Number(v.supply)>Number(w.supply)||w.destroyed&&!v.destroyed||v.destroyed&&Number(v.supply)!==0)return 'Q002 Wagon movement requires a paid Hero Action; phase results may only reduce Supply.';
  }
  return null;
 }
return {q002Active,q002WagonEligibility,q002Victory,moveQ002Wagon,preserveQ002Wagons,validateQ002Round,q001ObjectiveEligibility,spendQ001Objective,preserveQ001Objectives,enemyPortraitId,claimQ001WorldPhase,validateQ001Round,preserveQ001WorldPhase,cardId,locationInPlay,reservedLocationIds,repairLocationPool,placementIssue,keyId,questId,locationId,body,pos,active,raider,awardRaiderKey,captureRaiders,reconcileDefeats,armoryEligibility,openArmory,markReveal,lavaVentRevealDamage,lavaVentChoice,resolveLavaVentChoice,grantRevealArmor,grantRevealInspired,metadata,constrainKeyResources,preserve};
});
