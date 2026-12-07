// Read-only projection of the public battlefield records already used by gameplay.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./enemy-catalog-v1074.js'):root.ascEnemyCatalog1074,
  node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070,
  node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  node?require('./battlefield-support-v1071.js'):root.ascBattlefieldSupport1071);
 if(node)module.exports=api;else root.ascBattlefieldInspectorRules1061=api;
})(globalThis,function(Catalog,World,Encounters,Statuses,Support){
'use strict';

const enemyNames=Object.freeze({
 Barricade:'Barricade', BurningTrail:'Burning Trail', CaveIn:'Cave-In', Charge:'Charge', Fire:'Fire',
 Flood:'Flood', Fracture:'Fracture', Gale:'Gale', Heat:'Heat Hazard', Mirage:'Mirage', Shard:'Shard Hazard',
 Snare:'Enemy Snare', TribalTotem:'Tribal Totem', WebZone:'Web Zone',
});
const heroDefinitions=Object.freeze({
 bone:{
  owner:'Mordren', name:'Bone Servant', source:'Mordren’s Bone Servant rules',
  duration:'Until defeated, explicitly removed, or adventure cleanup',
  rules:'This Servant can be attacked. It engages Enemies sharing its Location and prevents their normal voluntary departure. It moves or deals damage only when a rule directs it.',
 },
 totem:{
  owner:'Asha', name:'Spirit Totem', source:'Asha’s Spirit Totem rules', duration:'Until removed or adventure cleanup',
  rules:'A Spirit Totem stays at its placed Location. Totem Recall explicitly moves one Totem. It has no independent activation and does not engage or block Enemies.',
 },
 wolf:{
  owner:'Thorne',name:'Spirit Wolf',source:'Spirit Wolf · H007-006',duration:'Until defeated, replaced, or encounter end',
  rules:'Placing the Spirit Wolf deals 2 damage to one Enemy here. Enemies can target it. It has no independent Move or activation.',
 },
 turret:{owner:'Mira',name:'Turret',source:'Mira’s Turret rules',duration:'Until defeated, removed, or adventure cleanup'},
});
const encounterHazards=Object.freeze({
 'cave-in':{source:'Falling Scree · EN046',name:'Cave-In',duration:'Until cleared or the attempt ends',
  rules:'Entering or leaving costs 1 additional Action per Cave-In. A Hero there can spend 1 Action to clear it.'},
 fracture:{source:'Fractured Causeway · EN052',name:'Fracture',duration:'Until cleared or the attempt ends',
  rules:'Entering or leaving costs 1 additional Action per Fracture. A Hero there can spend 1 Action to clear one. Clearing the last Fracture from this Encounter grants its printed reward.'},
 'flood-exit':{source:'Flooded Passage · EN037',name:'Flooded Passage',duration:'Until the next Move leaving this Location or the attempt ends',
  rules:'The next Move leaving this Location costs 1 additional Action. The token is consumed by that Move.'},
});
const nativeRouteEffects=Object.freeze({
 Flood:{field:'c56Flood',name:'Flood Marker',rules:'Entering or leaving this Location costs 1 additional Action.'},
 Gale:{field:'c56Gale',name:'Gale Marker',rules:'Leaving this Location costs 1 additional Action.'},
 Mirage:{field:'c56Mirage',name:'Mirage Marker',rules:'The first Move into this Location for each Hero each Round costs 1 additional Action.'},
});
const objectiveRules=Object.freeze({
 Q024:{name:'Crown Ward',loc:'L087',armor:0,rules:'A Hero in the Veiled Sanctum can spend 1 Action to damage a Crown Ward for 1. The remaining Wards protect the Crown. Destroying the last one deals 3 damage to all Veilspawn.'},
 Q030:{name:'Chain Lock',loc:'L109',armor:0,rules:'A living Hero at the Chain Relay may spend 1 Action to damage a Lock. Destroying a Lock resolves its relay swing. Ember Relay Core can cancel one swing per Quest.'},
 Q031:{name:'Assembly Line',armor:0,rules:'A Hero here may spend 1 Action to damage this Line for 1. Each active unattended Line gains 1 Progress at the end of the Enemy Phase. At 2 Progress, it resets and spawns a Magma Whelp. Destroyed Lines stop spawning.'},
 Q072:{name:'Solar Crown Ward',loc:'L235',rules:'While a Ward remains, Aurelian and the Fallen Sun cannot be reduced below half Health. Destroying the last Ward deals 3 damage to non-Boss Solar and Construct Enemies.'},
});

const publicRecord=p=>p&&p.active!==false&&p.hidden!==true&&p.private!==true&&p.faceDown!==true&&
 p.revealed!==false&&!p.unrevealed&&p.ownerOnly!==true&&(p.visibility==null||p.visibility==='public')&&
 p.data?.hidden!==true&&p.data?.private!==true&&p.data?.faceDown!==true&&p.data?.revealed!==false&&
 !p.data?.unrevealed&&p.data?.ownerOnly!==true&&(p.data?.visibility==null||p.data.visibility==='public');
const publicTile=t=>t&&t.revealed!==false&&!t.unrevealed&&publicRecord(t);
const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
const numericFields=(p,fields)=>Object.fromEntries(fields.filter(field=>Number.isFinite(p[field])).map(field=>[field,p[field]]));
const locationKey=position=>position&&Number.isInteger(position.x)&&Number.isInteger(position.y)?`${position.x},${position.y}`:null;
const publicDefinition=value=>typeof value==='string'&&/^(?:H\d{3}-\d{3}|L\d{3}|LT\d{3}|E\d{3}|EN\d{3}|Q\d{3}|WE\d{3})$/.test(value);

function enemyAbility(p){
 const enemy=Catalog?.get(p.sourceId);
 const name=String(p.ability||'').split('.').slice(1).join('.');
 const text=String(enemy?.abilities||'');
 const ranges=[...text.matchAll(/(^|[.!?]\s+)([^.!?]+?) — /g)];
 const index=ranges.findIndex(match=>normalize(match[2])===normalize(name));
 const active=ranges[index],next=ranges[index+1];
 return {
  source:enemy?[enemy.name,active?.[2]].filter(Boolean).join(' · '):p.sourceId,
  rules:active?text.slice(active.index+active[0].length,next?next.index+1:text.length).trim():undefined,
 };
}

function enemyPiece(p){
 const routeRules=p.sourceId==='EN076'?{source:'Black Squall · EN076',rules:'Leaving this Location costs 1 additional Action.'}:
  p.sourceId==='EN104'?{source:'Falling Starfire · EN104',rules:'At Scorched Road, the first Move through each Round costs 1 additional Action at Sunfall 3 or higher. Leaving Sandstorm Pass costs 1 additional Action.'}:null;
 const details=routeRules||enemyAbility(p);
 let duration={encounter:'Until encounter end',round:'Through the end of this Round',phase:'Through the end of this phase'}[p.duration];
 if(p.kind==='Charge'&&Number.isSafeInteger(p.dueRound))duration=`Through the end of the Enemy Phase in Round ${p.dueRound}`;
 if(p.consumeOnEntry===true&&duration)duration+=', or until it triggers';
 return {
  id:`enemy:${p.id}`, definition:p.ability||p.sourceId||p.kind, name:enemyNames[p.kind]||p.name||p.kind, quantity:1, ...details,
  ...numericFields(p,['createdRound','hp','maxHp','armor','charges']), duration,
  ...(p.consumeOnEntry===true?{charges:1}:{}),
  ...(!details.rules?{note:'The rules for this source have not been verified.'}:{}),
 };
}

function project(game){
 const output=new Map();
 const add=(locationKey,p)=>{
  if(!publicTile(game?.tiles?.[locationKey]))return;
  const records=output.get(locationKey)||[];
  if(records.some(record=>record.id===p.id))return;
  records.push({...p,locationKey});output.set(locationKey,records);
 };
 for(const p of game?.heroCreatedPieces3294||[]){
  const definition=Object.hasOwn(heroDefinitions,p?.type)&&heroDefinitions[p.type];
  if(!definition||p.owner!==definition.owner||!publicRecord(p)||!p.id||p.type!=='totem'&&!(p.hp>0))continue;
  if(p.type==='wolf'&&p.data?.encounterToken&&p.data.encounterToken!==game.activeEncounter320?.token)continue;
  const counts=game.asc329?.[p.type];
  if(counts&&!count(counts[p.locationKey]))continue;
  const details={...definition};
  if(p.type==='turret'){
   const damage=2+(Number.isFinite(p.damageBonus33628)?p.damageBonus33628:0);
   const source=p.data?.cardId;
   if(source==='H010-009')details.source='Deploy Turret · H010-009';
   if(source==='H010-020')details.source='Grand Invention · H010-020';
   details.rules=`Once during each of Mira’s turns, this Turret can deal ${damage} damage to one Enemy here. Attacks and effects that target Constructs can target it.`;
  }
  add(p.locationKey,{
   id:`hero:${p.id}`,definition:p.data?.cardId||p.type,quantity:1,...details,
   ...numericFields(p,p.type==='totem'?['createdRound']:['createdRound','hp','maxHp','armor']),
  });
 }
 const enemy=game?.enemyRules1074;
 if(!enemy?.scope||enemy.scope===World?.scope(game))for(const p of enemy?.pieces||[]){
  if(publicRecord(p)&&p.id&&p.kind&&(p.hp==null||p.hp>0)&&(Object.hasOwn(enemyNames,p.kind)||p.visibility==='public'))add(p.key,enemyPiece(p));
 }
 const ward=game?.arcaneWard3259;
 if(publicRecord(ward)&&Number.isSafeInteger(ward.triggers)&&ward.triggers>=0&&ward.triggers<3){
  const id=ward.id||'active';
  add(ward.locationKey,{id:`ward:${id}`,definition:'H004-019',name:'Arcane Ward',source:'Arcane Ward · H004-019',owner:'Vaelis',quantity:1,charges:3-ward.triggers,
   duration:'Until its third trigger or replacement',rules:'This Location is Arcane. The first Enemy entering each Round suffers 2 damage.'});
 }
 const stand=game?.unyieldingStand1071;
 if(publicRecord(stand)&&stand.cardUid&&Support?.standActive(game))add(locationKey(game.hero),{
  id:`stand:${stand.cardUid}`,definition:'H001-011',name:'Unyielding Stand',source:'Unyielding Stand · H001-011',owner:'Aldric',quantity:1,
  createdRound:stand.round,duration:'Until the start of Aldric’s next turn',
  targets:'Aldric and allied Heroes sharing his Location',
  rules:'Aldric gains +2 Armor. Other allied Heroes here gain +1 Armor, and Aldric may redirect Attacks targeting them when legal.',
 });
 const level=game?.campaign?.levelRuntime3360;
 if(level&&level.quest===game.campaign.currentQuest&&!game.campaign.downtime&&!game.campaign.campaignEnded)for(const construct of level.constructs||[]){
  if(publicRecord(construct)&&construct.id&&construct.owner==='Mira'&&construct.hp>0)add(construct.k,{
   id:`hero:${construct.id}`,definition:'H010-L15',name:'Grand Construct',source:'Grand Construct · Mira Level 15',owner:'Mira',quantity:1,
   ...numericFields(construct,['hp','maxHp','armor','attack','move']),
   note:'The live game records this Construct and its current statistics. Its complete independent activation and removal rules have not been verified.',
  });
 }
 addConsecratedStatuses(game,add);
 for(const [key,tile] of Object.entries(game?.tiles||{})){
  if(!publicTile(tile))continue;
  if(tile.rubbleSearch===true)add(key,{id:`search-rubble:${key}`,definition:'SD058',name:'Rubble',source:'Cave-In · SD058',quantity:1,
   duration:'Until the next Hero’s Move out of this Location',
   rules:tile.id==='L018'&&tile.rubble1058
    ?'The next Hero to complete a legal Move out must use 1 additional Move Action for shared Rubble. Then remove this marker and the Difficult Terrain granted by Weak Supports.'
    :'The next Hero to Move out of this Location must use 1 additional Move Action. Then remove this marker.'});
  const trap=tile.snare32526;
  if(publicRecord(trap))add(key,{id:`snare:${trap.id||key}`,definition:'H005-009',name:'Snare',source:'Set Snare · H005-009',owner:trap.owner||'Rowan',quantity:1,charges:1,
   ...numericFields({createdRound:trap.placedRound},['createdRound']),duration:'Until it triggers or is removed',rules:'The first Enemy entering this Location suffers 2 damage and gains Rooted. Remove the Snare after it triggers.'});
  const mechanical=count(typeof tile.miraTrap==='object'?tile.miraTrap?.quantity:tile.miraTrap);
  if(mechanical&&publicRecord(tile.miraTrap))add(key,{
   id:`mechanical-trap:${key}`,definition:'H010-010',name:'Mechanical Trap',source:'Mechanical Trap · H010-010',owner:'Mira',quantity:mechanical,
   rules:'Printed rule: The first Enemy entering suffers 2 damage and gains Rooted, then the Trap is removed.',
   note:'The live game records Trap placement. Its automatic trigger has not been verified.',
  });
  const vines=tile.vineTerrain32526;
  if(publicRecord(tile.worldroot3362))add(key,{
   id:`worldroot:${key}`,definition:'H007',name:'Worldroot',source:'Worldroot Awakening · Thorne',owner:'Thorne',quantity:1,
   duration:'Until the end of the Quest',rules:'A Hero entering this Location can recover 2 Health once during this Quest while Thorne is alive. An Enemy entering becomes Rooted until the end of its activation.',
  });
  else if(publicRecord(vines))add(key,{
   id:`vine:${vines.id||key}`,definition:typeof vines==='object'?'H007-009':'H007',name:'Vine Terrain',
   source:typeof vines==='object'?'Entangling Vines · H007-009':'Thorne’s Vine Terrain',owner:vines.owner||'Thorne',quantity:1,
   rules:'The first time each Enemy enters, it gains Slowed until the end of its activation.',
   ...(typeof vines!=='object'?{note:'The original placing ability was not recorded.'}:{}),
  });
  for(const [kind,{field,name,rules}] of Object.entries(nativeRouteEffects)){
   if(!publicRecord(tile[field])||tile[`enemy${kind}1074`]&&tile.enemyMarkerNative1074?.[kind]!==true)continue;
   add(key,{id:`route:${kind}:${key}`,definition:game.campaign?.activeEvent||tile.id,name,quantity:1,
    source:game.campaign?.activeEvent||tile.id,rules,note:'The original placing effect was not recorded.'});
  }
  const consecration=tile.consecratedAuthority33627;
  if(consecration?.active===true&&publicRecord(consecration)&&consecration.id&&consecration.owner==='Elara'){
   const sources={'H003-004':'Consecrated Blow','H003-006':'Beacon of Hope','H003-009':'Sanctuary','H003-011':'Aegis of the Dawn','H003-017':'Wings of Mercy'};
   const source=Object.hasOwn(sources,consecration.cardId)?consecration.cardId:'H003-017';
   add(key,{id:`consecration:${consecration.id}`,definition:source,name:'Consecrated Ground',
    source:`${sources[source]} · ${source}`,owner:consecration.owner,quantity:1,
    duration:'Until the start of Elara’s next turn',
    rules:'The first time each Hero here recovers Health each Round, they recover 1 additional Health.',
    note:'This ground records a healing bonus. The separate Consecrated status (SE053) prevents gaining Cursed or Hexed while its source grants it.',
   });
  }
  const smoke=tile.smokeBombTurn1061;
  if(publicRecord(smoke)&&Statuses?.smokeAllowsMove(game,tile))add(key,{
   id:`smoke:${smoke.token}:${key}`,definition:'LT015',name:'Smoke Bomb',source:'Smoke Bomb · LT015',owner:smoke.hero,quantity:1,
   createdRound:smoke.round,duration:'Until the end of the current Hero turn',
   rules:'Heroes at this Location may voluntarily Move while Engaged.',
  });
  for(const token of Encounters?.hazardsAt(game,key)||[]){
   const receipt=game.encounterHazards1070?.[token.receipt];
   if(!publicRecord(token)||!publicRecord(receipt)||!token.id)continue;
   const details=Object.hasOwn(encounterHazards,token.kind)?encounterHazards[token.kind]:null;
   add(key,{id:`encounter:${token.id}`,definition:token.source,name:details?.name||token.kind,quantity:1,
    owner:receipt.actor,...(details||{source:token.source,note:'The rules for this source have not been verified.'})});
  }
  const patches=count(tile.blightPatches33624);
  if(patches)add(key,{id:`blight:${key}`,definition:'Blight Patch',name:'Blight Patch',quantity:patches,
   source:game.campaign?.activeEvent==='WE014'?'Blight · WE014':undefined,
   rules:game.campaign?.activeEvent==='WE014'?'The first Health recovered here each Round is reduced by 1. A Hero can spend 1 Action here to cleanse one patch when no Enemy is present.':'A Hero can spend 1 Action here to cleanse one patch when no Enemy is present.'});
 }
 addQuestObjectives(game,add);
 return output;
}

function addConsecratedStatuses(game,add){
 const definition=Statuses?.definitions?.byName?.Consecrated;
 if(!definition)return;
 for(const hero of game?.partyHeroes||[]){
  const unit=Statuses.body(game,hero);
  if(!(unit?.hp>0))continue;
  const condition=Statuses.conditions(unit).find(row=>Statuses.name(row)==='Consecrated'&&publicRecord(row));
  if(!condition)continue;
  const raw=unit.statusDurations33628?.Consecrated,meta=publicRecord(raw)?raw:null;
  const explicit=typeof condition==='object'&&condition.source||meta?.source;
  const source=publicDefinition(explicit)?explicit:undefined;
  add(locationKey(Statuses.position(game,hero)),{
   id:`status:SE053:${hero}`,definition:'SE053',name:'Consecrated',quantity:1,targets:hero,
   source,createdRound:count(meta?.round)||undefined,duration:meta?.duration||definition.Duration,
   rules:definition.Effect,removal:definition.Removal,
   ...(source?{}:{note:'This Hero has Consecrated. Its granting source was not recorded.'}),
  });
 }
}

function addCampaignIICounters(game,add,state,objectives){
 const quest=state?.id;
 if(!/^Q02[0-4]$/.test(quest||''))return;
 for(const [key,tile] of Object.entries(game.tiles||{})){
  if(!publicTile(tile))continue;
  const {counters,flags}=state;
  if(quest==='Q020'&&tile.id==='L083'&&count(counters?.locks))add(key,{
   id:'quest:Q020:tomb-seals',definition:quest,name:'Royal Tomb Seal Lock',source:'Tomb of the First King · Q020',quantity:counters.locks,
   rules:'A Hero here may spend 1 Action to remove one Seal Lock when its Quest interaction is available. Each removal triggers the next step of the Royal Tomb sequence.',
  });
  if(quest==='Q021'&&tile.id==='L086'&&count(counters?.focus))add(key,{
   id:'quest:Q021:ritual-focus',definition:quest,name:'Ritual Focus',source:quest,quantity:counters.focus,
   rules:'Use the Quest’s 1-Action interaction here to destroy a Ritual Focus when available.',
  });
  const district=flags?.districts?.[tile.id];
  if(quest==='Q022'&&typeof district==='string'&&!flags?.saved?.[tile.id])add(key,{
   id:`quest:Q022:district:${tile.id}`,definition:quest,name:`${district} Crisis`,source:'The City Falls · Q022',quantity:1,
   rules:'A Hero here can spend 1 Action to save this District when no Enemy is present.',
  });
  if(quest==='Q024'&&tile.id==='L087'&&count(counters?.wardHp)&&count(counters?.wards)&&
     !objectives.some(row=>row.key===key&&row.kind==='Crown Ward'))add(key,{
   id:'quest:Q024:crown-wards',definition:quest,name:'Crown Ward',source:'The Veiled Sovereign · Q024',quantity:counters.wards,
   hp:counters.wardHp,armor:0,rules:objectiveRules.Q024.rules,
   note:'Health is the combined Ward total recorded by this scenario.',
  });
 }
}

function addQuestObjectives(game,add){
 const c=game?.campaign,quest=c?.currentQuest;
 if(!/^Q\d{3}$/.test(quest||'')||c.downtime||c.campaignEnded||(c.questStatus?.[quest]||'Available')!=='Available')return;
 if(quest==='Q001'&&!c.q001?.resolved&&game.tiles?.['0,0']?.id==='L000'){
  const fires=count(c.q001?.fires),villagers=count(c.q001?.villagers);
  if(fires)add('0,0',{id:'quest:Q001:fire',definition:'Q001',name:'Stonebrook Fire',source:'Defend Stonebrook · Q001',quantity:fires,
   rules:'A Hero in Stonebrook can spend 1 Action to remove one Fire. Reaching five Fire Tokens fails the Quest.'});
  if(villagers)add('0,0',{id:'quest:Q001:villagers',definition:'Q001',name:'Villager',source:'Defend Stonebrook · Q001',quantity:villagers,
   rules:'A Hero in Stonebrook can spend 1 Action to escort one Villager to safety.'});
 }
 if(quest==='Q002'&&!c.q002?.resolved)for(const wagon of c.q002?.wagons||[]){
  if(!publicRecord(wagon)||wagon.id==null||wagon.rescued||wagon.destroyed||!count(wagon.supply))continue;
  add(`${wagon.x},${wagon.y}`,{id:`quest:Q002:wagon:${wagon.id}`,definition:'Q002',name:`Wagon ${wagon.id}`,source:'Rescue the Merchant Caravan · Q002',quantity:1,
   supply:wagon.supply,rules:'A Hero here can spend 1 Action to escort this Wagon to a connected Location. A Goblin beginning its activation here removes 1 Supply if the Wagon is unattended. The Wagon is rescued in Stonebrook or destroyed at 0 Supply.'});
 }
 if(quest==='Q003'&&!c.q003?.resolved&&!c.q003?.beaconLit){
  for(const [key,tile] of Object.entries(game.tiles||{}))if(tile.id==='L017'&&tile.beaconToken)add(key,{
   id:'quest:Q003:beacon',definition:'Q003',name:'Unlit Beacon',source:'Clear the Abandoned Watchtower · Q003',quantity:1,
   rules:'A Hero at the cleared Watchtower may spend 2 Actions to light the Beacon. The unlit Beacon gives Goblin Scouts +1 Range. Lighting it stops the Watchtower reinforcements.',
  });
 }
 const questState=[c.c56Quest,c.c34Quest,c.c2Quest,c.genericQuest,c.questRuntime,c.questState].find(state=>state?.id===quest);
 if(questState?.resolved)return;
 const objectives=(World?.objectives(game)||[]).filter(objective=>objective.active&&publicRecord(objective));
 addCampaignIICounters(game,add,questState,objectives);
 for(const objective of objectives){
  const location=game.tiles?.[objective.key];
  const proof=Object.hasOwn(objectiveRules,quest)?objectiveRules[quest]:null;
  const authored=proof&&objective.kind===proof.name&&(!proof.loc||location?.id===proof.loc)?proof:null;
  add(objective.key,{
   id:`quest:${quest}:${objective.id}`,definition:quest,name:objective.kind,source:authored&&quest==='Q030'?'Chain Relay · Q030':quest,quantity:1,
   ...numericFields({hp:objective.hp,maxHp:objective.maxHp??objective.max,armor:objective.armor??authored?.armor,
    progress:objective.progress??(authored&&quest==='Q031'?questState?.flags?.lineProgress?.[objective.loc]:undefined)},['hp','maxHp','armor','progress']),
   ...(authored?{rules:authored.rules}:{note:'The rules for this objective source have not been verified.'}),
  });
 }
}

function location(game,key,projected=project(game)){
 const tile=game?.tiles?.[key];
 if(!publicTile(tile))return null;
 const ongoing=[];
 for(const [label,text] of [['Ongoing Effect',tile.ongoing],['Special Rules',tile.special]]){
  const value=String(text||'').trim();
  if(value&&!/^(?:none\.?|[—–-])$/i.test(value)&&!ongoing.some(row=>row.text===value))ongoing.push({label,text:value});
 }
 return {key,name:tile.name||'Location',definition:tile.id,pieces:projected.get(key)||[],ongoing};
}

return {location,project};
});
