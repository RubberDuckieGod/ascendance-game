/* v10.67 shared rules: canonical gold receipts, Hidden Trail, caravan setup. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascHotfix1067=api})(globalThis,function(){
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
function hiddenTrail(g,severity,choice){
 const n=severity>=3&&severity<=4?2:severity>=5&&severity<=6?3:0;
 if(!n){if(severity>=7)g.skipNextTravelEncounter320=true;return {changed:severity>=7}}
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
function enemy(type){return type==='Scout'?{type:'Scout',name:'Goblin Scout',hp:4,max:4,armor:0,attack:1,move:2,range:1,behavior:'Skirmisher',conditions:[]}:{type:'Raider',name:'Goblin Raider',hp:6,max:6,armor:1,attack:2,move:1,range:0,behavior:'Aggressive',conditions:[]}}
function caravan(g,tileKey,partyCount=2,repair=false){
 const c=g?.campaign,t=g?.tiles?.[tileKey];
 if(!c||c.currentQuest!=='Q002'||c.downtime||c.questStatus?.Q002&&c.questStatus.Q002!=='Available'||t?.id!=='L047')return {changed:false};
 const q=c.q002??={caravanRevealed:false,wagons:[],reinforcementCount:0,captainSpawned:false,captainDefeated:false,manifestClaimed:false,strongboxKeyClaimed:false,strongboxOpened:false,resolved:false};
 if(q.resolved||q.wagons?.length||q.caravanSetup1067)return {changed:false};
 if(repair&&(q.caravanRevealed||(t.enemies||[]).length))return {changed:false,needsReview:true};
 const [x,y]=String(tileKey).split(',').map(Number);if(!Number.isInteger(x)||!Number.isInteger(y))return {changed:false};
 q.caravanRevealed=true;q.caravanSetup1067=true;
 q.wagons=[1,2].map(id=>({id,x,y,supply:3,rescued:false,destroyed:false}));
 const extra=Math.max(-1,Math.min(2,Number(partyCount||2)-2)),spawn=[enemy('Raider'),enemy('Raider'),enemy('Scout')];
 if(extra<0)spawn.shift();else for(let i=0;i<extra;i++)spawn.push(enemy('Raider'));
 if(q.pendingCaptain&&!q.captainSpawned){q.pendingCaptain=false;q.captainSpawned=true;spawn.push({type:'Captain',name:'Goblin Captain',hp:10,max:10,armor:2,attack:3,move:1,range:0,behavior:'Guardian',conditions:[]},{type:'Archer',name:'Goblin Archer',hp:5,max:5,armor:0,attack:2,move:1,range:1,behavior:'Ranged',conditions:[]})}
 (t.enemies??=[]).push(...spawn);
 (g.adventureLog??=[]).unshift('Q002 SETUP: Merchant Caravan revealed — 2 Wagons with 3 Supply each; '+spawn.length+' Enemies placed.');
 return {changed:true,spawned:spawn.length}
}
function preserveCaravan(before,next){
 const a=before?.campaign?.q002,b=next?.campaign?.q002;
 if(before?.campaign?.currentQuest!=='Q002'||next?.campaign?.currentQuest!=='Q002'||!a?.caravanSetup1067)return;
 if(!b||!b.wagons?.length){next.campaign.q002=clone(a);return}
 b.caravanSetup1067=true;b.caravanRevealed=true;
}
return {ledger,hiddenTrail,caravan,preserveCaravan,cardKey,scope};
});
