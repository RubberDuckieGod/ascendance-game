'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../public/enemy-markers-v1074.js');
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(qid='Q025') {return {round:1,campaign:{currentQuest:qid},enemyRules1074:{scope:'test'},tiles:{'0,0':{id:'L001',terrain:'Mine',enemies:[]},'1,0':{id:'L002',terrain:'Cavern',enemies:[]},'2,0':{id:'L003',terrain:'Open Ground',enemies:[]}}}}
const hero=(id='Lyra',key='1,0')=>({id,key});
const piece=(kind,id='p1',key='1,0')=>({id,kind,key,active:true});
const cost=(g,ps,from='0,0',to='1,0',h=hero())=>M.movementCost(g,h,from,to,ps);

test('Enemy Flood/Gale/Mirage bridge native flags; removing the last owned piece clears only its own flag',()=>{
 for(const kind of ['Flood','Gale','Mirage']){const g=fixture(),p=piece(kind),flag='c56'+kind,owned='enemy'+kind+'1074';assert.equal(M.placed(g,p),true);assert.equal(g.tiles['1,0'][flag],true);assert.equal(g.tiles['1,0'][owned],true);M.placed(g,p);M.removed(g,p,[]);assert.equal(g.tiles['1,0'][flag],undefined);assert.equal(g.tiles['1,0'][owned],undefined)}
});
test('removing an Enemy piece preserves a pre-existing Quest marker and unrelated native flags',()=>{
 const g=fixture(),p=piece('Flood');g.tiles['1,0'].c56Flood=true;g.tiles['1,0'].c56Gale=true;M.placed(g,p);M.removed(g,p,[]);assert.equal(g.tiles['1,0'].c56Flood,true);assert.equal(g.tiles['1,0'].c56Gale,true);assert.equal(g.tiles['1,0'].enemyFlood1074,undefined);
});
test('multiple Enemy markers retain separate identities without multiplying a Location tax',()=>{
 const g=fixture(),p=piece('Flood'),q=piece('Flood','p2');M.placed(g,p);M.placed(g,q);assert.equal(cost(g,[p,q]).cost,1);M.removed(g,p,[q]);assert.equal(g.tiles['1,0'].c56Flood,true);M.removed(g,q,[]);assert.equal(g.tiles['1,0'].c56Flood,undefined);
});
test('native removal reconciliation consumes one Enemy marker and cannot respawn a cleared piece',()=>{
 const g=fixture(),p=piece('Mirage'),q=piece('Mirage','p2');M.placed(g,p);M.placed(g,q);delete g.tiles['1,0'].c56Mirage;let kept=M.reconcile(g,[p,q]);assert.deepEqual(kept,[q]);assert.equal(g.tiles['1,0'].c56Mirage,true);kept=M.reconcile(g,kept);assert.deepEqual(kept,[q]);delete g.tiles['1,0'].c56Mirage;kept=M.reconcile(g,kept);assert.deepEqual(kept,[]);assert.equal(g.tiles['1,0'].enemyMirage1074,undefined);
});
test('native removal first clears its prior Quest marker while preserving separately owned Enemy pieces',()=>{
 const g=fixture(),p=piece('Flood');g.tiles['1,0'].c56Flood=true;M.placed(g,p);delete g.tiles['1,0'].c56Flood;const kept=M.reconcile(g,[p]);assert.deepEqual(kept,[p]);assert.equal(g.tiles['1,0'].c56Flood,true);assert.equal(g.tiles['1,0'].enemyMarkerNative1074.Flood,false);M.removed(g,p,[]);assert.equal(g.tiles['1,0'].c56Flood,undefined);
});
test('rejoin reconciliation restores missing ownership metadata but does not retain expired pieces',()=>{
 const g=fixture(),p=piece('Gale');assert.deepEqual(M.reconcile(g,[p]),[p]);assert.equal(g.tiles['1,0'].enemyGale1074,true);p.active=false;assert.deepEqual(M.reconcile(g,[p]),[]);assert.equal(g.tiles['1,0'].c56Gale,undefined);
});
test('Q025 Cave-In adds one enter or leave surcharge and permits a one-Action clear even when engaged',()=>{
 const g=fixture(),p=piece('Cave-In');g.tiles['1,0'].id='L097';g.tiles['1,0'].enemies=[{hp:5}];assert.equal(cost(g,[p]).cost,1);assert.equal(cost(g,[p],'1,0','2,0').cost,1);const [option]=M.removalOptions(g,hero(),[p]);assert.equal(option.cost,1);assert.equal(option.allowed,true);
});
test('Cave-In Location profiles apply only their authored direction; Quest and Location do not double-tax',()=>{
 const expected={L094:[0,1,1],L096:[0,1,0],L097:[1,0,1],L001:[0,0,0]};
 for(const [id,[enter,leave,clear]] of Object.entries(expected)){const g=fixture('Q027'),p=piece('CaveIn');g.tiles['1,0'].id=id;assert.equal(cost(g,[p]).cost,enter,id);assert.equal(cost(g,[p],'1,0','2,0').cost,leave,id);assert.equal(M.removalOptions(g,hero(),[p]).length,clear,id);g.campaign.currentQuest='Q025';assert.equal(cost(g,[p]).cost,1,id);assert.equal(cost(g,[p],'1,0','2,0').cost,1,id)}
});
test('Q026 first qualifying Mine/Cavern entry each Round damages the entering Hero once party-wide',()=>{
 const g=fixture('Q026'),p=piece('CaveIn');let es=M.entry(g,hero(),'0,0','1,0',[p]);assert.equal(es.length,1);assert.equal(es[0].amount,1);assert.equal(es[0].targetId,'Lyra');assert.equal(es[0].sourceCell,'Quests!J27');assert.equal(M.entry(g,hero('Aldric'),'0,0','1,0',[p]).length,0);g.round=2;assert.equal(M.entry(g,hero('Aldric'),'0,0','1,0',[p]).length,1);
});
test('Q026 entry trigger rejects non-Mine/Cavern, same Location, absent Cave-In and other Quest',()=>{
 const g=fixture('Q026'),p=piece('CaveIn');g.tiles['1,0'].terrain='Forest';assert.deepEqual(M.entry(g,hero(),'0,0','1,0',[p]),[]);g.tiles['1,0'].terrain='Mine';assert.deepEqual(M.entry(g,hero(),'1,0','1,0',[p]),[]);assert.deepEqual(M.entry(g,hero(),'0,0','1,0',[]),[]);g.campaign.currentQuest='Q025';assert.deepEqual(M.entry(g,hero(),'0,0','1,0',[p]),[]);
});
test('Q026 entry damage also follows forced entry and survives serialized receipt restoration',()=>{
 const g=fixture('Q026'),p=piece('CaveIn');assert.equal(M.entry(g,hero(),'0,0','1,0',[p],{forced:true}).length,1);const next=clone(g);assert.equal(M.entry(next,hero('Aldric'),'0,0','1,0',[p]).length,0);
});
test('WE010 Fracture adds one enter/leave cost and clear1; L105 does not add a second tax or block an edge',()=>{
 const g=fixture('Q028'),p=piece('Fracture');g.tiles['1,0'].id='L105';g.tiles['0,0'].edges={E:1};assert.equal(cost(g,[p]).cost,1);assert.equal(cost(g,[p],'1,0','2,0').cost,1);assert.deepEqual(g.tiles['0,0'].edges,{E:1});const [option]=M.removalOptions(g,hero(),[p]);assert.equal(option.cost,1);assert.equal(option.allowed,true);
});
test('Flood charges both endpoint taxes; only its clear requires no living Enemy',()=>{
 const g=fixture('Q052'),p=piece('Flood'),q=piece('Flood','p2','0,0');assert.equal(cost(g,[p,q]).cost,2);g.tiles['1,0'].enemies=[{hp:1}];assert.equal(M.removalOptions(g,hero(),[p])[0].allowed,false);g.tiles['1,0'].enemies[0].hp=0;assert.equal(M.removalOptions(g,hero(),[p])[0].allowed,true);
});
test('Gale taxes leaving only and has no invented generic clear Action',()=>{
 const g=fixture('Q055'),p=piece('Gale');assert.equal(cost(g,[p]).cost,0);assert.equal(cost(g,[p],'1,0','2,0').cost,1);assert.deepEqual(M.removalOptions(g,hero(),[p]),[]);
});
test('Mirage tax queries do not consume it; committed voluntary entry does, once per Hero/Location/Round',()=>{
 const g=fixture('Q064'),p=piece('Mirage'),h=hero();const before=JSON.stringify(g);assert.equal(cost(g,[p]).cost,1);assert.equal(cost(g,[p]).cost,1);assert.equal(JSON.stringify(g),before);M.entry(g,h,'0,0','1,0',[p]);assert.equal(cost(g,[p]).cost,0);assert.equal(cost(g,[p],'0,0','1,0',hero('Aldric')).cost,1);g.round=2;assert.equal(cost(g,[p]).cost,1);
});
test('Mirage honors native paid receipts, permits Dispel with an Enemy, and forced entry pays/consumes no tax',()=>{
 const g=fixture('Q064'),p=piece('Mirage');g.tiles['1,0'].enemies=[{hp:1}];assert.equal(M.removalOptions(g,hero(),[p])[0].allowed,true);M.entry(g,hero(),'0,0','1,0',[p],{forced:true});assert.equal(cost(g,[p]).cost,1);g.campaign.parity3360={miragePaid:{'1:Lyra:1,0':true}};assert.equal(cost(g,[p]).cost,0);g.round=2;M.entry(g,hero(),'0,0','1,0',[p]);assert.equal(g.campaign.parity3360.miragePaid['2:Lyra:1,0'],true);
});
test('undefined Shard has no invented damage, tax, lifetime, or generic removal; unknown markers are untouched',()=>{
 const g=fixture('Q064'),p=piece('Shard'),q=piece('Unknown');assert.equal(M.placed(g,p),false);assert.equal(cost(g,[p,q]).cost,0);assert.deepEqual(M.entry(g,hero(),'0,0','1,0',[p,q]),[]);assert.deepEqual(M.removalOptions(g,hero(),[p,q]),[]);assert.deepEqual(M.reconcile(g,[p,q]),[p,q]);
});
test('movement query ignores dead/inactive pieces and never charges a stationary or missing destination',()=>{
 const g=fixture(),p=piece('Flood');p.active=false;assert.equal(cost(g,[p]).cost,0);p.active=true;p.hp=0;assert.equal(cost(g,[p]).cost,0);delete p.hp;assert.equal(cost(g,[p],'1,0','1,0').cost,0);assert.equal(cost(g,[p],'1,0','9,9').cost,0);
});

test('Q051 Tideglass Chart cancels the Tempest Herald’s first real Flood Marker only',()=>{
 const W=require('../public/enemy-world-v1074.js'),enemies=require('../server/encounter-core-enemies-v1070.js');
 function withHerald(item){
  const g=fixture('Q051');
  Object.assign(g.campaign,{instanceId32537:'tideglass',activeEvent:'WE017'});
  g.partyQuestItems=item?[item]:[];
  g.phase='Enemy Phase';
  g.tiles['0,0'].id='L174';
  g.tiles['0,0'].edges={E:1};
  g.tiles['1,0'].id='L175';
  g.tiles['1,0'].edges={W:1};
  g.tiles['0,0'].enemies=[structuredClone(enemies.E104)];
  return g;
 }
 const normal=withHerald(null);
 W.activationStart(normal,normal.tiles['0,0'].enemies[0]);
 assert.equal(normal.tiles['1,0'].c56Flood,true);
 assert.equal(W.state(normal).pieces[0].kind,'Flood');
 const g=withHerald('LT179'),log=[];
 W.activationStart(g,g.tiles['0,0'].enemies[0],{log:m=>log.push(m)});
 assert.equal(g.tiles['1,0'].c56Flood,undefined);
 assert.equal(W.state(g).pieces.length,0);
 assert.equal(W.state(g).markerReceipts.routeAid.item,'LT179');
 assert.ok(log.some(line=>line.includes('Tideglass Chart ignores the first Flood Marker')));
 assert.deepEqual(g.partyQuestItems,['LT179']);

 const resumed=clone(g),replacement=structuredClone(enemies.E104);
 resumed.tiles['0,0'].enemies=[replacement];
 resumed.round++;
 W.activationStart(resumed,replacement);
 assert.equal(resumed.tiles['1,0'].c56Flood,true);
 assert.equal(W.state(resumed).pieces[0].kind,'Flood');
 assert.equal(cost(resumed,W.state(resumed).pieces).cost,1);
 assert.deepEqual(resumed.partyQuestItems,['LT179']);

 const late=withHerald('LT179');
 late.campaign.downtime=true;
 assert.equal(W.apply(late,{type:'piece',id:'late-flood',kind:'Flood',key:'1,0'}),true);
 assert.equal(W.state(late).markerReceipts?.routeAid,undefined);
 const empty=withHerald('LT179');
 empty.tiles['1,0'].revealed=false;
 W.apply(empty,{type:'piece',id:'hidden-flood',kind:'Flood',key:'1,0'});
 assert.equal(W.state(empty).markerReceipts?.routeAid,undefined);
});

test('LT187 waives one exact Q071 movement tax for the party over the entire attempt',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const g={round:3,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,actions:3,
  lyra:{x:0,y:0,hp:8,actions:3},partyQuestItems:['LT187'],campaign:{instanceId32537:'oasis-tax',currentQuest:'Q071',activeEvent:'WE024',
   day:2,questAttempt:1,c6Sunfall:6,questStatus:{Q071:'Available'},c56Quest:{id:'Q071',resolved:false,counters:{ascent:6}}},tiles:{
    '0,0':{id:'L228',edges:{E:1},revealed:true,enemies:[]},
    '1,0':{id:'L229',edges:{W:1,E:1},revealed:true,enemies:[],c56Crushed:true},
    '2,0':{id:'L230',edges:{W:1},revealed:true,enemies:[],c56Heat:true}
   }};
 const quote=(who,to)=>W.moveCost(g,who,to,{moveAction:true});
 assert.equal(quote('Aldric','1,0').markers.oasisTax,undefined,'published Q071 has no default route tax');
 g.hero.x=1;assert.equal(quote('Aldric','2,0').markers.oasisTax,undefined,'Solar Crucible Heat damage is not a movement cost');g.hero.x=0;
 g.tiles['1,0'].c56Mirage=true;
 assert.equal(quote('Aldric','1,0').cost,0);
 const first=quote('Aldric','1,0').markers.oasisWaiver;
 assert.deepEqual(first,{item:'LT187',round:3,hero:'Aldric',from:'0,0',to:'1,0',
  tax:{kind:'Mirage',key:'1,0',direction:'enter',amount:1,source:'World Events!D23'}});
 assert.equal(W.state(g).markerReceipts?.oasisCovenantRoute,undefined);
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Lyra',toKey:'1,0',forced:true}),true);
 assert.equal(W.state(g).markerReceipts?.oasisCovenantRoute,undefined);
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Aldric',toKey:'1,0'}),true);
 assert.deepEqual(W.state(g).markerReceipts.oasisCovenantRoute,first);
 assert.equal(g.tiles['1,0'].c56Crushed,true);
 assert.equal(g.tiles['1,0'].c56Mirage,true);
 assert.deepEqual(g.partyQuestItems,['LT187']);
 g.lyra.x=0;
 assert.equal(quote('Lyra','1,0').cost,1);
 g.round++;
 assert.equal(quote('Aldric','0,0').cost,0);
 g.hero.x=0;assert.equal(quote('Aldric','1,0').cost,1);
 const stale=structuredClone(g);delete stale.enemyRules1074.markerReceipts.oasisCovenantRoute;
 W.preserve(g,stale);assert.deepEqual(W.state(stale).markerReceipts.oasisCovenantRoute,first);
 g.campaign.questAttempt++;
 assert.equal(quote('Aldric','1,0').cost,0);
 g.partyQuestItems=[{id:'LT187',qty:0}];
 assert.equal(quote('Aldric','1,0').cost,1);
});

test('LT187 waives an existing Heat movement rule without waiving a second tax on the same Move',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const g={round:2,phase:'Hero Phase',partyHeroes:['Aldric'],hero:{x:0,y:0},hp:12,actions:3,partyQuestItems:['LT187'],
  campaign:{currentQuest:'Q071',activeEvent:'WE024',c6Sunfall:6,c56Quest:{id:'Q071',resolved:false}},tiles:{
   '0,0':{id:'L217',c56Heat:true,edges:{E:1},revealed:true,enemies:[]},
   '1,0':{id:'L231',c56Mirage:true,edges:{W:1},revealed:true,enemies:[]}
  }};
 const plan=W.moveCost(g,'Aldric','1,0',{moveAction:true});
 assert.equal(plan.markers.oasisWaiver.tax.kind,'Heat');
 assert.deepEqual(plan.markers.reasons.map(reason=>reason.kind),['Mirage']);
 assert.equal(plan.cost,1);
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Aldric',toKey:'1,0'}),true);
 assert.equal(W.state(g).markerReceipts.oasisCovenantRoute.tax.kind,'Heat');
 assert.equal(g.tiles['0,0'].c56Heat,true);
 assert.equal(g.tiles['1,0'].c56Mirage,true);
});
