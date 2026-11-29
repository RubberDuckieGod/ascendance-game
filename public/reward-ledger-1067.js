/* Shared reward audit: the server records committed balance changes, not promises in the adventure log. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascRewardLedger1067=api})(globalThis,()=>{
'use strict';
const copy=v=>JSON.parse(JSON.stringify(v)), num=v=>Number.isFinite(Number(v))?Number(v):0, clean=v=>String(v??'').replace(/[\x00-\x1f]/g,' ').slice(0,180);
const party=g=>Array.isArray(g?.partyHeroes)?g.partyHeroes:[];
const instance=g=>String(g?.campaign?.instanceId32537||g?.campaign?.createdAt32537||'legacy');
const scope=g=>JSON.stringify([instance(g),g?.campaign?.currentQuest||'',num(g?.partyResourceEpoch1058??g?.questTransitionAuthority33626?.epoch),g?.campaign?.questAttempt||'',num(g?.campaign?.day)]);
function snapshot(g){
 const assets={};
 const put=(recipient,kind,id,n)=>{const k=JSON.stringify([recipient,kind,id]);assets[k]=num(assets[k])+num(n)};
 for(const [hero,rows]of Object.entries(g?.inventory||{}))if(party(g).includes(hero)&&Array.isArray(rows))for(const row of rows)if(row?.id)put(hero,row.kind==='equipment'?'Equipment':'Item',String(row.id),row.qty);
 for(const id of new Set(g?.partyQuestItems||[]))put('Party','Quest Item',String(id),1);
 for(const [key,label]of [['partySupplies33615','Supply'],['partyLore1058','Lore'],['partyEvidence1058','Evidence'],['reputation','Reputation']])put('Party',label,label,num(g?.[key]));
 for(const [hero,n]of Object.entries(g?.xp||{}))if(party(g).includes(hero))put(hero,'XP','XP',n);
 const awards={};
 for(const e of Object.values(g?.encounterGold1065?.entries||{}))if(e?.awarded&&num(e.amount)>0)awards[JSON.stringify([g.encounterGold1065.scope,e.serial])]={amount:num(e.amount),id:clean(e.cardId),name:clean(e.name),actor:clean(e.actor)};
 return {gold:num(g?.gold),assets,awards,party:party(g).slice(),quest:String(g?.campaign?.currentQuest||''),round:num(g?.round)};
}
function fresh(g){return {version:1067,instance:instance(g),opening:num(g?.gold),balance:num(g?.gold),seq:0,startedAt:new Date().toISOString(),entries:[],earlierEntries:0}}
function valid(j,g){return j?.version===1067&&j.instance===instance(g)&&Array.isArray(j.entries)&&Number.isSafeInteger(j.seq)&&j.seq>=0&&num(j.balance)===num(g.gold)}
function restore(g){const j=valid(g?.rewardLedger1067,g)?copy(g.rewardLedger1067):fresh(g);return {instance:instance(g),journal:j,before:snapshot(g)}}
function capture(a,g,context={}){
 if(!a||a.instance!==instance(g))return {audit:restore(g),added:[]};
 const j=a.journal,b=a.before,n=snapshot(g),added=[];
 const meta={actor:clean(context.actor),source:clean(context.source||'Room transaction'),sourceId:clean(context.sourceId),verified:context.verified!==false,quest:clean(context.quest||n.quest),round:num(context.round??n.round)};
 function append(fields){const e={seq:++j.seq,at:new Date().toISOString(),...meta,...fields};j.entries.push(e);added.push(e);return e}
 let goldDiff=n.gold-b.gold;
 // A combat resolution can finish several registered Encounters at once. Each
 // authoritative receipt earns its own named ledger line, with no double count.
 if(goldDiff>0){for(const [key,row]of Object.entries(n.awards)){if(b.awards[key]||row.amount>goldDiff)continue;goldDiff-=row.amount;j.balance+=row.amount;append({kind:'Gold',delta:row.amount,balance:j.balance,actor:row.actor||meta.actor,recipient:'Party',source:'Encounter victory — '+row.name,sourceId:row.id,verified:true})}}
 if(goldDiff){j.balance+=goldDiff;append({kind:'Gold',delta:goldDiff,balance:j.balance,recipient:'Party'})}
 const joining=context.suppressNewHeroes===true;
 for(const k of new Set([...Object.keys(b.assets),...Object.keys(n.assets)])){
  const d=num(n.assets[k])-num(b.assets[k]);if(!d)continue;const [recipient,kind,itemId]=JSON.parse(k);
  // Starting inventories are not earned rewards. Actual Gold is never suppressed.
  if(joining&&recipient!=='Party'&&!b.party.includes(recipient))continue;
  if(context.suppressItems&&recipient!=='Party'&&['Equipment','Item'].includes(kind))continue;
  // Only positive personal inventory/XP changes are reward notifications.
  // Party resources and reputation retain both gains and expenses.
  if(d<0&&recipient!=='Party')continue;
  append({kind,itemId,delta:d,balance:null,recipient});
 }
 j.balance=n.gold;
 // Keep 5,000 recent entries with a carried opening balance, rather than
 // silently truncating the accounting total.
 if(j.entries.length>5000){const removed=j.entries.splice(0,j.entries.length-5000);j.opening+=removed.filter(e=>e.kind==='Gold').reduce((s,e)=>s+e.delta,0);j.earlierEntries+=removed.length;}
 a.before=n;return {audit:a,added};
}
function popupRecipient(e,hero){return e?.delta>0&&(e.recipient===hero||(e.recipient==='Party'&&(!e.actor||e.actor===hero)))}
const consumables=[3,3,2,4,3,3,2,2,2,2,1,4,3,3,2,2,2,1,3,2,2,2,4,3,2,2,2,2,1,1];
function itemIndices(g){return (g?.lootDeck||[]).map((id,i)=>({id,i})).filter(x=>/^LT\d{3}$/.test(x.id)&&Number(x.id.slice(2))>=1&&Number(x.id.slice(2))<=30)}
function drawItem(g,h,random=Math.random){if(!party(g).includes(h))return {error:'Reward recipient is not in the party.'};const eligible=itemIndices(g);if(!eligible.length)return {error:'No Item remains in the Loot Deck. Choose Gold instead.'};const pick=eligible[Math.min(eligible.length-1,Math.max(0,Math.floor(random()*eligible.length)))];const rows=((g.inventory??={})[h]??=[]),limit=consumables[Number(pick.id.slice(2))-1],key='loot:'+pick.id,row=rows.find(x=>x.id===pick.id&&x.kind==='loot'&&num(x.qty)<limit);g.lootDeck.splice(pick.i,1);if(row)row.qty=num(row.qty)+1;else rows.push({id:pick.id,key,kind:'loot',qty:1});return {item:pick.id}}
function revealOffer(g,t){
 if(!t?.id||g?.campaign?.downtime)return null;const id=t.id,q=g?.campaign?.currentQuest;
 if(id==='L006'||id==='L025'||id==='L078')return {gold:10,options:['gold']};
 if(id==='L054')return {gold:15,options:['Q013','Q014','Q015','Q016'].includes(q)?['gold','evidence']:['gold']};
 if(id==='L060')return ['Q013','Q014','Q016'].includes(q)?null:{gold:25,options:['gold']};
 if(id==='L069')return (t.enemies||[]).some(e=>num(e.hp)>0)?null:{gold:10,options:['gold','evidence']};
 if(id==='L077')return {gold:25,options:['gold','item']};
 if(['L097','L106','L165','L168','L171','L175','L190','L201'].includes(id))return {gold:10,options:['gold','supply']};
 if(id==='L219')return {gold:10,options:['gold','search']};
 return null;
}
function applyReveal(g,t,hero,choice,random=Math.random){const offer=revealOffer(g,t);if(!offer||!offer.options.includes(choice))return {error:'Invalid printed Reveal reward choice.'};if(choice==='item')return drawItem(g,hero,random);if(choice==='gold'){g.gold=num(g.gold)+offer.gold;return {gold:offer.gold}}return {choice}}
function choiceState(g){return g?.encounterChoices1067&&typeof g.encounterChoices1067==='object'?g.encounterChoices1067:{}}
function registerChoice(g,p,spawned){
 if(p?.card?.id!=='EN013')return null;
 const enemyIds=[...new Set((spawned||[]).map(x=>String(x.roomEnemyId||'')).filter(Boolean))];
 if(!enemyIds.length)return null;
 const key=JSON.stringify([scope(g),String(p.encounterSerial33621)]);
 const choices=(g.encounterChoices1067??={});if(choices[key])return choices[key];
 const es=Object.values(g.tiles||{}).flatMap(t=>t.enemies||[]).filter(e=>enemyIds.includes(String(e.roomEnemyId3301)));
 return choices[key]={key,scope:scope(g),id:'EN013',name:'Boar Charge',actor:p.hero,enemyIds,tokens:[...new Set(es.map(e=>e.encounterToken).filter(Boolean))],status:'combat',gold:20,round:num(g.round),quest:String(g?.campaign?.currentQuest||'')};
}
function settleChoices(g,previous=null){
 const living=new Set(Object.values(g.tiles||{}).flatMap(t=>t.enemies||[]).filter(e=>num(e.hp)>0).map(e=>String(e.roomEnemyId3301||'')));
 let changed=false;
 for(const e of Object.values(choiceState(g))){
  if(e.status!=='combat')continue;
  if(e.scope!==scope(g)){e.status='expired';changed=true;continue}
  if(g?.campaign?.downtime)continue;
  if(e.enemyIds.length&&e.enemyIds.every(id=>!living.has(id))){e.status='available';changed=true}
 }
 return changed;
}
function claim(g,hero,key,choice,random=Math.random){
 const e=choiceState(g)[key];if(!e||e.actor!==hero)return {error:'Only the Hero who drew this Encounter may choose its reward.'};
 if(e.status==='claimed')return e.choice===choice?{duplicate:true,reward:copy(e)}:{error:'Reward already claimed.'};
 if(e.status!=='available')return {error:'Defeat all Encounter enemies before claiming the reward.'};
 if(!['gold','item'].includes(choice))return {error:'Choose 1 Item or 20 Gold.'};
 let item;if(choice==='item'){const d=drawItem(g,hero,random);if(d.error)return d;item=d.item}else g.gold=num(g.gold)+e.gold;
 e.status='claimed';e.choice=choice;if(item)e.item=item;
 (g.adventureLog??=[]).unshift('ENCOUNTER REWARD — '+e.name+': '+(item?hero+' receives '+item:'party gains '+e.gold+' Gold.'));
 return {claimed:true,reward:copy(e)};
}
function preserveChoices(before,next){if(!next)return;next.encounterChoices1067=copy(choiceState(before))}
return {instance,scope,snapshot,fresh,valid,restore,capture,popupRecipient,itemIndices,drawItem,revealOffer,applyReveal,choiceState,registerChoice,settleChoices,claim,preserveChoices};
});
