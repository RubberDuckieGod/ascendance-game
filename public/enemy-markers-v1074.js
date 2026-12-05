/* v10.74: source-defined Enemy structural and route markers.
 * Raw-game adapter; no invented Shard damage, generic Cave-In rule, or Gale clear.
 * Sources: Quests!J26/J27 (Q025/Q026), Locations!L96/L98/L99/L107,
 * World Events!D11/D19/D23 (WE010/WE018/WE022), Quests!J56 (Q055).
 * placed/removed/reconcile bridge owned Flood/Gale/Mirage pieces to legacy
 * c56 flags. A pre-existing Quest marker survives removal of an Enemy marker.
 * A legacy flag clear removes one marker; multiple pieces remain distinct.
 * movementCost is a side-effect-free surcharge query: {cost,reasons}.
 * entry commits receipts and returns standard damage effects. Its optional
 * sixth argument {forced:true} waives/does not consume a Mirage Action tax.
 * Durable receipts live under game.enemyRules1074.markerReceipts. Caller must
 * establish the current Enemy-rules scope before invoking mutating hooks.
 */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./status-rules-33627.js'):root.ascStatusRules33627);
 if(node)module.exports=api;else root.ascEnemyMarkers1074=api;
})(globalThis,function(S){
'use strict';
const native={Flood:'c56Flood',Gale:'c56Gale',Mirage:'c56Mirage',Crushed:'c56Crushed',Heat:'c56Heat',Choked:'c34Choked'};
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
function kind(piece){const k=String(piece?.kind||'').toLowerCase().replace(/[^a-z]/g,'');return {cavein:'CaveIn',fracture:'Fracture',flood:'Flood',gale:'Gale',mirage:'Mirage',crushed:'Crushed',crushedroute:'Crushed',shard:'Shard',shardhazard:'Shard',heat:'Heat',heathazard:'Heat',choked:'Choked'}[k]||null}
function key(value,g){if(typeof value==='string')return value;if(value?.key!=null)return String(value.key);if(Number.isFinite(Number(value?.x))&&Number.isFinite(Number(value?.y)))return Number(value.x)+','+Number(value.y);return Object.entries(g?.tiles||{}).find(([,t])=>t===value)?.[0]||null}
function heroId(h){return typeof h==='string'?h:String(h?.id||h?.heroId||h?.name||'')}
function heroKey(g,h){return key(typeof h==='object'&&h.key!=null?h:S?.position?.(g,heroId(h)),g)}
function active(p){return p&&p.active!==false&&(p.hp==null||num(p.hp)>0)}
function at(pieces,k,type){return (pieces||[]).filter(p=>active(p)&&String(p.key)===String(k)&&kind(p)===type)}
function receipts(g,create=false){if(!create)return g?.enemyRules1074?.markerReceipts||{};g.enemyRules1074??={};return g.enemyRules1074.markerReceipts??={}}
const routeAidByQuest={
 Q051:{item:'LT179',name:'Tideglass Chart',marker:'Flood'},
 Q063:{item:'LT185',name:'Sunscar Wayglass',marker:'Mirage'}
};
function hasPartyQuestItem(g,id){
 return (g.partyQuestItems||[]).some(item=>typeof item==='string'?item===id:
  item?.id===id&&(item.qty==null||num(item.qty)>0));
}
function cancelRouteAidMarker(g,e,log){
 const c=g.campaign,aid=routeAidByQuest[c?.currentQuest],tile=g.tiles?.[e.key];
 if(!aid||aid.marker!==kind(e)||c.downtime||c.campaignEnded||
    (c.questStatus?.[c.currentQuest]||'Available')!=='Available'||c.c56Quest?.resolved||
    !tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return false;
 const id=e.id||(e.sourceUid&&e.activationToken!=null?
  JSON.stringify([e.sourceUid,e.ability,e.activationToken,e.round,e.key]):null);
 const prior=receipts(g).routeAid;
 if(prior)return !!id&&prior.id===id;
 if(!hasPartyQuestItem(g,aid.item))return false;
 receipts(g,true).routeAid={id,item:aid.item,kind:aid.marker,key:e.key,sourceId:e.sourceId};
 log?.(aid.name+' ignores the first '+aid.marker+' Marker.');
 return true;
}
function routeAidUsed(before,next){
 const first=receipts(next).routeAid;
 return !receipts(before).routeAid&&first&&routeAidByQuest[next.campaign?.currentQuest]?.item===first.item?
  routeAidByQuest[next.campaign.currentQuest].name:null;
}
function round(g){return String(g?.round??1)}
function mirageKey(g,h,k){return round(g)+':'+heroId(h)+':'+k}
function miragePaid(g,h,k){const mk=mirageKey(g,h,k);return !!(receipts(g).miragePaid?.[mk]||g?.campaign?.parity3360?.miragePaid?.[mk])}
function ownerFlag(type){return 'enemy'+type+'1074'}
function prior(g,k,type){return !!g.tiles?.[k]?.enemyMarkerNative1074?.[type]}
function clearOwnership(tile,type,keepNative){const flag=native[type];if(keepNative)tile[flag]=true;else delete tile[flag];delete tile[ownerFlag(type)];if(tile.enemyMarkerNative1074){delete tile.enemyMarkerNative1074[type];if(!Object.keys(tile.enemyMarkerNative1074).length)delete tile.enemyMarkerNative1074}}
function placed(g,piece){const type=kind(piece),tile=g?.tiles?.[piece?.key],flag=native[type];if(!tile||!flag||!active(piece))return false;if(!tile[ownerFlag(type)]){(tile.enemyMarkerNative1074??={})[type]=!!tile[flag];tile[ownerFlag(type)]=true}tile[flag]=true;return true}
function removed(g,piece,remainingPieces=[]){const type=kind(piece),tile=g?.tiles?.[piece?.key],flag=native[type];if(!tile||!flag||!tile[ownerFlag(type)])return false;if(at(remainingPieces,piece.key,type).length){tile[flag]=true;return true}clearOwnership(tile,type,prior(g,piece.key,type));return true}
function reconcile(g,pieces=[]){let kept=pieces.filter(active);for(const [k,tile] of Object.entries(g?.tiles||{}))for(const [type,flag] of Object.entries(native)){
 let owned=at(kept,k,type);
 if(!tile[ownerFlag(type)]){for(const p of owned)placed(g,p);continue}
 if(!owned.length){clearOwnership(tile,type,!!tile[flag]&&prior(g,k,type));continue}
 if(!tile[flag]){
  if(prior(g,k,type))tile.enemyMarkerNative1074[type]=false;
  else {const first=owned[0];kept=kept.filter(p=>p!==first);owned=owned.slice(1)}
 }
 if(owned.length)tile[flag]=true;else clearOwnership(tile,type,false);
 }return kept}
function tileText(t){return [t?.terrain,t?.type,t?.name,...(Array.isArray(t?.traits)?t.traits:[t?.traits])].filter(Boolean).join(' ')}
function caveRule(g,tile){if(g?.campaign?.currentQuest==='Q025')return {enter:1,leave:1,clear:1,source:'Quests!J26'};if(tile?.id==='L094')return {enter:0,leave:1,clear:1,source:'Locations!L96'};if(tile?.id==='L096')return {enter:0,leave:1,clear:null,source:'Locations!L98'};if(tile?.id==='L097')return {enter:1,leave:0,clear:1,source:'Locations!L99'};return {enter:0,leave:0,clear:null,source:null}}
function heatActive(g,k,pieces){return !!g.tiles[k]?.c56Heat||at(pieces,k,'Heat').length>0}
function scorchedRoadCost(g,k,pieces){
 return g.tiles[k]?.id==='L208'&&Number(g.campaign?.c6Sunfall??2)>=3&&heatActive(g,k,pieces)&&receipts(g).scorchedRoadHeatRound!==round(g);
}
function q047ChokedPenalties(g,from,to,pieces){
 const c=g.campaign;
 if(c?.currentQuest!=='Q047'||c.activeEvent!=='WE016'||c.c34Quest?.id!=='Q047'||c.c34Quest.resolved||
    c.downtime||c.campaignEnded||(c.questStatus?.Q047??'Available')!=='Available')return [];
 return [[from,'leave'],[to,'enter']].flatMap(([k,direction])=>{
  const marker=at(pieces,k,'Choked').find(p=>p.sourceId==='Q047'&&p.loc===g.tiles?.[k]?.id);
  return marker?[{kind:'Choked',key:k,direction,amount:1,source:'Quests!J48',markerId:marker.id}]:[];
 });
}
function q047Waiver(g,h,from,to,penalty){
 if(!penalty||receipts(g).heartseedCoreRoute||!hasPartyQuestItem(g,'LT177'))return null;
 return {item:'LT177',round:Number(g.round),hero:heroId(h),from,to,markerId:penalty.markerId,direction:penalty.direction};
}
function q071RouteActive(g){
 const c=g?.campaign;
 return c?.activeEvent==='WE024'&&c.currentQuest==='Q071'&&c.c56Quest?.id==='Q071'&&!c.c56Quest.resolved&&
  !c.downtime&&!c.campaignEnded&&(c.questStatus?.Q071??'Available')==='Available';
}
function q071Connection(g,from,to){
 const a=g.tiles[from],b=g.tiles[to];
 if([a,b].some(tile=>!tile||tile.revealed===false||tile.unrevealed||tile.faceDown))return false;
 const [x,y]=from.split(',').map(Number),[u,v]=to.split(',').map(Number);
 const direction=[[0,-1,'N','S'],[1,0,'E','W'],[0,1,'S','N'],[-1,0,'W','E']].find(([dx,dy])=>u-x===dx&&v-y===dy);
 if(!direction||[`${from}>${to}`,`${to}>${from}`,`${from}|${to}`,`${to}|${from}`].some(pair=>g.blockedConnections?.[pair]||g.campaign?.blockedConnections?.[pair]))return false;
 const open=edge=>edge===1||edge===true||edge?.open===true&&!edge.blocked&&!edge.fractured;
 return open(a.edges?.[direction[2]])&&open(b.edges?.[direction[3]]);
}
function q071OasisUse(g,h,from,to,tax){
 if(!tax||receipts(g).oasisCovenantRoute||!hasPartyQuestItem(g,'LT187'))return null;
 return {item:'LT187',round:Number(g.round),hero:heroId(h),from,to,tax};
}
function movementCost(g,h,from,to,pieces=[]){const f=key(from,g),t=key(to,g),reasons=[];if(!f||!t||f===t||!g?.tiles?.[f]||!g.tiles[t])return {cost:0,reasons};
 const add=(type,k,direction,amount,source)=>{if(amount>0)reasons.push({kind:type,key:k,direction,amount,source})};
 const q071=q071RouteActive(g);
 for(const [k,direction] of [[f,'leave'],[t,'enter']]){
  const tile=g.tiles[k];
  if(at(pieces,k,'CaveIn').length){const rule=caveRule(g,tile);add('CaveIn',k,direction,rule[direction],rule.source)}
  if(at(pieces,k,'Fracture').length)add('Fracture',k,direction,1,'World Events!D11');
  if(at(pieces,k,'Flood').length)add('Flood',k,direction,1,'World Events!D19');
  const gales=direction==='leave'?at(pieces,k,'Gale'):[];
  if(gales.length)add('Gale',k,direction,1,gales.some(p=>p.sourceId==='EN076')?'Encounter Deck!I77:J77':'Quests!J56');
  if(scorchedRoadCost(g,k,pieces))add('Heat',k,direction,1,'Locations!L210');
  if(direction==='leave'&&tile.id==='L217'&&heatActive(g,k,pieces))add('Heat',k,direction,1,'Locations!L219');
  if(direction==='enter'&&(at(pieces,k,'Mirage').length||q071&&tile.c56Mirage)&&!miragePaid(g,h,k))add('Mirage',k,direction,1,'World Events!D23');
 }
 if(g.campaign?.currentQuest==='Q059'){
  if(at(pieces,t,'Crushed').some(p=>p.sourceId==='Q059'))add('Crushed',t,'enter',1,'Quests!J60');
  else if(at(pieces,f,'Crushed').some(p=>p.sourceId==='Q059'))add('Crushed',f,'leave',1,'Quests!J60');
 }
 const choked=q047ChokedPenalties(g,f,t,pieces),waiver=q047Waiver(g,h,f,t,choked[0]);
 reasons.push(...(waiver?choked.slice(1):choked));
 const oasisTax=q071&&q071Connection(g,f,t)?reasons.find(reason=>['Mirage','Heat'].includes(reason.kind)):null;
 const oasisWaiver=q071OasisUse(g,h,f,t,oasisTax);
 if(oasisWaiver)reasons.splice(reasons.indexOf(oasisTax),1);
 return {cost:reasons.reduce((n,r)=>n+r.amount,0),reasons,...(choked.length?{choked:true,waiver}:{}),
  ...(oasisTax?{oasisTax,oasisWaiver}:{})};
}
function entry(g,h,from,to,pieces=[],options={}){const f=key(from,g),t=key(to,g),effects=[];if(!f||!t||f===t||!g?.tiles?.[t])return effects;
 if(!options.forced&&heroKey(g,h)===t){
  const waiver=q047Waiver(g,h,f,t,q047ChokedPenalties(g,f,t,pieces)[0]);
  if(waiver){receipts(g,true).heartseedCoreRoute=waiver;options.log?.('Heartseed Core ignores the first Choked route surcharge.');}
  const oasisWaiver=movementCost(g,h,f,t,pieces).oasisWaiver;
  if(oasisWaiver){receipts(g,true).oasisCovenantRoute=oasisWaiver;options.log?.(`Oasis Covenant Seal waives the first ${oasisWaiver.tax.kind} route tax.`);}
 }
 if(!options.forced&&(scorchedRoadCost(g,f,pieces)||scorchedRoadCost(g,t,pieces)))receipts(g,true).scorchedRoadHeatRound=round(g);
 if(!options.forced&&(at(pieces,t,'Mirage').length||q071RouteActive(g)&&g.tiles[t].c56Mirage)){
  const mk=mirageKey(g,h,t),r=receipts(g,true);(r.miragePaid??={})[mk]=true;
  if(g?.campaign?.parity3360)(g.campaign.parity3360.miragePaid??={})[mk]=true;
 }
 const caves=at(pieces,t,'CaveIn');
 if(g?.campaign?.currentQuest==='Q026'&&caves.length&&/mine|cavern/i.test(tileText(g.tiles[t]))&&receipts(g).q026EntryRound!==round(g)){
  receipts(g,true).q026EntryRound=round(g);effects.push({type:'damage',targetId:heroId(h),amount:1,hazard:true,sourceId:'Q026',sourceUid:'marker:'+String(caves[0].id||t),ability:'Q026.UnstableRoute',sourceCell:'Quests!J27'});
 }return effects;
}
function removalOptions(g,h,pieces=[]){const here=heroKey(g,h),tile=g?.tiles?.[here],out=[];if(!tile)return out;const enemies=(tile.enemies||[]).some(e=>num(e.hp)>0);for(const p of (pieces||[]).filter(p=>active(p)&&String(p.key)===String(here))){const type=kind(p);let cost=null,allowed=true,source;
 if(type==='Flood'){cost=1;allowed=!enemies;source='World Events!D19'}
 if(type==='Mirage'){cost=1;source='World Events!D23'}
 if(type==='Fracture'){cost=1;source='World Events!D11'}
 if(type==='Crushed'&&p.sourceId==='Q059'&&g.campaign?.currentQuest==='Q059'){cost=1;allowed=!enemies;source='Quests!J60'}
 if(type==='CaveIn'){const rule=caveRule(g,tile);cost=rule.clear;source=rule.source}
 if(cost!=null)out.push({pieceId:p.id,cost,label:(type==='Mirage'?'Dispel ':'Clear ')+(type==='CaveIn'?'Cave-In':type==='Crushed'?'Crushed Route':type)+' — '+cost+' Action',allowed,source,...(!allowed?{reason:'An Enemy is present.'}:{})});
 }return out;
}
return {version:'10.74',kind,placed,removed,reconcile,hasPartyQuestItem,cancelRouteAidMarker,routeAidUsed,movementCost,entry,removalOptions};
});
