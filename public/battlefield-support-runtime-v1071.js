/* v10.71: room-owned card transactions and consistent armor/status UI. */
(()=>{
'use strict';
const R=globalThis.ascBattlefieldSupport1071;
if(!R)return;
let installed=false,pending=false;
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
function fail(message){log(message);return {error:message}}
function readyToPlay(h){
 return g&&h===controlledHero()&&mpCanControl(h)&&!heroDefeated(h)&&g.phase==='Hero Phase'&&!g.campaign?.downtime&&!pLoc&&!pEnc&&!pSearch;
}
function ownsTurn(h){
 if(!remote())return !g.passedHeroes32521?.[h];
 const turn=ascRoomTurn33618.state();
 return mpConnected()&&mpJoinReady&&turn?.turnHero===h&&!turn.resolving&&!turn.passed?.[h];
}
function choices(card,h){
 const game=g,room=remote()?mpRoom:null,round=g.round,actions=heroActionCount(h),
  turn=window.ascStatusRules33627.activationToken(g,h),controller=new AbortController();
 const current=()=>g===game&&(remote()?mpRoom:null)===room&&g.round===round&&readyToPlay(h)&&ownsTurn(h)&&
  heroActionCount(h)===actions&&window.ascStatusRules33627.activationToken(g,h)===turn&&
  (h==='Aldric'?g.heroHand:runtimeHeroState(h)?.hand)?.some(held=>held.uid===card.uid&&held.id===card.id);
 async function choose(rows,title,format){
  if(!current()||!rows.length)return null;
  if(rows.length===1)return rows[0];
  const options=rows.map((row,id)=>({id,...format(row)}));
  const monitor=setInterval(()=>{if(!current())controller.abort()},100);
  try{
   const picked=await window.ascGameChoice.choose({title,options,cancelLabel:'Cancel',signal:controller.signal});
   return current()&&picked!==null?rows[picked]??null:null;
  }finally{clearInterval(monitor)}
 }
 return {current,choose};
}
const pieceLabel=piece=>({label:g.tiles[piece.locationKey]?.name||piece.locationKey,
 description:Number.isFinite(piece.hp)?`${piece.hp} / ${piece.maxHp} Health`:null});
const enemyLabel=(enemy,locationKey)=>({label:enemy.name,
 description:`${g.tiles[locationKey]?.name||locationKey} · ${enemy.hp} Health`});
async function chooseTargets(card,args,choose){
 const rules=globalThis.ascMechanicsRules33621;
 if(card.id==='H016-014'){
  const options=R.recallOptions(g);
  if(!options.length)return fail('There is no Spirit Totem within two connections to recall.');
  const pick=await choose(options,'Totem Recall: choose a Spirit Totem',pieceLabel);
  if(!pick)return {cancelled:true};
  args.pieceId=pick.id;
 }
 if(card.id==='H014-014'){
  const options=rules.graveRecallOptions(g);
  if(!options.length)return fail('No Bone Servant within 2 legal connections can be recalled.');
  const piece=await choose(options,`${card.name}: choose a Bone Servant`,pieceLabel);
  if(!piece)return {cancelled:true};
  args.pieceId=piece.id;
 }
 if(card.id==='H014-015'||card.id==='H014-011'){
  const options=rules.harvestEssenceOptions(g);
  if(!options.length)return fail(`${card.name} needs a living Bone Servant.`);
  const piece=await choose(options,`${card.name}: choose a Bone Servant`,pieceLabel);
  if(!piece)return {cancelled:true};
  args.pieceId=piece.id;
 }
 if(card.id==='H014-017'){
  const options=rules.graspingDeadTargets(g);
  if(!options.length)return fail('No visible Enemy is within 2 legal connections.');
  const pick=await choose(options,'Grasping Dead: choose an Enemy',({enemy,locationKey})=>enemyLabel(enemy,locationKey));
  if(!pick)return {cancelled:true};
  if(remote())args.enemyId=pick.enemy.roomEnemyId3301;else args.localEnemy=pick.enemy;
 }
 if(card.id==='H014-005'){
  const {servants,enemies}=rules.servantAssaultOptions(g);
  if(!servants.length)return fail('No living Bone Servant is in Mordren’s Location.');
  if(!enemies.length)return fail('No visible Enemy is in the Bone Servant’s Location.');
  const piece=await choose(servants,'Servant Assault: choose a Bone Servant',pieceLabel);
  if(!piece)return {cancelled:true};
  const current=rules.servantAssaultOptions(g);
  if(!current.servants.some(candidate=>candidate.id===piece.id))return {cancelled:true};
  const enemy=await choose(current.enemies,'Servant Assault: choose an Enemy',row=>enemyLabel(row,piece.locationKey));
  if(!enemy)return {cancelled:true};
  args.pieceId=piece.id;
  if(remote())args.enemyId=enemy.roomEnemyId3301;else args.localEnemy=enemy;
 }
}
async function play(card,h){
 if(pending||!readyToPlay(h))return fail('Play this card during your own living Hero’s turn without a pending prompt.');
 if(!ownsTurn(h))return fail(remote()?'Start your own Hero’s room turn first.':'This Hero has already passed.');
 const args={cardUid:card.uid},choice=choices(card,h);
 pending=true;
 try{
  const unusable=await chooseTargets(card,args,choice.choose);
  if(unusable)return unusable;
  if(!choice.current())return {cancelled:true};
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
