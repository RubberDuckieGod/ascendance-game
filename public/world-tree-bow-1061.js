(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascWorldTreeBow1061=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const field='livingArrow1061',weaponId='EQ052';
 const modes=Object.freeze({
  vine:'Vine — Root the target',
  bloom:'Bloom — An ally at the target’s Location recovers 2 Health',
  thorn:'Thorn — +2 Damage'
 });
 const status=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const instanceRules=()=>typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
 const ranged=()=>typeof module==='object'&&module.exports?require('./owlbear-fletching-1061.js'):globalThis.ascOwlbearFletching1061;
 function wisdom(g,h){return g&&status()?.wearWeapon(g,h,weaponId)?1:0}
 function physicalId(g,h){
  const entry=instanceRules()?.equippedAt(g,h,'Weapon');
  return entry?.id===weaponId?entry.instanceId??null:null;
 }
 function activation(g,h){return status()?.body(g,h)?.statusActivation33627}
 function begin(g,h,token){
  const a=activation(g,h),b=status()?.body(g,h);
  if(!a||a.start!==String(token)||a.end===a.start)return;
  if(a[field]?.token===a.start)return;
  delete a[field];
  if(g.equipped?.[h]?.Weapon===weaponId&&Number(b.hp)>0&&!status().has(b,'Stunned'))a[field]={token:a.start,round:g.round,instanceId:physicalId(g,h),mode:null};
 }
 function current(g,h,{active=true}={}){
  if(!g)return null;
  const a=activation(g,h),offer=a?.[field],b=status()?.body(g,h);
  const owner=g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;
  if(g?.equipped?.[h]?.Weapon!==weaponId||!offer||offer.token!==a.start||a.start===a.end||offer.round!==g.round||offer.instanceId!==physicalId(g,h)||
     !(Number(b?.hp)>0)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||g.passedHeroes32521?.[h]||
     (active&&owner!==h))return null;
  return offer;
 }
 function pending(g,h){return current(g,h)?.mode===null}
 function choose(g,h,{mode,token}={}){
  const offer=current(g,h);
  if(!offer||offer.mode!==null||offer.token!==token||!Object.prototype.hasOwnProperty.call(modes,mode))
   return {error:'Choose one Living Arrow mode at the start of the Bow wielder’s current turn.'};
  offer.mode=mode;
  return {mode,token};
 }
 function attack(g,h,options){
  const offer=current(g,h);
  const plan=offer?.mode&&ranged()?.rangedAttack(g,h,{allowLocalBow:true,...options});
  return plan?.weaponId===weaponId?{...plan,mode:offer.mode,token:offer.token}:null;
 }
 function damage(amount,plan){
  return plan?.mode==='thorn'?Math.max(0,Number(amount)||0)+2:amount;
 }
 function settle(g,h,plan,{tileKey,enemy,eventId,log,random}={}){
  if(plan?.mode==='vine'&&Number(enemy?.hp)>0){
   const world=typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
   if(world.applyRooted1061(g,enemy,weaponId,{log,random}).applied)log?.(`Living Arrow — Vine: ${enemy.name} gains Rooted.`);
  }
  if(plan?.mode==='bloom'){
   const healing=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
   return healing.livingArrowBloom(g,h,tileKey,eventId,{log,random});
  }
  return null;
 }
 function preserve(currentGame,incoming){
  for(const h of incoming.partyHeroes||[]){
   const from=activation(currentGame,h),to=activation(incoming,h);
   if(!to)continue;
   delete to[field];
   if(from?.start===to.start&&from?.end!==from?.start&&to.start!==to.end&&from?.[field]?.round===incoming.round)to[field]={...from[field]};
  }
 }
 return {field,weaponId,modes,wisdom,begin,current,pending,choose,attack,damage,settle,preserve};
});
