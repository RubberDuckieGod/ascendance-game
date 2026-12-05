const {test}=require('node:test');
const assert=require('node:assert/strict');
const H=require('../public/healing-summons-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');

function game(enemyId='E030'){
 const actor={hp:4,maxHp:10,actions:1,x:0,y:0,conditions:[],hand:[{id:'H003-009',uid:'sanctuary-copy'}],discard:[]};
 const definition=W.C.byId[enemyId];
 const enemy={id:enemyId,roomEnemyId3301:'current-enemy',name:definition.name,hp:definition.hp,
  armor:definition.armor,range:definition.range,conditions:[]};
 return {phase:'World Phase',round:1,partyHeroes:['Aldric','Lyra','Elara'],hero:{x:0,y:0},hp:10,conditions:[],
  campaign:{currentQuest:'Q003',instanceId32537:'sanctuary-rules'},lyra:{hp:9,x:0,y:0,actions:0,conditions:[]},
  heroRuntimeStates:{Elara:actor},equipped:{Elara:{Accessory:['EQ105']}},
  tiles:{'0,0':{id:'L003',terrain:'Forest',edges:{E:true},enemies:[enemy]},'1,0':{id:'L005',edges:{W:true},enemies:[]}}};
}
function planned(game){const enemy=game.tiles['0,0'].enemies[0],ctx=W.context(game,enemy);return W.A.actionPlan(ctx,W.B.chooseTarget(ctx));}

test('Sanctuary qualifies one real Sweeping Heads group, spends its held copy and protects local allies for just that effect',()=>{
 const g=game(),actor=H.body(g,'Elara'),plan=planned(g),groups=H.sanctuaryGroups(g,plan);
 assert.deepEqual(groups,[{ability:'E030.SweepingHeads',tileKey:'0,0',targets:['Aldric','Lyra']}]);
 const offer={...groups[0],cardUid:'sanctuary-copy'};
 assert.equal(H.sanctuaryPlay(g,offer,{commandId:'valid-reaction'}),true);
 assert.equal(actor.hp,5);assert.equal(actor.actions,0);assert.deepEqual(actor.hand,[]);
 assert.deepEqual(actor.discard,[{id:'H003-009',uid:'sanctuary-copy'}]);
 assert.equal(g.tiles['0,0'].consecratedAuthority33627.cardId,'H003-009');
 assert.equal(H.sanctuaryArmor(g,'Aldric',offer),1);assert.equal(H.sanctuaryArmor(g,'Lyra',offer),1);
 assert.equal(H.sanctuaryArmor(g,'Elara',offer),0);assert.equal(H.sanctuaryArmor(g,'Aldric'),0);
 g.lyra.x=1;assert.equal(H.sanctuaryArmor(g,'Lyra',offer),0);
 assert.equal(H.sanctuaryPlay(g,offer),false);assert.equal(actor.hp,5);
 H.expireOnHeroStart(g,'Elara',{token:'next-own-turn'});
 assert.equal(H.consecrated(g,'0,0'),false);
});

test('Sanctuary ignores repeated hits to one figure, different abilities and ineligible allies without spending a card',()=>{
 const g=game(),actor=H.body(g,'Elara');
 g.lyra.x=1;const hits=planned(g).attacks;
 assert.equal(hits.every(attack=>attack.ability==='E030.ManyHeads'),true);
 assert.equal(hits[0].targetId,hits[1].targetId);
 assert.deepEqual(H.sanctuaryGroups(g,{attacks:hits}),[]);
 g.lyra.x=0;
 assert.deepEqual(H.sanctuaryGroups(g,{attacks:[{ability:'E030.SweepingHeads',targetId:'Aldric'},{ability:'E030.ManyHeads',targetId:'Lyra'}]}),[]);
 g.lyra.hp=0;assert.deepEqual(H.sanctuaryGroups(g,planned(g)),[]);
 g.lyra.hp=9;actor.attackOnlyActions=1;assert.equal(H.sanctuaryCard(g),null);
 assert.equal(H.sanctuaryPlay(g,{tileKey:'0,0',cardUid:'sanctuary-copy'}),false);
 assert.equal(actor.actions,1);assert.equal(actor.hp,4);assert.equal(actor.hand.length,1);
});

test('Sanctuary responds to Nature’s Wrath and its Armor leaves all three direct Nature results unchanged',()=>{
 const g=game('E031'),enemy=g.tiles['0,0'].enemies[0],plan=planned(g),groups=H.sanctuaryGroups(g,plan);
 assert.deepEqual(groups,[{ability:'E031.NaturesWrath',tileKey:'0,0',targets:['Aldric','Lyra']}]);
 assert.equal(H.sanctuaryPlay(g,{...groups[0],cardUid:'sanctuary-copy'}),true);
 W.applyPlan(g,enemy,plan);
 assert.deepEqual([g.hp,g.lyra.hp,H.body(g,'Elara').hp],[7,6,2]);
 assert.equal(H.consecrated(g,'0,0'),true);
});

test('Sanctuary preserves Consecrated Blow’s existing recovery during the same Elara activation cycle',()=>{
 const g=game();
 H.createConsecratedGround(g,'Elara','0,0','H003-004',{commandId:'previous-blow'});
 const original=g.tiles['0,0'].consecratedAuthority33627;
 const [group]=H.sanctuaryGroups(g,planned(g));
 assert.equal(H.sanctuaryPlay(g,{...group,cardUid:'sanctuary-copy'}),true);
 assert.deepEqual(g.tiles['0,0'].consecratedAuthority33627,original);
 assert.equal(H.body(g,'Elara').hp,6);
});
