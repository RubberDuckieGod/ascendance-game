'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const H=require('../public/q004-owlbear-hunt-1061.js');
const W=require('../public/enemy-world-v1074.js');
const C=require('../public/enemy-catalog-v1074.js');
const D=require('../public/downtime-rules-33622.js');
const E=require('../public/encounter-effects-v1070.js');
const commercial=require('../public/merchant-terrain-rules-33627.js');
const owl=id=>({...C.byId[id],enemyId:id,conditions:[]});
const row=(id,qty)=>({id,key:`loot:${id}`,kind:'loot',qty});
function state(){return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',hp:12,actions:3,hero:{x:1,y:0},
 lyra:{x:0,y:0,hp:9,actions:3},round:1,phase:'Hero Phase',gold:100,lootDeck:['LT089','LT031','LT089','LT089'],
 lootDiscard:[],inventory:{Aldric:[]},tiles:{'0,0':{id:'L000',name:'Stonebrook',enemies:[]},'1,0':{id:'L022',name:'Hidden Grove',visited:true,revealed:true,enemies:[],
  worldroot3362:true,firstVisitBoon:true}},campaign:{instanceId32537:'owlbear-rules',currentQuest:'Q004',activeEvent:'WE002',day:2,
  questStatus:{Q004:'Available'},genericQuest:{id:'Q004',counters:{trails:3},flags:{camp:true}},professionMastery3280:{Blacksmithing:5}}};}
const start=(g,hero='Aldric',tile='1,0',more)=>H.start(g,hero,tile,{turnHero:'Aldric',makeEnemy:owl,commandId:'hunt',enemyUid:'owlbear-hunt',...more});
const kills=(g,en,actor='Aldric')=>W.damageEnemy(g,en,20,{isAttack:true,attackerId:actor},{log:()=>{}});

test('The optional Grove hunt requires resolved entry and the living active Hero, preserves AP and first-visit features, and spawns the authored Elite',()=>{
 for(const deny of [g=>g.tiles['1,0'].visited=false,g=>g.tiles['1,0'].faceDown=true,g=>g.campaign.currentQuest='Q003',g=>g.campaign.downtime=true,
   g=>g.hp=0,g=>g.hero.x=0,g=>g.tiles['1,0'].enemies.push(owl('E001')),g=>g.passedHeroes32521={Aldric:true}]){
  const g=state();deny(g);const original=structuredClone(g);assert.ok(start(g).error);assert.deepEqual(g,original);
 }
 const g=state();assert.ok(start(g,'Lyra').error);assert.ok(start(g,'Aldric','1,0',{pending:true}).error);
 const original=structuredClone(g);assert.equal(start(g).cost,0);const en=g.tiles['1,0'].enemies[0];
 assert.deepEqual([en.enemyId,en.hp,en.armor,en.move],['E028',18,2,2]);
 assert.equal(g.actions,3);assert.equal(g.gold,original.gold);assert.deepEqual(g.campaign,original.campaign);
 assert.deepEqual({...g.tiles['1,0'],enemies:[]},original.tiles['1,0']);
 assert.ok(start(g).error);assert.deepEqual(g.lootDeck,original.lootDeck);
});

test('Only the bound Owlbear awards three stocked Feathers and one Talon before Recurve Bow crafting',()=>{
 const g=state();g.lootDeck.push('LT090');start(g);
 const enemy=g.tiles['1,0'].enemies[0];
 const unrelated=owl('E028');g.tiles['0,0'].enemies.push(unrelated);
 assert.equal(kills(g,unrelated).defeated,true);assert.equal(H.settle(g),null);
 assert.deepEqual(g.lootDeck,['LT089','LT031','LT089','LT089','LT090']);
 const before=structuredClone(g);g.tiles['1,0'].enemies=[];assert.equal(H.settle(g),null);
 Object.assign(g,before);const bound=g.tiles['1,0'].enemies[0];assert.equal(kills(g,bound).defeated,true);
 const reward=H.settle(g);
 assert.deepEqual(reward,{instance:'owlbear-rules',uid:'owlbear-hunt',hero:'Aldric',tileKey:'1,0',round:1,itemId:'LT089',quantity:3,
  talon:{hero:'Aldric',itemId:'LT090',quantity:1}});
 assert.deepEqual(g.inventory.Aldric,[row('LT089',3),row('LT090',1)]);assert.deepEqual(g.lootDeck,['LT031']);
 const carried=JSON.parse(JSON.stringify(g));assert.equal(H.settle(carried),null);assert.ok(start(carried).error);
 g.campaign.downtime=true;g.inventory.Aldric.push(row('LT043',2),row('LT054',1));g.equipmentDecks={Rare:['EQ048']};
 assert.equal(D.act(g,'Aldric','Craft').error,undefined);
 const crafted=D.craft(g,'Aldric','CR030');assert.equal(crafted.goldSpent,65,crafted.error);
 assert.equal(g.actions,3);assert.equal(g.gold,35);assert.deepEqual(g.equipmentDecks.Rare,[]);
 assert.deepEqual(g.inventory.Aldric,[row('LT089',1),row('LT090',1),{key:'equipment:EQ048',kind:'equipment',id:'EQ048',qty:1}]);
 assert.deepEqual(g.lootDiscard,['LT043','LT043','LT054','LT089','LT089']);
 const forged=structuredClone(g);delete forged.campaign[H.victoryField];H.preserve(g,forged,{freshAttempt:true});
 assert.deepEqual(H.victory(forged),reward);assert.equal(H.record(forged),null);
});

test('The Talon falls back to a living ally when the winner is full and respects saved Hunt receipts',()=>{
 const g=state(),sealed={id:'LT090',qty:1,sealed:true};
 g.lootDeck=[sealed,'LT090'];g.inventory.Aldric=[row('LT090',4)];
 const old=state();start(old);kills(old,old.tiles['1,0'].enemies[0]);
 const featherOnly=H.settle(old);
 assert.equal(featherOnly.quantity,3);assert.equal(featherOnly.talon,undefined);
 old.lootDeck.push('LT090');
 assert.equal(H.settle(structuredClone(old)),null);
 assert.deepEqual(old.lootDeck,['LT031','LT090']);

 start(g);kills(g,g.tiles['1,0'].enemies[0]);
 const receipt=H.settle(g);
 assert.equal(receipt.quantity,0);
 assert.deepEqual(receipt.talon,{hero:'Lyra',itemId:'LT090',quantity:1});
 assert.deepEqual(g.inventory.Aldric,[row('LT090',4)]);
 assert.deepEqual(g.inventory.Lyra,[row('LT090',1)]);
 assert.deepEqual(g.lootDeck,[sealed]);
 assert.equal(H.settle(structuredClone(g)),null);
});

test('A full party can make space for the pending Feather reward and then recover both items',()=>{
 const g=state();g.lootDeck.push('LT090');
 g.inventory={Aldric:[row('LT089',8)],Lyra:[row('LT089',8)]};
 start(g);kills(g,g.tiles['1,0'].enemies[0]);
 const before=structuredClone(g);
 assert.equal(H.settle(g),null);assert.deepEqual(g,before);
 g.inventory.Aldric[0].qty=5;
 const receipt=H.settle(g);
 assert.equal(receipt.quantity,3);assert.equal(receipt.talon.quantity,1);
 assert.deepEqual(g.inventory.Aldric,[row('LT089',8),row('LT090',1)]);
 assert.deepEqual(g.lootDeck,['LT031']);
});

test('CR037 spends the earned Owlbear Talon and leaves the Hunt’s Feathers and receipt intact',()=>{
 const g=state();g.lootDeck.push('LT090');start(g);kills(g,g.tiles['1,0'].enemies[0]);
 const receipt=H.settle(g);
 assert.equal(receipt.talon.quantity,1);
 const finish={quest:'Q025',event:'WE009',day:4,outcome:'Completed'};
 Object.assign(g.campaign,{currentQuest:'Q025',activeEvent:'WE009',day:5,downtime:true,
  lastQuestOutcome:finish,history:[finish],questStatus:{Q025:'Completed'},professionMastery3280:{Blacksmithing:7}});
 g.tiles={'0,0':{id:'L089',name:'High Forge',revealed:true,enemies:[]}};g.hero.x=0;
 g.gold=160;g.equipmentDecks={Epic:['EQ018']};
 g.inventory.Aldric.push(row('LT039',4),row('LT062',1),row('LT103',1));
 assert.equal(D.act(g,'Aldric','Craft').error,undefined);
 const craft=D.craft(g,'Aldric','CR037',{craftSite:'L089'});
 assert.equal(craft.goldSpent,155,craft.error);
 assert.equal(g.gold,5);
 assert.equal(g.actions,3);
 assert.deepEqual(g.lootDiscard,['LT039','LT039','LT039','LT039','LT062','LT103','LT090']);
 assert.deepEqual(g.equipmentDecks.Epic,[]);
 assert.deepEqual(g.inventory.Aldric,[row('LT089',3),{key:'equipment:EQ018',kind:'equipment',id:'EQ018',qty:1}]);
 assert.deepEqual(H.victory(g),receipt);
});

test('A verified phase witness carries the exact hunt kill, while ordinary snapshots cannot add the reward or mark a missing Owlbear dead',()=>{
 const g=state();start(g);const falselyDead=structuredClone(g);falselyDead.tiles['1,0'].enemies=[];
 assert.match(H.phaseError(g,falselyDead),/actual defeated Enemy/);
 const phase=structuredClone(g);kills(phase,phase.tiles['1,0'].enemies[0]);phase.tiles['1,0'].enemies=[];
 assert.equal(H.phaseError(g,phase),null);
 const raw=structuredClone(phase);raw.campaign[H.victoryField]={instance:'owlbear-rules',hero:'Lyra',quantity:3};
 H.preserve(g,raw);assert.equal(H.victory(raw),null);assert.equal(H.record(raw).stage,'hunting');
 H.preserve(g,phase,{phaseResult:true});assert.equal(H.record(phase).stage,'defeated');assert.equal(H.settle(phase).quantity,3);
});

test('Legacy standard Loot adds two feathers once and ordinary Encounter sources and Gather cannot mint a feather',()=>{
 const g=state();g.version='3.14.3';g.lootDeck=['LT031'];g.lootDiscard=['LT089'];
 for(const key of D.expandedStockMarkers)if(key!=='owlbearFeatherStock1061')g.campaign[key]=10;
 const sealed=structuredClone(g);sealed.sealedLootDeck=true;D.migrateExpandedMaterialStock(sealed);
 assert.deepEqual(sealed.lootDeck,['LT031']);
 D.migrateExpandedMaterialStock(g);assert.equal(g.campaign.owlbearFeatherStock1061,3);
 assert.deepEqual(g.lootDeck,['LT031','LT089','LT089']);assert.deepEqual(g.lootDiscard,['LT089']);
 D.migrateExpandedMaterialStock(g);assert.deepEqual(g.lootDeck,['LT031','LT089','LT089']);
 assert.equal(E.LOOT.LT089.rewardOnly,true);assert.equal(D.gatherPool(g,'Blacksmithing').includes('LT089'),false);
 assert.equal(commercial.definition('LT089','loot').stack,8);
});
