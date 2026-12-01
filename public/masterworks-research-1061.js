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
 const hubs=new Map([['L088','Ironhaven'],['L125','Eldergrove']]);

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

 function researchLocation(game,hero){
  const location=statuses()?.position(game,hero);
  if(!location)return null;
  const key=`${location.x},${location.y}`;
  const site=game.tiles?.[key];
  return site?.revealed!==false&&!site?.unrevealed&&hubs.has(site?.id)?{key,id:site.id}:null;
 }

 function hubServiceAvailable(game,hero,offer){
  const location=researchLocation(game,hero);
  return location?.id===offer.hub&&firstVisit()?.serviceAvailable(game,{...location,hero})===true;
 }

 function availability(game,hero,{canResearchAt=hubServiceAvailable}={}){
  const blocked=preparation.validatePreparation(game,hero,activity);
  if(blocked)return {error:blocked,offers:[]};
  const offered=[...offers.values()].map(offerDetails).filter(offer=>canResearchAt(game,hero,offer)===true);
  if(!offered.length){
   const site=researchLocation(game,hero);
   return {offers:[],error:site?`Blueprint Research is unavailable while ${hubs.get(site.id)}'s service is closed.`
    :'Visit an open Blueprint Research service at Ironhaven or Eldergrove.'};
  }
  const remaining=offered.filter(offer=>!knowsRecipe(game,offer.recipeId));
  if(!remaining.length)return {offers:[],error:'The party already knows every blueprint offered here.'};
  if(resources.balances(game).lore<cost)return {offers:[],error:'Blueprint Research requires 1 Lore.'};
  return {offers:remaining,error:null};
 }

 function available(game,hero,options){
  return availability(game,hero,options).offers;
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

 return {availability,available,knowsRecipe,research};
});
