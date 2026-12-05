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
test('Ward discounts follow the one physical card, exact encounter and genuine free play',()=>{
 for(const [weapon,expected,stamp] of [['EQ061',1,'apprenticeStaffUsedEncounter32611'],['EQ074',0,'wandTimeEncounter32612']]){
  const g=scenario(),body=g.heroRuntimeStates.Vaelis;
  g.equipped.Vaelis.Weapon=weapon;g.activeEncounter320={token:'ward-crypt'};
  g.tiles['0,0'].enemies=[foe('E040',2)];
  assert.equal(place(g).cost,expected);
  assert.equal(body[stamp],'ward-crypt');
  body.actions=3;body.hand.push(body.discard.pop());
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
