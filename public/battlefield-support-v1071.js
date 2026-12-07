/* v10.71: persistent Bone Servants and room-owned Unyielding Stand.
 * Bone counts remain compatible with the legacy Mordren cards; individual
 * pieces carry identity and Health. Enemy attacks use the existing phase worker.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascBattlefieldSupport1071=api})(globalThis,function(){
'use strict';
const HP=2,ARMOR=0,clone=x=>x==null?x:JSON.parse(JSON.stringify(x)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];
const pos=(g,h)=>h==='Aldric'?g.hero:body(g,h);
const alive=(g,h)=>(g?.partyHeroes||[]).includes(h)&&Number(body(g,h)?.hp)>0;
const key=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)?p.x+','+p.y:null;
const scope=g=>JSON.stringify([String(g?.campaign?.instanceId32537||''),String(g?.campaign?.currentQuest||''),Number(g?.campaign?.day||0),String(g?.campaign?.questAttempt||''),Number(g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0)]);
const active=g=>!!g&&!g.campaign?.downtime&&!g.campaign?.campaignEnded;
const maxBones=g=>{const n=Number(g?.levels?.Mordren||1);return n>=11?6:n>=9?5:n>=7?4:n>=4?3:n>=2?2:1};
const isBone=p=>p?.type==='bone'&&p.owner==='Mordren';
const pieces=g=>(Array.isArray(g?.heroCreatedPieces3294)?g.heroCreatedPieces3294:[]).filter(isBone);
const retired=g=>new Set(Array.isArray(g?.boneRetired1071)?g.boneRetired1071.filter(x=>typeof x==='string'):[]);
function retire(g,id){if(typeof id!=='string'||!id)return;const ids=retired(g);ids.add(id);g.boneRetired1071=[...ids].slice(-500)}
function bucket(g){return (g.asc329??={bone:{},totem:{},used:{},turn:{},round:{}}).bone??={}}
function total(g){return Object.values(g?.asc329?.bone||{}).reduce((n,v)=>n+(Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):0),0)}
function order(a,b){return Number(a.hp??HP)-Number(b.hp??HP)||String(a.id).localeCompare(String(b.id))}
function nextId(g,ids){let n=Number.isSafeInteger(g.boneServantSequence1071)?Math.max(0,g.boneServantSequence1071):0,id;do{id='HCP-BONE-1071-'+(++n)}while(ids.has(id));g.boneServantSequence1071=n;ids.add(id);return id}
function decrement(m,k,n=1){const left=Math.max(0,Number(m[k]||0)-n);if(left)m[k]=left;else delete m[k]}
function reconcile(g){
 if(!g)return [];
 const old=pieces(g),hasMap=g.asc329&&own(g.asc329,'bone');if(!hasMap&&!old.length)return [];
 const m=bucket(g);if(!hasMap)for(const p of old)if(g.tiles?.[p.locationKey])m[p.locationKey]=Number(m[p.locationKey]||0)+1;
 for(const [k,v] of Object.entries(m)){const n=Number(v);if(!g.tiles?.[k]||!Number.isSafeInteger(n)||n<=0)delete m[k];else m[k]=Math.min(n,6)}
 if(!Array.isArray(g.heroCreatedPieces3294))g.heroCreatedPieces3294=[];
 const gone=retired(g),seen=new Set(g.heroCreatedPieces3294.filter(p=>!isBone(p)).map(p=>p.id)),keep=[],byKey=new Map();
 for(const p of old){
  if(!g.tiles?.[p.locationKey])continue;
  if(gone.has(p.id)||p.hp!==null&&p.hp!==undefined&&Number(p.hp)<=0){decrement(m,p.locationKey);retire(g,p.id);continue}
  if(typeof p.id!=='string'||!p.id||seen.has(p.id))p.id=nextId(g,new Set([...seen,...gone,...old.map(q=>q.id)]));
  seen.add(p.id);
  // A pre-v10.71 token has no Health. Migrate it once, without healing an
  // existing wounded token or changing unrelated created pieces.
  p.hp=p.hp==null?HP:Math.max(1,Math.min(HP,Math.trunc(Number(p.hp)||HP)));p.maxHp=HP;p.armor=ARMOR;
  p.name='Bone Servant';p.label='Bone Servant';
  if(!byKey.has(p.locationKey))byKey.set(p.locationKey,[]);
  byKey.get(p.locationKey).push(p);
 }
 for(const [k,rows] of byKey){rows.sort(order);const count=Number(m[k]||0);while(rows.length>count)retire(g,rows.shift().id)}
 const allIds=new Set([...seen,...retired(g),...old.map(p=>p.id)]);
 for(const [k,n] of Object.entries(m)){
  const rows=byKey.get(k)||[];
  while(rows.length<n)rows.push({id:nextId(g,allIds),type:'bone',owner:'Mordren',name:'Bone Servant',label:'Bone Servant',locationKey:k,hp:HP,maxHp:HP,armor:ARMOR,data:{},createdRound:Number(g.round||0)});
  keep.push(...rows);
 }
 // Preserve non-bone records and the order of already-existing bone records.
 // This avoids rewriting other summons or perturbing a read-only phase.
 const wanted=new Set(keep),next=g.heroCreatedPieces3294.filter(p=>!isBone(p)||wanted.has(p));
 const existing=new Set(next);for(const p of keep)if(!existing.has(p))next.push(p);
 g.heroCreatedPieces3294=next;return keep;
}
function at(g,k){return pieces(g).filter(p=>p.locationKey===k&&Number(p.hp)>0).sort(order)}
function place(g,k,maximum=maxBones(g)){if(!g?.tiles?.[k]||!alive(g,'Mordren')||total(g)>=maximum)return false;reconcile(g);if(total(g)>=maximum)return false;const m=bucket(g);m[k]=Number(m[k]||0)+1;reconcile(g);return true}
function move(g,from,to,id){if(!g?.tiles?.[to]||!Number(g?.asc329?.bone?.[from]))return null;reconcile(g);const p=at(g,from).find(q=>!id||q.id===id);if(!p)return null;if(from===to)return p;const m=bucket(g);decrement(m,from);m[to]=Number(m[to]||0)+1;p.locationKey=to;return p}
function drop(g,p){const m=bucket(g);decrement(m,p.locationKey);g.heroCreatedPieces3294=g.heroCreatedPieces3294.filter(q=>q!==p);retire(g,p.id);return p}
function remove(g,k,id){if(!Number(g?.asc329?.bone?.[k]))return null;reconcile(g);const p=at(g,k).find(q=>!id||q.id===id);return p?drop(g,p):null}
const boneProtectionCards={
 'H014-012':{name:'Bone Shield',reduction:4,selfOnly:true},
 'H014-013':{name:'Dead Interpose',reduction:3,selfOnly:false},
};
function boneProtectionOptions(g,victim,damage,used=[]){
 const h='Mordren',mordren=body(g,h),locationKey=key(pos(g,h)),tile=g.tiles?.[locationKey];
 const status=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 if(!active(g)||!Number.isSafeInteger(damage)||damage<=0||!alive(g,h)||!alive(g,victim)||
    !locationKey||locationKey!==key(pos(g,victim))||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||
    status.actionError(mordren,{duringTurn:false})||status.offBoard(body(g,victim))||
    Number(mordren.actions||0)-Number(mordren.attackOnlyActions||0)<1)return [];
 const servants=at(g,locationKey).filter(piece=>Number(g.asc329?.bone?.[piece.locationKey])>0);
 if(!servants.length)return [];
 return (mordren.hand||[]).flatMap(card=>{
  const rule=boneProtectionCards[card.id];
  if(!rule||rule.selfOnly&&victim!==h||used.includes(card.id)||!card.uid||card.speed!=='Reaction'||Number(card.cost)!==1)return [];
  if(mordren.hand.filter(held=>held.uid===card.uid).length!==1)return [];
  return [{card,rule,servants,locationKey}];
 });
}
function boneProtectionChoices(g,victim,damage,used=[]){
 return boneProtectionOptions(g,victim,damage,used).flatMap(({card,rule,servants},cardIndex)=>
  servants.map((piece,pieceIndex)=>({id:`${cardIndex+1}.${pieceIndex+1}`,cardUid:card.uid,pieceId:piece.id,
   label:`${rule.name} · card ${cardIndex+1} · Bone Servant ${pieceIndex+1} (${piece.hp}/${piece.maxHp} Health)`})));
}
function useBoneProtection(g,{victim,damage,cardUid,pieceId,used=[]}){
 const selected=boneProtectionOptions(g,victim,damage,used).find(option=>option.card.uid===cardUid);
 if(!selected||!selected.servants.some(piece=>piece.id===pieceId))return {error:'Choose a legal Reaction card and a living Bone Servant in the damaged Hero’s Location.'};
 const {card,rule,locationKey}=selected,hero='Mordren',mordren=body(g,hero);
 const removed=remove(g,locationKey,pieceId);
 if(!removed)return {error:'That Bone Servant is no longer available.'};
 const prevented=Math.min(damage,rule.reduction);
 mordren.actions--;mordren.hand.splice(mordren.hand.indexOf(card),1);(mordren.discard??=[]).push(card);
 (g.adventureLog??=[]).unshift(`${rule.name}: Mordren sacrifices a Bone Servant to prevent ${prevented} damage to ${victim}.`);
 return {hero,victim,cardId:card.id,cardUid,pieceId,locationKey,cost:1,prevented,damage:damage-prevented};
}
function boneStatusReaction(g,victim,choose){
 let spent=0;
 function beforeStatusDamage(status,damage){
  const choices=boneProtectionChoices(g,victim,damage);
  if(!choices.length)return damage;
  const id=choose({victim,status,damage,choices});
  const selected=choices.find(choice=>choice.id===id);
  if(!selected)return damage;
  const result=useBoneProtection(g,{victim,damage,cardUid:selected.cardUid,pieceId:selected.pieceId});
  if(result.error)return damage;
  spent+=result.cost;
  return result.damage;
 }
 return {beforeStatusDamage,spent:()=>spent};
}
function target(g,x,y){if(!active(g)||!(g.partyHeroes||[]).includes('Mordren')||!Number(g.asc329?.bone?.[x+','+y]))return null;reconcile(g);const p=at(g,x+','+y)[0];return p?{id:p.id,name:p.name,x,y,hp:p.hp,armor:ARMOR,boneServant1071:true}:null}
function engaged(g,x,y){return !!target(g,x,y)}
function spiritWolfTarget(g){
 if(!active(g)||!Array.isArray(g.heroCreatedPieces3294))return null;
 const wolf=g.heroCreatedPieces3294.find(p=>p.type==='wolf'&&p.owner==='Thorne'&&Number(p.hp)>0);
 const tile=g.tiles?.[wolf?.locationKey];
 if(!tile||tile.revealed===false||tile.faceDown||tile.unrevealed||
    wolf.data?.encounterToken&&g.activeEncounter320?.token!==wolf.data.encounterToken)return null;
 return {id:wolf.id,key:wolf.locationKey,hp:Number(wolf.hp),armor:0,kind:'spiritWolf'};
}
function damageSpiritWolf(g,id,amount){
 const target=spiritWolfTarget(g);
 if(!target||target.id!==id||!Number.isSafeInteger(amount)||amount<1)return null;
 const hp=Math.max(0,target.hp-amount),owner=body(g,'Thorne');
 const wolf=g.heroCreatedPieces3294.find(p=>p.id===id&&p.type==='wolf'&&p.owner==='Thorne');
 if(hp){
  wolf.hp=hp;
  if(owner?.spiritWolf32526)Object.assign(owner.spiritWolf32526,{pieceId33627:id,hp});
 }else{
  g.heroCreatedPieces3294=g.heroCreatedPieces3294.filter(piece=>piece!==wolf);
  if(owner)delete owner.spiritWolf32526;
 }
 return {id,key:target.key,before:target.hp,after:hp,damage:target.hp-hp};
}
function damage(g,id,n){if(!Number.isSafeInteger(n)||n<=0)return {error:'Invalid Servant damage.'};reconcile(g);const p=pieces(g).find(q=>q.id===id);if(!p)return {error:'Bone Servant is no longer in play.'};const before=p.hp,dealt=Math.min(before,n);p.hp=before-dealt;const defeated=p.hp===0,locationKey=p.locationKey;if(defeated)drop(g,p);return {id,damage:dealt,hp:before-dealt,defeated,locationKey}}
function preserveBones(before,next){
 if(!before||!next||scope(before)!==scope(next))return;
 if(!pieces(before).length&&!pieces(next).length&&!before.boneRetired1071&&!next.boneRetired1071&&!before.asc329?.bone&&!next.asc329?.bone)return;
 // The phase result itself is committed separately. Ordinary compatible
 // snapshots may execute existing card placements/moves/sacrifices, but may
 // not heal existing identities or bring a retired identity back.
 reconcile(before);
 const prior=new Map(pieces(before).map(p=>[p.id,p]));
 const gone=new Set([...retired(before),...retired(next)]);
 if(gone.size)next.boneRetired1071=[...gone].slice(-500);
 if(Number.isSafeInteger(before.boneServantSequence1071))next.boneServantSequence1071=Math.max(before.boneServantSequence1071,Number.isSafeInteger(next.boneServantSequence1071)?next.boneServantSequence1071:0);
 for(const p of pieces(next)){const old=prior.get(p.id);if(old&&!gone.has(p.id))p.hp=old.hp}
 // A legacy client may send counts without piece objects. Keep the identity
 // and its Health when that Location still contains a Servant.
 const list=Array.isArray(next.heroCreatedPieces3294)?next.heroCreatedPieces3294:(next.heroCreatedPieces3294=[]);
 for(const p of prior.values())if(!gone.has(p.id)&&!list.some(q=>q.id===p.id)&&Number(next.asc329?.bone?.[p.locationKey]||0)>pieces(next).filter(q=>q.locationKey===p.locationKey).length)list.push(clone(p));
 reconcile(next);
 for(const p of prior.values())if(!pieces(next).some(q=>q.id===p.id))retire(next,p.id);
}
function validatePhaseBones(before,next){
 if(!before||!next||scope(before)!==scope(next)||next.campaign?.downtime)return null;
 if(!pieces(before).length&&!pieces(next).length&&!before.asc329?.bone&&!next.asc329?.bone)return null;
 const old=new Map(pieces(before).map(p=>[p.id,p])),gone=retired(before),ids=new Set(),counts={};
 for(const p of pieces(next)){
  if(typeof p.id!=='string'||!p.id||ids.has(p.id)||gone.has(p.id)||!next.tiles?.[p.locationKey]||![1,2].includes(p.hp)||p.maxHp!==HP||p.armor!==ARMOR)return 'Invalid Bone Servant identity or Health in phase result.';
  ids.add(p.id);counts[p.locationKey]=Number(counts[p.locationKey]||0)+1;const prior=old.get(p.id);
  if(prior&&(p.hp>Number(prior.hp??HP)||p.locationKey!==prior.locationKey))return 'Enemy Phase cannot heal or voluntarily move an existing Bone Servant.';
 }
 for(const [k,n] of Object.entries(next.asc329?.bone||{}))if(Number(n)!==Number(counts[k]||0))return 'Bone Servant counts must match the surviving pieces.';
 for(const [k,n] of Object.entries(counts))if(Number(next.asc329?.bone?.[k]||0)!==n)return 'Missing Bone Servant count.';
 if(ids.size>Math.max(maxBones(next),old.size))return 'Bone Servant maximum exceeded.';
 return null;
}
function standActive(g){if(!active(g)||!alive(g,'Aldric'))return false;return g.unyieldingStand1071?g.unyieldingStand1071.scope===scope(g):g.unyielding===true}
function standBonus(g,h){if(!standActive(g)||!alive(g,h))return 0;if(h==='Aldric')return 2;return key(pos(g,h))===key(pos(g,'Aldric'))&&key(pos(g,h))!==null?1:0}
function canRedirect(g,h){const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;return h!=='Aldric'&&standBonus(g,h)===1&&!!S?.canEnemyTarget(g,'Aldric')}
function expireStand(g){if(!g)return;g.unyielding=false;delete g.unyieldingStand1071;delete g.unyieldingHeroes}
function copyStand(from,to){if(!from||!to)return;for(const f of ['unyielding','unyieldingStand1071','unyieldingHeroes']){if(own(from,f))to[f]=clone(from[f]);else delete to[f]}}
function preserveStand(from,to){if(!from||!to)return;if(scope(from)!==scope(to)||to.campaign?.downtime||to.campaign?.campaignEnded){expireStand(to);return}copyStand(from,to)}
function playStand(g,h,args={}){
 if(h!=='Aldric'||!alive(g,h)||!active(g)||g.phase!=='Hero Phase'||(args.turnHero??g.activeHero)!==h||g.passedHeroes32521?.[h])return {error:'Only Aldric may play Unyielding Stand on his active Hero turn.'};
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const blocked=S?.actionError(g);if(blocked)return {error:blocked};
 if(args.pending)return {error:'Resolve the current prompt first.'};
 const i=(g.heroHand||[]).findIndex(c=>c.uid===args.cardUid&&c.id==='H001-011'&&c.speed!=='Reaction');
 if(i<0||!args.cardUid)return {error:'Unyielding Stand is not in Aldric’s hand.'};
 const card=g.heroHand[i],discount=!!(g.leylineDiscount32517||g.nextCardDiscount),cost=Math.max(1,2-Number(discount));
 if(Number(g.actions||0)-Number(g.attackOnlyActions||0)<cost)return {error:'Unyielding Stand needs '+cost+' general Actions.'};
 const will=S?.ascendantWillPrepare1061(g,h,card);
 g.actions-=cost;g.difficultPrepared=false;if(discount){g.leylineDiscount32517=false;g.nextCardDiscount=0}
 g.heroHand.splice(i,1);(g.heroDiscard??=[]).push(card);g.unyielding=true;g.unyieldingStand1071={scope:scope(g),round:Number(g.round||1),cardUid:card.uid};delete g.unyieldingHeroes;
 (g.adventureLog??=[]).unshift('CARD Unyielding Stand: Aldric gains +2 Armor; allied Heroes sharing his Location gain +1 Armor and he may redirect attacks targeting them until the start of his next turn.');
 const ascendantWill=S?.ascendantWillSettle1061(g,will,cost);
 if(ascendantWill?.gained)g.adventureLog.unshift('Relic of Ascendance — Ascendant Will: recover 1 Action.');
 return {cardId:'H001-011',cost,armor:2,allyArmor:1,...(ascendantWill?{ascendantWill}:{})};
}

const holdLineOp='PLAY_ALDRIC_HOLD_LINE_1061';
function holdLineReceipt(g){
 const receipt=g?.aldricHoldLine1061,start=g?.statusActivation33627?.start;
 const startedLater=Number(g?.round)>receipt?.round&&g.roomAuthority3300?.round===g.round&&g.roomAuthority3300?.started?.Aldric===true;
 return receipt?.scope===scope(g)&&!startedLater&&(!receipt.start||!start||receipt.start===start)?receipt:null;
}
function holdLineToken(g){
 if(!active(g)||!alive(g,'Aldric'))return null;
 const receipt=holdLineReceipt(g);
 if(g.aldricHoldLine1061)return receipt?JSON.stringify([receipt.scope,receipt.round,receipt.cardUid]):null;
 return g.holdLine===true?JSON.stringify([scope(g),'legacy']):null;
}
function holdLineArmor(g,h){return h==='Aldric'&&holdLineToken(g)?1:0}
function expireHoldLine(g){if(g){g.holdLine=false;delete g.aldricHoldLine1061}}
function preserveHoldLine(from,to,{freshAttempt=false}={}){
 if(freshAttempt||!active(to)||scope(from)!==scope(to)){expireHoldLine(to);return}
 for(const field of ['holdLine','aldricHoldLine1061']){
  if(own(from,field))to[field]=clone(from[field]);else delete to[field];
 }
}
function clearExpiredHoldLine(g){if(g?.aldricHoldLine1061&&!holdLineReceipt(g))expireHoldLine(g)}
function noteHoldLineAttack(g,enemy,target){
 const token=target==='Aldric'&&holdLineToken(g);
 if(token&&enemy)(enemy.enemyState1074??={}).holdLineAttacked1061=token;
}
function holdLineAllowsDeparture(g,enemy,from,{forced=false,cardAllowsDeparture=false}={}){
 if(forced||cardAllowsDeparture||key(pos(g,'Aldric'))!==from)return true;
 const token=holdLineToken(g);
 return !token||enemy.enemyState1074?.holdLineAttacked1061===token;
}
function playHoldLine(g,h,{cardUid,turnHero=g.activeHero,pending=false}={}){
 if(h!=='Aldric'||!alive(g,h)||!active(g)||g.phase!=='Hero Phase'||turnHero!==h||g.passedHeroes32521?.[h])
  return {error:'Only Aldric may play Hold the Line on his active Hero turn.'};
 const S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const blocked=S?.actionError(g);if(blocked)return {error:blocked};
 if(pending)return {error:'Resolve the current prompt first.'};
 const index=(g.heroHand||[]).findIndex(card=>card.uid===cardUid&&card.id==='H001-008'&&card.speed!=='Reaction');
 if(index<0||!cardUid)return {error:'Hold the Line is not in Aldric’s hand.'};
 if(Number(g.actions||0)-Number(g.attackOnlyActions||0)<1)return {error:'Hold the Line needs 1 general Action.'};
 const [card]=g.heroHand.splice(index,1);
 g.actions--;g.difficultPrepared=false;
 if(g.leylineDiscount32517||g.nextCardDiscount){g.leylineDiscount32517=false;g.nextCardDiscount=0}
 (g.heroDiscard??=[]).push(card);
 const prior=holdLineReceipt(g),start=g.statusActivation33627?.start;
 g.holdLine=true;g.aldricHoldLine1061={scope:scope(g),round:Number(g.round||1),cardUid,
  ...(start?{start}:{}),departures:prior?.departures||{},pending:prior?.pending||[],answers:prior?.answers||[]};
 (g.adventureLog??=[]).unshift('Hold the Line: Aldric gains +1 Armor until his next turn. An Enemy sharing his Location must attack him before voluntarily leaving unless another card permits that departure.');
 return {cardId:'H001-008',cost:1,armor:1};
}

const isTotem=p=>p?.type==='totem'&&p.owner==='Asha';
const totems=g=>(Array.isArray(g?.heroCreatedPieces3294)?g.heroCreatedPieces3294:[]).filter(isTotem);
const totemMax=g=>Number(g?.levels?.Asha||1)>=7?3:Number(g?.levels?.Asha||1)>=4?2:1;
const totemCount=g=>Object.values(g?.asc329?.totem||{}).reduce((n,v)=>n+(Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):0),0);
const totemBucket=g=>(g.asc329??={bone:{},totem:{},used:{},turn:{},round:{}}).totem??={};
function reconcileTotems(g){
 if(!g)return [];
 const old=totems(g),hasMap=g.asc329&&own(g.asc329,'totem');if(!hasMap&&!old.length)return [];
 const m=totemBucket(g);
 if(!hasMap)for(const p of old)if(g.tiles?.[p.locationKey])m[p.locationKey]=Number(m[p.locationKey]||0)+1;
 if(!Array.isArray(g.heroCreatedPieces3294))g.heroCreatedPieces3294=[];
 const ids=new Set(g.heroCreatedPieces3294.filter(p=>!isTotem(p)).map(p=>p.id)),rows=[],seen=new Set();
 let seq=Number.isSafeInteger(g.totemSequence1071)?g.totemSequence1071:0;
 const newId=()=>{let id;do{id='HCP-TOTEM-1071-'+(++seq)}while(ids.has(id)||old.some(p=>p.id===id));g.totemSequence1071=seq;return id};
 for(const [k,v]of Object.entries(m)){
  const n=Number(v);if(!g.tiles?.[k]||!Number.isSafeInteger(n)||n<=0){delete m[k];continue}
  m[k]=Math.min(n,4);
  const here=old.filter(p=>p.locationKey===k).slice(0,m[k]);
  while(here.length<m[k])here.push({id:newId(),type:'totem',owner:'Asha',name:'Spirit Totem',label:'Spirit Totem',locationKey:k,hp:null,maxHp:null,data:{},createdRound:Number(g.round||0)});
  for(const p of here){if(typeof p.id!=='string'||!p.id||ids.has(p.id)||seen.has(p.id))p.id=newId();seen.add(p.id);rows.push(p)}
 }
 const wanted=new Set(rows),next=g.heroCreatedPieces3294.filter(p=>!isTotem(p)||wanted.has(p));for(const p of rows)if(!next.includes(p))next.push(p);g.heroCreatedPieces3294=next;return rows;
}
function connectedWithin(g,from,limit=2){
 if(!g.tiles?.[from])return new Map();
 const steps=new Map([[from,0]]),queue=[from],dirs=[['E','W',1,0],['W','E',-1,0],['N','S',0,-1],['S','N',0,1]];
 for(let i=0;i<queue.length;i++){const k=queue[i],d=steps.get(k);if(d>=limit)continue;const [x,y]=k.split(',').map(Number);for(const [side,op,dx,dy]of dirs){const next=(x+dx)+','+(y+dy);if(!steps.has(next)&&g.tiles[k].edges?.[side]&&g.tiles[next]?.edges?.[op]){steps.set(next,d+1);queue.push(next)}}}return steps;
}
function recallOptions(g){const origin=key(pos(g,'Asha')),range=connectedWithin(g,origin);return totems(g).filter(p=>p.locationKey!==origin&&range.has(p.locationKey)&&Number(g.asc329?.totem?.[p.locationKey])>0)}
function preserveTotems(before,next){
 if(!before||!next||scope(before)!==scope(next))return;
 if(!before.asc329?.totem&&!totems(before).length&&!next.asc329?.totem&&!totems(next).length)return;
 reconcileTotems(before);
 if(before.asc329&&own(before.asc329,'totem'))totemBucket(next),next.asc329.totem=clone(before.asc329.totem);
 else if(next.asc329)delete next.asc329.totem;
 next.heroCreatedPieces3294=[...(next.heroCreatedPieces3294||[]).filter(p=>!isTotem(p)),...clone(totems(before))];
 if(own(before,'totemSequence1071'))next.totemSequence1071=before.totemSequence1071;else delete next.totemSequence1071;
}
function playTotem(g,h,args={},context={}){
 if(h!=='Asha'||!alive(g,h)||!active(g)||g.phase!=='Hero Phase'||(args.turnHero??g.activeHero)!==h||g.passedHeroes32521?.[h]||args.pending)return {error:'Only Asha may use a Totem card on her active Hero turn.'};
 const b=body(g,h),S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627,H=typeof module==='object'&&module.exports?require('./healing-summons-rules-33627.js'):globalThis.ascHealingSummonsRules33627;
 const blocked=S?.actionError(b);if(blocked)return {error:blocked};
 const i=(b.hand||[]).findIndex(c=>c.uid===args.cardUid&&['H016-009','H016-014','H016-019'].includes(c.id)&&c.speed!=='Reaction');
 if(i<0||!args.cardUid)return {error:'The chosen Totem card is not in Asha’s hand.'};
 const card=b.hand[i],grand=card.id==='H016-019',recall=card.id==='H016-014',discount=!!(b.leylineDiscount32517||b.nextCardDiscount),cost=Math.max(1,(grand?2:1)-Number(discount)),dest=key(pos(g,h));
 if(!g.tiles?.[dest]||Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return {error:'Asha needs a legal Location and sufficient general Actions.'};
 let source=null;if(recall){source=recallOptions(g).find(p=>p.id===args.pieceId);if(!source)return {error:'Choose an existing Spirit Totem within two connections.'}}
 else if(totemCount(g)>=totemMax(g)+Number(grand))return {error:'Asha is already at her Spirit Totem maximum.'};
 // Only an authored placement or recall changes the canonical Location map.
 const m=totemBucket(g);if(recall){decrement(m,source.locationKey);m[dest]=Number(m[dest]||0)+1;source.locationKey=dest}
 else m[dest]=Number(m[dest]||0)+1;
 reconcileTotems(g);
 b.actions-=cost;b.difficultPrepared=false;if(discount){b.leylineDiscount32517=false;b.nextCardDiscount=0}b.hand.splice(i,1);(b.discard??=[]).push(card);
 if(grand)for(const who of g.partyHeroes||[]){if(!alive(g,who)||key(pos(g,who))!==dest)continue;const unit=body(g,who),wasPresent=S.has(unit,'Inspired');H.grant(g,who,'Inspired',{...context,actor:h},h);S.recordTemporaryApplication(unit,'Inspired',{wasPresent,source:'grand-totem:'+card.uid,round:g.round,duration:'Until the end of your next turn.'})}
 (g.adventureLog??=[]).unshift(card.name+': Spirit Totem '+(recall?'recalled to ':'placed at ')+(g.tiles[dest].name||dest)+'.');
 return {cardId:card.id,cost,locationKey:dest,totemCount:totemCount(g),recall};
}
function adoptPhaseBones(before,next){if(!before||!next||scope(before)!==scope(next))return;const gone=new Set([...retired(before),...retired(next)]);for(const p of pieces(before))if(!pieces(next).some(q=>q.id===p.id))gone.add(p.id);if(gone.size)next.boneRetired1071=[...gone].slice(-500);if(Number.isSafeInteger(before.boneServantSequence1071))next.boneServantSequence1071=Math.max(before.boneServantSequence1071,Number(next.boneServantSequence1071||0))}

return {totems,totemMax,totemCount,reconcileTotems,recallOptions,preserveTotems,playTotem,adoptPhaseBones,HP,ARMOR,maxBones,isBone,pieces,total,reconcile,place,move,remove,boneProtectionOptions,boneProtectionChoices,useBoneProtection,boneStatusReaction,target,engaged,damage,spiritWolfTarget,damageSpiritWolf,preserveBones,validatePhaseBones,standActive,standBonus,canRedirect,expireStand,copyStand,preserveStand,playStand,
 holdLineOp,holdLineReceipt,holdLineArmor,expireHoldLine,clearExpiredHoldLine,preserveHoldLine,noteHoldLineAttack,holdLineAllowsDeparture,playHoldLine};
});
