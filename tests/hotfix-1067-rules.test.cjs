'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../public/hotfix-rules-v1067.js'),M=require('../public/merchant-terrain-rules-33627.js');
test('ledger records accepted balance and does not duplicate unchanged transactions',()=>{const g={gold:20,round:1,campaign:{instanceId32537:'abc',currentQuest:'Q002'}};const a=R.ledger(g);g.gold=35;const b=R.ledger(g,a,{source:'Encounter reward',hero:'Mira',cardId:'EN031'});assert.equal(b.entries[1].delta,15);assert.equal(b.entries[1].balance,35);assert.equal(R.ledger(g,b).entries.length,2);g.gold=10;assert.equal(R.ledger(g,b).entries[2].delta,-25)});
test('Hidden Trail severity 3–4 moves exactly one card to bottom',()=>{const g={encDeck:['A','B','C','D'].map(id=>({id,name:id}))};assert.equal(R.hiddenTrail(g,4,{expected:['A','B'],bottom:0}).changed,true);assert.deepEqual(g.encDeck.map(R.cardKey),['B','C','D','A'])});
test('Hidden Trail severity 5–6 validates complete permutation without mutating on rejection',()=>{const g={encDeck:['A','B','C','D'].map(id=>({id,name:id}))};assert.ok(R.hiddenTrail(g,6,{expected:['A','B','C'],order:[0,0,2]}).error);assert.deepEqual(g.encDeck.map(R.cardKey),['A','B','C','D']);assert.equal(R.hiddenTrail(g,6,{expected:['A','B','C'],order:[2,0,1]}).changed,true);assert.deepEqual(g.encDeck.map(R.cardKey),['C','A','B','D'])});
test('Q002 places exactly two three-supply wagons and three base enemies once',()=>{const g={campaign:{currentQuest:'Q002'},tiles:{'1,0':{id:'L047',enemies:[]}}};assert.equal(R.caravan(g,'1,0',2).changed,true);assert.deepEqual(g.campaign.q002.wagons.map(w=>w.supply),[3,3]);assert.equal(g.tiles['1,0'].enemies.length,3);assert.equal(R.caravan(g,'1,0',2).changed,false);assert.equal(g.tiles['1,0'].enemies.length,3)});
test('purchasing potion changes inventory and gold, not HP or Actions',()=>{const g={partyHeroes:['Aldric'],hero:{x:0,y:0},hp:8,actions:0,gold:100,tiles:{'0,0':{id:'L000',traits:['Settlement']}},inventory:{Aldric:[]}};const p=M.purchase(g,'Aldric','LT002','loot');assert.equal(p.purchased,true);assert.equal(g.hp,8);assert.equal(g.actions,0);assert.equal(g.gold,100-p.price);assert.equal(g.inventory.Aldric[0].id,'LT002')});

function traveling(severity,hero='Mira'){
 const g={partyHeroes:[hero],phase:'Hero Phase',round:4,gold:500,reputation:0,
  heroRuntimeStates:{Mira:{hp:6,maxHp:9,actions:0,x:1,y:0},Rowan:{hp:10,actions:2,x:1,y:0}},
  inventory:{[hero]:[]},equipped:{[hero]:{}},equipmentDecks:{Common:['EQ001','EQ097'],Uncommon:['EQ004'],Rare:['EQ005']},
  lootDeck:['LT002','LT003'],tiles:{'1,0':{id:'L001',traits:['Outdoor'],enemies:[]},'2,0':{id:'L002',traits:[],enemies:[]}},
  campaign:{currentQuest:'Q002'}};
 M.encounterOffer(g,{card:{id:'EN029',name:'Traveling Merchant'},hero,severity,origin:{x:1,y:0}});
 return g;
}
test('EN029 severity 1–2: zero-action hero buys Common Equipment; Uncommon is unavailable',()=>{const g=traveling(2);assert.ok(M.quote(g,'Mira','EQ004').error);const r=M.purchase(g,'Mira','EQ001');assert.equal(r.price,15);assert.equal(g.gold,485);assert.equal(g.heroRuntimeStates.Mira.actions,0);assert.equal(g.inventory.Mira[0].id,'EQ001')});
test('EN029 severity 3–4: Uncommon equipment is available, Rare is unavailable',()=>{const g=traveling(4);assert.equal(M.purchase(g,'Mira','EQ004').price,125);assert.ok(M.quote(g,'Mira','EQ005').error)});
test('EN029 severity 5–6: free Common potion is stored; Rare equipment still costs Gold',()=>{
 const g=traveling(6);
 assert.equal(M.quote(g,'Mira','EQ005').price,335);
 assert.ok(M.quote(g,'Mira','LT003','loot').error);
 assert.equal(M.purchase(g,'Mira','LT002','loot').price,0);
 assert.equal(g.heroRuntimeStates.Mira.hp,6);
 assert.equal(g.heroRuntimeStates.Mira.actions,0);
 assert.equal(g.gold,500);
 assert.equal(g.inventory.Mira[0].id,'LT002');
 assert.deepEqual(g.lootDeck,['LT003']);
 assert.equal(g.activeMerchant.freeUsed,true);
 assert.ok(M.quote(g,'Mira','LT002','loot').error);
 assert.equal(M.purchase(g,'Mira','EQ005').price,335);
});
test('EN029 severity 7+: discount applies to one paid purchase only',()=>{
 const g=traveling(7);
 assert.equal(M.purchase(g,'Mira','EQ097').price,40);
 assert.equal(M.purchase(g,'Mira','EQ001').price,15);
 assert.deepEqual(g.equipmentDecks.Common,[]);
 assert.equal(g.activeMerchant.discountUsed,true);
 assert.equal(g.gold,445);
});
test('EN029 refuses purchases outside the merchant location and when Gold is insufficient',()=>{const g=traveling(3);g.heroRuntimeStates.Mira.x=2;assert.ok(M.purchase(g,'Mira','EQ001').error);g.heroRuntimeStates.Mira.x=1;g.gold=0;const prior=JSON.stringify(g);assert.ok(M.purchase(g,'Mira','EQ001').error);assert.equal(JSON.stringify(g),prior)});
test('EN029 uses explicit buy rather than consumable use and server purchase bypass is narrowly scoped',()=>{const fs=require('node:fs'),server=fs.readFileSync('server.js','utf8'),client=fs.readFileSync('public/mechanics-runtime-33621.js','utf8'),shop=fs.readFileSync('public/merchant-terrain-runtime-33627.js','utf8');assert.ok(server.includes("shop1067=cmd.op==='MERCHANT_BUY'"));assert.ok(server.includes('!fv&&!fvEntry&&!shop1067'));assert.match(client,/if\(op==='MERCHANT_BUY'\|\|op==='CLAIM_BEAST_ENCOUNTER_1061'\)/);assert.ok(shop.includes("button.onclick=()=>window.merchantBuyLoot33627(h,d.id)"));assert.ok(shop.includes("window.switchInventoryScreen?.('merchant')"));});

const H=require('../public/healing-summons-rules-33627.js'),S=require('../public/status-rules-33627.js');
function rocketGame(){
 return {round:2,phase:'Hero Phase',partyHeroes:['Mira'],campaign:{currentQuest:'Q003'},equipped:{},heroRuntimeStates:{Mira:{hp:6,maxHp:9,actions:1,x:0,y:0,conditions:[],hand:[{id:'H010-016',name:'Rocket Boots',uid:'boots',cost:1}],discard:[]}},tiles:{'0,0':{name:'Origin',visited:true,edges:{E:true},enemies:[]},'1,0':{name:'Middle',visited:true,edges:{W:true,E:true},enemies:[]},'2,0':{name:'Destination',visited:true,edges:{W:true},enemies:[]},'0,1':{name:'Disconnected',edges:{},enemies:[]}}}
}
const bootArgs={cardId:'H010-016',cardUid:'boots'};
test('Rocket Boots: two connected moves on final Action, one discard, one next Attack bonus',()=>{const g=rocketGame(),m=g.heroRuntimeStates.Mira;const first=H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true},{commandId:'rocket'});assert.equal(first.error,undefined);assert.equal(m.x,1);assert.equal(m.actions,0);assert.equal(m.discard.length,1);assert.ok(H.hasPending(g,'Mira'));const second=H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'});assert.equal(second.error,undefined);assert.equal(m.x,2);assert.equal(m.actions,0);assert.equal(m.discard.length,1);assert.equal(H.hasPending(g,'Mira'),false);assert.equal(H.takeRocketBootsBonus(g,'Mira'),1);assert.equal(H.takeRocketBootsBonus(g,'Mira'),0);assert.ok(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'1,0'}).error)});
test('Rocket Boots: no teleport, wrong owner, stale receipt, blocked movement or free replay',()=>{for(const [actor,tile,rooted] of [['Mira','2,0',false],['Mira','0,1',false],['Aldric','1,0',false],['Mira','1,0',true]]){const g=rocketGame();if(rooted)g.heroRuntimeStates.Mira.conditions=['Rooted'];const before=JSON.stringify(g);assert.ok(H.playCard(g,actor,{...bootArgs,tileKey:tile}).error);assert.equal(JSON.stringify(g),before)}const g=rocketGame();H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true},{commandId:'rocket'});assert.ok(H.continueRocketBoots(g,'Mira',{moveId:'stale',tileKey:'2,0'}).error);g.tiles['1,0'].enemies=[{hp:2}];assert.ok(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error);assert.equal(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:null}).stopped,true)});
test('Rocket Boots: resolve intermediate First Visit before choosing next Location',()=>{const g=rocketGame();g.tiles['1,0'].visited=false;g.tiles['1,0'].enc=true;g.encDeck=[{id:'EN029'}];const first=H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true},{commandId:'rocket'});assert.ok(first.entryReceipt);assert.ok(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error);assert.ok(H.completeEntry(g,'Mira',{tileKey:'1,0',entryId:'rocket'}).error);g.tiles['1,0'].visited=true;assert.equal(H.completeEntry(g,'Mira',{tileKey:'1,0',entryId:'rocket'}).completed,true);assert.equal(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error,undefined)});
test('Rocket Boots: zero movement is permitted and stale snapshots cannot restore spent buff',()=>{const g=rocketGame(),m=g.heroRuntimeStates.Mira;assert.equal(H.playCard(g,'Mira',{...bootArgs,tileKey:null}).error,undefined);assert.equal(m.x,0);const stale=structuredClone(g);assert.equal(H.takeRocketBootsBonus(g,'Mira'),1);H.preserveCanonical(g,stale);assert.equal(H.takeRocketBootsBonus(stale,'Mira'),0)});
test('Rocket Boots: unused next Attack bonus expires at activation end',()=>{const g=rocketGame(),m=g.heroRuntimeStates.Mira;S.heroStart(g,'Mira',{token:'turn-a'});H.playCard(g,'Mira',{...bootArgs,tileKey:null});assert.ok(m.rocketBootsBonus1068);S.heroEnd(g,'Mira',{token:'turn-a'});assert.equal(H.takeRocketBootsBonus(g,'Mira'),0)});

function rocketRubbleGame(leg,actions){
 const g=rocketGame(),m=g.heroRuntimeStates.Mira,mine=g.tiles[leg==='first'?'0,0':'1,0'];
 g.campaign.currentQuest='Q009';m.actions=actions;
 Object.assign(mine,{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  rubble1058:true,rubbleSearch:true,rubbleIntroducedDifficultTerrain1058:true});
 return {g,m,mine};
}
function rocketRubbleView(m,mine){
 return {x:m.x,actions:m.actions,hand:m.hand.map(card=>card.uid),discard:m.discard.map(card=>card.uid),
  continuation:m.rocketBootsMove1068?.id,bonus:m.rocketBootsBonus1068?.token,
  weak:mine.rubble1058,rubble:mine.rubbleSearch,traits:[...mine.traits]};
}
for(const steps of [0,1])test(`Rocket Boots and SD058 shared Rubble: choose ${steps} steps and arm exactly one Attack bonus`,()=>{
 const {g,m,mine}=rocketRubbleGame('first',1+steps),before=rocketRubbleView(m,mine);
 const result=H.playCard(g,'Mira',{...bootArgs,tileKey:steps?'1,0':null,continueMove:false});
 assert.equal(result.error,undefined);assert.equal(result.continueMove,false);
 assert.deepEqual(rocketRubbleView(m,mine),{...before,x:steps,actions:0,hand:[],discard:['boots'],bonus:'round:2',
  ...(steps?{weak:undefined,rubble:undefined,traits:['Underground','Mine']}:{})});
 assert.equal(H.takeRocketBootsBonus(g,'Mira'),1);assert.equal(H.takeRocketBootsBonus(g,'Mira'),0);
});
test('Rocket Boots and SD058 shared Rubble: first step pays once and second is still free at zero Actions',()=>{
 const {g,m,mine}=rocketRubbleGame('first',2);
 assert.equal(H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true},{commandId:'rocket'}).error,undefined);
 const first={x:1,actions:0,hand:[],discard:['boots'],continuation:'rocket',bonus:'round:2',
  weak:undefined,rubble:undefined,traits:['Underground','Mine']};
 assert.deepEqual(rocketRubbleView(m,mine),first);
 assert.equal(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error,undefined);
 assert.deepEqual(rocketRubbleView(m,mine),{...first,x:2,continuation:undefined});
 const attack=require('../public/enemy-hero-attack-v1074.js');
 assert.equal(attack.resolve(g,'Mira',{key:'2,0'}).breakdown.pending,1);
 assert.equal(attack.resolve(g,'Mira',{key:'2,0'}).breakdown.pending,0);
});
for(const blocked of [false,true])test(`Rocket Boots and SD058 shared Rubble: ${blocked?'blocked':'unaffordable'} first step keeps the card`,()=>{
 const {g,m,mine}=rocketRubbleGame('first',blocked?2:1);
 if(blocked)mine.edges.E={open:true,blocked:true};
 const before=rocketRubbleView(m,mine);
 const result=H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true});
 assert.match(result.error,blocked?/connected revealed Location/:/needs 1 additional Action/);
 assert.deepEqual(rocketRubbleView(m,mine),before);
});
test('Rocket Boots and SD058 shared Rubble: blocked second step holds the paid card and pay when the route opens',()=>{
 const {g,m,mine}=rocketRubbleGame('second',2);
 mine.edges.E={open:true,blocked:true};
 assert.equal(H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true},{commandId:'rocket'}).error,undefined);
 const staged={x:1,actions:1,hand:[],discard:['boots'],continuation:'rocket',bonus:'round:2',
  weak:true,rubble:true,traits:['Underground','Mine','Difficult Terrain']};
 assert.deepEqual(rocketRubbleView(m,mine),staged);
 assert.match(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error,/connected revealed Location/);
 assert.deepEqual(rocketRubbleView(m,mine),staged);
 mine.edges.E=true;
 assert.equal(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error,undefined);
 assert.deepEqual(rocketRubbleView(m,mine),{...staged,x:2,actions:0,continuation:undefined,
  weak:undefined,rubble:undefined,traits:['Underground','Mine']});
});
test('Rocket Boots and SD058 shared Rubble: unaffordable second step remains optional and Stop keeps the bonus',()=>{
 const {g,m,mine}=rocketRubbleGame('second',1);
 assert.equal(H.playCard(g,'Mira',{...bootArgs,tileKey:'1,0',continueMove:true},{commandId:'rocket'}).error,undefined);
 const before=rocketRubbleView(m,mine);
 assert.equal(before.actions,0);
 assert.match(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:'2,0'}).error,/needs 1 additional Action/);
 assert.deepEqual(rocketRubbleView(m,mine),before);
 assert.equal(H.continueRocketBoots(g,'Mira',{moveId:'rocket',tileKey:null}).stopped,true);
 assert.deepEqual(rocketRubbleView(m,mine),{...before,continuation:undefined});
 assert.equal(H.takeRocketBootsBonus(g,'Mira'),1);
});

function grandGame(enemies=[]){const g=rocketGame(),m=g.heroRuntimeStates.Mira;m.actions=3;m.hand=[{id:'H010-020',uid:'grand',name:'Grand Invention',category:'Attack',cost:3}];g.tiles['0,0'].enemies=enemies;return g}
const grandArgs={cardId:'H010-020',cardUid:'grand'};
test('Grand Invention: empty Location still deploys canonical Turret for one cost and discard',()=>{const g=grandGame();const result=H.playCard(g,'Mira',grandArgs,{commandId:'grand'});assert.equal(result.error,undefined);assert.equal(result.grandAttack,false);assert.equal(g.heroCreatedPieces3294.length,1);assert.equal(g.heroCreatedPieces3294[0].locationKey,'0,0');assert.equal(g.heroRuntimeStates.Mira.turret.pieceId33628,result.pieceId);assert.equal(g.heroRuntimeStates.Mira.actions,0);assert.equal(g.heroRuntimeStates.Mira.discard.length,1)});
test('Grand Invention: existing Turret remains at original Location and final-Action Attack is held by receipt',()=>{const g=grandGame([{hp:9,roomEnemyId3301:'E1'}]),m=g.heroRuntimeStates.Mira;m.turret={x:1,y:0,hp:4,maxHp:4};H.reconcile(g);const before=g.heroCreatedPieces3294[0].id;const result=H.playCard(g,'Mira',grandArgs,{commandId:'grand'});assert.equal(result.pieceId,before);assert.equal(result.grandAttack,true);assert.equal(g.heroCreatedPieces3294.length,1);assert.equal(g.heroCreatedPieces3294[0].locationKey,'1,0');assert.ok(H.hasPending(g,'Mira'));const stale=structuredClone(g);assert.equal(H.completeGrand(g,'Mira','wrong'),false);assert.equal(H.completeGrand(g,'Mira','grand'),true);assert.equal(H.hasPending(g,'Mira'),false);assert.equal(H.completeGrand(g,'Mira','grand'),false);H.preserveCanonical(g,stale);assert.equal(H.grandReceipt(stale,'Mira'),undefined)});

function miraCard(id,enemies=[{id:'E001',roomEnemyId3301:'a',hp:20,conditions:[]}]){const g=rocketGame(),m=g.heroRuntimeStates.Mira;m.actions=3;m.hand=[{id,uid:'card',name:H.CARDS[id].name,category:'Attack',cost:H.CARDS[id].cost}];g.tiles['0,0'].enemies=enemies;return g}
test('Precision Bolt counts beneficial as well as harmful status; range and selected UID validated',()=>{for(const condition of ['Guarded','Shocked',null]){const g=miraCard('H010-001');if(condition)g.tiles['0,0'].enemies[0].conditions=[condition];const target=H.miraTargets(g,'Mira','H010-001')[0];assert.equal(H.playCard(g,'Mira',{cardId:'H010-001',cardUid:'card',target},{commandId:'a'}).error,undefined);const receipt=H.grandReceipt(g,'Mira');assert.equal(H.miraAttackPlan(g,'Mira',receipt,target).bonus,condition?1:0);assert.equal(H.completeGrand(g,'Mira','a'),true);assert.equal(H.completeGrand(g,'Mira','a'),false)}});
test('Arc Cannon validates a distinct secondary in primary Location and records exactly one Attack',()=>{const g=miraCard('H010-007',[{id:'E001',roomEnemyId3301:'a',hp:20},{id:'E002',roomEnemyId3301:'b',hp:20}]);const [target,secondary]=H.miraTargets(g,'Mira','H010-007');const before=JSON.stringify(g);assert.ok(H.playCard(g,'Mira',{cardId:'H010-007',cardUid:'card',target,secondary:target}).error);assert.equal(JSON.stringify(g),before);assert.equal(H.playCard(g,'Mira',{cardId:'H010-007',cardUid:'card',target,secondary},{commandId:'arc'}).error,undefined);const p=H.grandReceipt(g,'Mira');assert.equal(p.targets.length,1);assert.equal(p.secondary.id,'b');assert.equal(H.miraAttackPlan(g,'Mira',p,target).bonus,2);});
test('Overloaded Reactor applies its Burning bonus within the Attack before defenses',()=>{
 const W=require('../public/enemy-world-v1074.js'),targets=[
  {id:'E001',roomEnemyId3301:'burning',hp:20,conditions:['Burning','Protected']},
  {id:'E002',roomEnemyId3301:'clean',hp:20,conditions:[]},
  {id:'E031',roomEnemyId3301:'ethereal',hp:20,conditions:['Burning','Guarded']},
 ];
 const game=miraCard('H010-008',targets);
 H.playCard(game,'Mira',{cardId:'H010-008',cardUid:'card'},{commandId:'reactor'});
 const receipt=H.grandReceipt(game,'Mira');
 assert.deepEqual(receipt.targets.map(ref=>{const {bonus,onHit}=H.miraAttackPlan(game,'Mira',receipt,ref);return [bonus,onHit];}),
  [[3,null],[3,null],[3,null]]);
 const frame={attackerId:'Mira',attackerKind:'hero',isAttack:true,equipmentCard1061:'H010-008'};
 assert.deepEqual(targets.map((enemy,i)=>W.damageEnemy(game,enemy,0,{...frame,eventId:`reactor-${i}`}).damage),[1,1,0]);
 assert.deepEqual(targets.map(enemy=>enemy.conditions),[['Burning'],[],['Burning','Guarded']]);
 assert.equal(game.heroRuntimeStates.Mira.actions,0);
 assert.ok(H.hasPending(game,'Mira'));
 game.equipped={Mira:{Weapon:'EQ115'}};
 game.tiles['0,0'].consecratedAuthority33627={active:true,owner:'Elara',cardId:'H003-004'};
 targets[0].conditions.push('Guarded');
 assert.equal(W.damageEnemy(game,targets[0],2,{...frame,eventId:'reactor-sunhammer'}).damage,4);
 assert.deepEqual(targets[0].conditions,['Burning']);
 assert.equal(game.enemyRules1074.receipts.radiantImpact1061.Mira.eventId,'reactor-sunhammer');
});
test('Repeating Shot: chosen card is discarded and replacement drawn once when the Attack receipt settles',()=>{const g=miraCard('H010-002'),m=g.heroRuntimeStates.Mira;m.hand.push({uid:'cycle',id:'H010-004'});m.deck=[{uid:'draw',id:'H010-005'}];const target=H.miraTargets(g,'Mira','H010-002')[0];H.playCard(g,'Mira',{cardId:'H010-002',cardUid:'card',target,discardUid:'cycle'},{commandId:'cycle-once'});assert.equal(m.hand[0].uid,'cycle');assert.ok(H.completeGrand(g,'Mira','cycle-once'));assert.deepEqual(m.hand.map(c=>c.uid),['draw']);assert.deepEqual(m.discard.map(c=>c.uid),['card','cycle']);assert.equal(H.completeGrand(g,'Mira','cycle-once'),false)});
test('Grapple Launcher: ignores Engagement but not Rooted, no teleport or extra action',()=>{const g=miraCard('H010-015'),m=g.heroRuntimeStates.Mira;const args={cardId:'H010-015',cardUid:'card',tileKey:'1,0'};m.conditions=['Rooted'];assert.ok(H.playCard(g,'Mira',args).error);m.conditions=[];assert.ok(H.playCard(g,'Mira',{...args,tileKey:'2,0'}).error);assert.equal(H.playCard(g,'Mira',args).error,undefined);assert.equal(m.x,1);assert.equal(m.actions,2);assert.equal(m.discard.length,1)});

test('EN028 Severity 1–2 leaves the deck uninspected and does not earn a skip',()=>{
 for(const severity of [1,2]){
  const game={campaign:{currentQuest:'Q001',activeEvent:'WE001'},encDeck:[{id:'EN030'}]};
  const before=structuredClone(game);
  assert.deepEqual(R.hiddenTrail(game,severity,null),{changed:false});
  assert.deepEqual(game,before);
 }
});

test('EN028 persists the earned chapter skip and spends it on exactly one Travel Encounter',()=>{
 const game={campaign:{instanceId32537:'trail',currentQuest:'Q001',activeEvent:'WE001'},
  encDeck:[{id:'EN030'},{id:'EN027'}],encDiscard:[{id:'EN028'}]};
 assert.deepEqual(R.hiddenTrail(game,7,null),{changed:true});
 const saved=structuredClone(game),next=structuredClone(game);
 delete next.campaign.hiddenTrail1067;
 next.campaign.currentQuest='Q002';
 R.preserveHiddenTrail(saved,next);
 assert.deepEqual(next.campaign.hiddenTrail1067,{chapter:'WE001'});
 assert.equal(R.consumeHiddenTrail(next,'Search Card'),false);
 assert.equal(R.consumeHiddenTrail(next,'First Visit'),true);
 assert.equal(R.consumeHiddenTrail(next,'First Visit'),false);
 assert.deepEqual(next.encDeck,saved.encDeck);assert.deepEqual(next.encDiscard,saved.encDiscard);
 const stale=structuredClone(saved);
 R.preserveHiddenTrail(next,stale);
 assert.equal(R.hiddenTrailPending(stale),false);
 const another=structuredClone(saved);another.campaign.instanceId32537='another';
 R.preserveHiddenTrail(saved,another);
 assert.equal(R.hiddenTrailPending(another),false);
});

test('EN028 restores a legacy pending skip in its current chapter and clears it on authored advancement',()=>{
 const game={campaign:{instanceId32537:'trail',currentQuest:'Q002',activeEvent:'WE001',day:3,downtime:true,
  questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Available'}},partyHeroes:['Garruk'],skipNextTravelEncounter320:true};
 R.preserveHiddenTrail(game,game);
 assert.deepEqual(game.campaign.hiddenTrail1067,{chapter:'WE001'});
 assert.equal(game.skipNextTravelEncounter320,undefined);
 const world=require('../public/world-event-chain-rules-33627.js');
 const advanced=world.advance(game,{id:'trail-chapter-end',fromEvent:'WE001',fromQuest:'Q002',questEpoch33626:0,baseRevision:4},
  {actor:'Garruk',isHost:true,revision:4});
 assert.equal(advanced.error,undefined);
 assert.equal(advanced.game.campaign.activeEvent,'WE002');
 assert.equal(R.hiddenTrailPending(advanced.game),false);
 assert.equal(advanced.game.campaign.hiddenTrail1067,undefined);
});
