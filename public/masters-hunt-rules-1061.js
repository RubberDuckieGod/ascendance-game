(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./enemy-world-v1074.js'),require('./enemy-hero-attack-v1074.js'));
 else root.ascMastersHunt1061=factory(root.ascEnemyWorld1074,root.ascEnemyHeroAttack1074);
})(typeof globalThis!=='undefined'?globalThis:this,function(W,Hero){
'use strict';
const id='H005-019',hero='Rowan',S=W.S;
const followUps={
 'H005-001':{range:3},'H005-002':{range:3},'H005-003':{range:3},'H005-004':{range:0,area:true},
 'H005-005':{range:3},'H005-006':{range:3,ricochet:true},'H005-008':{range:3,area:true},
};
const fail=error=>({error});
const uid=(g,enemy)=>enemy.roomEnemyId3301||W.uid(g,enemy);
function current(g){
 const rowan=S.body(g,hero);
 return g?.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
  W.party(g).includes(hero)&&Number(rowan?.hp)>0&&!S.actionError(rowan)?rowan:null;
}
function followCard(card){
 return card?.uid&&card.speed==='Action'&&card.category==='Attack'&&Object.hasOwn(followUps,card.id);
}
function rangeAt(g,target,range){
 const from=W.key(S.position(g,hero));
 return target.t.revealed!==false&&!target.t.unrevealed&&!target.t.faceDown&&
  !S.isConcealed(target.en)&&W.B.distance(W.context(g,target.en),from,target.key)<=range;
}
function targets(g,card){
 if(!current(g))return [];
 const ballista=Hero.arcaneBallistaCopy(g,hero);
 const source=card||S.body(g,hero).hand?.find(row=>row.id===id);
 return W.all(g).filter(target=>S.has(target.en,'Marked')&&rangeAt(g,target,3)&&
  (!ballista||Hero.arcaneBallistaPlan(g,hero,{card:source,tileKey:target.key})));
}
function areaSites1061(g,cardId){
 if(cardId==='H005-008'||cardId==='H005-020')return W.rowanRangedAreaSites1061(g,hero);
 const k=W.key(S.position(g,hero)),t=g.tiles?.[k];
 return cardId==='H005-004'&&t&&t.revealed!==false&&!t.unrevealed&&!t.faceDown?[{k,t}]:[];
}
function areaTargetField1061(cardId){
 return {'H005-004':'longbowVolleyTarget1061','H005-008':'rainOfArrowsTarget1061','H005-020':'arrowStormTarget1061'}[cardId];
}
function followTargets(g,card,ignoredEnemy){
 if(!current(g)||!followCard(card)||Hero.arcaneBallistaExhausted(g,hero))return [];
 const ballista=Hero.arcaneBallistaCopy(g,hero);
 const quickShot=card.id==='H005-002'?new Set(W.quickShotTargets1061(g,hero).map(({en})=>en)):null;
 const rule=followUps[card.id],areas=rule.area?new Set(areaSites1061(g,card.id).map(({k})=>k)):null;
 return W.all(g).filter(target=>target.en!==ignoredEnemy&&
  (quickShot?quickShot.has(target.en):areas?areas.has(target.key):rangeAt(g,target,rule.range))&&
  (!ballista||Hero.arcaneBallistaPlan(g,hero,{card,tileKey:target.key})));
}
function eligibleFollowUps(g,ignoredEnemy){
 return S.body(g,hero)?.hand?.filter(card=>followTargets(g,card,ignoredEnemy).length)||[];
}
function ricochetTargets(g,first){
 return W.all(g).filter(target=>target.en!==first.en&&rangeAt(g,target,Infinity)&&
  W.B.distance(W.context(g,target.en),first.key,target.key)<=1);
}
function cost(unit){
 return Math.max(1,2-Math.max(0,Number(unit?.nextCardDiscount)||Number(!!unit?.leylineDiscount32517)));
}
function damage(g,enemy,{consume=false}={}){
 const target=W.find(g,enemy);
 if(!target)return null;
 const attack=(consume?Hero.resolve:Hero.preview)(g,hero,{key:target.key});
 const marked=S.markedAttackBonus1061(g,hero,enemy);
 const beastLore=Number(Number(enemy.beastLoreUntilRound??-1)>=Number(g.round||0));
 return Math.max(0,attack.attackValue+3+marked+beastLore-W.enemyAttackPenalty(g,enemy,{attackerId:hero,isAttack:true}));
}
function begin(g,actor,claim,events){
 const rowan=current(g);
 if(actor!==hero||g.roomAuthority3300?.turnHero!==hero||!rowan)return fail('Master’s Hunt needs Rowan’s current Hero turn.');
 if(Hero.arcaneBallistaExhausted(g,hero))return fail(Hero.arcaneBallistaError);
 const original=rowan.hand?.find(card=>card.uid===claim?.originalUid&&card.id===id&&card.speed==='Action');
 const follow=claim?.followUid==null?null:rowan.hand?.find(card=>card.uid===claim.followUid&&followCard(card));
 const paid=cost(rowan);
 if(!original||claim?.followUid!=null&&!follow||Number(rowan.actions)-Number(rowan.attackOnlyActions||0)<paid)
  return fail('Master’s Hunt requires the held Signature, its Actions, and an eligible follow-up card.');
 const tagged=events.map((event,index)=>({event,index})).filter(({event})=>event.attack?.mastersHunt1061!==undefined);
 const [primary,...more]=tagged;
 const primaryAttack=primary?.event?.attack;
 const dealsDamage=event=>!event.kind||event.kind==='damage';
 const target=targets(g,original).find(({en})=>uid(g,en)===claim.selectedEnemyId);
 if(!target||!primaryAttack||!dealsDamage(primary.event)||primaryAttack.mastersHunt1061!==original.uid||primaryAttack.equipmentCard1061!==id||
    primaryAttack.attackerId!==hero||primaryAttack.isAttack!==true||primaryAttack.grant||primaryAttack.equipmentRider1061||
    !follow&&more.length||follow&&(!more.length||more.some(({event})=>!dealsDamage(event)||event.attack?.mastersHunt1061!==follow.uid||
      event.attack.attackerId!==hero||event.attack.grant||event.attack.isAttack!==true||event.attack.equipmentRider1061)))
  return fail('Master’s Hunt needs its actual Marked target and selected Attack receipts.');
 const redirected=W.A.redirectTarget(W.context(g,target.en),primaryAttack).redirectUid;
 const actual=redirected?W.find(g,redirected)?.en:target.en;
 if(!actual||uid(g,actual)!==primary.event.enemyId)return fail('Master’s Hunt did not strike the selected Enemy or its defender.');
 // Primary attacks in this packet come only from these two physical cards.
 const allowed=new Set(tagged.map(({index})=>index));
 if(events.some((event,index)=>event.attack?.isAttack===true&&!event.attack?.equipmentRider1061&&!allowed.has(index)))
  return fail('Finish Master’s Hunt before playing a different Attack.');
 return {original,follow,paid,primary:primary.index,selectedEnemyId:claim.selectedEnemyId,
  followIndices:more.map(({index})=>index),targets:[],defeated:false,draw:false};
}
function hit(g,plan,index,q,attack,incoming){
 if(index===plan.primary){
  if(incoming!==damage(g,q.enemy,{consume:true}))return fail('Master’s Hunt damage must ignore Armor and add its printed Attack bonus.');
  return {};
 }
 if(!plan.followIndices.includes(index))return {};
 if(Hero.arcaneBallistaExhausted(g,hero))return fail(Hero.arcaneBallistaError);
 if(!plan.defeated)return fail('Master’s Hunt cannot waive an Attack before its selected Enemy is Defeated.');
 if(plan.follow.id==='H005-004'&&incoming<1)return fail('Longbow Volley needs at least 1 damage after Armor and before prevention.');
 const rule=followUps[plan.follow.id],target=W.find(g,q.enemy),first=plan.targets[0];
 const ricochet=rule.ricochet&&first;
 const areaTarget=rule.area&&W.find(g,attack[areaTargetField1061(plan.follow.id)]);
 const legal=target&&(plan.follow.id==='H005-002'?W.quickShotTargets1061(g,hero).some(({en})=>en===target.en):
  rule.area?areaTarget?.key===target.key&&attack.equipmentCardUid1061===plan.follow.uid&&
   areaSites1061(g,plan.follow.id).some(({k})=>k===target.key)&&
   areaRecipient1061(g,areaTarget.en,attack)===target.en:
  rangeAt(g,target,ricochet?Infinity:rule.range));
 const selected=rule.area?areaTarget?.en.roomEnemyId3301:q.enemy.roomEnemyId3301;
 if(!legal||(!ricochet&&attack.equipmentCard1061!==plan.follow.id)||
    (ricochet&&(plan.targets.length!==1||attack.equipmentCard1061!=='BASIC'||Number(first.damage)<=0||first.enemyId===q.enemy.roomEnemyId3301||
      W.B.distance(W.context(g,q.enemy),first.key,q.tileKey)>1))||
    !rule.area&&!rule.ricochet&&first||rule.area&&first&&first.key!==q.tileKey||
    plan.targets.some(previous=>previous.enemyId===selected))
  return fail('The waived Attack must use the printed targets of the selected held card.');
 if(!first&&rule.area){
  const roster=W.all(g).filter(entry=>entry.key===target.key);
  if(roster.length!==plan.followIndices.length)return fail('The waived Attack must resolve exactly the Enemies in its selected Location.');
 }
 if(!first&&plan.follow.id==='H005-001')plan.draw=S.has(q.enemy,'Marked');
 return {};
}
function areaRecipient1061(g,enemy,attack){
 const guard=W.A.redirectTarget(W.context(g,enemy),attack).redirectUid;
 return guard?W.find(g,guard)?.en:enemy;
}
function witness(plan,index,q,result,attack){
 if(index===plan.primary)plan.defeated=result.defeated&&q.enemy.roomEnemyId3301===plan.selectedEnemyId;
 else if(plan.followIndices.includes(index))plan.targets.push({
  enemyId:followUps[plan.follow.id].area?attack[areaTargetField1061(plan.follow.id)]:q.enemy.roomEnemyId3301,key:q.tileKey,damage:result.damage});
}
function discard(unit,card){
 const index=unit.hand.indexOf(card);
 if(index<0)return false;
 unit.discard.push(unit.hand.splice(index,1)[0]);return true;
}
function settle(g,plan,draw){
 const rowan=S.body(g,hero);
 if(plan.follow&&(!plan.defeated||!plan.targets.length||!rowan.hand.includes(plan.follow))||!discard(rowan,plan.original))return null;
 if(plan.draw)draw(g,hero,1);
 if(plan.follow)discard(rowan,plan.follow);
 rowan.actions-=plan.paid;
 if(rowan.nextCardDiscount||rowan.leylineDiscount32517){rowan.nextCardDiscount=0;rowan.leylineDiscount32517=false}
 return {originalUid:plan.original.uid,followUid:plan.follow?.uid??null,defeated:plan.defeated,paid:plan.paid};
}
return {hero,id,cost,areaRecipient1061,areaSites1061,areaTargetField1061,current,targets,followTargets,eligibleFollowUps,ricochetTargets,damage,begin,hit,witness,settle};
});
