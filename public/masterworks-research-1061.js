// v10.61 System 027A / 039. The room or solo campaign supplies current hub access.
(function (root, factory) {
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const rules=factory(
  node?require('./masterworks-catalog-1061.js'):root.ascMasterworksCatalog1061,
  node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  node?require('./party-resources-v1058.js'):root.ascPartyResources1058,
  ()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061,
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627
 );
 if(node)module.exports=rules;
 else root.ascMasterworksResearch1061=rules;
})(globalThis,function (catalog, preparation, resources, firstVisit, statuses) {
 'use strict';
 const activity='DT04';
 const cost=1;
 const recipes=new Map(catalog.recipes.map(recipe=>[recipe.id,recipe]));
 const offers=new Map(catalog.recipes.filter(recipe=>recipe.blueprint).map(recipe=>[recipe.blueprint.id,recipe]));

 function blueprintIds(game){
  const ids=game?.campaign?.knownBlueprints;
  return Array.isArray(ids)?ids:[];
 }

 function knowsRecipe(game,recipeId){
  const recipe=recipes.get(recipeId);
  if(!recipe)return false;
  if(recipe.blueprint)return blueprintIds(game).includes(recipe.blueprint.id);
  return Number(game?.campaign?.professionMastery3280?.Enchanting)>=4;
 }

 function offerDetails(recipe){
  return {...recipe.blueprint,recipeId:recipe.id,name:recipe.name,profession:recipe.profession,tier:recipe.tier,cost};
 }

 function hubServiceAvailable(game,hero,offer){
  const location=statuses()?.position(game,hero);
  if(!location)return false;
  const key=`${location.x},${location.y}`;
  return firstVisit()?.serviceAvailable(game,{id:offer.hub,key,hero})===true;
 }

 function available(game,hero,{canResearchAt=hubServiceAvailable}={}){
  const token=preparation.token(game);
  if(preparation.validatePreparation(game,hero,activity,token)||resources.balances(game).lore<cost)return [];
  return [...offers.values()]
   .filter(recipe=>!knowsRecipe(game,recipe.id)&&canResearchAt(game,hero,offerDetails(recipe))===true)
   .map(offerDetails);
 }

 function research(game,hero,{token,blueprintId}={}, {canResearchAt=hubServiceAvailable}={}){
  if(typeof token!=='string')return {error:'Choose this activity from the current Downtime.'};
  const error=preparation.validatePreparation(game,hero,activity,token);
  if(error)return {error};
  const recipe=offers.get(blueprintId);
  if(!recipe)return {error:'Choose an authored Masterworks blueprint.'};
  if(knowsRecipe(game,recipe.id))return {error:'The party already knows this blueprint.'};
  const offer=offerDetails(recipe);
  if(canResearchAt(game,hero,offer)!==true)return {error:'This blueprint is unavailable at the current hub.'};
  const lore=resources.balances(game).lore;
  if(lore<cost)return {error:'Research requires 1 Lore.'};

  const result={blueprintId,recipeId:recipe.id,loreSpent:cost};
  const receipt=preparation.recordPreparation(game,hero,activity,token,result);
  if(receipt?.error)return receipt;
  game.campaign.knownBlueprints=[...blueprintIds(game),blueprintId];
  game.partyLore1058=lore-cost;
  return result;
 }

 return {available,knowsRecipe,research};
});
