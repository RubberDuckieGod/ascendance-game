/* v10.67 shared rules: canonical gold receipts, Hidden Trail, caravan setup. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascHotfix1067=api;
})(globalThis,function(enemyWorld){
'use strict';
const clone=v=>JSON.parse(JSON.stringify(v));
const cardKey=c=>String(c?.id||c?.uid||c?.name||'');
const scope=g=>String(g?.campaign?.instanceId32537||'legacy-campaign');
function ledger(g,prior=null,context={}){
 if(!g)return null;
 const balance=Number(g.gold||0);if(!Number.isFinite(balance)||balance<0)return null;
 const old=prior&&prior.scope===scope(g)&&Array.isArray(prior.entries)&&Number.isFinite(prior.balance)?prior:null;
 const row=(before,after,seq,source)=>({id:scope(g)+':gold:'+seq,sequence:seq,quest:g.campaign?.currentQuest||'',round:Number(g.round||0),hero:context.hero||'',source,cardId:context.cardId||'',detail:context.detail||'',before,delta:after-before,balance:after});
 if(!old){const opening=row(0,balance,1,'Opening balance (existing gold at ledger initialization)');opening.hero='';opening.cardId='';opening.detail='';g.goldLedger1067={scope:scope(g),sequence:1,balance,entries:[opening]};return g.goldLedger1067}
 if(old.balance===balance){g.goldLedger1067=old;return old}
 const seq=Number(old.sequence||old.entries.length)+1;
 g.goldLedger1067={scope:scope(g),sequence:seq,balance,entries:[...old.entries,row(old.balance,balance,seq,context.source||'Committed gold adjustment (source unclassified)')]};return g.goldLedger1067
}
const hiddenTrailChapter=g=>g?.campaign?.activeEvent||'WE001';
const hiddenTrailTravelSource=source=>['travel','first visit','first visit follow-up','flooded crossing follow-up'].includes(String(source).toLowerCase());
function hiddenTrailPending(g){
 const saved=g?.campaign?.hiddenTrail1067;
 return saved?saved.chapter===hiddenTrailChapter(g):g?.skipNextTravelEncounter320===true;
}
function preserveHiddenTrail(before,next){
 if(!next?.campaign)return;
 const chapter=hiddenTrailChapter(next),keep=before&&scope(before)===scope(next)&&
  hiddenTrailChapter(before)===chapter&&hiddenTrailPending(before);
 delete next.skipNextTravelEncounter320;
 if(keep)next.campaign.hiddenTrail1067={chapter};
 else delete next.campaign.hiddenTrail1067;
}
function consumeHiddenTrail(g,source){
 if(!hiddenTrailTravelSource(source)||!hiddenTrailPending(g))return false;
 preserveHiddenTrail(null,g);
 return true;
}
function hiddenTrail(g,severity,choice){
 const n=severity>=3&&severity<=4?2:severity>=5&&severity<=6?3:0;
 if(!n){
  if(severity>=7){(g.campaign??={}).hiddenTrail1067={chapter:hiddenTrailChapter(g)};delete g.skipNextTravelEncounter320}
  return {changed:severity>=7};
 }
 const deck=g.encDeck||[],a=deck.slice(0,n),len=a.length,expected=a.map(cardKey);
 if(!choice||!Array.isArray(choice.expected)||choice.expected.length!==len||choice.expected.some((id,i)=>id!==expected[i]))return {error:'The top Encounter cards changed. Review the current cards and try again.'};
 if(!len)return {changed:false};
 if(severity<=4){
  const i=choice.bottom;if(!Number.isSafeInteger(i)||i<0||i>=len)return {error:'Choose one of the inspected Encounter cards to put on the bottom.'};
  const moved=deck.splice(i,1)[0];deck.push(moved);return {changed:true,description:moved.name+' placed on the bottom.'};
 }
 const order=choice.order;
 if(!Array.isArray(order)||order.length!==len||new Set(order).size!==len||order.some(i=>!Number.isSafeInteger(i)||i<0||i>=len))return {error:'Choose a complete order for the inspected Encounter cards.'};
 deck.splice(0,len,...order.map(i=>a[i]));return {changed:true,description:'Top Encounter cards reordered.'};
}
const q002Enemies={
 Raider:{id:'E001',copies:5,hp:6,armor:1,attack:2,move:1,range:0,behavior:'Aggressive'},
 Archer:{id:'E002',copies:2,hp:5,armor:0,attack:2,move:1,range:1,behavior:'Ranged'},
 Scout:{id:'E004',copies:2,hp:4,armor:0,attack:1,move:2,range:1,behavior:'Skirmisher'},
 Captain:{id:'E006',copies:1,hp:10,armor:2,attack:3,move:1,range:0,behavior:'Guardian'},
};
function q002EnemyId(enemy,id,type){
 return [enemy.workbookId,enemy.enemyId,enemy.cardId,enemy.id,enemy.type].includes(id)||
  enemy.type===type||enemy.name==='Goblin '+type;
}
function q002LiveCopies(g,type){
 const {id}=q002Enemies[type];
 return Object.values(g.tiles||{}).reduce((count,tile)=>count+(tile.enemies||[]).filter(en=>en.hp>0&&q002EnemyId(en,id,type)).length,0);
}
function q002CaptainInPlay(g){return q002LiveCopies(g,'Captain')>0}
function q002Spawn(g,tileKey,type,spawns){
 const tile=g.tiles[tileKey];
 const {id,copies,hp,...stats}=q002Enemies[type];
 if(q002LiveCopies(g,type)>=copies)return false;
 const enemy={type,name:'Goblin '+type,hp,max:hp,...stats,conditions:[]};
 enemyWorld().placeEnemy1061(g,tileKey,enemy,{triggerCloseGuard:true});
 spawns.push({tile,enemy});
 return true;
}
function q002CaptainWave(g,tileKey,spawns){
 const q=g.campaign.q002;
 if(!q002CaptainInPlay(g)){
  if(!q002Spawn(g,tileKey,'Captain',spawns))return;
  q002Spawn(g,tileKey,'Archer',spawns);
 }
 q.captainSpawned=true;
 q.pendingCaptain=false;
}
function q002EndEnemyPhase(g,position,distance){
 const c=g?.campaign,q=c?.q002,round=Number(g?.round),spawns=[];
 if(c?.currentQuest!=='Q002'||!['Enemy Phase','World Phase'].includes(g.phase)||c.downtime||c.campaignEnded||c.questStatus?.Q002&&c.questStatus.Q002!=='Available'||
    !q||q.resolved||q.captainSpawned||q.captainDefeated||!Number.isSafeInteger(round)||round<1||
    Number(q.lastReinforcementRound1083||0)>=round)return spawns;
 const [caravanKey]=Object.entries(g.tiles||{}).find(([,tile])=>tile.id==='L047'&&tile.revealed!==false)||[];
 if(q002CaptainInPlay(g)){
  q.captainSpawned=true;
  q.pendingCaptain=false;
  q.lastReinforcementRound1083=round;
  return spawns;
 }
 if(!caravanKey)return spawns;
 const count=Number(q.reinforcementCount??0);
 if(!Number.isSafeInteger(count)||count<0)return spawns;
 // The earlier runtime could reach the Captain wave before the Caravan was
 // revealed, or continue counting after it. The saved pending flag is proof.
 if(count>=3){
  if(q.pendingCaptain===true){
   q.lastReinforcementRound1083=round;
   q002CaptainWave(g,caravanKey,spawns);
  }
  return spawns;
 }
 const wagons=(q.wagons||[]).filter(w=>!w.rescued&&!w.destroyed&&Number(w.supply)>0);
 const roster=g.partyHeroes||[];
 if(!wagons.length||!roster.length)return spawns;
 q.lastReinforcementRound1083=round;
 if(roster.length===1&&round%2===0)return spawns;
 const farthest=roster.map(position).filter(hero=>hero&&g.tiles?.[hero.x+','+hero.y]).map(hero=>({
  hero,distance:Math.min(...wagons.map(w=>distance(hero.x,hero.y,w.x,w.y))),
 })).sort((a,b)=>b.distance-a.distance)[0]?.hero;
 if(!farthest)return spawns;
 const targetKey=farthest.x+','+farthest.y;
 if(!q002Spawn(g,targetKey,'Raider',spawns))return spawns;
 q.reinforcementCount=count+1;
 if(count===0)q002Spawn(g,caravanKey,'Archer',spawns);
 if(count===1)q002Spawn(g,caravanKey,'Scout',spawns);
 if(count===2){
  if(roster.length===4)q002Spawn(g,targetKey,'Raider',spawns);
  q002CaptainWave(g,caravanKey,spawns);
 }
 return spawns;
}
function caravan(g,tileKey,partyCount=2,repair=false){
 const c=g?.campaign,t=g?.tiles?.[tileKey];
 if(!c||c.currentQuest!=='Q002'||c.downtime||c.questStatus?.Q002&&c.questStatus.Q002!=='Available'||t?.id!=='L047')return {changed:false};
 const q=c.q002??={caravanRevealed:false,wagons:[],reinforcementCount:0,captainSpawned:false,captainDefeated:false,manifestClaimed:false,strongboxKeyClaimed:false,strongboxOpened:false,resolved:false};
 if(q.resolved||q.wagons?.length||q.caravanSetup1067)return {changed:false};
 if(repair&&(q.caravanRevealed||(t.enemies||[]).length))return {changed:false,needsReview:true};
 const [x,y]=String(tileKey).split(',').map(Number);if(!Number.isInteger(x)||!Number.isInteger(y))return {changed:false};
 q.caravanRevealed=true;q.caravanSetup1067=true;
 q.wagons=[1,2].map(id=>({id,x,y,supply:3,rescued:false,destroyed:false}));
 const spawn=[];
 for(let i=0;i<(partyCount===1?1:partyCount>=3?3:2);i++)q002Spawn(g,tileKey,'Raider',spawn);
 q002Spawn(g,tileKey,'Scout',spawn);
 if(partyCount===4)q002Spawn(g,tileKey,'Archer',spawn);
 if(q.pendingCaptain===true&&Number(q.reinforcementCount)>=3&&!q.captainSpawned&&!q.captainDefeated)q002CaptainWave(g,tileKey,spawn);
 (g.adventureLog??=[]).unshift('Q002 SETUP: Merchant Caravan revealed — 2 Wagons with 3 Supply each; '+spawn.length+' Enemies placed.');
 return {changed:true,spawned:spawn.length}
}
function preserveCaravan(before,next){
 const a=before?.campaign?.q002,b=next?.campaign?.q002;
 if(before?.campaign?.currentQuest!=='Q002'||next?.campaign?.currentQuest!=='Q002'||!a?.caravanSetup1067)return;
 if(!b||!b.wagons?.length){next.campaign.q002=clone(a);return}
 b.caravanSetup1067=true;b.caravanRevealed=true;
}
return {ledger,hiddenTrail,hiddenTrailPending,hiddenTrailTravelSource,preserveHiddenTrail,consumeHiddenTrail,
 caravan,preserveCaravan,q002EndEnemyPhase,q002CaptainInPlay,cardKey,scope};
});
