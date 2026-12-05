// LT076, Ascendance v11.24 Loot Deck row 77 and System 003.
(function(root,factory){
 const rules=factory();
 if(typeof module==='object'&&module.exports)module.exports=rules;
 else root.ascScoutTrackingMapRules1061=rules;
})(globalThis,()=>{
 'use strict';
 const itemId='LT076';

 function held(game,hero,itemKey){
  const inventory=game?.inventory?.[hero];
  if(!Array.isArray(inventory)||typeof itemKey!=='string'||!itemKey)return null;
  return inventory.find(row=>row?.id===itemId&&row.kind==='loot'&&row.key===itemKey&&
   row.quest!==true&&row.bound!==true&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0)??null;
 }

 function visibleSummary(game,tile){
  const id=typeof tile==='string'?tile:tile?.id;
  if(typeof id!=='string'||!/^L\d{3}$/.test(id))return null;
  // Authored objectives can sit in the ordinary stack; held and scripted cards cannot.
  if(tile?.fixed===true||tile?.sealed===true||tile?.scripted===true||tile?.c56GateNeed||
     game.campaign?.c56Quest?.flags?.gated?.[id]||game.campaign?.c34Quest?.flags?.gated?.[id])return null;
  return {id,name:typeof tile?.name==='string'&&tile.name?tile.name:id};
 }

 function topTwo(game){
  if(!Array.isArray(game?.pool)||game.pool.length<2)return null;
  const first=visibleSummary(game,game.pool[0]),second=visibleSummary(game,game.pool[1]);
  return first&&second?[first,second]:null;
 }

 function order(game,expected,reverse){
  if(typeof reverse!=='boolean'||!Array.isArray(expected)||expected.length!==2)return false;
  const current=topTwo(game);
  if(!current||!current.every((tile,i)=>tile.id===(typeof expected[i]==='string'?expected[i]:expected[i]?.id)))return false;
  if(reverse)[game.pool[0],game.pool[1]]=[game.pool[1],game.pool[0]];
  return true;
 }

 function discard(game,hero,itemKey){
  const row=held(game,hero,itemKey);
  if(!row||game.lootDiscard!=null&&!Array.isArray(game.lootDiscard))return false;
  const next=Number(row.qty)-1;
  if(next)row.qty=next;
  else{
   const inventory=game.inventory[hero];
   inventory.splice(inventory.indexOf(row),1);
  }
  (game.lootDiscard??=[]).push(itemId);
  return true;
 }

 return Object.freeze({held,topTwo,order,discard});
});
