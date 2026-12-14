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
 assert.equal(rules.secondMoveCardSettlementPending1061(g,danceHero),true);
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(custody(saved),[1-firstTax,1,0,[],[danceUid]]);
 const [q]=rules.passiveChoices(saved,danceHero);
 assert.equal(q.type,'dancingFootworkSecond1061');
 assert.equal(rules.secondMoveCardSettlementPending1061(saved,danceHero),true);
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
 assert.equal(rules.secondMoveCardSettlementPending1061(saved,danceHero),true);
 assert.deepEqual(custody(saved),[0,2,0,[],[danceUid]]);
 assert.equal(saved.tiles[mineKey].rubbleSearch,undefined);
 assert.equal(saved.tiles[mineKey].rubble1058,undefined);
 assert.deepEqual(saved.tiles[mineKey].traits,['Underground','Mine']);
 assert.deepEqual(['0,0','1,0'].map(k=>saved.tiles[k].enemies[0].hp),[5,5]);
 assert.equal(finishDanceEntry(saved,second).completed,true);
 assert.equal(rules.secondMoveCardSettlementPending1061(saved,danceHero),false);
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
