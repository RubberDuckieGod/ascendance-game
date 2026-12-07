'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/party-resource-sources-v1058.js');
const {openRevealedConnection}=require('../public/enemy-world-v1074.js');
const map=(id,terrain,edges={N:1,E:1,S:1,W:1})=>({id,name:id,terrain,edges,enemies:[],revealed:true});
const makeEnemy=id=>({id,enemyId:id,workbookId:id,hp:8});
const east={N:0,E:1,S:0,W:1};
function begin(heroes=['Aldric']){
 const g={round:1,phase:'Hero Phase',partyHeroes:heroes,activeHero:'Aldric',hero:{x:0,y:0},hp:14,actions:3,
  tiles:{'0,0':map('L075','Urban',east)},pool:[map('L076','Underground'),map('L078','Underground')],
  partyQuestItems:[],campaign:{instanceId32537:'ledger-rules',currentQuest:'Q017',activeEvent:'WE006',questStatus:{Q017:'Available'}}};
 S.resetQuestLedger(g);
 return g;
}
const interact=(g,opts)=>S.useQuestLedgerAction(g,'Aldric',{tileKey:g.hero.x+','+g.hero.y,...opts},{makeEnemy});
function open(g){
 assert.equal(S.questLedgerSearch(g,'Aldric','0,0'),true);
 assert.equal(interact(g,{action:'cellar',entranceId:'L078'}).entranceId,'L078');
}
function revealed(g,key,tile){
 g.tiles[key]=tile;
 return S.questLedgerReveal(g,key);
}

test('SD027 custody follows the same campaign and the zero-cost Gate does not pay for a Supply Cache',()=>{
 const before=begin(),card={id:'SD027',uid:'same-key',name:'Forgotten Key'};
 assert.deepEqual(S.keepForgottenKey(before,'Aldric',card),{hero:'Aldric',card});
 assert.equal(S.keepForgottenKey(before,'Aldric',{...card,uid:'duplicate'}),null);
 const game=begin();
 game.searchDeck=[{id:'SD002'},card];
 game.partySearchDiscard1058=[card];
 S.preserveForgottenKey(before,game);
 assert.deepEqual(game.searchDeck,[{id:'SD002'}]);
 assert.deepEqual(game.partySearchDiscard1058,[]);
 const fresh=begin();
 fresh.campaign.instanceId32537='different-campaign';
 S.preserveForgottenKey(before,fresh);
 assert.equal(S.forgottenKey(fresh),null);
 assert.equal(S.questLedgerSearch(game,'Aldric','0,0'),true);
 game.actions=0;
 assert.match(interact(game,{action:'cache',useForgottenKey:true}).error,/Only its owner/);
 assert.deepEqual(S.forgottenKey(game),{hero:'Aldric',card});
 assert.match(interact(game,{action:'cellar',entranceId:'L078'}).error,/requires 1 general Action/);
 assert.equal(interact(game,{action:'cellar',entranceId:'L078',useForgottenKey:true}).cost,0);
 assert.equal(game.actions,0);
 assert.deepEqual(game.partySearchDiscard1058,[card]);
 assert.equal(S.forgottenKey(game),null);
});

test('Q017 owns the paid entrance, last scaled Cache reward and actual Urban escape',()=>{
 const g=begin();
 assert.equal(S.questLedgerLocationAvailable(g,g.pool[0]),false);
 assert.match(interact(g,{action:'cellar',entranceId:'L078'}).error,/Search/);
 assert.equal(S.questLedgerSearch(g,'Lyra','0,0'),false);
 open(g);
 assert.equal(g.actions,2);
 assert.equal(S.questLedgerLocationAvailable(g,g.pool[0]),false);
 assert.equal(S.questLedgerLocationAvailable(g,g.pool[1]),true);
 assert.match(S.questLedgerPlacementIssue(g,g.pool[1],2,0,east),/open connection/);
 assert.equal(S.questLedgerPlacementIssue(g,g.pool[1],1,0,east),null);
 assert.equal(revealed(g,'1,0',map('L078','Underground',east)),true);
 assert.equal(revealed(g,'2,0',map('L077','Underground',east)),true);
 assert.equal(S.questLedgerReveal(g,'2,0'),false);
 assert.equal(revealed(g,'3,0',map('L076','Underground',east)),false);
 assert.equal(g.tiles['3,0'].c2SupplyCache,undefined);
 g.hero={x:1,y:0};
 assert.deepEqual(interact(g,{action:'cache'}).spawned,['E035']);
 assert.equal(g.actions,1);
 assert.match(interact(g,{action:'cache'}).error,/no remaining/);
 g.hero={x:2,y:0};
 assert.deepEqual(interact(g,{action:'cache'}).spawned,['E039']);
 assert.equal(g.actions,0);
 assert.deepEqual(g.partyQuestItems,['LT163']);
 assert.equal(S.questLedgerVictory(g),false);
 g.hero={x:0,y:0};
 assert.equal(S.questLedgerEscape(g,'Aldric',{x:2,y:0},g.hero),null);
 assert.equal(S.questLedgerVictory(g),false);
 assert.equal(openRevealedConnection(g,'1,0','0,0'),true);
 assert.deepEqual(S.questLedgerEscape(g,'Aldric',{x:1,y:0},g.hero),{hero:'Aldric',fromKey:'1,0',toKey:'0,0',round:1});
 assert.equal(S.questLedgerVictory(g),true);
 S.rememberQuietNetwork(g);
 assert.equal(S.quietNetworkDestroyed(g),false);
 g.campaign.questStatus.Q017='Completed';
 assert.equal(S.quietNetworkDestroyed(g),true);
});
test('Q017 starts the stall clock on reveal, advances once per round, and resets on paid destruction',()=>{
 const g=begin(['Aldric','Lyra','Seraphine','Garruk']);
 open(g);revealed(g,'1,0',map('L078','Underground',east));
 assert.equal(S.questLedgerEndPhase(g),false);
 assert.equal(S.questLedgerEndPhase(g),false);
 assert.equal(g.campaign.genericQuest.counters.roundsSinceCache,1);
 g.round=2;g.hero={x:1,y:0};
 assert.equal(interact(g,{action:'cache'}).destroyed,1);
 assert.equal(g.campaign.genericQuest.counters.roundsSinceCache,0);
 assert.equal(S.questLedgerEndPhase(g),false);
 assert.equal(g.campaign.genericQuest.counters.roundsSinceCache,0);
 for(const round of [3,4,5]){g.round=round;assert.equal(S.questLedgerEndPhase(g),false);}
 g.round=6;assert.equal(S.questLedgerEndPhase(g),true);
});
test('Q021 removes exactly one opening Cult acolyte using a durable network record, never bare Ledger possession',()=>{
 for(const size of [1,2,3,4]) {
  for(const disrupted of [false,true]){
   const g=begin(['Aldric','Lyra','Seraphine','Garruk'].slice(0,size));g.partyQuestItems=['LT163'];
   if(disrupted){g.campaign.questStatus.Q017='Completed';S.rememberQuietNetwork(g);}
   g.campaign.currentQuest='Q021';g.campaign.activeEvent='WE007';S.resetQuestLedger(g);
   const tile=g.tiles['1,0']=map('L086','Ancient',east);
   assert.equal(S.quietCathedralReveal(g,'1,0',makeEnemy),true);
   assert.equal(S.quietCathedralReveal(g,'1,0',makeEnemy),false);
   assert.deepEqual(tile.enemies.map(e=>e.id),['E048',...Array((size===1?1:2)-Number(disrupted)).fill('E035'),'E044',
    ...(size>=3?['E040']:[]),...(size===4?['E041']:[])]);
   assert.equal(g.campaign.genericQuest.counters.focus,3);
   assert.equal(g.campaign.genericQuest.flags.q017ReinforcementSkipped,false);
  }
 }
});
test('Q017 stale state cannot invent or erase progress; a trusted prior completed save can recover its record',()=>{
 const g=begin();
 const forged=structuredClone(g);forged.partyQuestItems.push('LT163');forged.campaign.genericQuest.flags.cellarUnlocked=true;
 S.rememberQuietNetwork(forged);S.preserveQuestLedger(g,forged);
 assert.deepEqual(forged.partyQuestItems,[]);
 assert.equal(forged.campaign.genericQuest.flags.cellarUnlocked,false);
 assert.equal(forged.campaign.quietCrownSupplyNetworkDestroyed1061,undefined);
 g.campaign.questStatus.Q017='Completed';g.partyQuestItems=['LT163'];
 assert.equal(S.migrateQuietNetwork(g),false);
 g.campaign.history=[{quest:'Q017',event:'WE006',outcome:'Completed'}];
 assert.equal(S.migrateQuietNetwork(g),true);
 assert.equal(S.migrateQuietNetwork(g),false);
 assert.equal(S.quietNetworkDestroyed(g),true);
 const next=structuredClone(g);next.partyQuestItems=[];delete next.campaign.quietCrownSupplyNetworkDestroyed1061;
 S.preserveQuestLedger(g,next,{freshAttempt:true});
 assert.deepEqual(next.partyQuestItems,['LT163']);assert.equal(S.quietNetworkDestroyed(next),true);
});
