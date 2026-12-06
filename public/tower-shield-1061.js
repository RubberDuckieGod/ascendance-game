// Tower Shield's printed defensive sources and first Move Action surcharge.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627);
 if(node)module.exports=api;else root.ascTowerShield1061=api;
})(globalThis,function(status){
 'use strict';
 const field='towerShieldMoves1061',shield='EQ079';
 const equipped=(g,hero)=>g?.equipped?.[hero]?.Shield===shield;
 const alive=(g,hero)=>g?.partyHeroes?.includes(hero)&&Number(status()?.body(g,hero)?.hp)>0;
 const acting=(g,hero)=>g?.phase==='Hero Phase'&&alive(g,hero)&&!(g.passedHeroes32521?.[hero])&&
  (g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero)===hero;
 const activation=(g,hero)=>status().body(g,hero)?.statusActivation33627?.start||status().activationToken(g,hero);
 const turnKey=(hero,turnHero)=>turnHero===hero?hero:`${hero}@${turnHero}`;
 const used=(g,hero,turnHero)=>status().moveActionsUsed?.(g,hero,turnHero)>0||
  g?.[field]?.[turnKey(hero,turnHero)]===activation(g,turnHero);
 const cost=(g,hero,turnHero=hero)=>equipped(g,hero)&&alive(g,hero)&&acting(g,turnHero)&&!used(g,hero,turnHero)?1:0;
 function record(g,hero,turnHero=hero){
  if(!alive(g,hero)||!acting(g,turnHero)||used(g,hero,turnHero))return false;
  (g[field]??={})[turnKey(hero,turnHero)]=activation(g,turnHero);
  return true;
 }
 function preserve(before,after,freshAttempt=false){
  const roster=after?.partyHeroes||[];
  const retained=freshAttempt?[]:Object.entries(before?.[field]||{}).filter(([key,token])=>{
   const [hero,turnHero=hero]=key.split('@');
   return roster.includes(hero)&&roster.includes(turnHero)&&token===activation(after,turnHero);
  });
  if(retained.length)after[field]=Object.fromEntries(retained);else delete after[field];
 }
 function livingAt(g,hero){
  if(!alive(g,hero))return null;
  const S=status(),body=S.body(g,hero),p=S.position(g,hero),fate=g.campaign?.heroFates?.[hero]?.status;
  if(body.lost||body.removed||S.has(body,'Downed')||['Dead','Lost','Removed'].includes(fate)||!p||p.x==null||p.y==null)return null;
  const key=`${Number(p.x)},${Number(p.y)}`,tile=g.tiles?.[key];
  return tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown?key:null;
 }
 function cover(g,target,ranged){
  if(ranged!==true)return null;
  const key=livingAt(g,target);
  if(!key)return null;
  return g.partyHeroes.find(hero=>hero!==target&&equipped(g,hero)&&livingAt(g,hero)===key)??null;
 }
 function incomingArmor(g,target,{baseArmor,ignoreArmor=0,ranged=false,defenseSuppressed=false}={}){
  const coverSource=defenseSuppressed?null:cover(g,target,ranged);
  const armor=Math.max(0,(Number(baseArmor)||0)+Number(!!coverSource)-(Number(ignoreArmor)||0));
  return {armor,coverSource};
 }
 const protectsPush=(g,hero,label)=>equipped(g,hero)&&/\bpush(?:ed)?\b|knock\s*back|knocked\s+back|(?:^|\.)BoarCharge$/i.test(String(label||''));
 const difficult=tile=>!!tile&&(tile.id==='L038'||tile.traits?.includes('Difficult Terrain'));
 return {field,equipped,cost,record,preserve,cover,incomingArmor,protectsPush,difficult};
});
