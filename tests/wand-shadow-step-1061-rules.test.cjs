'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const Wand=require('../public/wand-shadows-1061.js');

const spell={id:'H011-011',uid:'H011-011-0',speed:'Action'};
const cast={cardId:spell.id,cardUid:spell.uid,cost:1};
const hand={hand:[spell],discard:[]};
const discarded={hand:[],discard:[spell]};

function game(hero='Malachar'){
 return {round:3,phase:'Hero Phase',partyHeroes:[hero],activeHero:hero,
  campaign:{instanceId32537:'wand-shadow-step',currentQuest:'Q003',day:1},
  heroRuntimeStates:{[hero]:{hp:9,x:0,y:0,actions:2,conditions:[]}},
  equipped:{[hero]:{Weapon:'EQ072',Accessory:[]}},
  tiles:{'0,0':{id:'L000',edges:{E:{open:true},S:{open:true,blocked:true}},enemies:[]},
   '1,0':{id:'L026',name:'East Cavern',revealed:true,visited:true,edges:{W:{open:true}},enemies:[]},
   '0,1':{id:'L027',name:'Sealed Cavern',revealed:true,visited:true,edges:{N:{open:true}},enemies:[]}}};
}

test('Shadow Step authenticates a printed owner Spell and the exact hand-to-discard and Action payment',()=>{
 const g=game();
 assert.equal(Wand.validTransition(g,'Malachar',cast,hand,discarded,1),true);
 assert.equal(Wand.validTransition(g,'Malachar',cast,hand,discarded,0),false);
 assert.equal(Wand.validTransition(g,'Malachar',{...cast,cost:0},hand,discarded,0),false);
 assert.equal(Wand.validTransition(g,'Malachar',cast,hand,hand,1),false);
 assert.equal(Wand.validTransition(g,'Malachar',cast,hand,{hand:[],discard:[{...spell,uid:'H011-011-1'}]},1),false);
 assert.equal(Wand.validTransition(g,'Lyra',cast,hand,discarded,1),false);
 const fake={...spell,id:'H011-999',traits:'Spell'};
 assert.equal(Wand.validTransition(g,'Malachar',{...cast,cardId:fake.id},
  {hand:[fake],discard:[]},{hand:[],discard:[fake]},1),false);
 g.equipped.Malachar.Weapon=null;
 assert.equal(Wand.validTransition(g,'Malachar',cast,hand,discarded,1),false);
});

test('Shadow Step recognizes the three printed Signature Spells with their actual timing and payment',()=>{
 for(const [hero,cardId] of [['Vaelis','H004-020'],['Vaelis','H004-021'],['Malachar','H011-020']]){
  const g=game(hero),card={id:cardId,uid:cardId+':1',speed:'Action'};
  const claim={cardId,cardUid:card.uid,cost:3};
  assert.equal(Wand.validTransition(g,hero,claim,{hand:[card]},{hand:[],discard:[card]},3),true);
  assert.equal(Wand.validTransition(g,hero,claim,{hand:[card]},{hand:[],discard:[card]},0),false);
 }
});

test('Shadow Step rejects a zero-cost claim under Vaelis’s minimum-one Spellweaver discount',()=>{
 const g=game('Vaelis');
 const arcane={id:'H004-013',uid:'H004-013-0',speed:'Action'};
 const claim={cardId:arcane.id,cardUid:arcane.uid,cost:0};
 const before={hand:[arcane],discard:[]},after={hand:[],discard:[arcane]};
 assert.equal(Wand.validTransition(g,'Vaelis',claim,before,after),false);
 g.levels={Vaelis:7};
 g.heroAbilityRuntime3362={flags:{'Vaelis::Spellweaver Discount':true}};
 assert.equal(Wand.validTransition(g,'Vaelis',claim,before,after),false);
});

test('Shadow Step chooses one canonical legal connection, survives a reload, and cannot replay or charge a Move Action',()=>{
 const g=game(),h='Malachar';
 const receipt=Wand.arm(g,h,cast,'actual-cast');
 assert.equal(receipt.cardUid,spell.uid);
 assert.equal(Wand.arm(g,h,cast,'actual-cast'),null);
 assert.deepEqual(Wand.moves(g,h).map(move=>move.tileKey),['1,0']);
 const saved=structuredClone(g);
 assert.match(Wand.decide(saved,h,{offerId:receipt.id,tileKey:'0,1'}).error,/connected Location/);
 assert.equal(Wand.offer(saved,h).id,receipt.id);
 assert.equal(Wand.decide(saved,h,{offerId:receipt.id,tileKey:'1,0'}).cost,0);
 const moved=S.position(saved,h);
 assert.deepEqual([moved.x,moved.y,moved.hp,moved.actions],[1,0,9,2]);
 assert.equal(S.moveActionsUsed(saved,h),0);
 assert.equal(Wand.offer(saved,h),null);
 assert.match(Wand.decide(saved,h,{offerId:receipt.id,tileKey:'1,0'}).error,/unavailable/);
 assert.equal(W.scope(g),W.scope(saved));
});

test('Shadow Step suppresses Smoke Bomb reaction while retaining a mandatory entry effect',()=>{
 const g=game(),h='Malachar',east=g.tiles['1,0'];
 const enemy=id=>({...W.C.byId[id],enemyId:id,hp:5,conditions:[]});
 east.enemies=[enemy('E011'),enemy('E003')];
 const ordinary=structuredClone(g);
 Object.assign(S.position(ordinary,h),{x:1,y:0});
 W.heroMoved(ordinary,h,'0,0');
 assert.equal(ordinary.tiles['0,0'].enemies.some(foe=>W.enemyId(foe)==='E011'),true);
 const receipt=Wand.arm(g,h,cast,'no-enemy-reaction');
 assert.equal(Wand.decide(g,h,{offerId:receipt.id,tileKey:'1,0'}).cost,0);
 assert.equal(east.enemies.some(foe=>W.enemyId(foe)==='E011'),true);
 const spearman=east.enemies.find(foe=>W.enemyId(foe)==='E003');
 assert.equal(W.enemyArmor(g,spearman),1);
});
