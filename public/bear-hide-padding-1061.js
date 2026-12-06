// CR181 draft. The use receipt follows the exact Armor copy.
(function(root,factory){
 const dep=(path,key)=>typeof module==='object'&&module.exports?require(path):root[key];
 const rules=factory(()=>dep('./enemy-world-v1074.js','ascEnemyWorld1074'),
  ()=>dep('./status-rules-33627.js','ascStatusRules33627'),
  ()=>dep('./equipment-instances-1061.js','ascEquipmentInstances1061'));
 if(typeof module==='object'&&module.exports)module.exports=rules;else root.ascBearHidePadding1061=rules;
})(globalThis,(world,status,instances)=>{
'use strict';
const field='bearHidePadding1061',usedField='bearHidePaddingUsed1061',recipeId='CR181';
const copy=(g,h)=>instances()?.hasCraftedAttachment(g,h,'Armor',recipeId)?instances().equippedAt(g,h,'Armor'):null;
const uses=g=>g?.[field]?.scope===world().scope(g)?g[field].rounds||{}:{};
function save(g,rounds){
 if(Object.keys(rounds).length)g[field]={scope:world().scope(g),rounds};
 else delete g[field];
}
function reduce(g,hero,enemy,amount,{melee,armorSuppressed=false,unavoidable=false,record,log}={}){
 if(!melee||armorSuppressed||unavoidable||!Number.isSafeInteger(amount)||amount<1||!(Number(enemy?.hp)>0))return null;
 const W=world(),armor=copy(g,hero),round=Number(g.round),previous=uses(g);
 if(!armor||previous[armor.instanceId]===round||!Number.isSafeInteger(round)||!(status().body(g,hero)?.hp>0))return null;
 const source=W.find(g,enemy,false),from=source?.key,to=W.key(status().position(g,hero));
 if(!from||!to)return null;
 const distance=W.B.distance(W.context(g,enemy),from,to);
 if(!Number.isSafeInteger(distance)||W.B.attackKind(enemy,distance)==='ranged')return null;
 const proof={instanceId:armor.instanceId,hero,enemyId:source.uid,from,to,distance,round,amount,prevented:1,
  activation:enemy.enemyState1074?.activationToken||null};
 save(g,{...previous,[armor.instanceId]:round});
 record?.(proof);
 log?.(`Bear-Hide Armor Padding: ${hero} prevents 1 melee Attack damage.`);
 return proof;
}
function phaseError(before,next,{immediateEnemy}={}){
 const W=world(),prior=uses(before),seen=new Set(),round=Number(before.round),rounds={...prior};
 const received=next[usedField]||{};
 for(const [instanceId,proof] of Object.entries(received)){
  const hero=proof?.hero,armor=copy(before,hero),source=W.find(before,proof?.enemyId,false);
  const resolved=W.find(next,proof?.enemyId),run=(resolved||source)?.en.enemyState1074;
  const serial=Number(source?.en.enemyState1074?.activationSerial||0)+1,attackCount=run?.attackCount;
  if(!armor||armor.instanceId!==instanceId||proof.instanceId!==instanceId||seen.has(hero)||prior[instanceId]===round||
     proof.round!==round||!source||immediateEnemy&&source.en!==W.find(before,immediateEnemy,false)?.en||
     !Number.isSafeInteger(proof.amount)||proof.amount<1||proof.amount>100||proof.prevented!==1||
     !before.tiles?.[proof.from]||!before.tiles?.[proof.to]||
     proof.from!==source.key&&proof.from!==resolved?.key||
     proof.to!==W.key(status().position(before,hero))&&proof.to!==W.key(status().position(next,hero))||
     proof.distance!==W.B.distance(W.context(before,source.en),proof.from,proof.to)||
     W.B.attackKind(source.en,proof.distance)==='ranged'||
     proof.activation!==`${W.phaseToken(before)}:${source.uid}:${serial}`||
     resolved&&(run?.activationToken!==proof.activation||!Number.isSafeInteger(attackCount)||attackCount<1)){
   return 'Bear-Hide Padding needs its equipped Armor copy and the current melee Enemy Attack.';
  }
  seen.add(hero);
  rounds[instanceId]=round;
 }
 delete next[usedField];
 save(next,W.scope(before)===W.scope(next)?rounds:{});
 return null;
}
function preserve(before,next,{freshAttempt=false,phaseResult=false}={}){
 delete next[usedField];
 if(phaseResult)return;
 if(!freshAttempt&&world().scope(before)===world().scope(next))save(next,uses(before));
 else delete next[field];
}
return {field,usedField,reduce,phaseError,preserve};
});
