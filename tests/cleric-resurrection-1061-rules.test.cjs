'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rules=require('../public/cleric-resurrection-1061.js');
const stash=require('../public/party-stash-rules-1061.js');
const transition=require('../public/quest-transition-rules-33626.js');
const {downtime,temple}=rules.services;
const item=(kind,id,qty=1)=>({key:`${kind}:${id}`,kind,id,qty});

function city(){
 return {phase:'Hero Phase',round:3,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  hp:10,maxHp:12,hero:{x:1,y:0},actions:2,conditions:[],
  lyra:{x:0,y:0,hp:0,maxHp:11,actions:3,attackOnlyActions:1,conditions:[]},
  lyraDeck:[{id:'H002-001',uid:'kept-deck'}],lyraHand:[{id:'H002-002',uid:'kept-hand'}],lyraDiscard:[],
  levels:{Aldric:2,Lyra:4},xp:{Aldric:220,Lyra:640},gold:500,
  campaign:{instanceId32537:'cleric-fixture',activeEvent:'WE005',currentQuest:'Q014',day:1,downtime:false,
   questStatus:{Q014:'Available'},history:[],heroFates:{Lyra:{status:'Lost',quest:'Q014',day:1}}},
  inventory:{Aldric:[item('loot','LT002')],Lyra:[item('loot','LT032',2)]},
  equipped:{Aldric:{Accessory:[]},Lyra:{Weapon:'EQ001',Accessory:['EQ097']}},
  tiles:{'0,0':{id:'L069',name:'Low Ward',revealed:true,enemies:[]},
   '1,0':{id:'L067',name:'Temple Square',revealed:true,visited:true,enemies:[]}},
  questTransitionAuthority33626:{epoch:8}};
}

function endAttempt(game){
 const row={quest:'Q014',event:'WE005',day:1,outcome:'Failed'};
 Object.assign(game.campaign,{downtime:true,lastQuestOutcome:row,history:[row],questStatus:{Q014:'Failed'}});
}

const buy=(game,actor,offer,commandId='cleric-visit')=>rules.resurrect(game,actor,
 {serviceId:offer.serviceId,offerId:offer.id},{commandId});

test('L067 Cleric settles actual lost copy custody and restores the same Hero for 50 Gold per recorded Level',()=>{
 const game=city(),before=structuredClone(game);
 const [offer]=rules.offers(game,'Aldric',{serviceId:temple});
 assert.ok(offer);
 assert.deepEqual({...offer,id:null},{id:null,hero:'Lyra',serviceId:'L067',serviceName:'Temple Square Cleric',
  locationKey:'1,0',level:4,xp:640,price:200,affordable:true});
 assert.deepEqual(game,before);
 const outcome=buy(game,'Aldric',offer);
 assert.equal(outcome.error,undefined);
 assert.equal(outcome.goldSpent,200);
 assert.deepEqual(game.levels,before.levels);
 assert.deepEqual(game.xp,before.xp);
 assert.deepEqual(game.lyraHand,before.lyraHand);
 assert.deepEqual(game.lyraDeck,before.lyraDeck);
 assert.deepEqual(game.lyraDiscard,before.lyraDiscard);
 assert.deepEqual(game.lyra,{x:1,y:0,hp:11,maxHp:11,actions:0,attackOnlyActions:0,conditions:[]});
 assert.equal(game.actions,before.actions);
 assert.equal(game.gold,300);
 assert.deepEqual(game.campaign.heroFates.Lyra,{status:'Active',quest:'Q014',day:1});
 assert.deepEqual(game.inventory.Lyra,[]);
 assert.deepEqual(game.equipped.Lyra,{Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]});
 const ledger=stash.snapshot(game),death=ledger.receipts[outcome.deathReceiptKey];
 assert.equal(death.heroInstance,1);
 assert.equal(death.level,4);
 assert.equal(death.xp,640);
 assert.deepEqual(ledger.items.map(row=>row.item),[item('loot','LT032',2),item('equipment','EQ001'),item('equipment','EQ097')]);
 assert.deepEqual(ledger.replacements,{});
 const saved=structuredClone(game);
 assert.deepEqual(buy(game,'Aldric',offer),{...outcome,duplicate:true});
 assert.ok(buy(game,'Aldric',offer,'new-command').error);
 assert.ok(buy(game,'Lyra',offer).error);
 assert.deepEqual(game,saved);
});

test('a second active death in one attempt receives its own receipt and cannot replay a prior offer',()=>{
 const game=city();
 const [one]=rules.offers(game,'Aldric',{serviceId:temple}),first=buy(game,'Aldric',one);
 game.lyra.hp=0;
 game.campaign.heroFates.Lyra={status:'Lost',quest:'Q014',day:1};
 game.inventory.Lyra=[item('loot','LT001')];
 const [two]=rules.offers(game,'Aldric',{serviceId:temple});
 assert.notEqual(two.id,one.id);
 assert.ok(buy(game,'Aldric',one,'unsettled-second-death').error);
 const second=buy(game,'Aldric',two,'second-death');
 assert.equal(second.error,undefined);
 assert.notEqual(second.deathReceiptKey,first.deathReceiptKey);
 const ledger=stash.snapshot(game);
 assert.equal(ledger.heroInstances.Lyra,1);
 assert.equal(Object.keys(ledger.receipts).length,2);
 assert.equal(game.gold,100);
 game.lyra.hp=0;
 game.campaign.heroFates.Lyra={status:'Lost',quest:'Q014',day:1};
 endAttempt(game);
 Object.assign(game.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'cleric-fixture'});
 assert.equal(transition.settlePermanentDeaths(game).changed,true);
 assert.equal(Object.keys(stash.snapshot(game).receipts).length,3);
 assert.deepEqual(game.campaign.heroFates.Lyra.deathReceiptId,'["WE005","Q014",1,1]');
});

test('all-dead solo Downtime can restore a settled permanent loss before replacement',()=>{
 const game=city();
 game.partyHeroes=['Aldric'];
 game.hp=0;
 game.campaign.heroFates={Aldric:{status:'Lost',quest:'Q014',day:1}};
 game.equipped.Aldric.Weapon='EQ004';
 endAttempt(game);
 Object.assign(game.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'cleric-fixture'});
 assert.equal(transition.settlePermanentDeaths(game).changed,true);
 const ledger=stash.snapshot(game),[offer]=rules.offers(game,'Aldric',{serviceId:downtime});
 assert.equal(offer.price,100);
 const result=buy(game,'Aldric',offer);
 assert.equal(result.error,undefined);
 assert.equal(game.hp,12);
 assert.deepEqual(stash.snapshot(game),ledger);
 const carry=transition.canonicalResources(game,'Q014');
 assert.deepEqual(carry.replacements,[]);
 assert.equal(carry.values.xp.Aldric,220);
 assert.equal(carry.values.levels.Aldric,2);
 assert.deepEqual(carry.values.inventory.Aldric,[]);
 assert.equal(carry.values.equipped.Aldric.Weapon,null);
});

test('a legacy finished attempt can recover an unsettled original, while a replacement or campaign end cannot use its offer',()=>{
 const game=city();endAttempt(game);
 const [offer]=rules.offers(game,'Aldric',{serviceId:downtime});
 for(const modify of [trial=>trial.campaign.campaignEnded=true,
  trial=>trial.campaign.heroFates.Lyra.status='Replacement',trial=>trial.campaign.heroFates.Lyra.status='Downed',
  trial=>trial.campaign.heroFates.Lyra.deathReceiptId='an-unverified-receipt',
  trial=>trial.campaign.lastQuestOutcome.day=2]){
  const trial=structuredClone(game);modify(trial);
  const state=structuredClone(trial);
  assert.ok(buy(trial,'Aldric',offer).error);
  assert.deepEqual(trial,state);
 }
 const result=buy(game,'Aldric',offer);
 assert.equal(result.error,undefined);
 assert.equal(stash.snapshot(game).receipts[result.deathReceiptKey].deathReceiptId,'["WE005","Q014",1,1]');
});

test('older authorized Downtime with a settled current death receipt can restore without its history row',()=>{
 const game=city();endAttempt(game);
 Object.assign(game.campaign,{masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'cleric-fixture'});
 assert.equal(transition.settlePermanentDeaths(game).changed,true);
 const settled=stash.snapshot(game);
 delete game.campaign.history;
 const [offer]=rules.offers(game,'Aldric',{serviceId:downtime});
 assert.equal(offer.price,200);
 assert.equal(buy(game,'Aldric',offer).error,undefined);
 assert.deepEqual(stash.snapshot(game),settled);
});

test('a legacy revived Hero keeps the original and carries the authorized Stash and receipt into the next Quest',()=>{
 const game=city();endAttempt(game);
 const [offer]=rules.offers(game,'Aldric',{serviceId:downtime});
 const restored=buy(game,'Aldric',offer);
 assert.ok(restored.deathReceiptKey);
 assert.equal(rules.hasReceipt(game),true);
 const opening={campaign:{instanceId32537:game.campaign.instanceId32537,currentQuest:'Q015'}};
 const carry=transition.applySetupFates(game,opening,'Q015');
 assert.deepEqual(carry.replacements,[]);
 assert.equal(opening.campaign.heroFates.Lyra.status,'Active');
 assert.equal(carry.values.levels.Lyra,4);
 assert.equal(carry.values.xp.Lyra,640);
 assert.deepEqual(carry.values.inventory.Lyra,[]);
 assert.deepEqual(opening.campaign.partyStash1061,game.campaign.partyStash1061);
 assert.deepEqual(opening.campaign[rules.field],game.campaign[rules.field]);
 assert.equal(opening.campaign.masterworksDowntime1061,undefined);
});

test('Cleric pricing caps eligibility at the last printed Hero level without changing stored experience',()=>{
 const game=city();game.levels.Lyra=16;game.xp.Lyra=13500;
 const [offer]=rules.offers(game,'Aldric',{serviceId:temple});
 assert.equal(offer.price,800);
 assert.equal(offer.affordable,false);
 game.levels.Lyra=17;
 assert.deepEqual(rules.offers(game,'Aldric',{serviceId:temple}),[]);
});

test('city permissions, stale progression and insufficient Party Gold preserve the entire original state',()=>{
 const game=city(),[offer]=rules.offers(game,'Aldric',{serviceId:temple});
 for(const modify of [trial=>trial.hero.x=0,trial=>trial.tiles['1,0'].faceDown=true,
  trial=>trial.tiles['1,0'].enemies.push({hp:1}),trial=>trial.tiles['1,0'].servicesSuspended=true,
  trial=>trial.campaign.serviceAccess={L067:false},trial=>trial.campaign.commercePermitted=false,
  trial=>trial.campaign.factionReputation3342={crownWatch:-3},trial=>trial.gold=199,
  trial=>trial.phase='Enemy Phase',trial=>trial.levels.Lyra=5,trial=>trial.xp.Lyra=645,
  trial=>trial.roomAuthority3300={turnHero:'Lyra',activationSeq:1}]){
  const trial=structuredClone(game);modify(trial);
  const state=structuredClone(trial);
  assert.ok(buy(trial,'Aldric',offer).error);
  assert.deepEqual(trial,state);
 }
 game.gold=199;
 assert.equal(rules.offers(game,'Aldric',{serviceId:temple})[0].affordable,false);
});

test('Q022 requires the saved Temple Square in this attempt and honors its completed aftermath record',()=>{
 const game=city();
 Object.assign(game.campaign,{currentQuest:'Q022',activeEvent:'WE008',questStatus:{Q022:'Available'},
  genericQuest:{id:'Q022',flags:{saved:{}}},c2SavedDistricts:{'Temple Square':true}});
 game.campaign.heroFates.Lyra.quest='Q022';
 assert.deepEqual(rules.offers(game,'Aldric',{serviceId:temple}),[],'historic district access cannot open an active retry');
 game.campaign.genericQuest.flags.saved.L067=true;
 assert.equal(rules.offers(game,'Aldric',{serviceId:temple})[0].hero,'Lyra');
 delete game.campaign.genericQuest;
 game.campaign.questStatus.Q022='Completed';
 game.campaign.afterQuestExplore32920={active:true,quest:'Q022'};
 game.campaign.lastQuestOutcome={outcome:'Completed',quest:'Q022',day:1};
 game.campaign.day=2;
 assert.equal(rules.offers(game,'Aldric',{serviceId:temple})[0].hero,'Lyra');
});

test('the paid resurrection ledger follows only the same canonical campaign',()=>{
 const game=city(),[offer]=rules.offers(game,'Aldric',{serviceId:temple});
 assert.equal(buy(game,'Aldric',offer).error,undefined);
 const next=structuredClone(game);delete next.campaign[rules.field];
 rules.preserve(game,next);
 assert.deepEqual(next.campaign[rules.field],game.campaign[rules.field]);
 next.campaign.instanceId32537='new-campaign';
 rules.preserve(game,next);
 assert.equal(next.campaign[rules.field],undefined);
});
