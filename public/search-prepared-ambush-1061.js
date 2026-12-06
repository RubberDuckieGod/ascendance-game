/* SD075 Prepared Ambush — the Retreat restriction is tied to the Quest attempt. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascSearchPreparedAmbush1061=api;
})(globalThis,function(){
'use strict';

const field='preparedAmbush1061';
const error='Prepared Ambush: defeat an Enemy before voluntarily retreating.';
const eligible=['Forest','Road','Ruins'];
function scope(g){
 const campaign=g?.campaign;
 if(!campaign?.currentQuest)return null;
 return JSON.stringify([
  campaign.instanceId32537||'',campaign.activeEvent||'',
  campaign.currentQuest,campaign.day||0,campaign.questAttempt||0,
 ]);
}
function blocked(g){
 const attempt=scope(g);
 return !!attempt&&g[field]?.attempt===attempt&&!g.campaign.downtime;
}
function begin(g){
 const attempt=scope(g);
 if(!attempt||g.campaign.downtime)return false;
 g[field]={attempt};
 return true;
}
function recordDefeats(g,hits=[]){
 if(!blocked(g)||!hits.some(hit=>hit?.enemyId&&Number(hit.hpBefore)>0&&hit.hpAfter===0))return false;
 delete g[field];
 return true;
}
function preserve(previous,next,freshAttempt=false){
 if(!freshAttempt&&blocked(previous)&&scope(previous)===scope(next)&&!next.campaign?.downtime){
  next[field]={...previous[field]};
 }else delete next[field];
 delete next.noRetreatUntilEnemyDefeated;
}

return {field,error,eligible,begin,blocked,recordDefeats,preserve};
});
