// EQ005: Defender of the Realm and the paid Hold the Line damage Reaction.
(function(root,factory){
 const dependency=(file,key)=>()=>typeof module==='object'&&module.exports?require(file):root[key];
 const api=factory(dependency('./status-rules-33627.js','ascStatusRules33627'),
  dependency('./enemy-world-v1074.js','ascEnemyWorld1074'),
  dependency('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascKnightsLongsword1061=api;
})(globalThis,(status,world,healing)=>{
 'use strict';
 const field='knightsLongsword1061',weapon='EQ005',ability='EQ005.HoldTheLine',cost=1;
 const scope=g=>world().scope(g),clone=value=>JSON.parse(JSON.stringify(value));
 const ready=(g,hero)=>status().wearWeapon(g,hero,weapon)&&Number(status().body(g,hero)?.hp)>0;
 const position=(g,hero)=>world().key(status().position(g,hero));
 function armor(g,hero){
  return Number(ready(g,hero)&&world().party(g).some(ally=>
   ally!==hero&&Number(status().body(g,ally)?.hp)>0&&position(g,ally)===position(g,hero)));
 }
 function uses(g){
  const saved=g?.[field];
  return saved?.scope===scope(g)?saved.uses||[]:[];
 }
 function offer(g,hero,hit){
  const S=status(),W=world(),victim=hit?.victim,unit=S.body(g,hero);
  if(!g?.campaign?.currentQuest||g.campaign.downtime||g.campaign.campaignEnded||!ready(g,hero)||hero===victim||
     !W.party(g).includes(hero)||!W.party(g).includes(victim)||S.actionError(unit,{duringTurn:false})||
     Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<cost||
     !Number.isSafeInteger(hit.damage)||hit.damage<1||typeof hit.hitId!=='string'||!hit.hitId)return null;
  const source=W.find(g,hit.sourceId,false),tile=position(g,hero);
  if(!source||!(Number(source.en.hp)>0)||tile!==position(g,victim)||!g.tiles[tile])return null;
  const context=W.context(g,source.en,{preview:true}),legal=W.B.legalHeroes(context);
  if(!legal.some(row=>row.id===hero)||!legal.some(row=>row.id===victim))return null;
  const distance=W.B.distance(context,source.key,tile);
  const range=W.B.attackRange(context,context.enemy,source.key,tile,distance,Number(hit.range??context.enemy.range));
  if(!(distance<=range))return null;
  const token=Object.hasOwn(source.en,'roomDivineResolveEncounter1061')?
   source.en.roomDivineResolveEncounter1061:source.en.encounterToken;
  const encounter=healing().divineResolveEncounter(g,{encounterToken:token});
  if(!encounter||uses(g).some(row=>row.encounter===encounter||row.hitId===hit.hitId))return null;
  return {scope:scope(g),hero,victim,sourceId:hit.sourceId,hitId:hit.hitId,tile,encounter,cost,beforeActions:Number(unit.actions)};
 }
 function accept(g,hero,hit){
  const proof=offer(g,hero,hit);
  if(!proof)return null;
  status().body(g,hero).actions-=cost;
  append(g,proof);
  return proof;
 }
 function append(g,receipt){
  if(receipt.scope!==scope(g))return;
  const prior=uses(g);
  if(!prior.some(row=>row.encounter===receipt.encounter))
   g[field]={scope:scope(g),uses:[...prior,clone(receipt)]};
 }
 function preserve(before,next){
  const prior=before?.[field];
  if(prior?.scope===scope(next))next[field]=clone(prior);
  else delete next[field];
 }
 return {field,ability,cost,armor,offer,accept,uses,append,preserve};
});
