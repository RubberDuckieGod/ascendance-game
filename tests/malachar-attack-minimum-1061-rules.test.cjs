'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=require('../public/enemy-world-v1074.js'),S=require('../public/status-rules-33627.js');
const A=require('../public/enemy-hero-attack-v1074.js'),M=require('../public/mechanics-rules-33621.js');
const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
const header='const EXTRA_CARDS=';
const cardRow=index.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
const printed=JSON.parse(cardRow.slice(header.length,-1)).Malachar;
const ordinary=['H011-001','H011-002','H011-003','H011-004','H011-005','H011-006',
 'H011-007','H011-008','H011-009','H011-010','H011-017','H011-020'];

test('Malachar printed Attack floor applies before defense in the actual browser formula',()=>{
 const start=index.indexOf(' const _runtimeHeroAttackEnemy32532=');
 const end=index.indexOf(' const _aldricCardAttack32532=',start);
 assert.ok(start>=0&&end>start);
 let quote;
 const browser={runtimeHeroAttackEnemy(){},extraAttack:()=>5,effArmor:()=>99,clearHiddenOnAttack(){},markedBonus32532:()=>0,
  extraAttackParts32532:()=>[],bonusText32532:()=>'',log(){},heroDisplayName:hero=>hero,
  ascEnemyWorld1074:W,ascEnemyHeroAttack1074:A,ascMechanicsRules33621:M,
  ascStatusRules33627:{...S,damage(en,incoming,{deepQuiverDamage1061:basis}){quote={incoming,basis:{...basis}};return 0}},
  g:{heroRuntimeStates:{Malachar:{}}},
 };
 browser.window=browser;
 vm.runInNewContext(index.slice(start,end),browser);
 const attacks=printed.filter(card=>card.category==='Attack'||card.id==='H011-020');
 assert.deepEqual(attacks.map(card=>card.id),ordinary);
 for(const card of attacks){
  browser.runtimeHeroAttackEnemy('Malachar',card,{en:{name:'Armor control',hp:20}},8);
  assert.deepEqual(quote,{incoming:1,basis:{withoutBonus:-86,minimum:1,armor:99}},card.id);
 }
 browser.runtimeHeroAttackEnemy('Vaelis',attacks[0],{en:{name:'Owner control',hp:20}},8);
 assert.equal(quote.incoming,0);
 for(const card of printed.filter(card=>!ordinary.includes(card.id)))assert.equal(W.malacharAttackMinimum1061(card.id),0,card.id);
 for(const id of ['H004-001','BASIC','BASIC-EQ',null])assert.equal(W.malacharAttackMinimum1061(id),0);
});

test('Malachar printed Attack floor still allows Fire immunity and direct Lightning damage prevention',()=>{
 const hero='Malachar';
 const game={round:1,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],campaign:{currentQuest:'Q003',instanceId32537:'minimum-test'},
  heroRuntimeStates:{[hero]:{x:0,y:0,hp:5,maxHp:7,conditions:[]}},equipped:{[hero]:{Accessory:[]}},
  tiles:{'0,0':{id:'L001',name:'Forest',revealed:true,edges:{},enemies:[]}}};
 const enemy=(id,conditions=[])=>({...W.C.get(id),enemyId:id,roomEnemyId3301:id,conditions});
 const whelp=enemy('E061'),raider=enemy('E001',['Protected',{name:'Barrier',remaining:1}]);
 game.tiles['0,0'].enemies.push(whelp,raider);
 const source={attackerId:hero,attackerKind:'hero',weaponAttack:false};
 const fire=W.damageEnemyFromAttack(game,whelp,-95,W.malacharAttackMinimum1061('H011-005'),
  {...source,isAttack:true,damageType:'Fire',equipmentCard1061:'H011-005'});
 assert.equal(fire.damage,0);
 assert.equal(whelp.hp,9);
 const health=raider.hp;
 const reprisal=W.damageEnemy(game,raider,2,{...source,isAttack:false,damageType:'Lightning',equipmentCard1061:'H011-018'});
 assert.equal(reprisal.damage,0);
 assert.equal(raider.hp,health);
 assert.equal(S.has(raider,'Protected'),false);
 assert.equal(S.has(raider,'Barrier'),false);
});
