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
 function cover(g,target,ranged){
  if(!ranged||!alive(g,target))return null;
  const p=status().position(g,target);
  if(!p)return null;
  return g.partyHeroes.find(hero=>{
   const ally=status().position(g,hero);
   return hero!==target&&alive(g,hero)&&equipped(g,hero)&&ally?.x===p.x&&ally?.y===p.y;
  })??null;
 }
 const protectsPush=(g,hero,label)=>equipped(g,hero)&&/\bpush(?:ed)?\b|knock\s*back|knocked\s+back|^BoarCharge$/i.test(String(label||''));
 const difficult=tile=>!!tile&&(tile.id==='L038'||tile.traits?.includes('Difficult Terrain'));
 return {field,equipped,cost,record,preserve,cover,protectsPush,difficult};
});
