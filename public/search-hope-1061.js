/* Hope Endures, Workbook Search Deck row 101. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  ()=>node?require('./search-recovery-1061.js'):root.ascSearchRecovery1061,
  ()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074
 );
 if(node)module.exports=api;else root.ascSearchHope1061=api;
})(globalThis,(statuses,recovery,enemyWorld)=>{
'use strict';
const id='SD100',answerOp='SEARCH_HOPE_ANSWER_1061',offerKey='hopeEndures1061';
const specificTreatment=new Set(['Crippled','Cursed','Diseased','Infected']);
const participants=game=>(game.partyHeroes||[]).filter(hero=>{
 const S=statuses(),unit=S.body(game,hero);
 return Number(unit?.hp)>0&&!S.offBoard(unit);
});
function conditionOptions(game,hero){
 const S=statuses(),unit=S.body(game,hero);
 if(S.has(unit,'Cursed'))return [];
 return [...new Set(S.conditions(unit).map(S.name))]
  .filter(name=>S.isHarmful(name)&&!specificTreatment.has(name));
}
function optionsAfterRecovery(game,simulate=(trial,run)=>run()){
 const trial=structuredClone(game);
 return simulate(trial,()=>Object.fromEntries(participants(trial).map(hero=>{
  recovery().recover(trial,hero,2);
  return [hero,conditionOptions(trial,hero)];
 })));
}
function updateOffer(game,pending,simulate){
 const options=optionsAfterRecovery(game,simulate),previous=pending[offerKey];
 const answers=Object.fromEntries(Object.entries(previous?.answers||{})
  .filter(([hero,condition])=>options[hero]?.length>1&&options[hero].includes(condition)));
 pending[offerKey]={options,answers};
 return !previous||JSON.stringify(previous)!==JSON.stringify(pending[offerKey]);
}
function outstanding(offer,game){
 const active=participants(game);
 return Object.keys(offer?.options||{}).filter(hero=>active.includes(hero)&&offer.options[hero].length>1&&!Object.hasOwn(offer.answers,hero));
}
function answer(game,pending,hero,token,condition){
 const offer=pending?.[offerKey];
 if(pending?.kind!=='search'||pending.card?.id!==id||pending.round!==Number(game.round||1)||
    !pending[recovery().tokenKey]||pending[recovery().tokenKey]!==token||
    !outstanding(offer,game).includes(hero)||!offer.options[hero].includes(condition))return false;
 offer.answers[hero]=condition;
 return true;
}
function resolve(game,answers){
 const S=statuses(),results=[];
 for(const hero of participants(game)){
  const recovered=recovery().recover(game,hero,2),options=conditionOptions(game,hero);
  const chosen=options.length<=1?options[0]:answers[hero];
  if(options.length>1&&!options.includes(chosen))return {error:'Choose one available negative Condition for each affected Hero.'};
  const removed=chosen&&S.remove(S.body(game,hero),chosen)?chosen:null;
  if(removed==='Restrained'||removed==='Grappled')enemyWorld()?.reconcileTethers(game);
  results.push({hero,recovered,removed});
 }
 return {cardId:id,choice:'hope',results};
}
return {id,answerOp,offerKey,optionsAfterRecovery,updateOffer,outstanding,answer,resolve};
});
