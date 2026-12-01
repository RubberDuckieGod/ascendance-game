// The production Downtime rules are reserved for campaigns that opt in at creation.
(function(root,factory){
 const capability=factory();
 if(typeof module==='object'&&module.exports)module.exports=capability;
 else root.ascMasterworksDowntimeCapability1061=capability;
})(globalThis,()=>{
 'use strict';
 const field='masterworksDowntime1061';
 const authority='masterworksDowntimeAuthority1061';

 function enabled(game){
  const campaign=game?.campaign,id=campaign?.instanceId32537;
  return campaign?.[field]===true&&typeof id==='string'&&id.length>0&&campaign[authority]===id;
 }

 function activateFresh(game){
  const campaign=game?.campaign,id=campaign?.instanceId32537;
  if(typeof id!=='string'||!id.trim()||id.length>200||game.round!==1||game.phase!=='Hero Phase'||
     campaign.day!==1||campaign.downtime!==false||!Array.isArray(campaign.history)||campaign.history.length||
     campaign.lastQuestOutcome||campaign.campaignEnded||game.adventureStarted32723===true||
     /^Q\d{3}$/.test(campaign.currentQuest)!==true||
     Object.values(campaign.questStatus||{}).some(status=>status==='Completed'||status==='Failed')||
     Number(game.questTransitionAuthority33626?.epoch||0)!==0)return false;
  campaign[field]=true;
  campaign[authority]=id;
  return true;
 }

 function preserve(before,after){
  const campaign=after?.campaign;
  if(!campaign)return;
  if(enabled(before)){
   campaign.instanceId32537=before.campaign.instanceId32537;
   campaign[field]=true;
   campaign[authority]=before.campaign[authority];
  }else{
   delete campaign[field];
   delete campaign[authority];
  }
 }

 return {field,enabled,activateFresh,preserve};
});
