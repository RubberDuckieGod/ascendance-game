'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {protectedLocation}=require('../public/scout-kit-rules-1061.js');

test('LT027 protects authored objective sites while they are required by the current Quest',()=>{
 const game={campaign:{currentQuest:'Q002',questStatus:{Q002:'Available'}}};
 assert.equal(protectedLocation(game,{id:'L047'}),true);
 assert.equal(protectedLocation(game,{id:'L010'}),true);
 assert.equal(protectedLocation(game,{id:'L003'}),false);
 game.campaign.questStatus.Q002='Completed';
 game.campaign.afterQuestExplore32920={active:true,quest:'Q002'};
 assert.equal(protectedLocation(game,{id:'L047'}),false);
 game.campaign.currentQuest='Q003';
 assert.equal(protectedLocation(game,{id:'L017'}),true);
 assert.equal(protectedLocation(game,{id:'L047'}),false);
});

test('LT027 preserves the Locations needed for a live objective or a route threshold',()=>{
 const game={
  campaign:{currentQuest:'Q055',activeEvent:'WE019',c56Quest:{id:'Q055',flags:{},objectives:{}}},
  tiles:{'0,0':{id:'L179'}},
  pool:['L180','L185','L186','L187','L189'].map(id=>({id}))
 };
 assert.equal(protectedLocation(game,'L186'),true);
 assert.equal(protectedLocation(game,'L189'),true);
 assert.equal(protectedLocation(game,'L180'),false);
 game.pool.shift();
 assert.equal(protectedLocation(game,'L185'),true);
 game.campaign={currentQuest:'Q030',c34Quest:{id:'Q030',objectives:{'L109#0':{loc:'L109',hp:2}}}};
 assert.equal(protectedLocation(game,'L109'),true);
 game.campaign.c34Quest.objectives['L109#0'].hp=0;
 assert.equal(protectedLocation(game,'L109'),false);
});

test('LT027 and LT136 respect and preserve the exact chosen Q017 entrance before its legal Guildhall reveal',()=>{
 const scout=require('../server/scout-kit-explore-1061.js');
 const {compassAvailable}=require('../public/scout-kit-rules-1061.js');
 const edges={N:1,E:1,S:1,W:1};
 const card=(id,terrain)=>({id,terrain,edges,can:['Urban','Underground'],enemies:[]});
 const sewer=card('L076','Underground'),tunnel=card('L078','Underground'),warehouse=card('L071','Urban'),
  cistern=card('L077','Underground'),archive=card('L084','Ancient');
 const farther=card('L072','Urban');
 archive.traits=['Underground'];
 const flags={cellarSearched:true,cellarUnlocked:false,cacheLocs:[]};
 const g={campaign:{currentQuest:'Q017',activeEvent:'WE006',questStatus:{Q017:'Available'},
  genericQuest:{id:'Q017',flags,counters:{cacheTarget:3}}},round:1,phase:'Hero Phase',hero:{x:0,y:0},hp:10,
  inventory:{Aldric:[{id:'LT136',kind:'loot',qty:1},{key:'loot:LT027',id:'LT027',kind:'loot',qty:1}]},
  tiles:{'0,0':card('L075','Urban'),'-1,0':farther},pool:[sewer,tunnel,warehouse,cistern,archive]};
 const origin={x:0,y:0},turn={turnHero:'Aldric',round:1,actions:{Aldric:3}},actor='Aldric';
 assert.deepEqual(scout.legalPlacements(g,actor,sewer,'E'),[]);
 assert.deepEqual(scout.legalPlacements(g,actor,tunnel,'E'),[]);
 assert.equal(scout.legalPlacements(g,actor,warehouse,'E').length,4);
 assert.match(scout.start(g,actor,turn,{scoutKitKey1061:'loot:LT027',scoutDirection1061:'E'},'owner').error,/requires two Locations/i);

 flags.cellarUnlocked=true;flags.cellarEntrance1061='L078';
 assert.deepEqual(scout.legalPlacements(g,actor,sewer,'E'),[]);
 assert.equal(scout.legalPlacements(g,actor,tunnel,'E').length,4);
 assert.deepEqual(scout.legalPlacements(g,actor,tunnel,'N',{x:-1,y:0}),[]);
 assert.equal(protectedLocation(g,tunnel),true);
 assert.equal(compassAvailable(g,actor,tunnel),false);
 assert.equal(compassAvailable(g,actor,warehouse),true);
 assert.match(scout.start(g,actor,turn,{scoutKitKey1061:'loot:LT027',scoutDirection1061:'E'},'owner').error,/preserve the required Quest Location/i);
 const rejected=scout.replacement(g,actor,{kind:'explore',hero:actor,round:1,origin,tile:tunnel},{tileId:'L071',discardOld:true});
 assert.match(rejected.error,/Only an available Explorer/);
 assert.equal(g.inventory.Aldric.find(row=>row.id==='LT027').qty,1);
 assert.equal(g.pool.includes(tunnel),true);
 assert.equal(g.explorationDiscard3304,undefined);

 g.tiles['1,0']=tunnel;g.pool=g.pool.filter(tile=>tile.id!==tunnel.id);flags.cacheLocs.push(tunnel.id);
 assert.equal(protectedLocation(g,sewer),false);
 assert.equal(scout.legalPlacements(g,actor,sewer,'N').length,4);
});
