/* Moment of Calm and Fresh Water, Workbook Search Deck rows 32 and 35. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058
 );
 if(node)module.exports=api;else root.ascSearchRecovery1061=api;
})(globalThis,(statuses,healingSummons,searchRules)=>{
'use strict';
const cards={
 SD031:{elig:['Any'],recovery:1},
 SD034:{elig:['River','Water','Cave'],recovery:2},
};
const tokenKey='searchRecoveryToken1061';
const handles=id=>Object.hasOwn(cards,id);
const eligible=(id,tile)=>!!tile&&handles(id)&&searchRules().eligible(cards[id],tile);
function choices(game,hero,id){
 if(id==='SD031')return ['draw','recover','decline'];
 if(id!=='SD034')return [];
 const S=statuses();
 return S.has(S.body(game,hero),'Poisoned')?['recover','cure']:['recover'];
}
function settle(game,hero,id,choice,{random}={}){
 const S=statuses(),unit=S.body(game,hero);
 if(!unit||Number(unit.hp)<=0||!choices(game,hero,id).includes(choice))return {error:'Choose an available benefit for the searching Hero.'};
 const result={cardId:id,choice};
 if(choice==='draw')return {...result,drawn:healingSummons().draw(game,hero,1,{random})};
 if(choice==='cure')return {...result,cured:S.remove(unit,'Poisoned')};
 if(choice==='decline')return result;
 const hp=Number(unit.hp),limit=cards[id].recovery;
 const recovered=S.withRecovery(unit,()=>S.recoveryAmount(unit,limit,{
  game,hero,round:game.round,capacity:S.maxHp(game,hero)-hp
 }));
 if(recovered)unit.hp=hp+recovered;
 return {...result,recovered};
}
return {tokenKey,handles,eligible,choices,settle};
});
