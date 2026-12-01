// Read-only projection of the public battlefield records already used by gameplay.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./enemy-catalog-v1074.js'):root.ascEnemyCatalog1074,
  node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070,
  node?require('./status-rules-33627.js'):root.ascStatusRules33627);
 if(node)module.exports=api;else root.ascBattlefieldInspectorRules1061=api;
})(globalThis,function(Catalog,World,Encounters,Statuses){
'use strict';

const enemyNames=Object.freeze({
 Barricade:'Barricade', BurningTrail:'Burning Trail', CaveIn:'Cave-In', Charge:'Charge', Fire:'Fire',
 Flood:'Flood', Fracture:'Fracture', Gale:'Gale', Mirage:'Mirage', Shard:'Shard Hazard',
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

const publicRecord=p=>p&&p.active!==false&&p.hidden!==true&&p.private!==true&&p.faceDown!==true&&
 p.revealed!==false&&(p.visibility==null||p.visibility==='public')&&
 p.data?.hidden!==true&&p.data?.private!==true&&p.data?.faceDown!==true&&p.data?.revealed!==false&&
 (p.data?.visibility==null||p.data.visibility==='public');
const publicTile=t=>t&&t.revealed!==false&&!t.unrevealed&&publicRecord(t);
const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
const numericFields=(p,fields)=>Object.fromEntries(fields.filter(field=>Number.isFinite(p[field])).map(field=>[field,p[field]]));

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
 const details=enemyAbility(p);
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
 for(const [key,tile] of Object.entries(game?.tiles||{})){
  if(!publicTile(tile))continue;
  const trap=tile.snare32526;
  if(publicRecord(trap))add(key,{id:`snare:${trap.id||key}`,definition:'H005-009',name:'Snare',source:'Set Snare · H005-009',owner:trap.owner||'Rowan',quantity:1,charges:1,
   ...numericFields({createdRound:trap.placedRound},['createdRound']),duration:'Until it triggers or is removed',rules:'The first Enemy entering this Location suffers 2 damage and gains Rooted. Remove the Snare after it triggers.'});
  const consecration=tile.consecratedAuthority33627;
  if(consecration?.active===true&&publicRecord(consecration)&&consecration.id&&consecration.owner==='Elara')add(key,{
   id:`consecration:${consecration.id}`,definition:'H003-017',name:'Consecrated Ground',source:'Wings of Mercy · H003-017',owner:consecration.owner,quantity:1,
   duration:'Until the start of Elara’s next turn',rules:'The first time each Hero here recovers Health each Round, they recover 1 additional Health.',
   note:'This ground records a healing bonus. The separate Consecrated status (SE053) prevents gaining Cursed or Hexed while its source grants it.',
  });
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

function addQuestObjectives(game,add){
 const c=game?.campaign,quest=c?.currentQuest;
 if(!c||c.downtime||c.campaignEnded||(c.questStatus?.[quest]||'Available')!=='Available')return;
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
 if(quest==='Q030'&&c.c34Quest?.id===quest&&!c.c34Quest.resolved){
  const relay=Object.entries(game.tiles||{}).find(([,tile])=>publicTile(tile)&&tile.id==='L109');
  if(!relay)return;
  for(const [id,lock] of Object.entries(c.c34Quest.objectives||{})){
   if(!publicRecord(lock)||lock.loc!=='L109'||!(lock.hp>0))continue;
   add(relay[0],{id:`quest:Q030:${id}`,definition:quest,name:'Chain Lock',source:'Chain Relay · Q030',quantity:1,
    hp:lock.hp,maxHp:lock.max,duration:'Until destroyed or the attempt ends',
    rules:'A living Hero at the Chain Relay may spend 1 Action to damage a Lock. Destroying a Lock resolves its relay swing. Ember Relay Core can cancel one swing per Quest.'});
  }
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
