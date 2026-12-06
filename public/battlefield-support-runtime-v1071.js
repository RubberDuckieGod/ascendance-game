/* v10.71: room-owned card transactions and consistent armor/status UI. */
(()=>{
'use strict';
const R=globalThis.ascBattlefieldSupport1071;
if(!R)return;
let installed=false,pending=false;
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
function fail(message){log(message);return {error:message}}
function chooseTotem(options){if(!options.length)return null;if(options.length===1)return options[0];const raw=prompt('Totem Recall: choose an existing Totem within two connections\n'+options.map((p,i)=>String(i+1)+'. '+(g.tiles[p.locationKey]?.name||p.locationKey)).join('\n'));return raw===null?null:options[Number(raw)-1]||null}
function chooseServant(options,card){
 if(options.length<=1)return options[0]||null;
 const listing=options.map((piece,index)=>`${index+1}. ${g.tiles[piece.locationKey].name} (${piece.hp} / ${piece.maxHp} Health)`);
 const selection=prompt(`${card.name} — choose a Bone Servant\n${listing.join('\n')}`);
 return options[Number(selection)-1]||null;
}
async function play(card,h){
 if(pending||!g||h!==controlledHero()||!mpCanControl(h)||heroDefeated(h)||g.phase!=='Hero Phase'||g.campaign?.downtime||pLoc||pEnc||pSearch)return fail('Play this card during your own living Hero’s turn without a pending prompt.');
 if(remote()){const t=ascRoomTurn33618.state();if(!mpConnected()||!mpJoinReady||t?.turnHero!==h||t.resolving||t.passed?.[h])return fail('Start your own Hero’s room turn first.')}
 const args={cardUid:card.uid};
 if(card.id==='H016-014'){const options=R.recallOptions(g);if(!options.length)return fail('There is no Spirit Totem within two connections to recall.');const pick=chooseTotem(options);if(!pick)return {cancelled:true};args.pieceId=pick.id}
 if(card.id==='H014-014'){
  const options=globalThis.ascMechanicsRules33621.graveRecallOptions(g);
  if(!options.length)return fail('No Bone Servant within 2 legal connections can be recalled.');
  const piece=chooseServant(options,card);
  if(!piece)return {cancelled:true};
  args.pieceId=piece.id;
 }
 if(card.id==='H014-015'||card.id==='H014-011'){
  const options=globalThis.ascMechanicsRules33621.harvestEssenceOptions(g);
  if(!options.length)return fail(`${card.name} needs a living Bone Servant.`);
  const piece=chooseServant(options,card);
  if(!piece)return {cancelled:true};
  args.pieceId=piece.id;
 }
 if(card.id==='H014-017'){
  const options=globalThis.ascMechanicsRules33621.graspingDeadTargets(g);
  if(!options.length)return fail('No visible Enemy is within 2 legal connections.');
  const listing=options.map(({enemy,locationKey},index)=>`${index+1}. ${enemy.name} at ${g.tiles[locationKey].name||locationKey}`);
  const pick=options.length===1?options[0]:options[Number(prompt(`Grasping Dead — choose an Enemy\n${listing.join('\n')}`))-1];
  if(!pick)return {cancelled:true};
  if(remote())args.enemyId=pick.enemy.roomEnemyId3301;else args.localEnemy=pick.enemy;
 }
 if(card.id==='H014-005'){
  const {servants,enemies}=globalThis.ascMechanicsRules33621.servantAssaultOptions(g);
  if(!servants.length)return fail('No living Bone Servant is in Mordren’s Location.');
  if(!enemies.length)return fail('No visible Enemy is in the Bone Servant’s Location.');
  const piece=chooseServant(servants,card);if(!piece)return {cancelled:true};
  const listing=enemies.map((enemy,index)=>`${index+1}. ${enemy.name} (${enemy.hp} Health)`);
  const enemy=enemies.length===1?enemies[0]:enemies[Number(prompt(`Servant Assault — choose an Enemy\n${listing.join('\n')}`))-1];
  if(!enemy)return {cancelled:true};
  args.pieceId=piece.id;
  if(remote())args.enemyId=enemy.roomEnemyId3301;else args.localEnemy=enemy;
 }
 pending=true;
 try{
  const op=card.id==='H001-008'?R.holdLineOp:h==='Aldric'?'PLAY_UNYIELDING_STAND_1071':
   card.id==='H014-009'?'PLAY_RAISE_BONE_SERVANT_1071':card.id==='H014-014'?'PLAY_GRAVE_RECALL_1071':
   card.id==='H014-011'?'PLAY_SACRIFICIAL_POWER_1061':
   card.id==='H014-015'?'PLAY_HARVEST_ESSENCE_1071':card.id==='H014-016'?'PLAY_DEATHS_PATIENCE_1061':
   card.id==='H014-005'?'PLAY_SERVANT_ASSAULT_1071':card.id==='H014-017'?'PLAY_GRASPING_DEAD_1061':'PLAY_TOTEM_1071';
  const result=await globalThis.ascMechanics33621.command(op,args,h);
  if(!result?.error&&(h==='Asha'||card.id==='H014-015'))await globalThis.ascHealingSummons33627?.resolvePassives?.(h);
  return result;
 }finally{pending=false;render()}
}
function install(){
 if(installed)return;
 // The delayed Hero-card parity installer owns legacy manual piece paths.
 // Install after it and the shared command dispatcher so card plays always
 // reach the canonical transaction, including in a connected room.
 if(!globalThis.ascHeroCardParity33611||!globalThis.ascMechanics33621){setTimeout(install,15);return}
 const beforeA=window.playHandCard;window.playHandCard=function(card){return ['H001-008','H001-011'].includes(card?.id)?play(card,'Aldric'):beforeA.apply(this,arguments)};
 const beforeE=window.playExtraCard;window.playExtraCard=function(card){
  const hero=controlledHero();
  if(hero==='Asha'&&['H016-009','H016-014','H016-019'].includes(card?.id)||hero==='Mordren'&&['H014-005','H014-009','H014-011','H014-014','H014-015','H014-016','H014-017'].includes(card?.id))
   return play(card,hero);
  return beforeE.apply(this,arguments);
 };
 const statuses=window.heroStatuses;window.heroStatuses=function(h){const list=(statuses.apply(this,arguments)||[]).filter(x=>!String(x).startsWith('Unyielding Stand'));const n=R.standBonus(g,h);if(n)list.push('Unyielding Stand (+'+n+' Armor)');return list};
 installed=true;window.ascBattlefieldSupportRuntime1071={ready:()=>installed,pending:()=>pending,play};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
