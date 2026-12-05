'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const Rules=require('../public/kael-beyond-motion-1061.js');
const Attack=require('../public/enemy-hero-attack-v1074.js');
const World=require('../public/enemy-world-v1074.js');
const Downtime=require('../public/downtime-rules-33622.js');

const hero='Kael',context={turnHero:hero};
const enemy=(id,hp=1,armor=0)=>({id:'E001',roomEnemyId3301:id,name:id,hp,max:hp,armor,conditions:[]});
const tile=(edges,enemies=[],traits=[])=>({id:'L001',name:'Forest Road',edges,enemies,traits,visited:true,revealed:true});
function state(weapon='EQ004'){
 const loot=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
 const game={partyHeroes:[hero],phase:'Hero Phase',activeHero:hero,round:3,gold:50,
  campaign:{instanceId32537:'kael-beyond',currentQuest:'Q003',downtime:true,day:2,
   lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}},
  xp:{Kael:13500},levels:{Kael:16},heroRuntimeStates:{Kael:{hp:9,x:0,y:0,actions:3,conditions:[],hand:[],deck:[],discard:[],statusActivation33627:{start:'current-hero-turn'}}},
  equipped:{Kael:{Weapon:weapon,Accessory:[]}},inventory:{Kael:[loot('LT069',2),loot('LT064',1)]},lootDiscard:[],
  tiles:{'0,0':{...tile({E:true,S:true}),facilities:['Enchanting Table']},
   '1,0':tile({W:true,E:true},[enemy('first',5,2)]),'2,0':tile({W:true,E:true},[enemy('second',1)]),
   '3,0':tile({W:true,E:true},[enemy('third')]),'4,0':tile({W:true,E:true},[enemy('fourth')]),
   '5,0':tile({W:true},[enemy('fifth')]),'0,1':{...tile({N:true}),revealed:false}}};
 assert.equal(Downtime.act(game,hero,'Craft').error,undefined);
 const selected=Downtime.craftState(game,hero,'CR183').targets.find(row=>row.slot==='Weapon');
 const mount=Downtime.craft(game,hero,'CR183',{targetReference:selected.reference});
 assert.equal(mount.error,undefined);
 game.campaign.downtime=false;
 return {game,mount};
}
const quote=g=>Rules.options(g,hero,context);
const choose=(g,choice,args)=>Rules.resolve(g,hero,{choice,...args},context);
const move=(g,tileKey)=>choose(g,'move',{tileKey});
const hit=(g,targetId)=>choose(g,'strike',{targetId,weapon:quote(g).weapon});

test('Beyond Motion requires a real Move, each exact same-copy Basic, and at most five connected entries',()=>{
 const {game,mount}=state();
 const bonus=Attack.preview(game,hero,{key:'1,0'}).attackValue;
 assert.deepEqual(quote(game).moves.map(row=>row.key),['1,0']);
 assert.match(hit(game,'first').error,/entered Location/);
 assert.equal(Rules.used(game),false);
 for(const [index,id] of ['first','second','third','fourth','fifth'].entries()){
  assert.equal(move(game,`${index+1},0`).cost,0);
  assert.equal(game.heroRuntimeStates.Kael.actions,3);
  assert.deepEqual(quote(game).targets.map(row=>row.id),[id]);
  if(index===0){
   assert.match(move(game,'2,0').error,/current Basic Attack/);
   const first=World.find(game,id).en;
   first.hp=bonus+1;
  }
  const attack=hit(game,id);
  assert.equal(attack.enemyDamage[0].removed,true);
  const record=Rules.receipt(game).attacks[index];
  assert.equal(record.weaponId,'EQ004');
  assert.equal(record.weaponInstanceId,mount.attachment.targetId);
  assert.equal(record.etched,true);
  if(index===0)assert.equal(record.damage,bonus+1); // Flowing Storm +1, Empty Hand ignores 1 of 2 Armor, and the rune adds 1.
  assert.equal(attack.beyondPending,index<4);
 }
 assert.equal(World.S.moveActionsUsed(game,hero),5);
 assert.match(move(game,'4,0').error,/already been used/);
});

test('Beyond Motion preserves real entries, rejects other Heroes and stale Weapons, and respects blocked movement',()=>{
 const {game}=state();
 assert.match(Rules.resolve(game,'Aldric',{choice:'move',tileKey:'1,0'},context).error,/Level 16 Kael/);
 game.tiles['0,0'].traits=['Difficult Terrain'];
 game.heroRuntimeStates.Kael.actions=0;
 assert.match(move(game,'1,0').error,/revealed connected/);
 game.heroRuntimeStates.Kael.actions=1;
 assert.equal(move(game,'1,0').cost,1);
 assert.equal(Rules.pending(game).entry,'1,0');
 assert.match(choose(game,'strike',{targetId:'first',weapon:{id:'EQ045'}}).error,/Weapon changed/);
 const restored=structuredClone(game);
 delete restored.kaelBeyondMotion1061;
 Rules.preserve(game,restored);
 assert.deepEqual(Rules.receipt(game),Rules.receipt(restored));
 assert.equal(choose(restored,'skip').beyondPending,true);
 assert.deepEqual(quote(restored).moves,[]); // Skipping an Enemy leaves Kael Engaged.
 assert.equal(choose(restored,'finish').beyondPending,false);
 assert.match(move(restored,'2,0').error,/already been used/);
 restored.campaign.currentQuest='Q004';
 Rules.preserve(game,restored,{freshAttempt:true});
 assert.equal(Rules.used(restored),false);
});

test('An etched Beyond Motion shot adds only to the loaded primary and keeps the actual Fire splash separate',()=>{
 const {game}=state('EQ057');
 game.tiles['1,0'].enemies=[enemy('first',20),enemy('splash',20)];
 assert.equal(move(game,'1,0').cost,0);
 const shot=hit(game,'first');
 assert.equal(shot.enemyDamage[1].enemyId,'splash');
 assert.equal(shot.enemyDamage[1].hpAfter,18);
 assert.equal(Rules.receipt(game).attacks[0].etched,true);
 assert.equal(Attack.crossbowUnloaded(game,hero),true);
});
