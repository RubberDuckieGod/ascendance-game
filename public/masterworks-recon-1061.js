// v10.61 Reconnaissance. Room callers authenticate the Hero and own the prepared setup.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  ()=>node?require('./quest-transition-rules-33626.js'):root.ascQuestTransitionRules33626,
  ()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627,
  ()=>node?require('./masterworks-downtime-capability-1061.js'):root.ascMasterworksDowntimeCapability1061,
 );
 if(node)module.exports=api;
 else root.ascMasterworksRecon1061=api;
})(globalThis,(preparation,transition,locations,capability)=>{
'use strict';

const key='masterworksReconnaissance1061';
const activity='DT01';
const fixedObjectives={Q001:['L006'],Q002:['L010','L047'],Q003:['L017','L049'],Q005:['L019']};
const quests=Object.freeze(Object.keys(fixedObjectives));
const fixedLocation=(quest,id)=>fixedObjectives[quest]?.includes(id)===true;
const copy=value=>JSON.parse(JSON.stringify(value));
const invalidSetup='Choose and retain a legal reorderable setup for the next Quest.';
const staleSetup='The reserved Quest setup or Location order changed.';
const missingOffer='No current Reconnaissance offer belongs to this Hero.';
const visibleFields=['id','name','terrain','type','traits','edges','can','required','reveal','ongoing','special','enc','encounterLevel','searchLimit'];

function scope(g){
 const c=g?.campaign||{};
 return JSON.stringify([c.activeEvent,c.currentQuest,c.day,g?.questTransitionAuthority33626?.epoch??null,c.questAttempt??c.attempt??null]);
}

function current(g){
 const record=g?.campaign?.[key];
 if(!capability()?.enabled(g)||g.campaign.downtime!==true||g.campaign.campaignEnded||record?.token!==preparation().token(g)||record.scope!==scope(g))return null;
 const used=preparation().state(g).receipts.some(receipt=>receipt.activity===activity&&receipt.hero===record.hero&&receipt.details?.quest===record.quest);
 return used?record:null;
}

function publicState(g){
 const record=current(g);
 return record?{quest:record.quest,confirmed:record.order!=null}:null;
}

// Generic room snapshots must use this projection. Only the verified actor's
// direct response may include the cards; preparation receipts contain no order.
function redact(g){
 if(!Object.hasOwn(g?.campaign||{},key))return g;
 const campaign={...g.campaign};
 delete campaign[key];
 return {...g,campaign};
}

function preview(g,hero,token){
 const record=current(g);
 if(!record||record.hero!==hero||record.token!==token||!transition().available(g,record.quest))return {error:missingOffer};
 return {token,quest:record.quest,tiles:copy(record.tiles),order:record.order};
}

function stable(value){
 return JSON.stringify(value,(_,entry)=>entry&&typeof entry==='object'&&!Array.isArray(entry)
  ?Object.fromEntries(Object.keys(entry).sort().map(name=>[name,entry[name]]))
  :entry);
}

function signature(next,setupId,reserved){
 const c=next.campaign;
 const start=next.tiles?.['0,0'];
 // A Stonebrook retry builds new opening figures. The reservation owns the
 // unrevealed pool, while ordinary Quest setup owns those Enemy instances.
 const board=c.currentQuest==='Q001'&&start?{...next.tiles,'0,0':{...start,enemies:[]}}:next.tiles;
 return stable([setupId,c.currentQuest,c.activeEvent,c.instanceId32537??null,c.day,next.partyHeroes,
  next.questSetupChoices33626||{},board,next.pool,[...reserved].sort()]);
}

function excludedIds(next){
 const ids=locations().reservedLocationIds(next);
 for(const name of ['genericQuest','c34Quest','c56Quest']){
  for(const id of Object.keys(next.campaign?.[name]?.flags?.gated||{}))ids.add(id);
 }
 return ids;
}

function matchesAttempt(g,next,quest){
 const before=g?.campaign,after=next?.campaign;
 return !!before&&!!after&&transition().available(g,quest)&&after.currentQuest===quest&&after.downtime===false&&
  after.activeEvent===before.activeEvent&&Number(after.day)===Number(before.day)&&
  String(after.instanceId32537||'')===String(before.instanceId32537||'')&&next.phase==='Hero Phase'&&next.round===1&&
  stable(next.partyHeroes)===stable(g.partyHeroes);
}

function plan(g,next,quest,{setupId,reorderable,canPlace}={}){
 if(typeof setupId!=='string'||!setupId||setupId.length>200||reorderable!==true||typeof canPlace!=='function'||
   !matchesAttempt(g,next,quest)||!Array.isArray(next.pool))return {error:invalidSetup};
 const reserved=excludedIds(next),candidates=[];
 for(const [index,tile] of next.pool.entries()){
  const id=locations().cardId(tile);
  if(!id||reserved.has(id)||tile.revealed||tile.visited||tile.revealResolved||tile.firstReveal33627||
    tile.gated||tile.fixed||tile.locked||tile.c56GateNeed||tile.reorderable===false||canPlace(next,tile,index)!==true)continue;
  candidates.push({index,tile});
  if(candidates.length===2)break;
 }
 if(candidates.length!==2)return {error:'Two eligible unrevealed Location Tiles are required.'};
 return {signature:signature(next,setupId,reserved),candidates};
}

function inspect(g,hero,{token,quest}={},authority={}){
 if(!capability()?.enabled(g))return {error:'Reconnaissance requires a Masterworks Downtime campaign.'};
 if(typeof token!=='string'||token!==preparation().token(g))return {error:'Choose this activity from the current Downtime.'};
 const existing=current(g);
 if(existing&&existing.hero!==hero)return {error:missingOffer};
 if(!existing){
  const error=preparation().validatePreparation(g,hero,activity,token);
  if(error)return {error};
 }
 const checked=transition().validate(g,{game:authority.setup},{quest,fromQuest:g?.campaign?.currentQuest});
 if(checked.error)return {error:invalidSetup};
 const target=plan(g,checked.state.game,quest,authority);
 if(target.error)return target;
 if(existing){
  if(existing.quest!==quest||existing.signature!==target.signature)return {error:staleSetup};
  return preview(g,hero,token);
 }
 const tiles=target.candidates.map(({tile})=>copy(Object.fromEntries(visibleFields.filter(field=>Object.hasOwn(tile,field)).map(field=>[field,tile[field]]))));
 const receipt=preparation().recordPreparation(g,hero,activity,token,{quest});
 if(receipt.error)return receipt;
 g.campaign[key]={token,scope:scope(g),quest,hero,signature:target.signature,indices:target.candidates.map(row=>row.index),tiles,order:null};
 return preview(g,hero,token);
}

function choose(g,hero,{token,order}={}){
 const record=current(g);
 if(!record||record.hero!==hero||record.token!==token||!transition().available(g,record.quest))return {error:missingOffer};
 if(order!=='keep'&&order!=='swap')return {error:'Choose to keep or swap the two inspected Location Tiles.'};
 if(record.order!=null&&record.order!==order)return {error:'Reconnaissance order was already confirmed.'};
 const duplicate=record.order===order;
 if(!duplicate)record.order=order;
 return {token,quest:record.quest,order,duplicate};
}

// The transition commits the detached next state together with this receipt.
// The prior Downtime state stays intact if the Quest transition rolls back.
function consume(before,next,authority={}){
 const record=current(before);
 if(!record)return {consumed:false};
 const prior=next?.campaign?.[key];
 if(prior?.consumed===true&&prior.token===record.token&&prior.scope===record.scope)return {consumed:false};
 if(record.order!=='keep'&&record.order!=='swap')return {error:'Confirm the Reconnaissance order before beginning its Quest.'};
 const target=plan(before,next,record.quest,authority);
 if(target.error||target.signature!==record.signature||target.candidates.some((row,index)=>row.index!==record.indices[index]||row.tile.id!==record.tiles[index].id))return {error:staleSetup};
 if(record.order==='swap'){
  const [first,second]=record.indices,pool=next.pool.slice();
  [pool[first],pool[second]]=[pool[second],pool[first]];
  next.pool=pool;
 }
 next.campaign[key]={token:record.token,scope:record.scope,quest:record.quest,consumed:true};
 return {consumed:true,quest:record.quest};
}

return {key,quests,fixedLocation,publicState,redact,preview,inspect,choose,consume};
});
