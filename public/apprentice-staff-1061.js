(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascApprenticeStaff1061=api;
})(globalThis,world=>{
 'use strict';
 const field='apprenticeStaffUsedEncounter32611';
 function discount(game,hero){
  const W=world(),caster=W.S.body(game,hero);
  if(!caster||!W.S.wearWeapon(game,hero,'EQ061'))return null;
  const enemies=W.all(game),encounter=game.activeEncounter320?.token;
  const quest=game.campaign?.currentQuest||game.scenario;
  const token=encounter?enemies.some(({en})=>en.encounterToken===encounter)&&encounter:
   quest&&enemies.length&&'QUEST:'+quest;
  if(!token||caster[field]===token||game.enemyRules1074?.runicApprenticeCasts1061?.[hero]?.encounter===token)return null;
  return token;
 }
 return {field,discount};
});
