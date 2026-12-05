(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascApprenticeStaff1061=api;
})(globalThis,world=>{
 'use strict';
 const field='apprenticeStaffUsedEncounter32611';
 function discount(game,hero,{triggerEncounter}={}){
  const W=world(),caster=W.S.body(game,hero);
  if(!caster||!W.S.wearWeapon(game,hero,'EQ061'))return null;
  const enemies=W.all(game),encounter=game.activeEncounter320?.token;
  const quest=game.campaign?.currentQuest||game.scenario;
  const token=triggerEncounter||(encounter?enemies.some(({en})=>en.encounterToken===encounter)&&encounter:
   quest&&enemies.length&&'QUEST:'+quest);
  if(!token||caster[field]===token||game.enemyRules1074?.runicApprenticeCasts1061?.[hero]?.encounter===token)return null;
  return token;
 }
 function reactionPayment(game,hero,card,spentEncounter){
  const available=/\bArcane\b/i.test(card?.traits||'')?discount(game,hero):null;
  const staffEncounter=available&&available!==spentEncounter?available:null;
  return {cost:Math.max(0,Number(card.cost)-Number(!!staffEncounter)),staffEncounter};
 }
 const apprenticeWeapon=(game,hero)=>['EQ061','EQ069'].includes(game.equipped?.[hero]?.Weapon);
 return {field,discount,reactionPayment,apprenticeWeapon};
});
