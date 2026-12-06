'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Ward=require('../public/arcane-ward-1061.js');
const World=require('../public/enemy-world-v1074.js');

const card={id:'H004-019',uid:'ward-copy',name:'Arcane Ward',speed:'Action',cost:2};
function scenario(){
 const tile=(id,name,extra={})=>({id,name,revealed:true,traits:[],edges:{},enemies:[],...extra});
 return {phase:'Hero Phase',round:1,activeHero:'Vaelis',partyHeroes:['Vaelis','Aldric'],
  campaign:{instanceId32537:'ward-rules',activeEvent:'WE005',currentQuest:'Q013',questAttempt:1},
  hp:8,hero:{x:0,y:0},equipped:{Vaelis:{Weapon:'EQ024'},Aldric:{}},
  heroRuntimeStates:{Vaelis:{x:0,y:0,hp:4,actions:3,hand:[{...card}],discard:[],conditions:[]}},
  tiles:{'0,0':tile('L052','Origin'),'3,0':tile('L053','Distant road'),'4,0':tile('L054','Covered tile',{unrevealed:true})}};
}
function foe(id,hp,token='ward-crypt'){
 return {...structuredClone(World.C.get(id)),enemyId:id,enemyUid1074:id+'-'+hp,encounterToken:token,hp,conditions:[],enemyState1074:{}};
}
function place(g,{id='ward-one',tileKey='3,0',actor='Vaelis',uid=card.uid,...context}={}){
 return Ward.place(g,actor,{tileKey,cardUid:uid},{turnHero:'Vaelis',commandId:id,...context});
}
test('Arcane Ward uses the exact owned card and accepts any revealed Location',()=>{
 const g=scenario(),body=g.heroRuntimeStates.Vaelis;
 assert.deepEqual(Ward.locations(g).map(tile=>tile.key),['0,0','3,0']);
 assert.match(place(g,{actor:'Aldric'}).error,/Vaelis/);
 assert.match(place(g,{tileKey:'4,0'}).error,/revealed/);
 assert.match(place(g,{uid:'other-copy'}).error,/exact/);
 assert.match(place(g,{turnHero:'Aldric'}).error,/turn/);
 body.attackOnlyActions=2;
 assert.match(place(g).error,/2 general Actions/);
 assert.equal(Ward.active(g),null);
 assert.deepEqual(body.hand,[card]);
 body.attackOnlyActions=0;
 assert.equal(place(g).cost,2);
 assert.equal(body.actions,1);
 assert.deepEqual(body.discard,[card]);
 assert.deepEqual(g.tiles['3,0'].arcaneWard32527,Ward.active(g));
});
test('Archmage’s Staff applies Arcane Mastery to the exact Ward once each Round',()=>{
 const g=scenario(),body=g.heroRuntimeStates.Vaelis;
 g.equipped.Vaelis.Weapon='EQ067';
 body.attackOnlyActions=3;
 assert.match(place(g).error,/1 general Action/);
 assert.equal(body.archmageStaffRound32612,undefined);
 body.attackOnlyActions=0;
 assert.equal(place(g).cost,1);
 assert.equal(body.actions,2);
 assert.equal(body.archmageStaffRound32612,1);
 // A later return of the same physical card does not refund the Round use.
 body.hand.push(body.discard.pop());
 assert.equal(place(g,{id:'ward-returned'}).cost,2);
 assert.equal(body.actions,0);
 assert.equal(body.archmageStaffRound32612,1);
 body.hand.push(body.discard.pop());
 body.actions=1;body.nextCardDiscount=1;g.round=2;
 assert.equal(place(g,{id:'ward-next-round'}).cost,0);
 assert.equal(body.actions,1);
 assert.equal(body.archmageStaffRound32612,2);
 assert.equal(body.nextCardDiscount,0);
});

test('Arcane Ward treats its Location as Arcane until replacement or the exact third triggering Round',()=>{
 const g=scenario(),target=g.tiles['3,0'],present=foe('E040',10),second=foe('E041',9);
 target.enemies.push(present,second);
 assert.equal(place(g).replaced,false);
 assert.equal(Ward.enter(g,present,'3,0','3,0'),null);
 const first=Ward.enter(g,present,'0,0','3,0');
 assert.equal(first.damage,2);assert.equal(first.afterHp,8);assert.equal(first.ward.triggers,1);
 assert.equal(Ward.enter(g,second,'0,0','3,0'),null);assert.equal(second.hp,9);
 g.round++;
 const next=Ward.enter(g,second,'0,0','3,0');
 assert.equal(next.ward.triggers,2);
 g.round++;
 const last=Ward.enter(g,present,'0,0','3,0');
 assert.equal(last.ward,null);assert.equal(Ward.active(g),null);assert.equal(target.arcaneWard32527,undefined);
 assert.equal(Ward.enter(g,second,'0,0','3,0'),null);
 const body=g.heroRuntimeStates.Vaelis;
 body.hand.push(body.discard.pop());body.actions=3;
 place(g);
 body.hand.push(body.discard.pop());body.actions=3;
 assert.equal(place(g,{id:'ward-two',tileKey:'0,0'}).replaced,true);
 assert.equal(g.tiles['3,0'].arcaneWard32527,undefined);
 assert.equal(Ward.active(g).locationKey,'0,0');
 assert.equal(Ward.active(g).triggers,0);
});
test('Arcane Ward direct damage uses Enemy protection and credits an actual defeat to Vaelis',()=>{
 const g=scenario();place(g);
 const target=g.tiles['3,0'],undead=foe('E040',2);
 target.enemies.push(undead);
 const hit=Ward.enter(g,undead,'0,0','3,0');
 assert.equal(hit.killed,true);assert.equal(hit.credited,true);
 assert.equal(hit.damage,2);assert.equal(g.heroKills3259.Vaelis,1);assert.equal(target.enemies.length,0);
 assert.equal(Ward.enter(g,undead,'0,0','3,0'),null);
 const protectedGame=scenario();place(protectedGame);
 const guarded=foe('E040',2);guarded.conditions=[{name:'Barrier',remaining:2}];
 protectedGame.tiles['3,0'].enemies.push(guarded);
 const prevented=Ward.enter(protectedGame,guarded,'0,0','3,0');
 assert.equal(prevented.damage,0);assert.equal(prevented.credited,false);assert.equal(guarded.hp,2);
 assert.equal(Ward.active(protectedGame).triggers,1);
});
test('The paid Ward keeps one Sundering Blow across its prevented, surviving and lethal entries',()=>{
 for(const [phase,hosted,context] of [
  ['Hero Phase',true,{}],['World Phase',false,{}],['World Phase',true,{sunderingBlow:true}],
 ]){
  const g=scenario();
  g.equipped.Vaelis.Weapon='EQ015';
  assert.equal(place(g).cost,2);
  g.phase=phase;
  if(hosted)g.roomAuthority3300={};
  const tile=g.tiles['3,0'],protectedEnemy=foe('E040',7),survivor=foe('E040',8),last=foe('E041',2);
  protectedEnemy.conditions=[{name:'Barrier',remaining:2}];
  tile.enemies.push(protectedEnemy,survivor,last);
  const enter=enemy=>Ward.enter(g,enemy,'0,0','3,0',context);
  const prevented=enter(protectedEnemy);
  assert.equal(prevented.damage,0);assert.equal(prevented.sunderingBlow,undefined);
  g.round=2;
  const credited=enter(survivor);
  assert.equal(credited.damage,2);assert.equal(credited.sunderingBlow.applied,true);
  assert.equal(credited.sunderingBlow.enemyId,survivor.enemyUid1074);
  assert.equal(World.enemyArmor(g,survivor),-1);
  g.round=3;
  const killed=enter(last);
  assert.equal(killed.credited,true);assert.equal(killed.ward,null);assert.equal(killed.sunderingBlow,undefined);
  assert.equal(Object.keys(g[World.steelBattleAxeField].uses).length,1);
 }
});
test('A paid Ward gives a wielder Blood Hunger only for its exact credited defeat',()=>{
 const g=scenario(),caster=g.heroRuntimeStates.Vaelis,target=g.tiles['3,0'];
 g.equipped.Vaelis.Weapon='EQ007';
 g.equippedInstances1061={Vaelis:{Weapon:{id:'EQ007',instanceId:'vaelis-physical-sword'}}};
 assert.equal(place(g).cost,2);
 const survivor=foe('E040',3);target.enemies.push(survivor);
 g.phase='Enemy Phase';World.activationStart(g,survivor);
 const wound=Ward.enter(g,survivor,'0,0','3,0');
 assert.equal(wound.damage,2);assert.equal(wound.credited,false);
 assert.equal(wound.vampiricDefeat1061,undefined);
 assert.equal(caster.hp,4);assert.equal(World.state(g).receipts.lifeDrain1061,undefined);

 g.round=2;World.activationStart(g,survivor);
 const defeat=Ward.enter(g,survivor,'0,0','3,0');
 const blood=World.state(g).effects.find(effect=>effect.sourceId==='EQ007');
 assert.deepEqual(defeat.vampiricDefeat1061,{wardId:'ward-one',enemyId:survivor.enemyUid1074,hero:'Vaelis',weapon:'vaelis-physical-sword',blood});
 assert.equal(blood.duration,'endNextHeroActivation');assert.equal(World.buffs(g,'Vaelis','attack'),1);
 assert.equal(caster.hp,4);assert.equal(World.state(g).receipts.lifeDrain1061,undefined);
 assert.equal(g.heroKills3259.Vaelis,1);assert.equal(survivor._killOwner32521,'Vaelis');
 assert.equal(Ward.enter(g,survivor,'0,0','3,0'),null);assert.equal(g.heroKills3259.Vaelis,1);

 const next=foe('E040',1);target.enemies.push(next);g.round=3;
 assert.equal(Ward.enter(g,next,'0,0','3,0').credited,true);
 assert.equal(Ward.active(g),null);assert.equal(World.buffs(g,'Vaelis','attack'),1);
 assert.equal(World.state(g).effects.filter(effect=>effect.sourceId==='EQ007').length,1);
 const restored=structuredClone(g);
 World.heroEnd(restored,'Aldric',{token:'ally-turn'});
 assert.equal(World.buffs(restored,'Vaelis','attack'),1);
 World.heroEnd(restored,'Vaelis',{token:'following-vaelis-turn'});
 assert.equal(World.buffs(restored,'Vaelis','attack'),0);
});
test('An Arcane Ward keeps its defeat credit without a qualifying equipped sword',()=>{
 for(const mode of ['carried','disarmed','downed','prior-credit']){
  const g=scenario(),caster=g.heroRuntimeStates.Vaelis;
  place(g);
  g.equipped.Vaelis.Weapon=mode==='carried'?'EQ024':'EQ007';
  g.inventory={Vaelis:[{id:'EQ007',kind:'equipment',qty:1}]};
  if(mode==='disarmed')caster.conditions=['Disarmed'];
  if(mode==='downed')caster.hp=0;
  const enemy=foe('E040',2);
  if(mode==='prior-credit')enemy._killOwner32521='Aldric';
  g.tiles['3,0'].enemies.push(enemy);
  const hit=Ward.enter(g,enemy,'0,0','3,0');
  assert.equal(hit.killed,true,mode);
  assert.equal(hit.credited,mode!=='prior-credit',mode);
  assert.equal(hit.vampiricDefeat1061,undefined,mode);
  assert.equal(World.buffs(g,'Vaelis','attack'),0,mode);
  assert.equal(World.state(g).receipts.lifeDrain1061,undefined,mode);
 }
});
test('Ward discounts follow the one physical card, exact encounter and genuine free play',()=>{
 for(const [weapon,expected,stamp] of [['EQ061',1,'apprenticeStaffUsedEncounter32611'],['EQ074',0,'wandTimeEncounter32612']]){
  const g=scenario(),body=g.heroRuntimeStates.Vaelis;
  g.equipped.Vaelis.Weapon=weapon;g.activeEncounter320={token:'ward-crypt'};
  g.tiles['0,0'].enemies=[foe('E040',2)];
  assert.equal(Ward.actionCost(g),expected);
  assert.equal(place(g).cost,expected);
  assert.equal(body[stamp],'ward-crypt');
  body.actions=3;body.hand.push(body.discard.pop());
  assert.equal(Ward.actionCost(g),2);
  assert.equal(place(g,{id:'next-ward'}).cost,2);
 }
 const g=scenario(),body=g.heroRuntimeStates.Vaelis;body.actions=0;
 assert.equal(place(g,{free:true}).cost,0);
 assert.equal(body.actions,0);assert.equal(body.discard.length,1);
});
test('Ward restores a live old saved token and rejects stale/forged board projections',()=>{
 const g=scenario();g.arcaneWard3259={locationKey:'3,0',triggers:2,roundTriggered:1};
 const ward=Ward.restore(g);
 assert.equal(ward.triggers,2);assert.equal(ward.roundTriggered,1);
 const next=structuredClone(g);next.round=2;next.arcaneWard3259.triggers=0;next.tiles['0,0'].arcaneWard32527={forged:true};
 Ward.preserve(g,next);
 assert.deepEqual(Ward.active(next),ward);assert.equal(next.tiles['0,0'].arcaneWard32527,undefined);
 next.campaign.questAttempt++;
 Ward.preserve(g,next);
 assert.equal(Ward.active(next),null);assert.equal(next.tiles['3,0'].arcaneWard32527,undefined);
});
