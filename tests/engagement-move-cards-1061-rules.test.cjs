'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/healing-summons-rules-33627.js');
const status=require('../public/status-rules-33627.js');

const movementCards=[['Malachar','H011-013','Blink'],['Veyra','H013-013','Shadow Step'],['Lucien','H015-011','Fancy Footwork']];
function fixture(hero,cardId,{actions=3}={}){
 const card=uid=>({id:cardId,uid,name:rules.CARDS[cardId].name,cost:1,category:'Movement',speed:'Action'});
 return {phase:'Hero Phase',round:3,activeHero:hero,partyHeroes:[hero,'Aldric'],hero:{x:0,y:0},hp:10,levels:{[hero]:1},
  campaign:{currentQuest:'Q003',activeEvent:'WE001'},heroRuntimeStates:{
   [hero]:{x:0,y:0,hp:8,maxHp:10,actions,conditions:[],hand:[card('first'),card('second')],deck:[],discard:[]}},
  tiles:{'0,0':{id:'L001',name:'Forest Path',edges:{E:true},visited:true,enemies:[{id:'E001',hp:5}]},
   '1,0':{id:'L002',name:'Dense Woods',revealed:true,edges:{W:true,E:true},enemies:[]},
   '2,0':{id:'L004',name:'River Crossing',revealed:true,edges:{W:true},enemies:[]}}};
}
const play=(game,hero,cardId,args={})=>rules.playCard(game,hero,{cardId,cardUid:'second',tileKey:'1,0',...args},{commandId:'movement-card-proof'});
const custody=g=>{const u=g.heroRuntimeStates[g.activeHero];return [u.actions,u.x,u.y,u.hand.map(row=>row.uid),u.discard.map(row=>row.uid)];};

for(const [hero,cardId,name] of movementCards)test(`${cardId} direct ${name} spends its selected physical copy and waives only Engagement`,()=>{
 const g=fixture(hero,cardId),before=custody(g),u=g.heroRuntimeStates[hero];
 assert.deepEqual(rules.ordinaryFreeMoves1061(g,hero),[]);
 assert.deepEqual(rules.moveCardDestinations(g,hero,cardId).map(row=>row.key),['1,0']);
 assert.match(play(g,hero,cardId,{tileKey:'2,0'}).error,/legal connected revealed/);
 assert.match(play(g,hero,cardId,{cardUid:'nonexistent'}).error,/actual/);
 g.tiles['1,0'].revealed=false;
 assert.match(play(g,hero,cardId).error,/legal connected revealed/);
 g.tiles['1,0'].revealed=true;g.tiles['1,0'].sealed=true;
 assert.match(play(g,hero,cardId).error,/legal connected revealed/);
 delete g.tiles['1,0'].sealed;u.conditions=['Rooted'];
 assert.match(play(g,hero,cardId).error,/legal connected revealed/);
 u.conditions=[];u.attackOnlyActions=3;
 assert.match(play(g,hero,cardId).error,/legal connected revealed/);
 u.attackOnlyActions=0;
 assert.deepEqual(custody(g),before);
 const moved=play(g,hero,cardId);
 assert.deepEqual([moved.cardId,moved.cardUid,moved.cost,moved.tileKey],[cardId,'second',1,'1,0']);
 assert.deepEqual(moved.enemyEntries1074,[{hero,fromKey:'0,0',toKey:'1,0'}]);
 assert.equal(moved.entryReceipt.firstVisit1063,true);
 assert.deepEqual(custody(g),[2,1,0,['first'],['second']]);
 assert.deepEqual([g.tiles['0,0'].enemies[0].hp,g.hero.x,g.hero.y],[5,0,0]);
 assert.equal(u.movedTurn,true);assert.equal(u.movedRound,3);
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(custody(saved),custody(g));
 assert.equal(rules.completeEntry(saved,hero,{tileKey:'1,0',entryId:moved.entryReceipt.id}).completed,true);
 assert.equal(saved.tiles['1,0'].visited,true);
 assert.equal(saved.healingEntries33627[hero],undefined);
});

test('H011-013 H013-013 H015-011 direct keeps a paid Cave-In departure and the chosen Foggy Meadow benefit',()=>{
 for(const [hero,cardId] of movementCards){
  const g=fixture(hero,cardId,{actions:1}),u=g.heroRuntimeStates[hero],origin=g.tiles['0,0'];
  Object.assign(origin,{id:'L018',name:'Abandoned Mine',rubbleSearch:true,rubble1058:true,
   rubbleIntroducedDifficultTerrain1058:true,traits:['Mine','Difficult Terrain']});
  Object.assign(g.tiles['1,0'],{id:'L026',name:'Crystal Cavern'});
  Object.assign(g.campaign,{currentQuest:'Q009',activeEvent:'WE003'});
  const before=custody(g);
  assert.match(play(g,hero,cardId).error,/full movement costs/);
  assert.deepEqual(custody(g),before);assert.equal(origin.rubbleSearch,true);
  u.actions=2;
  const move=play(g,hero,cardId);
  assert.deepEqual([move.cost,u.actions,u.x],[2,0,1]);
  assert.equal(origin.rubbleSearch,undefined);assert.equal(origin.rubble1058,undefined);
  assert.deepEqual(origin.traits,['Mine']);

  const meadow=fixture(hero,cardId);Object.assign(meadow.tiles['1,0'],{id:'L043',name:'Foggy Meadow'});
  assert.match(play(meadow,hero,cardId).error,/Foggy Meadow/);
  assert.deepEqual(custody(meadow),[3,0,0,['first','second'],[]]);
  assert.equal(play(meadow,hero,cardId,{entryChoices:{[hero]:{fog:'Hidden'}}}).tileKey,'1,0');
  assert.equal(status.has(meadow.heroRuntimeStates[hero],'Hidden'),true);
  const legacy=fixture(hero,cardId);Object.assign(legacy.tiles['1,0'],{id:'L043',lastHiddenMovementStamp:`3:${hero}`});
  assert.equal(rules.cardMoveFogChoice1061(legacy,hero,legacy.tiles['1,0']),false);
  assert.equal(play(legacy,hero,cardId).tileKey,'1,0');
  assert.equal(legacy.heroRuntimeStates[hero].locationArmorBuff,undefined);
 }
});

test('H011-013 H013-013 direct Arcane movement preserves exact first-card equipment discounts and their receipts',()=>{
 for(const [hero,cardId] of movementCards.slice(0,2)){
  for(const [weapon,field,receipt] of [['EQ061','apprenticeStaffUsedEncounter32611','QUEST:Q003'],
   ['EQ067','archmageStaffRound32612',3],['EQ074','wandTimeEncounter32612','road-ambush']]){
   const g=fixture(hero,cardId,{actions:1}),unit=g.heroRuntimeStates[hero];
   g.equipped={[hero]:{Weapon:weapon}};
   if(weapon==='EQ074'){
    g.activeEncounter320={token:'road-ambush'};
    g.tiles['0,0'].enemies[0].encounterToken='road-ambush';
   }
   assert.match(play(g,hero,cardId,{tileKey:'2,0'}).error,/legal connected revealed/);
   assert.equal(unit[field],undefined);
   const first=play(g,hero,cardId);
   assert.deepEqual([first.cost,unit.actions,unit[field]],[0,1,receipt],weapon);
   assert.equal(rules.completeEntry(g,hero,{tileKey:'1,0',entryId:first.entryReceipt.id}).completed,true);
   const second=play(g,hero,cardId,{cardUid:'first',tileKey:'0,0'});
   assert.deepEqual([second.cost,unit.actions,unit[field]],[1,0,receipt],weapon);
  }
  const scoped=fixture(hero,cardId,{actions:0}),unit=scoped.heroRuntimeStates[hero];
  unit.arcaneConduitFreeCard32612='second';
  assert.deepEqual(rules.moveCardDestinations(scoped,hero,cardId,'first'),[]);
  assert.deepEqual(rules.moveCardDestinations(scoped,hero,cardId,'second').map(row=>row.key),['1,0']);
  assert.equal(play(scoped,hero,cardId).cost,0);
  assert.equal(unit.arcaneConduitFreeCard32612,undefined);
 }
 const martial=fixture('Lucien','H015-011',{actions:1});
 martial.equipped={Lucien:{Weapon:'EQ067'}};
 assert.equal(play(martial,'Lucien','H015-011').cost,1);
 assert.equal(martial.heroRuntimeStates.Lucien.archmageStaffRound32612,undefined);
});

const vaultId='H015-012',vaultHero='Lucien',vaultUid='actual-printed-vault';
function vaultFixture(actions=2){
 const game=fixture(vaultHero,'H015-011',{actions});
 const unit=game.heroRuntimeStates[vaultHero];
 unit.hand=[{id:vaultId,name:'Vault',uid:vaultUid,cost:1,category:'Movement',speed:'Action'}];
 Object.assign(game.campaign,{currentQuest:'Q010',activeEvent:'WE004'});
 Object.assign(game.tiles['0,0'],{id:'L018',name:'Abandoned Mine',enemies:[],rubbleSearch:true,rubble1058:true,
  rubbleIntroducedDifficultTerrain1058:true,traits:['Mine','Difficult Terrain']});
 Object.assign(game.tiles['1,0'],{id:'L031',name:'Goblin Mines'});
 Object.assign(game.tiles['2,0'],{id:'L012',name:'Cave Entrance'});
 return game;
}
const playVault=(game,extra={})=>rules.playCard(game,vaultHero,
 {cardId:vaultId,cardUid:vaultUid,tileKey:'1,0',...extra},{commandId:'paid-vault'});
const continueVault=(game,choiceId,tileKey)=>rules.resolveChoice(game,vaultHero,{choiceId,tileKey},
 {commandId:'continued-vault'});
const clearVaultEntry=(game,move)=>rules.completeEntry(game,vaultHero,{tileKey:move.tileKey,entryId:move.entryReceipt.id});
test('H015-012 direct Vault pays Cave-In once and finishes a saved second crossing outside its start',()=>{
 const game=vaultFixture(),origin=game.tiles['0,0'];
 const first=playVault(game);
 assert.equal(first.error,undefined,first.error);
 assert.deepEqual([first.cardUid,first.cost,first.tileKey],[vaultUid,2,'1,0']);
 assert.deepEqual(custody(game),[0,1,0,[],[vaultUid]]);
 assert.equal(origin.rubbleSearch,undefined);
 assert.equal(origin.rubble1058,undefined);
 assert.deepEqual(origin.traits,['Mine']);
 const [choice]=rules.passiveChoices(game,vaultHero);
 assert.equal(choice.cardUid,vaultUid);
 assert.match(continueVault(game,choice.id,'2,0').error,/current Location/);
 const restored=JSON.parse(JSON.stringify(game));
 assert.equal(clearVaultEntry(restored,first).completed,true);
 assert.deepEqual(rules.secondMoveCardDestinations1061(restored,vaultHero,choice).map(move=>move.key),['2,0']);
 assert.match(continueVault(restored,choice.id,'0,0').error,/legal connected/);
 assert.deepEqual(custody(restored),[0,1,0,[],[vaultUid]]);
 const second=continueVault(restored,choice.id,'2,0');
 assert.deepEqual([second.cost,second.tileKey],[0,'2,0']);
 assert.deepEqual(custody(restored),[0,2,0,[],[vaultUid]]);
 assert.equal(restored.heroRuntimeStates[vaultHero].nextAttackBonus,1);
 assert.equal(clearVaultEntry(restored,second).completed,true);
 assert.match(continueVault(restored,choice.id,'2,0').error,/current/);
});

test('H015-012 direct Vault keeps its exact card and Rubble when the first crossing is refused',()=>{
 const game=vaultFixture(1),origin=game.tiles['0,0'],before=custody(game);
 assert.match(playVault(game).error,/full movement costs/);
 assert.deepEqual(custody(game),before);
 assert.equal(origin.rubbleSearch,true);
 game.heroRuntimeStates[vaultHero].actions=2;
 origin.enemies=[{id:'E001',hp:6}];
 assert.match(playVault(game).error,/full movement costs/);
 origin.enemies=[];
 origin.edges.E={blocked:true};
 assert.match(playVault(game).error,/full movement costs/);
 origin.edges.E=true;
 assert.match(playVault(game,{cardUid:'other-vault'}).error,/actual Vault/);
 assert.equal(origin.rubbleSearch,true);
 assert.deepEqual(custody(game),[2,0,0,[vaultUid],[]]);
 const first=playVault(game);
 assert.equal(clearVaultEntry(game,first).completed,true);
 const [choice]=rules.passiveChoices(game,vaultHero);
 assert.equal(continueVault(game,choice.id,null).declined,true);
 assert.deepEqual(custody(game),[0,1,0,[],[vaultUid]]);
});

const danceHero='Cassian',danceId='H008-016',danceUid='actual-dancing-footwork';
function dancingFixture(caveCrossing,actions=2){
 const g=fixture(danceHero,'H011-013',{actions});
 const unit=g.heroRuntimeStates[danceHero],mineKey=caveCrossing==='first'?'0,0':'1,0';
 unit.hand=[{id:danceId,name:'Dancing Footwork',uid:danceUid,cost:1,category:'Movement',speed:'Action'}];
 Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004'});
 Object.assign(g.tiles['0,0'],{id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine']});
 Object.assign(g.tiles['1,0'],{id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine'],
  enemies:[{id:'E001',hp:5}]});
 Object.assign(g.tiles['2,0'],{id:'L012',name:'Cave Entrance',terrain:'Cave'});
 Object.assign(g.tiles[mineKey],{id:'L018',name:'Abandoned Mine',terrain:'Mine',rubbleSearch:true,rubble1058:true,
  rubbleIntroducedDifficultTerrain1058:true,traits:['Underground','Mine','Difficult Terrain']});
 return {g,unit,mineKey};
}
const dance=(g,args={})=>rules.playCard(g,danceHero,
 {cardId:danceId,cardUid:danceUid,tileKey:'1,0',...args},{commandId:'paid-dancing-footwork'});
const finishDanceEntry=(g,result)=>rules.completeEntry(g,danceHero,{tileKey:result.tileKey,entryId:result.entryReceipt.id});
const danceNext=(g,q,tileKey)=>rules.resolveChoice(g,danceHero,{choiceId:q.id,tileKey},{commandId:'dancing-footwork-next'});
for(const crossing of ['first','second'])test(`H008-016 direct Dancing Footwork ignores Engagement twice and pays Cave-In on its ${crossing} departure`,()=>{
 const {g,mineKey}=dancingFixture(crossing),firstTax=Number(crossing==='first'),mine=g.tiles[mineKey];
 assert.deepEqual(rules.ordinaryFreeMoves1061(g,danceHero),[]);
 assert.deepEqual(rules.moveCardDestinations(g,danceHero,danceId,danceUid).map(m=>[m.key,m.cost]),[['1,0',firstTax]]);
 const first=dance(g);
 assert.equal(first.error,undefined,first.error);
 assert.deepEqual([first.cardUid,first.cost,first.tileKey],[danceUid,1+firstTax,'1,0']);
 assert.equal(first.entryReceipt,null);
 assert.equal(!!mine.rubbleSearch,crossing==='second');
 assert.equal(rules.moveCardSettlementPending1061(g,danceHero),true);
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(custody(saved),[1-firstTax,1,0,[],[danceUid]]);
 const [q]=rules.passiveChoices(saved,danceHero);
 assert.equal(q.type,'dancingFootworkSecond1061');
 assert.equal(rules.moveCardSettlementPending1061(saved,danceHero),true);
 assert.deepEqual(rules.ordinaryFreeMoves1061(saved,danceHero),[]);
 const moves=rules.secondMoveCardDestinations1061(saved,danceHero,q);
 assert.deepEqual(moves.map(m=>[m.key,m.cost]),[['0,0',1-firstTax],['2,0',1-firstTax]]);
 const declined=structuredClone(saved);
 assert.equal(danceNext(declined,q,null).declined,true);
 assert.deepEqual(custody(declined),[1-firstTax,1,0,[],[danceUid]]);
 assert.equal(!!declined.tiles[mineKey].rubbleSearch,crossing==='second');
 const returned=structuredClone(saved);
 assert.equal(danceNext(returned,q,'0,0').cost,1-firstTax);
 assert.deepEqual(custody(returned),[0,0,0,[],[danceUid]]);
 const second=danceNext(saved,q,'2,0');
 assert.deepEqual([second.cost,second.tileKey],[1-firstTax,'2,0']);
 assert.equal(second.entryReceipt.dancingFootworkCardUid1061,danceUid);
 assert.equal(rules.moveCardSettlementPending1061(saved,danceHero),true);
 assert.deepEqual(custody(saved),[0,2,0,[],[danceUid]]);
 assert.equal(saved.tiles[mineKey].rubbleSearch,undefined);
 assert.equal(saved.tiles[mineKey].rubble1058,undefined);
 assert.deepEqual(saved.tiles[mineKey].traits,['Underground','Mine']);
 assert.deepEqual(['0,0','1,0'].map(k=>saved.tiles[k].enemies[0].hp),[5,5]);
 assert.equal(finishDanceEntry(saved,second).completed,true);
 assert.equal(rules.moveCardSettlementPending1061(saved,danceHero),false);
 assert.match(danceNext(saved,q,'0,0').error,/current/);
});

test('H008-016 direct Dancing Footwork still requires paid open revealed general movement',()=>{
 const {g,unit}=dancingFixture('first',1),before=custody(g),origin=g.tiles['0,0'],destination=g.tiles['1,0'];
 assert.match(dance(g).error,/full movement costs/);
 assert.deepEqual(custody(g),before);
 unit.actions=2;
 assert.match(dance(g,{tileKey:'2,0'}).error,/legal connected revealed/);
 assert.match(dance(g,{cardUid:'wrong-dancing-footwork'}).error,/actual Dancing Footwork/);
 const card=unit.hand[0];card.cost=0;
 assert.match(dance(g).error,/actual Dancing Footwork/);
 card.cost=1;unit.conditions=['Rooted'];
 assert.match(dance(g).error,/legal connected revealed/);
 unit.conditions=[];origin.edges.E={open:true,blocked:true};
 assert.match(dance(g).error,/legal connected revealed/);
 origin.edges.E=true;destination.faceDown=true;
 assert.match(dance(g).error,/legal connected revealed/);
 assert.deepEqual(custody(g),[2,0,0,[danceUid],[]]);
 assert.equal(origin.rubbleSearch,true);
});

const warpathHero='Garruk',warpathId='H012-015',warpathUid='warpath-1';
function warpathFixture({actions=2,occupied=true}={}){
 const g=fixture(warpathHero,'H011-013',{actions}),origin=g.tiles['0,0'],dest=g.tiles['1,0'];
 g.heroRuntimeStates[warpathHero].hand=['warpath-0',warpathUid].map(uid=>({
  id:warpathId,uid,name:'Warpath',category:'Movement',speed:'Action',cost:1}));
 Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004'});
 Object.assign(origin,{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  rubbleSearch:true,rubble1058:true,rubbleIntroducedDifficultTerrain1058:true,enemies:[]});
 Object.assign(dest,{id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine'],
  enemies:[{id:'E001',name:'Goblin Raider',hp:occupied?6:0,armor:1,conditions:[]}]});
 return g;
}
const warpath=(g,args={})=>rules.playCard(g,warpathHero,{cardId:warpathId,cardUid:warpathUid,tileKey:'1,0',...args},
 {commandId:'paid-warpath'});

test('H012-015 direct Warpath spends one physical copy and adds one to its next Attack this turn',()=>{
 const attack=require('../public/enemy-hero-attack-v1074.js');
 const world=require('../public/enemy-world-v1074.js');
 const g=warpathFixture(),moved=warpath(g);
 assert.equal(moved.error,undefined,moved.error);
 assert.deepEqual([moved.cardUid,moved.cost,moved.tileKey],[warpathUid,2,'1,0']);
 assert.deepEqual(custody(g),[0,1,0,['warpath-0'],[warpathUid]]);
 assert.deepEqual(g.tiles['0,0'].traits,['Underground','Mine']);
 assert.equal(g.tiles['0,0'].rubbleSearch,undefined);
 assert.equal(g.tiles['0,0'].rubble1058,undefined);
 assert.equal(g.healingPassiveChoices33627?.Garruk,undefined);
 const restored=JSON.parse(JSON.stringify(g));
 assert.deepEqual(rules.warpathReceipt1061(restored,warpathHero)?.cardUids,[warpathUid]);
 const otherTurn=structuredClone(restored);otherTurn.activeHero='Aldric';
 assert.equal(rules.takeWarpath1061(otherTurn,warpathHero),0);
 const stale=structuredClone(restored);world.heroEnd(stale,warpathHero);
 assert.equal(stale.warpath1061,undefined);
 const next=structuredClone(restored);next.round++;
 assert.equal(rules.takeWarpath1061(next,warpathHero),0);
 const target=restored.tiles['1,0'].enemies[0],pick={key:'1,0'};
 const first=attack.resolve(restored,warpathHero,pick,{enemy:target});
 const second=attack.resolve(restored,warpathHero,pick,{enemy:target});
 assert.equal(first.attackValue,second.attackValue+1);
 assert.equal(restored.warpath1061,undefined);
 assert.deepEqual(custody(restored),[0,1,0,['warpath-0'],[warpathUid]]);
});

test('H012-015 direct Warpath grants no bonus at an empty site and keeps paid First Visit custody',()=>{
 const g=warpathFixture({occupied:false}),moved=warpath(g);
 assert.equal(moved.error,undefined,moved.error);
 assert.deepEqual([moved.cost,moved.entryReceipt.warpathCardUid1061],[2,warpathUid]);
 assert.equal(rules.warpathReceipt1061(g,warpathHero),null);
 assert.equal(rules.moveCardSettlementPending1061(g,warpathHero),true);
 assert.equal(rules.completeEntry(g,warpathHero,{tileKey:'1,0',entryId:moved.entryReceipt.id}).completed,true);
 assert.equal(rules.moveCardSettlementPending1061(g,warpathHero),false);
});

test('H012-015 direct Warpath requires enough general Actions and an open reciprocal Move out of Engagement',()=>{
 const g=warpathFixture({actions:1}),unit=g.heroRuntimeStates[warpathHero],from=g.tiles['0,0'],to=g.tiles['1,0'];
 assert.match(warpath(g).error,/full movement costs/);
 unit.actions=2;unit.attackOnlyActions=1;
 assert.match(warpath(g).error,/full movement costs/);
 unit.attackOnlyActions=0;
 assert.match(warpath(g,{cardUid:'wrong-warpath'}).error,/actual Warpath/);
 assert.match(warpath(g,{tileKey:'2,0'}).error,/legal connected/);
 from.enemies=[{id:'E001',hp:5}];
 assert.match(warpath(g).error,/legal connected/);
 from.enemies=[];from.edges.E={open:true,blocked:true};
 assert.match(warpath(g).error,/legal connected/);
 from.edges.E=true;to.edges.W=false;
 assert.match(warpath(g).error,/legal connected/);
 to.edges.W=true;to.unrevealed=true;
 assert.match(warpath(g).error,/legal connected/);
 assert.equal(from.rubbleSearch,true);
 assert.deepEqual(custody(g),[2,0,0,['warpath-0',warpathUid],[]]);
 assert.equal(g.warpath1061,undefined);
});

const dashHero='Lucien',dashId='H015-009',dashUid='physical-dashing-assault';
function dashingAssaultFixture({actions=3,targetHp=5}={}){
 const g=fixture(dashHero,'H015-011',{actions});
 g.heroRuntimeStates[dashHero].hand=[{id:dashId,uid:dashUid,name:'Dashing Assault',category:'Attack',speed:'Action',cost:2}];
 g.equipped={[dashHero]:{Accessory:[]}};
 Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004'});
 Object.assign(g.tiles['0,0'],{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  rubbleSearch:true,rubble1058:true,rubbleIntroducedDifficultTerrain1058:true,enemies:[]});
 Object.assign(g.tiles['1,0'],{id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine'],visited:true,
  enemies:[{id:'E001',name:'Goblin Raider',enemyUid1074:'dashing-legal-raider',hp:targetHp,armor:1,conditions:[]}]});
 Object.assign(g.tiles['2,0'],{id:'L012',name:'Cave Entrance',terrain:'Cave',visited:true,
  enemies:[{id:'E001',name:'Offsite Raider',enemyUid1074:'dashing-offsite-raider',hp:6,armor:1,conditions:[]}]});
 return g;
}
const dashingAssault=(g,args={})=>rules.playCard(g,dashHero,{cardId:dashId,cardUid:dashUid,tileKey:'1,0',...args},
 {commandId:'paid-dashing-assault'});
const nextDashing=(g,q,args={})=>rules.resolveChoice(g,dashHero,{choiceId:q.id,...args},{commandId:'resolve-dashing-assault'});

test('H015-009 direct Dashing Assault settles paid shared Rubble, one +3 Attack and only its optional origin return',()=>{
 const g=dashingAssaultFixture(),moved=dashingAssault(g);
 assert.equal(moved.error,undefined,moved.error);
 assert.deepEqual([moved.cardUid,moved.cost,moved.tileKey],[dashUid,3,'1,0']);
 assert.deepEqual(custody(g),[0,1,0,[],[dashUid]]);
 assert.deepEqual(g.tiles['0,0'].traits,['Underground','Mine']);
 assert.equal(g.tiles['0,0'].rubbleSearch,undefined);
 const saved=JSON.parse(JSON.stringify(g));
 const [stage]=rules.passiveChoices(saved,dashHero);
 assert.deepEqual([stage.type,stage.start,stage.tileKey,stage.cardUid],['dashingAssaultAttack1061','0,0','1,0',dashUid]);
 assert.equal(rules.moveCardSettlementPending1061(saved,dashHero),true);
 assert.match(nextDashing(saved,stage,{targetId:'dashing-offsite-raider'}).error,/legal visible Enemy/);
 assert.match(nextDashing(saved,stage,{targetId:null}).error,/legal visible Enemy/);
 assert.equal(saved.tiles['1,0'].enemies[0].hp,5);
 const hit=nextDashing(saved,stage,{targetId:'dashing-legal-raider'});
 assert.equal(hit.error,undefined,hit.error);
 assert.equal(hit.damage,5);
 assert.deepEqual(hit.enemyDamage.map(({enemyId,hpBefore,hpAfter,removed})=>[enemyId,hpBefore,hpAfter,removed]),
  [['dashing-legal-raider',5,0,true]]);
 assert.equal(saved.tiles['2,0'].enemies[0].hp,6);
 assert.equal(saved.heroKills3259.Lucien,1);
 assert.equal(stage.type,'dashingAssaultReturn1061');
 assert.deepEqual(rules.dashingAssaultReturnMoves1061(saved,dashHero,stage).map(row=>[row.key,row.cost]),[['0,0',0]]);
 assert.match(nextDashing(saved,stage,{tileKey:'2,0'}).error,/original Location/);
 const decline=structuredClone(saved);
 assert.equal(nextDashing(decline,stage,{tileKey:null}).declined,true);
 assert.deepEqual(custody(decline),[0,1,0,[],[dashUid]]);
 const returned=nextDashing(saved,stage,{tileKey:'0,0'});
 assert.deepEqual([returned.tileKey,returned.cost],['0,0',0]);
 assert.deepEqual(custody(saved),[0,0,0,[],[dashUid]]);
 assert.equal(saved.tiles['0,0'].rubbleSearch,undefined);
 assert.match(nextDashing(saved,stage,{tileKey:'0,0'}).error,/current/);
});

test('H015-009 direct Dashing Assault costs all general Actions up front and provides no return out of Engagement',()=>{
 const g=dashingAssaultFixture({actions:2,targetHp:20}),from=g.tiles['0,0'],to=g.tiles['1,0'];
 assert.match(dashingAssault(g).error,/full movement costs/);
 assert.equal(from.rubbleSearch,true);
 const unit=g.heroRuntimeStates[dashHero];unit.actions=3;
 assert.match(dashingAssault(g,{cardUid:'foreign-dashing-assault'}).error,/actual Dashing Assault/);
 to.enemies[0].conditions=['Hidden'];
 assert.match(dashingAssault(g).error,/full movement costs/);
 to.enemies[0].conditions=[];
 from.enemies=[{id:'E001',hp:5}];
 assert.match(dashingAssault(g).error,/full movement costs/);
 from.enemies=[];
 assert.deepEqual(custody(g),[3,0,0,[dashUid],[]]);
 assert.equal(dashingAssault(g).cost,3);
 const [stage]=rules.passiveChoices(g,dashHero),weapon=require('../public/enemy-hero-attack-v1074.js');
 const baseline=structuredClone(g),target=g.tiles['1,0'].enemies[0];
 const withoutBonus=weapon.resolve(baseline,dashHero,{key:'1,0'},{enemy:baseline.tiles['1,0'].enemies[0]}).attackValue-target.armor;
 const shot=nextDashing(g,stage,{targetId:'dashing-legal-raider'});
 assert.equal(shot.damage,Math.max(1,withoutBonus+3));
 assert.equal(target.hp,20-shot.damage);
 assert.equal(rules.passiveChoices(g,dashHero).length,0);
 assert.equal(rules.moveCardSettlementPending1061(g,dashHero),false);
 assert.deepEqual(custody(g),[0,1,0,[],[dashUid]]);
});

test('H015-009 direct Dashing Assault can return after its committed Attack with Skullcrusher',()=>{
 const g=dashingAssaultFixture(),mechanics=require('../public/mechanics-rules-33621.js');
 g.equipped[dashHero].Weapon='EQ025';
 assert.equal(mechanics.freeMoveAllowed(g,dashHero),false);
 assert.equal(dashingAssault(g).cost,3);
 const [stage]=rules.passiveChoices(g,dashHero);
 assert.equal(nextDashing(g,stage,{targetId:'dashing-legal-raider'}).damage,5);
 assert.equal(mechanics.freeMoveAllowed(g,dashHero),true);
 assert.equal(stage.type,'dashingAssaultReturn1061');
 const moved=nextDashing(g,stage,{tileKey:'0,0'});
 assert.deepEqual([moved.tileKey,moved.cost],['0,0',0]);
 assert.deepEqual(custody(g),[0,0,0,[],[dashUid]]);
});

const wallHero='Lyra',wallId='H002-017',wallUid='physical-wall-runner';
function wallRunnerFixture({occupied=false,actions=2}={}){
 const g=fixture(wallHero,'H015-011',{actions});
 g.lyra={hp:8,maxHp:8,x:0,y:0,actions,conditions:[],stealth:false};
 g.lyraHand=[{id:wallId,uid:wallUid,name:'Wall Runner',category:'Movement',speed:'Action',cost:2}];
 g.lyraDiscard=[];g.lyraDeck=[];
 Object.assign(g.tiles['0,0'],{id:'L002',name:'Dense Woods',terrain:'Forest',edges:{N:true,E:true},
  traits:['Forest','Difficult Terrain'],enemies:[]});
 Object.assign(g.tiles['1,0'],{id:'L004',name:'River Crossing',terrain:'Forest',visited:true,
  traits:['Forest','Difficult Terrain'],enemies:occupied?[{id:'E001',hp:5,conditions:['Hidden']}]:[]});
 Object.assign(g.tiles['2,0'],{id:'L001',name:'Forest Path',terrain:'Forest',visited:false});
 g.tiles['3,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',edges:{W:true},visited:true,enemies:[]};
 g.tiles['2,0'].edges.E=true;
 return g;
}
const wallRunner=(g,args={})=>rules.playCard(g,wallHero,{cardId:wallId,cardUid:wallUid,tileKey:'1,0',...args},
 {commandId:'paid-wall-runner'});
const wallNext=(g,q,tileKey)=>rules.resolveChoice(g,wallHero,{choiceId:q.id,tileKey},{commandId:'wall-runner-next'});
const wallCustody=g=>[g.lyra.actions,g.lyra.x,g.lyraHand.map(row=>row.uid),g.lyraDiscard.map(row=>row.uid),status.has(g.lyra,'Stealth')];

test('H002-017 direct Wall Runner waives printed Difficult Terrain on both paid connected hops',()=>{
 const g=wallRunnerFixture();
 assert.deepEqual(rules.moveCardDestinations(g,wallHero,wallId,wallUid).map(row=>[row.key,row.cost]),[['1,0',0]]);
 const first=wallRunner(g);
 assert.equal(first.error,undefined,first.error);
 assert.deepEqual([first.cost,first.tileKey,first.cardUid],[2,'1,0',wallUid]);
 assert.deepEqual(wallCustody(g),[0,1,[],[wallUid],false]);
 const [q]=rules.passiveChoices(g,wallHero);
 assert.equal(q.type,'wallRunnerSecond1061');
 assert.equal(rules.moveCardSettlementPending1061(g,wallHero),true);
 const saved=structuredClone(g);
 assert.deepEqual(rules.secondMoveCardDestinations1061(saved,wallHero,q).map(m=>[m.key,m.cost]),[['0,0',0],['2,0',0]]);
 assert.match(wallNext(saved,q,'3,0').error,/legal connected/);
 const stop=structuredClone(saved);
 assert.equal(wallNext(stop,q,null).stealth,true);
 assert.deepEqual(wallCustody(stop),[0,1,[],[wallUid],true]);
 const more=wallNext(saved,q,'2,0');
 assert.deepEqual([more.cost,more.tileKey,more.entryReceipt.wallRunnerCardUid1061],[0,'2,0',wallUid]);
 assert.deepEqual(wallCustody(saved),[0,2,[],[wallUid],false]);
 const finishing=rules.passiveChoices(saved,wallHero)[0];
 assert.equal(finishing.completeAfterEntry,true);
 assert.match(wallNext(saved,finishing,null).error,/current Location/);
 assert.equal(rules.completeEntry(saved,wallHero,{tileKey:'2,0',entryId:more.entryReceipt.id}).completed,true);
 assert.deepEqual(rules.secondMoveCardDestinations1061(saved,wallHero,finishing),[]);
 assert.match(wallNext(saved,finishing,'3,0').error,/legal connected/);
 assert.equal(wallNext(saved,finishing,null).stealth,true);
 assert.deepEqual(wallCustody(saved),[0,2,[],[wallUid],true]);
 assert.equal(rules.moveCardSettlementPending1061(saved,wallHero),false);
 assert.match(wallNext(saved,finishing,null).error,/current/);
});

test('H002-017 direct Wall Runner gains Stealth only after its final entry effects leave no Enemy',()=>{
 const occupied=wallRunnerFixture({occupied:true});
 assert.equal(wallRunner(occupied).cost,2);
 const [q]=rules.passiveChoices(occupied,wallHero);
 assert.equal(rules.secondMoveCardDestinations1061(occupied,wallHero,q).length,0);
 assert.equal(wallNext(occupied,q,null).stealth,false);
 assert.deepEqual(wallCustody(occupied),[0,1,[],[wallUid],false]);
 const g=wallRunnerFixture();
 assert.equal(wallRunner(g).cost,2);
 const [started]=rules.passiveChoices(g,wallHero),moved=wallNext(g,started,'2,0');
 // A mandatory arrival can place an Enemy while the card waits for its entry receipt.
 g.tiles['2,0'].enemies=[{id:'E001',hp:6,conditions:[]}];
 assert.equal(rules.completeEntry(g,wallHero,{tileKey:'2,0',entryId:moved.entryReceipt.id},{authoritativeFirstVisit:true}).completed,true);
 assert.equal(wallNext(g,started,null).stealth,false);
 assert.deepEqual(wallCustody(g),[0,2,[],[wallUid],false]);
});

test('H002-017 direct Wall Runner keeps its physical card when the first crossing cannot be paid or made',()=>{
 const g=wallRunnerFixture({actions:1}),from=g.tiles['0,0'],dest=g.tiles['1,0'];
 assert.match(wallRunner(g).error,/full movement costs/);
 g.lyra.actions=2;g.lyra.conditions=['Rooted'];
 assert.match(wallRunner(g).error,/legal connected/);
 g.lyra.conditions=[];from.enemies=[{id:'E001',hp:5}];
 assert.match(wallRunner(g).error,/legal connected/);
 from.enemies=[];from.edges.E={open:true,blocked:true};
 assert.match(wallRunner(g).error,/legal connected/);
 from.edges.E=true;dest.revealed=false;
 assert.match(wallRunner(g).error,/legal connected/);
 dest.revealed=true;
 assert.match(wallRunner(g,{cardUid:'wrong-wall-runner'}).error,/actual Wall Runner/);
 assert.deepEqual(wallCustody(g),[2,0,[wallUid],[],false]);
});

test('H002-017 direct Wall Runner respects Marsh Crossing’s once-per-turn Difficult Terrain waiver',()=>{
 const g=wallRunnerFixture(),turn=status.activationToken(g,wallHero);
 Object.assign(g.tiles['0,0'],{id:'L038',name:'Marsh Crossing',terrain:'Marsh'});
 const used=structuredClone(g);used.lyra.firstVisitTerrainIgnore1063=turn;
 assert.match(wallRunner(used).error,/full movement costs/);
 assert.deepEqual(wallCustody(used),[2,0,[wallUid],[],false]);
 used.lyra.actions=3;
 assert.equal(wallRunner(used).cost,3);
 assert.equal(wallRunner(g).cost,2);
 assert.equal(g.lyra.firstVisitTerrainIgnore1063,turn);
});


test('H002-017 direct choosing to pay for Marsh terrain leaves the once-per-turn waiver available',()=>{
 const g=wallRunnerFixture({actions:4}),marsh=g.tiles['0,0'],turn=status.activationToken(g,wallHero);
 Object.assign(marsh,{id:'L038',name:'Marsh Crossing',terrain:'Marsh'});
 g.lyra.conditions=['Surefooted'];
 const options=game=>rules.moveCardDestinations(game,wallHero,wallId,wallUid)
  .filter(row=>row.key==='1,0').map(row=>[row.wallRunnerTerrain1061,row.cost]);
 assert.deepEqual(options(g),[['ignore',0],['pay',1]]);
 const waived=structuredClone(g);
 assert.equal(wallRunner(waived,{wallRunnerTerrain1061:'ignore'}).cost,2);
 assert.equal(waived.lyra.firstVisitTerrainIgnore1063,turn);
 const insufficient=structuredClone(g);insufficient.lyra.actions=2;
 assert.match(wallRunner(insufficient,{wallRunnerTerrain1061:'pay'}).error,/full movement costs/);
 assert.deepEqual(wallCustody(insufficient).slice(0,4),[2,0,[wallUid],[]]);
 const cap=structuredClone(g);cap.lyra.firstVisitTerrainIgnore1063=turn;
 assert.match(wallRunner(cap,{wallRunnerTerrain1061:'ignore'}).error,/full movement costs/);
 assert.equal(wallRunner(g,{wallRunnerTerrain1061:'pay'}).cost,3);
 assert.equal(g.lyra.actions,1);
 assert.equal(g.lyra.firstVisitTerrainIgnore1063,undefined);
 const [resume]=rules.passiveChoices(g,wallHero);
 assert.ok(wallNext(g,resume,'0,0').moved.includes(wallHero));
 const [finish]=rules.passiveChoices(g,wallHero);
 assert.equal(wallNext(g,finish,null).stealth,true);
 const terrain=require('../public/merchant-terrain-rules-33627.js');
 assert.equal(terrain.terrainFree(g,wallHero,marsh,false),true);
 assert.equal(g.lyra.firstVisitTerrainIgnore1063,undefined);
 assert.equal(terrain.terrainFree(waived,wallHero,marsh,false),false);
});
