'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const light=require('../public/lighting-loot-rules-1061.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');
const world=require('../public/enemy-world-v1074.js');

function fixture(){
 return {
  round:3,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  campaign:{currentQuest:'Q003',questStatus:{Q003:'Active'},instanceId32537:'lighting-test'},
  roomAuthority3300:{turnHero:'Aldric',startSeqByHero:{Aldric:1,Lyra:0}},
  hero:{x:0,y:0},hp:7,actions:3,conditions:[],statusActivation33627:{start:'Aldric-first'},
  lyra:{x:0,y:0,hp:6,actions:3,conditions:[]},
  heroDeck:[],heroHand:[],heroDiscard:[],lootDiscard:[],
  inventory:{Aldric:[{id:'LT023',key:'torch',kind:'loot',qty:2},{id:'LT024',key:'oil',kind:'loot',qty:2}],Lyra:[]},
  tiles:{
   '0,0':{id:'L012',name:'Cave Entrance',edges:{E:true},enemies:[]},
   '1,0':{id:'L043',name:'Foggy Meadow',edges:{W:true,E:true},enemies:[]},
   '2,0':{id:'L002',name:'Dense Woods',edges:{W:true},enemies:[]}
  }
 };
}
const use=(g,itemKey,choiceId)=>light.use(g,'Aldric',{itemKey,choiceId});

test('LT023 tracks each paid Torch choice for its user through the round',()=>{
 const g=fixture();
 assert.equal(use(g,'torch','cave-dark').error,undefined);
 assert.equal(light.ignores(g,'Aldric','cave-dark'),true);
 assert.equal(light.ignores(g,'Aldric','dense-fog'),false);
 assert.equal(light.ignores(g,'Lyra','cave-dark'),false);
 assert.equal(use(g,'torch','dense-fog').error,undefined);
 assert.equal(light.ignores(g,'Aldric','cave-dark'),true);
 assert.equal(light.ignores(g,'Aldric','dense-fog'),true);
 assert.equal(light.ignores(g,'Aldric','dense-woods'),false);
 assert.equal(g.actions,1);
 assert.deepEqual(g.lootDiscard,['LT023','LT023']);
 g.round++;
 assert.equal(light.ignores(g,'Aldric','cave-dark'),false);
 assert.equal(light.ignores(g,'Aldric','dense-fog'),false);
 const woods=g.tiles['2,0'],cave=g.tiles['0,0'];
 assert.equal(light.denseWoodsPenalty(g,'Aldric',cave,woods),-1);
 g.inventory.Aldric.push({id:'LT023',key:'woods-torch',kind:'loot',qty:1});
 assert.equal(use(g,'woods-torch','dense-woods').error,undefined);
 assert.equal(light.denseWoodsPenalty(g,'Aldric',cave,woods),0);
 assert.equal(light.denseWoodsPenalty(g,'Lyra',cave,woods),-1);
});

test('LT024 expires after the next actual activation without shortening the original Torch',()=>{
 for(const sameRound of [false,true]){
  const g=fixture();
  assert.equal(use(g,'torch','cave-dark').error,undefined);
  assert.equal(use(g,'oil','extend').error,undefined);
  g.statusActivation33627.end='Aldric-first';
  light.expireHeroEnd(g,'Aldric','Aldric-first');
  if(!sameRound)g.round++;
  g.statusActivation33627.start='Aldric-next';
  assert.equal(light.ignores(g,'Aldric','cave-dark'),true);
  assert.equal(light.ignores(g,'Aldric','dense-fog'),false);
  g.statusActivation33627.end='Aldric-next';
  light.expireHeroEnd(g,'Aldric','Aldric-next');
  assert.equal(light.ignores(g,'Aldric','cave-dark'),sameRound);
  g.round++;
  assert.equal(light.ignores(g,'Aldric','cave-dark'),false);
  assert.deepEqual(g.lootDiscard,['LT023','LT024']);
 }
 const saved=fixture();
 delete saved.statusActivation33627;
 Object.assign(saved.roomAuthority3300,{version:'3.36.21',round:3,started:{Aldric:true}});
 assert.equal(use(saved,'torch','cave-dark').error,undefined);
 assert.equal(use(saved,'oil','extend').error,undefined);
 const currentToken=light.roomActivationToken(saved,'Aldric',saved.roomAuthority3300);
 saved.statusActivation33627={end:currentToken};
 light.expireHeroEnd(saved,'Aldric',currentToken);
 saved.round++;
 assert.equal(light.ignores(saved,'Aldric','cave-dark'),true);
});

test('LT024 consumes one copy only for an exact local extinguishable target',()=>{
 const g=fixture();
 const local=g.tiles['0,0'],remote=g.tiles['1,0'];
 Object.assign(local,{burning:true,extinguishableBurning:false});
 Object.assign(remote,{burning:true,extinguishableBurning:true});
 world.state(g).pieces.push(
  {id:'near-fire',sourceId:'E014',kind:'Fire',key:'0,0',active:true},
  {id:'far-fire',sourceId:'E014',kind:'Fire',key:'1,0',active:true},
  {id:'trail',sourceId:'E061',kind:'BurningTrail',key:'0,0',active:true}
 );
 const before=structuredClone(g);
 for(const target of ['extinguish:location:0,0','extinguish:location:1,0','extinguish:piece:far-fire','extinguish:piece:trail']){
  assert.ok(use(g,'oil',target).error,target);
  assert.deepEqual(g,before);
 }
 assert.equal(use(g,'oil','extinguish:piece:near-fire').error,undefined);
 assert.deepEqual(world.state(g).pieces.map(piece=>piece.id),['far-fire','trail']);
 assert.equal(g.actions,2);
 assert.deepEqual(g.lootDiscard,['LT024']);
 local.extinguishableBurning=true;
 assert.equal(use(g,'oil','extinguish:location:0,0').error,undefined);
 assert.equal(local.burning,undefined);
 assert.equal(remote.burning,true);
 assert.equal(g.actions,1);
 assert.deepEqual(g.lootDiscard,['LT024','LT024']);
});

test('First Visit lighting uses the same effect without spending an Action or the saved waiver',()=>{
 const g=fixture();
 g.tiles['0,0'].id='L071';
 g.tiles['1,0'].id='L012';
 g.freeConsumable32526=true;
 g.actions=0;
 const step=(action,extra)=>firstVisit.execute(g,'Aldric',{feature:'L071',action,...extra},{turnHero:'Aldric',requireActive:true});
 assert.equal(firstVisit.entry(g,'0,0','Aldric'),true);
 const chosen=step('choose',{option:0,target:'Aldric'});
 assert.equal(chosen.pending.kind,'i');
 const index=chosen.pending.options.findIndex(label=>label.includes('Dark Interior'));
 assert.ok(index>=0);
 assert.equal(step('pick',{indices:[index]}).resolved,true);
 assert.equal(light.ignores(g,'Aldric','cave-dark'),true);
 assert.equal(g.hp,8);
 assert.equal(g.actions,0);
 assert.equal(g.freeConsumable32526,true);
 assert.deepEqual(g.lootDiscard,['LT023']);
 assert.equal(g.inventory.Aldric.find(item=>item.id==='LT023').qty,1);
 assert.ok(step('pick',{indices:[index]}).error);
 assert.deepEqual(g.lootDiscard,['LT023']);
 const old=fixture();
 Object.assign(old.tiles['0,0'],{id:'L010',name:'Old Watchfire',burning:true});
 old.actions=0;
 const watchfire=(action,extra)=>firstVisit.execute(old,'Aldric',{feature:'L010',action,...extra},{turnHero:'Aldric',requireActive:true});
 assert.equal(firstVisit.entry(old,'0,0','Aldric'),true);
 const oils=watchfire('choose',{option:0,target:'Aldric'}).pending.options;
 const oil=oils.findIndex(label=>label.includes('Extinguish Burning'));
 assert.ok(oil>=0);
 assert.equal(watchfire('pick',{indices:[oil]}).resolved,true);
 assert.equal(old.tiles['0,0'].burning,undefined);
 assert.deepEqual(old.lootDiscard,['LT024']);
});
