'use strict';

const {signalCaptainSource}=require('../public/search-pack-cache-1061.js');
const enemyWorld=require('../public/enemy-world-v1074.js');

const searchCardId='SD069';
const pendingKey='goblinSignalSearch1061';
const tokenKey='goblinSignalSearchToken1061';
const discoveryKey='goblinSignalMethods1061';
const rosterKey='goblinSignalBattles1061';

const instance=g=>String(g?.campaign?.instanceId32537||'legacy');
const scope=g=>JSON.stringify([instance(g),g?.campaign?.currentQuest||'',g?.campaign?.questAttempt||0,Number(g?.questTransitionAuthority33626?.epoch||0)]);
const living=g=>new Set(Object.values(g.tiles||{}).flatMap(t=>(t.enemies||[]).filter(e=>Number(e.hp)>0).map(e=>e.roomEnemyId3301)));

function eligible(tile){
 const terms=[tile?.terrain,tile?.type,...(tile?.traits||[]),...(tile?.poi||[]),...(tile?.resources||[])];
 return terms.includes('Goblin Structure')||terms.includes('Fortress');
}

function rolledSearchContextModifier(g,tile){
 const world=g.campaign?.activeEvent||'WE001';
 const underground=world==='WE007'&&/Underground|Crypt|Catacomb|Ancient|Buried/i.test([tile?.terrain,tile?.type,...(tile?.traits||[])].join(' '));
 const prior=Number(g.searchNextEncounterMod||0);
 return Number(world==='WE001'||underground)+(Number.isSafeInteger(prior)?prior:0);
}
const rolledModifier=(g,tile)=>1+rolledSearchContextModifier(g,tile);

function stamp(g,search){
 return {scope:scope(g),hero:search.hero,tileKey:search.tileKey,round:Number(g.round||1)};
}

function matches(g,pending,hero){
 const source=pending?.[pendingKey];
 return pending?.kind==='encounter'&&pending.hero===hero&&source?.hero===hero&&
     source.scope===scope(g)&&source.round===Number(g.round||1)&&!!g.tiles?.[source.tileKey];
}

function award(g,receipt,drawLoot){
 g.campaign??={};
 const unlocked=g.campaign[discoveryKey]!==true;
 g.campaign[discoveryKey]=true;
 const options=receipt.captainDefeated===true?{physical:true,signalCaptain:true}:undefined;
 const itemId=drawLoot(g,receipt.hero,g.tiles?.[receipt.tileKey],options).itemId;
 const log=g.adventureLog??=[];
 if(itemId)log.unshift(`Goblin Signal Flags: ${receipt.hero} gains ${itemId}.`);
 if(unlocked)log.unshift('The party discovered Goblin signal methods. Goblin Signal Replica is unlocked.');
 log.length=Math.min(1000,log.length);
 return {hero:receipt.hero,itemId,encounterId:receipt.encounterId,unlocked};
}

function bind(g,pending,spawned,drawLoot,spawnScopeField){
 const live=living(g),enemyIds=[...new Set((spawned||[]).map(e=>e.roomEnemyId).filter(id=>!!id&&live.has(id)))];
 const receipt={...pending[pendingKey],encounterId:pending.card.id,enemyIds};
 if(!enemyIds.length)return [award(g,receipt,drawLoot)];
 const tile=g.tiles?.[receipt.tileKey];
 if(signalCaptainSource(g,tile,pending.card.id,pending.severity??pending.roll)){
  const captain=(tile.enemies||[]).find(enemy=>enemyIds.includes(enemy.roomEnemyId3301)&&
   enemy[spawnScopeField]===`ROOM-ENCOUNTER-${pending.encounterSerial33621}`&&!enemy.summoned1074&&!enemy.noLoot1074&&!enemy.noXp1074&&enemyWorld.enemyId(enemy)==='E006');
  if(captain)receipt.captainId=captain.roomEnemyId3301;
 }
 const battles=g[rosterKey]??={};
 battles[pending.encounterSerial33621]=receipt;
 return [];
}

function captainBattles(g){
 return Object.values(g?.[rosterKey]||{}).filter(receipt=>receipt.scope===scope(g)&&receipt.captainId);
}
function recordDefeats(g,hits=[]){
 for(const receipt of captainBattles(g)){
  if(hits.some(hit=>hit.enemyId===receipt.captainId&&Number(hit.hpBefore)>0&&hit.hpAfter!=null&&Number(hit.hpAfter)===0))
   receipt.captainDefeated=true;
 }
}
function settle(g,drawLoot){
 const battles=g?.[rosterKey];
 if(!battles)return [];
 const live=living(g),currentScope=scope(g),awards=[];
 for(const [serial,receipt] of Object.entries(battles)){
  if(receipt.scope!==currentScope){delete battles[serial];continue;}
  if(receipt.enemyIds.some(id=>live.has(id)))continue;
  awards.push(award(g,receipt,drawLoot));
  delete battles[serial];
 }
 if(!Object.keys(battles).length)delete g[rosterKey];
 return awards;
}

function preserve(before,next,freshAttempt=false){
 if(next.campaign){
  const discovered=before?.campaign?.[discoveryKey]===true;
  // Room New Game uses clearSeed. Compatibility writes belong to the same campaign.
  if((discovered||before?.[rosterKey])&&before.campaign?.instanceId32537)next.campaign.instanceId32537=before.campaign.instanceId32537;
  if(discovered)next.campaign[discoveryKey]=true;
  else delete next.campaign[discoveryKey];
 }
 if(!freshAttempt&&before?.[rosterKey]&&scope(before)===scope(next))next[rosterKey]=structuredClone(before[rosterKey]);
 else delete next[rosterKey];
}

function clearSeed(state){
 preserve(null,state.game,true);
 const pending=state.explorationAuthority3305?.pendingByHero||{};
 for(const [hero,p] of Object.entries(pending)){
  if(p?.[pendingKey]||p?.[tokenKey]||p?.kind==='search'&&p.card?.id===searchCardId)delete pending[hero];
 }
}

module.exports={searchCardId,pendingKey,tokenKey,discoveryKey,rosterKey,eligible,rolledModifier,rolledSearchContextModifier,stamp,matches,bind,captainBattles,recordDefeats,settle,preserve,clearSeed};
