'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Attack=require('../public/enemy-hero-attack-v1074.js');
const World=require('../public/enemy-world-v1074.js');
const Mechanics=require('../public/mechanics-rules-33621.js');

function game(){
 const enemy=(uid,hp=8)=>({id:'E001',workbookId:'E001',name:uid,roomEnemyId3301:uid,hp,maxHp:hp,conditions:[]});
 const tile=(id,edges,enemies=[])=>({id,revealed:true,edges,enemies});
 return {phase:'Hero Phase',round:2,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  campaign:{currentQuest:'Q003',instanceId32537:'crossbow'},hero:{x:0,y:0},hp:12,actions:3,conditions:[],
  lyra:{x:0,y:0,hp:8,actions:3,conditions:[]},equipped:{Aldric:{Weapon:'EQ057'},Lyra:{Weapon:'EQ001'}},
  tiles:{'0,0':tile('L001',{E:1},[enemy('origin')]),
   '1,0':tile('L001',{W:1,E:1},[enemy('primary'),enemy('secondary'),enemy('lethal',2)]),
   '2,0':tile('L001',{W:1},[enemy('neighbor')])}};
}
const plan=(g,enemy,card)=>Attack.explosiveBoltPlan(g,'Aldric',{tileKey:'1,0',enemy,basic:!card,card});

test('EQ057 quotes one legal Enemy and excludes concealed target, disarm, wrong Weapon and blocked geometry',()=>{
 const g=game(),enemy=g.tiles['1,0'].enemies[0],before=structuredClone(g);
 assert.deepEqual(plan(g,enemy),{copy:'EQ057',tileKey:'1,0'});
 assert.deepEqual(g,before);
 assert.equal(plan(g,g.tiles['0,0'].enemies[0]),null);
 enemy.conditions.push('Hidden');assert.equal(plan(g,enemy),null);enemy.conditions=[];
 g.tiles['0,0'].edges.E=0;assert.equal(plan(g,enemy),null);g.tiles['0,0'].edges.E=1;
 g.conditions=['Disarmed'];assert.equal(plan(g,enemy),null);g.conditions=[];
 g.equipped.Aldric.Weapon='EQ054';assert.equal(plan(g,enemy),null);
});
test('EQ057 deals separate 2 Fire only to other local Enemies even when the primary deals zero',()=>{
 const g=game(),[primary,secondary,lethal]=g.tiles['1,0'].enemies;
 secondary.conditions=['Hidden'];
 const shot=plan(g,primary),calls=[];
 const splash=Attack.resolveExplosiveBolt(g,'Aldric',shot,primary,(enemy,damage,frame)=>{
  calls.push([enemy.name,damage,frame.damageType,frame.isAttack,frame.weaponAttack]);
  return World.damageEnemy(g,enemy,damage,frame);
 });
 assert.deepEqual(calls,[['secondary',2,'Fire',false,false],['lethal',2,'Fire',false,false]]);
 assert.deepEqual([primary.hp,secondary.hp,lethal.hp,g.tiles['0,0'].enemies[0].hp,g.tiles['2,0'].enemies[0].hp],[8,6,0,8,8]);
 assert.equal(splash[1].defeated,true);
 assert.equal(secondary.enemyState1074.fireSinceActivation,true);
 assert.equal(Attack.resolveExplosiveBolt(g,'Aldric',shot,primary,()=>assert.fail('repeat blast')),null);
 assert.equal(Attack.crossbowUnloaded(g,'Aldric'),true);
});
test('EQ057 load follows the physical item across saved rounds, equipment changes, and compatibility updates',()=>{
 const g=game(),primary=g.tiles['1,0'].enemies[0];
 Attack.resolveExplosiveBolt(g,'Aldric',plan(g,primary),primary);
 const after=JSON.parse(JSON.stringify(g));
 after.round++;after.equipped.Aldric.Weapon='EQ054';after.equipped.Lyra.Weapon='EQ057';
 delete after.explosiveCrossbow1061;
 Attack.preserveExplosiveCrossbow(g,after);
 assert.equal(Attack.crossbowUnloaded(after,'Aldric'),false);
 assert.equal(Attack.crossbowUnloaded(after,'Lyra'),true);
 after.campaign.instanceId32537='different';
 Attack.preserveExplosiveCrossbow(g,after);
 assert.equal(Attack.crossbowUnloaded(after,'Lyra'),false);
});
test('EQ057 Reload requires one general Action, own turn, and the unloaded equipped copy',()=>{
 const g=game(),primary=g.tiles['1,0'].enemies[0],reload=(who='Aldric',args={})=>Mechanics.action(g,who,'RELOAD_EXPLOSIVE_CROSSBOW_1061',args);
 assert.match(reload().error,/already loaded/);
 Attack.resolveExplosiveBolt(g,'Aldric',plan(g,primary),primary);
 g.attackOnlyActions=3;assert.match(reload().error,/general Action/);g.attackOnlyActions=0;
 assert.ok(reload('Lyra').error);assert.match(reload('Aldric',{turnHero:'Lyra'}).error,/your Hero turn/);
 assert.equal(g.actions,3);assert.equal(reload().cost,1);assert.equal(g.actions,2);
 assert.equal(Attack.crossbowUnloaded(g,'Aldric'),false);
 assert.ok(reload().error);assert.equal(g.actions,2);
});
test('EQ057 recognizes a ranged Attack card and excludes a direct Spell',()=>{
 const g=game(),primary=g.tiles['1,0'].enemies[0];
 const shot={id:'H005-004',uid:'volley',category:'Attack',speed:'Action',traits:'Bow; Ranged',range:'Within 2 Connections'};
 const spell={...shot,id:'H011-001',uid:'fire',traits:'Spell; Fire'};
 assert.equal(Attack.crossbowCard(g,'Aldric',shot),true);
 assert.equal(Attack.crossbowCard(g,'Aldric',spell),false);
 assert.equal(plan(g,primary,spell),null);
});

test('EQ054 Powerful Shot ignores two Armor and a resolved Attack unloads that physical crossbow',()=>{
 const g=game(),enemy=g.tiles['1,0'].enemies[0];
 g.equipped.Aldric.Weapon='EQ054';
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ054',instanceId:'heavy-crossbow-one'}}};
 const shot={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true};
 assert.equal(World.enemyArmor(g,enemy,shot),-2);
 assert.equal(World.damageEnemy(g,enemy,0,shot).damage,0);
 assert.equal(Attack.crossbowUnloaded(g,'Aldric'),true);
 assert.equal(World.damageEnemy(g,enemy,4,shot).damage,0);
 assert.equal(enemy.hp,8);
 Mechanics.hero(g,'Lyra');
 const before=structuredClone(g),attempt=who=>Mechanics.action(g,who,'RELOAD_HEAVY_CROSSBOW_1061');
 assert.ok(attempt('Lyra').error);
 assert.deepEqual(g,before);
 assert.equal(attempt('Aldric').cost,1);
 assert.equal(g.actions,2);
 assert.equal(World.damageEnemy(g,enemy,4,{...shot,isAttack:false}).damage,4);
 assert.equal(Attack.crossbowUnloaded(g,'Aldric'),false);
});
