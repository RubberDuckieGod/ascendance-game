/* Search rewards and their printed Encounter Deck inspections. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627,
  ()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061);
 if(node)module.exports=api;else root.ascSearchGoldRewards1061=api;
})(globalThis,(locationRules,firstVisit)=>{
'use strict';
const cards=Object.freeze({
 SD002:{name:'Forgotten Coin Purse',gold:15,loot:0,eligible:['Any']},
 SD007:{name:'Buried Strongbox',gold:30,loot:1,eligible:['Ruins','Road','Battlefield']},
 SD011:{name:'Collapsed Cart',gold:10,loot:1,eligible:['Road','River','Marsh']},
 SD013:{name:'Ancient Coin',gold:25,loot:0,eligible:['Ruins','Crypt','Shrine']},
 SD014:{name:"Smuggler's Stash",gold:25,loot:1,eligible:['Road','Cave','Ruins'],beforeTravel:true},
 SD023:{name:'Crumbling Wall Niche',gold:15,loot:0,eligible:['Ruins','Fortress','Crypt']},
 SD025:{name:'Abandoned Goblin Satchel',gold:20,loot:0,eligible:['Goblin Structure','Goblin Camp','Forest'],inspect:'optional'},
 SD028:{name:'Sealed Coffer',gold:25,loot:2,eligible:['Fortress','Vault','Ruins']},
 SD029:{name:'Stolen Village Goods',gold:25,loot:1,eligible:['Goblin Camp','Fortress','Mine']},
 SD041:{name:'Trail Signs',gold:0,loot:0,eligible:['Forest','Road','Hills'],inspect:'top'},
 SD086:{name:'Signs of the Uprising',gold:10,loot:0,eligible:['Any Outdoor'],inspect:'early'},
 SD093:{name:'Supply Route',gold:20,loot:0,eligible:['Road','Goblin Camp','Mine']},
 SD094:{name:"Chieftain's Orders",gold:10,loot:0,eligible:['Fortress','Goblin Camp'],inspect:'reorder'},
 SD097:{name:"Merchant's Ledger",gold:15,loot:0,eligible:['Road','Settlement','Goblin Camp']},
 SD099:{name:'Evidence of the Goblin King',gold:30,loot:1,eligible:['Fortress','Goblin Stronghold']},
});
// Retain the printed tags for saves and early tile templates that omit Location Keywords.
const ancientOrRuins=new Set('L005 L011 L017 L032 L035 L039 L060 L063 L072 L082 L084 L085 L086 L087 L092 L098 L100 L101 L102 L104 L147 L152 L189 L196 L210 L219'.split(' '));
const sacred=new Set('L014 L059 L067 L079 L083 L107 L113 L123 L129 L142 L145 L153 L154 L155 L166 L188 L204'.split(' '));
const handles=id=>Object.hasOwn(cards,id);
const beforeTravel=id=>cards[id]?.beforeTravel===true;
const discardsSearch=id=>id===spoilsId||handles(id);
const words=(...fields)=>new Set(fields.flat().filter(Boolean).flatMap(field=>String(field).split(';')).map(word=>word.trim().toLowerCase()));
const spoilsId='SD017';
const spoilsEligible=tile=>{
 const traits=words(tile?.terrain,tile?.type,tile?.traits,tile?.keywords,tile?.poi,tile?.resources);
 return ['battlefield','plains','ruins'].some(term=>traits.has(term));
};
const spoilsChoice=choice=>choice==='gold'||choice==='equipment';
function awardSpoils(game,hero,choice,random=Math.random){
 if(!spoilsChoice(choice))return null;
 if(choice==='gold'){
  game.gold=Number(game.gold||0)+30;
  return {gold:30};
 }
 const stock=firstVisit().ordinaryRewardEquipment(game);
 const selected=stock.length?stock[Math.floor(random()*stock.length)]:null;
 if(!selected)return {drawn:null,kept:false};
 const kept=selected.rarity==='Common';
 if(kept)firstVisit().drawRewardEquipment(game,hero,()=>0,[selected]);
 return {drawn:selected.id,kept};
}
function eligible(id,tile){
 if(!handles(id)||!tile)return false;
 const locationTerms=words(tile.terrain,tile.type,tile.traits,tile.keywords,tile.poi,tile.resources);
 return cards[id].eligible.some(term=>term==='Any'||(term==='Any Outdoor'?words(tile.traits).has('outdoor'):locationTerms.has(term.toLowerCase())));
}
function inspect(g,id){
 const early=['WE001','WE002'].includes(g.campaign?.activeEvent);
 const mode=cards[id]?.inspect;
 const limit=mode==='reorder'?3:mode&&(mode!=='early'||early)?1:0;
 const top=g.encDeck?.slice(0,limit);
 return top?.length?{mode,names:top.map(card=>card.name),expected:JSON.stringify(top)}:null;
}
function applyInspection(g,id,choice){
 if(cards[id]?.inspect==='optional'&&choice?.action==='skip')return true;
 const current=inspect(g,id);
 if(!current)return !choice;
 if(choice?.expected!==current.expected)return false;
 if(current.mode!=='reorder'){
  if(!['keep','bottom'].includes(choice.action))return false;
  if(choice.action==='bottom')g.encDeck.push(g.encDeck.shift());
  return true;
 }
 const order=choice.order,count=current.names.length;
 if(!Array.isArray(order)||order.length!==count||new Set(order).size!==count||
    order.some(index=>!Number.isInteger(index)||index<0||index>=count))return false;
 const top=order.map(index=>g.encDeck[index]);
 g.encDeck.splice(0,count,...top);
 return true;
}
function stonebrookUnderAttack(g){
 if(locationRules().q001Active(g))return true;
 const campaign=g.campaign,quest=campaign?.genericQuest;
 // Q008 starts Bombardment when a Siege Engine is placed and ends it with the Quest.
 return campaign?.currentQuest==='Q008'&&!campaign.downtime&&!campaign.campaignEnded&&
  (campaign.questStatus?.Q008??'Available')==='Available'&&quest?.id==='Q008'&&!quest.resolved&&
  Number(quest.counters?.engines)>0&&Number(quest.counters?.wall)>0;
}
function plan(g,id,tile){
 if(!handles(id)||!tile)return null;
 const {name}=cards[id];
 let {gold,loot}=cards[id];
 const tags=words(tile.traits,tile.keywords);
 const ancient=ancientOrRuins.has(tile.id)||tags.has('ancient')||tags.has('ruins');
 if(id==='SD013'&&(ancient||sacred.has(tile.id)||tags.has('sacred')))gold+=10;
 if(id==='SD023'){
  const locationTypes=words(tile.terrain,tile.type);
  if(ancient||locationTypes.has('ancient')||locationTypes.has('ruins'))loot++;
 }
 if(id==='SD029'&&stonebrookUnderAttack(g))gold+=10;
 if(id==='SD097'&&locationRules().q002Active(g))gold+=10;
 return {cardId:id,name,gold,loot};
}
function award(g,id,tile,drawLoot,recordGold){
 const result=plan(g,id,tile);
 if(!result)return null;
 if(result.gold){
  g.gold=Number(g.gold||0)+result.gold;
  recordGold?.(result);
 }
 const loot=[];
 for(let n=0;n<result.loot;n++)loot.push(drawLoot()?.itemId??null);
 return {...result,loot};
}
function drawHeroCards(g,id,draw){
 if(id!=='SD099'||g.campaign?.activeEvent!=='WE004')return null;
 return (g.partyHeroes??[]).map(hero=>({hero,drawn:draw(hero)}));
}
return {handles,beforeTravel,discardsSearch,eligible,inspect,applyInspection,plan,award,drawHeroCards,
 spoilsId,spoilsEligible,spoilsChoice,awardSpoils};
});
