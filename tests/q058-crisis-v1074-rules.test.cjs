'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const ids=['L163','L164','L165','L166'];
const site=loc=>({loc,hp:1,max:1,kind:'Site',label:'Site'});
function game(size=2,{round=1,crisis=0}={}){
 const g={round,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra','Seraphine','Rowan'].slice(0,size),
  hero:{x:0,y:0},hp:8,actions:3,conditions:[],lyra:{x:0,y:0,hp:8,actions:3,conditions:[]},
  seraphine:{x:0,y:0,hp:8,actions:3,conditions:[]},heroRuntimeStates:{Rowan:{x:0,y:0,hp:8,actions:3,conditions:[]}},
  campaign:{instanceId32537:'q058-crisis-audit',activeEvent:'WE020',currentQuest:'Q058',day:2,questStatus:{Q058:'Available'},
   c56Quest:{id:'Q058',resolved:false,counters:{crisis,savedSites:0},flags:{q058ChosenSites:size===1?null:ids.slice()},
    objectives:Object.fromEntries(ids.map(loc=>[loc+'#0',site(loc)]))}},
  tiles:Object.fromEntries(ids.map((id,index)=>[index+',0',{id,name:id,revealed:true,enemies:[]}]))};
 return g;
}
function save(g,index,hero='Aldric'){
 const coord={x:index,y:0};if(hero==='Aldric')g.hero=coord;else Object.assign(W.body(g,hero),coord);
 return W.resolveQ058Site(g,hero,{tileKey:index+',0',siteId:ids[index]+'#0'},{turnHero:hero});
}
function finishPhase(g,round=g.round){
 g.round=round;g.phase='World Phase';W.phaseEnd(g);return W.q058EndEnemyPhase(g);
}

test('solo Q058 chooses three Sites once for free and cannot defend the omitted Site',()=>{
 const g=game(1);
 assert.deepEqual(W.q058SiteStatus(g),{needsChoice:true,required:2,chosenSites:null,savedSites:[],crisis:0});
 assert.deepEqual(finishPhase(g),{applied:false});g.phase='Hero Phase';
 assert.match(save(g,0).error,/Choose the three Sites/);
 assert.match(W.q058ChooseSites(g,'Aldric','L166',{turnHero:'Lyra'}).error,/active living Hero/);
 assert.deepEqual(W.q058ChooseSites(g,'Aldric','L166'),{cost:0,chosenSites:ids.slice(0,3),patchChanged:true});
 assert.equal(g.actions,3);assert.match(W.q058ChooseSites(g,'Aldric','L163').error,/already set/);
 assert.match(save(g,3).error,/revealed city Site/);
 assert.equal(save(g,0).completed,false);assert.equal(save(g,2).completed,true);assert.equal(g.actions,1);
 assert.deepEqual(W.q058VictoryEvidence(g),{chosenSites:ids.slice(0,3),savedSites:['L163','L165'],crisis:0});
 assert.match(save(g,1).error,/already decided/);assert.equal(g.actions,1);
});

test('party Q058 costs exactly one general Action to save each revealed and cleared Site',()=>{
 const g=game();
 assert.match(W.q058ChooseSites(g,'Aldric','L166').error,/already set/);
 g.attackOnlyActions=3;
 assert.match(save(g,0).error,/general Action/);assert.equal(g.actions,3);
 g.attackOnlyActions=0;
 g.tiles['0,0'].enemies=[{enemyId:'E090',hp:1}];assert.match(save(g,0).error,/Clear this Location/);
 g.tiles['0,0'].enemies=[];assert.equal(save(g,0).cost,1);assert.equal(g.actions,2);
 assert.match(save(g,0).error,/already been saved/);assert.equal(g.actions,2);
 g.tiles['1,0'].faceDown=true;assert.match(save(g,1).error,/revealed city Site/);
 assert.equal(save(g,2).completed,false);assert.equal(save(g,3).completed,true);assert.equal(g.actions,0);
 assert.deepEqual(W.q058VictoryEvidence(g),{chosenSites:ids,savedSites:['L163','L165','L166'],crisis:0});
});

test('Crisis advances each Enemy Phase and scales one deterministic revealed unresolved Site wave',()=>{
 const g=game(4);
 assert.equal(save(g,0).cost,1);g.tiles['1,0'].faceDown=true;
 assert.deepEqual(W.q058EndEnemyPhase(g),{applied:false});
 assert.equal(finishPhase(g,1).crisis,1);assert.deepEqual(W.q058EndEnemyPhase(g),{applied:false});
 assert.deepEqual(finishPhase(g,2).wave,{loc:'L165',tileKey:'2,0',enemyIds:['E090','E090']});
 g.tiles['1,0'].faceDown=false;
 assert.equal(finishPhase(g,3).wave,null);
 assert.deepEqual(finishPhase(g,4).wave,{loc:'L164',tileKey:'1,0',enemyIds:['E096','E096']});
 assert.equal(finishPhase(g,5).wave,null);
 assert.deepEqual(finishPhase(g,6).wave,{loc:'L164',tileKey:'1,0',enemyIds:['E104']});
 assert.deepEqual(g.tiles['1,0'].enemies.map(W.enemyId),['E096','E096','E104']);
 assert.deepEqual(g.tiles['2,0'].enemies.map(W.enemyId),['E090','E090']);
 const noSites=game(3,{round:2,crisis:1});noSites.tiles={};
 assert.equal(finishPhase(noSites).wave,null);assert.equal(finishPhase(game(3,{round:2,crisis:1})).wave.enemyIds.length,2);
 assert.equal(finishPhase(game(3,{round:4,crisis:3})).wave.enemyIds.length,1);
});

test('canonical phases require the exact Crisis tick, purchased Site state and expected wave Location',()=>{
 const before=game(3,{round:2,crisis:1}),after=structuredClone(before);
 finishPhase(after);after.round=3;after.phase='Hero Phase';
 assert.equal(W.q058ValidatePhase(before,after),null);
 const altered=structuredClone(after);altered.tiles['1,0'].enemies=altered.tiles['0,0'].enemies.splice(0);
 assert.match(W.q058ValidatePhase(before,altered),/eligible revealed Site/);
 altered.campaign.c56Quest.objectives['L164#0'].hp=0;
 assert.match(W.q058ValidatePhase(before,altered),/paid Hero Action/);
 W.preserve(after,altered);
 assert.deepEqual(W.q058CrisisReceipt(altered),W.q058CrisisReceipt(after));
 assert.equal(altered.campaign.c56Quest.objectives['L164#0'].hp,1);
});

test('Arcane Ward affects the first authored Crisis arrival, across all three thresholds and party scaling',()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 for(const [crisis,id,expected] of [[2,'E090',[12,14]],[4,'E096',[10,12]],[6,'E104',[17]]]){
  const g=game(4,{round:crisis,crisis:crisis-1});
  const setupFigure={...structuredClone(W.C.get(id)),enemyId:id,enemyUid1074:'existing-'+id,conditions:[]};
  g.tiles['0,0'].enemies.push(setupFigure);
  g.activeHero=g.partyHeroes[0]='Vaelis';
  g.heroRuntimeStates.Vaelis={hp:4,x:0,y:0,actions:3,conditions:[],hand:[{id:Ward.cardId,uid:'ward',cost:2,speed:'Action'}]};
  g.equipped={Vaelis:{Weapon:'EQ024'}};
  assert.equal(Ward.place(g,'Vaelis',{tileKey:'0,0',cardUid:'ward'},{commandId:'crisis-ward'}).cost,2);
  assert.equal(Ward.enterQ058CrisisWave(g),null);
  assert.equal(finishPhase(g).crisis,crisis);
  const hit=Ward.enterQ058CrisisWave(g);
  assert.equal(hit.damage,2);assert.equal(hit.killed,false);assert.equal(hit.credited,false);
  assert.equal(setupFigure.hp,W.C.get(id).hp);
  assert.deepEqual(Ward.q058CrisisArrivals(g).enemies.map(enemy=>enemy.hp),expected);
  assert.equal(Ward.active(g).triggers,1);
  assert.equal(Ward.active(g).roundTriggered,crisis);
  assert.equal(Ward.enterQ058CrisisWave(g),null);
  assert.equal(g.divineResolve1061,undefined);
 }
});

test('A Ward already triggered by movement stays spent for the subsequent Crisis arrival',()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 const g=game(3,{round:2,crisis:1});
 g.activeHero=g.partyHeroes[0]='Vaelis';
 g.heroRuntimeStates.Vaelis={hp:4,x:0,y:0,actions:3,conditions:[],hand:[{id:Ward.cardId,uid:'ward',cost:2,speed:'Action'}]};
 assert.equal(Ward.place(g,'Vaelis',{tileKey:'0,0',cardUid:'ward'},{commandId:'crisis-ward'}).cost,2);
 const moved={...structuredClone(W.C.get('E090')),enemyId:'E090',enemyUid1074:'moved-foe',conditions:[]};
 g.tiles['0,0'].enemies.push(moved);
 assert.equal(Ward.enter(g,moved,'1,0','0,0').damage,2);
 finishPhase(g);g.round=3;g.phase='Hero Phase';
 assert.equal(Ward.enterQ058CrisisWave(g),null);
 assert.equal(Ward.active(g).roundTriggered,2);
 assert.deepEqual(Ward.q058CrisisArrivals(g).enemies.map(enemy=>enemy.hp),[14,14]);
});

test('Crisis 7 requires durable terminal evidence, unless a genuine wipe ended the phase first',()=>{
 const before=game(2,{round:7,crisis:6});save(before,0);
 const phase=structuredClone(before);const result=finishPhase(phase);
 assert.deepEqual(result,{applied:true,round:7,beforeCrisis:6,crisis:7,wave:null,failure:true});
 const terminal=game();terminal.campaign.day=3;terminal.campaign.downtime=true;
 const row={event:'WE020',quest:'Q058',day:2,outcome:'Failed',q058Crisis:W.q058CrisisReceipt(phase)};terminal.campaign.history=[row];
 assert.equal(W.q058ValidatePhase(before,terminal),null);
 delete row.q058Crisis;terminal.hp=0;assert.match(W.q058ValidatePhase(before,terminal),/Crisis reaches 7/);
 terminal.lyra.hp=0;assert.equal(W.q058ValidatePhase(before,terminal),null);
});

test('legacy solo Q058 preserves already selected and paid Site progress on save repair',()=>{
 const three=game(1),state=three.campaign.c56Quest;
 delete state.flags.q058ChosenSites;delete state.objectives['L164#0'];delete state.counters.savedSites;
 state.objectives['L165#0'].hp=0;
 assert.equal(W.q058NormalizeSites(three),true);assert.equal(W.q058NormalizeSites(three),false);
 assert.deepEqual(W.q058SiteStatus(three),{needsChoice:false,required:2,chosenSites:['L163','L165','L166'],savedSites:['L165'],crisis:0});
 const two=game(1),old=two.campaign.c56Quest;
 delete old.flags.q058ChosenSites;delete old.objectives['L165#0'];delete old.objectives['L166#0'];delete old.counters.savedSites;
 old.objectives['L163#0'].hp=0;
 assert.equal(W.q058NormalizeSites(two),true);assert.deepEqual(W.q058SiteStatus(two).savedSites,['L163']);
 assert.match(W.q058ChooseSites(two,'Aldric','L163').error,/unsaved Site/);
 assert.equal(W.q058ChooseSites(two,'Aldric','L166').cost,0);
 assert.equal(save(two,1).completed,true);
});

test('Q058 Crisis Ward keeps Sundering in its own Encounter after the fresh arrival and Set Snare',()=>{
 const Ward=require('../public/arcane-ward-1061.js'),Snare=require('../public/snare-rules-33622.js');
 for(const [earlier,withSnare] of [['quest',false],['travel',false],[null,true]]){
  const g=game(4,{round:2,crisis:1});
  g.activeHero=g.partyHeroes[0]='Vaelis';
  g.heroRuntimeStates.Vaelis={hp:4,x:0,y:0,actions:3,conditions:[],hand:[{id:Ward.cardId,uid:'ward',cost:2,speed:'Action'}]};
  g.equipped={Vaelis:{Weapon:'EQ015'}};
  if(earlier){
   const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',enemyUid1074:'earlier-goblin',conditions:[],
    ...(earlier==='travel'?{encounterToken:'earlier-travel-encounter'}:{})};
   g.tiles['1,0'].enemies.push(enemy);
   const hit=W.damageEnemy(g,enemy,1,{attackerId:'Vaelis',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical'});
   assert.equal(hit.sunderingBlow?.enemyId,'earlier-goblin');
  }
  g.tiles['0,0'].caltrops=1;
  if(withSnare)assert.equal(Snare.arm(g,'0,0','Rowan','prior-wave-snare').placed,true);
  assert.equal(Ward.place(g,'Vaelis',{tileKey:'0,0',cardUid:'ward'},{commandId:'axe-crisis-ward'}).cost,2);
  finishPhase(g);
  const [first,second]=Ward.q058CrisisArrivals(g).enemies;
  if(withSnare)assert.equal(Snare.enter(g,'0,0',first).afterHp,12);
  const strike=Ward.enterQ058CrisisWave(g);
  assert.equal(strike.credited,false);assert.equal(strike.damage,2);
  assert.equal(first.hp,withSnare?10:12);assert.equal(second.hp,14);
  assert.equal(g.tiles['0,0'].caltrops,1);
  assert.equal(Ward.active(g).roundTriggered,2);
  assert.equal(Ward.enterQ058CrisisWave(g),null);
  if(earlier==='quest'){
   assert.equal(strike.sunderingBlow,undefined);
   assert.equal(W.effectiveEnemyArmor(g,first),2);
  }else{
   assert.equal(strike.sunderingBlow?.enemyId,first.enemyUid1074);
   assert.equal(strike.sunderingBlow?.applied,true);
   assert.equal(W.effectiveEnemyArmor(g,first),1);
  }
 }
});
