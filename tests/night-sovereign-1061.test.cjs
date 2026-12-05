'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/night-sovereign-1061.js');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
function enemy(id,hp=30,conditions=[]){
 return {id:'E001',roomEnemyId3301:id,name:'Goblin Raider',hp,maxHp:hp,attack:1,armor:1,conditions};
}
function game(){
 return {
  phase:'Hero Phase',activeHero:'Lyra',partyHeroes:['Lyra','Aldric'],round:2,
  campaign:{instanceId32537:'test-instance',currentQuest:'Q013'},xp:{Lyra:13500},levels:{Lyra:16},
  lyra:{x:0,y:0,hp:8,actions:2,conditions:[]},lyraHand:[],lyraDeck:[],lyraDiscard:[],
  hero:{x:1,y:0},hp:14,
  equipped:{Lyra:{Weapon:'EQ038',Offhand:'EQ044',Accessory:[]}},
  equippedInstances1061:{Lyra:{Weapon:{id:'EQ038',instanceId:'steel-dagger-copy'}}},
  tiles:{
   '0,0':{id:'L001',name:'Stonebrook',revealed:true,edges:{E:true},enemies:[
    enemy('same-a',30,['Exposed']),enemy('same-b'),enemy('same-c'),enemy('hidden',30,['Hidden'])
   ]},
   '1,0':{id:'L003',name:'Next tile',revealed:true,edges:{W:true},enemies:[enemy('adjacent')]}
  }
 };
}
const room={room:true,turnHero:'Lyra'};
function play(g,targetIds,context=room){
 return rules.resolve(g,'Lyra',{weapon:rules.weapon(g),targetIds},context);
}

test('Night Sovereign applies +3 to up to three distinct Basics using one physical primary Weapon',()=>{
 const g=game(),offer=rules.options(g,'Lyra',room);
 assert.deepEqual(offer.weapon,{id:'EQ038',instanceId:'steel-dagger-copy'});
 assert.deepEqual(offer.targets.map(x=>x.id),['same-a','same-b','same-c']);
 const result=play(g,['same-b','same-a','same-c']);
 assert.equal(result.error,undefined);
 assert.deepEqual(result.attacks.map(x=>[x.enemyId,x.weaponId,x.weaponInstanceId,x.attackValue]),
  [['same-b','EQ038','steel-dagger-copy',9],['same-a','EQ038','steel-dagger-copy',10],['same-c','EQ038','steel-dagger-copy',9]]);
 assert.deepEqual(result.enemyDamage.map(x=>[x.hpBefore,x.hpAfter]),[[30,22],[30,21],[30,22]]);
 assert.equal(g.lyra.actions,2);
 assert.equal(S.has(g.lyra,'Stealth'),false);
 assert.equal(S.has(g.tiles['0,0'].enemies[0],'Exposed'),false);
 assert.match(play(g,[]).error,/already used/);
});

test('Night Sovereign rejects other Heroes, unsynchronized turns, stale Weapons and illegal targets without any spend',()=>{
 const g=game(),before=structuredClone(g),weapon=rules.weapon(g);
 const invoke=(h,targetIds,turn=room,copy=weapon)=>rules.resolve(g,h,{weapon:copy,targetIds},turn);
 assert.match(invoke('Aldric',[]).error,/Level 16 Lyra/);
 assert.match(invoke('Lyra',[],{...room,turnHero:'Aldric'}).error,/current Hero turn/);
 assert.match(invoke('Lyra',[],{...room,passed:true}).error,/current Hero turn/);
 assert.match(invoke('Lyra',[],{...room,pending:true}).error,/prompt/);
 assert.match(invoke('Lyra',[],room,{...weapon,instanceId:'a-different-dagger'}).error,/equipped Weapon changed/);
 for(const targets of [['adjacent'],['hidden'],['same-a','same-a'],['same-a','same-b','same-c','adjacent']])
  assert.match(invoke('Lyra',targets).error,/legal targets|Weapon’s range/);
 assert.deepEqual(g,before);
 g.xp.Lyra=11900;
 assert.match(invoke('Lyra',[]).error,/Level 16 Lyra/);
});

test('Night Sovereign can hold Stealth without Attacking and expires its own grant at end of turn',()=>{
 const g=game(),result=play(g,[]);
 assert.deepEqual(result.attacks,[]);
 assert.equal(g.lyra.actions,2);
 assert.equal(S.has(g.lyra,'Stealth'),true);
 const carried=JSON.parse(JSON.stringify(g));
 assert.equal(rules.used(carried),true);
 S.expire(carried.lyra,'end',{round:g.round});
 assert.equal(S.has(carried.lyra,'Stealth'),false);
 S.expire(g.lyra,'end',{round:g.round});
 assert.equal(S.has(g.lyra,'Stealth'),false);
});

test('Night Sovereign treats a Disarmed attack as same-Location without the equipped Weapon bonus',()=>{
 const g=game();
 g.lyra.conditions=['Disarmed'];
 const result=play(g,['same-b']);
 assert.deepEqual(result.attacks.map(x=>[x.weaponId,x.weaponInstanceId,x.attackValue]),[[null,null,7]]);
});

test('Night Sovereign receives real ranged Weapon geometry and damage prevention',()=>{
 const g=game(),target=g.tiles['1,0'].enemies[0];
 g.equipped.Lyra.Weapon='EQ045';
 g.equippedInstances1061.Lyra.Weapon={id:'EQ045',instanceId:'long-bow'};
 Object.assign(target,{id:'E111',enemyId:'E111',armor:20});
 const result=play(g,['adjacent']);
 assert.equal(result.attacks[0]?.weaponId,'EQ045');
 assert.equal(result.attacks[0]?.ranged,true);
 assert.equal(result.attacks[0]?.weaponInstanceId,'long-bow');
 assert.equal(result.attacks[0]?.damage,0);
 assert.equal(target.hp,30);
 assert.equal(S.has(g.lyra,'Stealth'),false);
});

test('Light Crossbow ignores up to 1 Armor on each Night Sovereign Basic Attack',()=>{
 const g=game();
 g.equipped.Lyra.Weapon='EQ053';
 g.equippedInstances1061.Lyra.Weapon={id:'EQ053',instanceId:'light-crossbow-copy'};
 const [exposed,unarmored]=g.tiles['0,0'].enemies,lookout=g.tiles['1,0'].enemies[0];
 exposed.armor=3;
 unarmored.armor=0;
 lookout.armor=4;
 const result=play(g,['adjacent','same-a','same-b']);
 assert.equal(result.error,undefined);
 assert.deepEqual(result.attacks.map(({weaponId,ranged,attackValue,armor,damage})=>[weaponId,ranged,attackValue,armor,damage]),[
  ['EQ053',true,10,3,7],['EQ053',true,10,2,8],['EQ053',true,9,0,9]
 ]);
 assert.equal(g.lyra.actions,2);
});

test('Light Crossbow requires an actual Attack by its living wielder with a usable primary Weapon',()=>{
 const g=game(),target=g.tiles['0,0'].enemies[1];
 g.equipped.Lyra={Weapon:'EQ053',Offhand:null,Accessory:[]};
 g.equippedInstances1061.Lyra.Weapon={id:'EQ053',instanceId:'light-crossbow-copy'};
 g.equipped.Aldric={Weapon:'EQ038',Offhand:'EQ053',Accessory:[]};
 const attack={attackerId:'Lyra',isAttack:true,weaponAttack:true};
 assert.equal(W.enemyArmor(g,target,attack),-1);
 for(const change of [{isAttack:false},{weaponAttack:false},{attackerId:'Aldric'},{weaponId:'EQ045'},{attackerKind:'enemy'}])
  assert.equal(W.enemyArmor(g,target,{...attack,...change}),0);
 g.lyra.conditions=['Disarmed'];
 assert.equal(W.enemyArmor(g,target,attack),0);
 assert.equal(play(g,['same-b']).attacks[0].armor,1);
 g.lyra.conditions=[];
 g.lyra.hp=0;
 assert.equal(W.enemyArmor(g,target,attack),0);
});

test('An equipped Heavy Crossbow can make only one Night Sovereign Attack before its Reload',()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js'),g=game();
 g.equipped.Lyra.Weapon='EQ054';
 g.equippedInstances1061.Lyra.Weapon={id:'EQ054',instanceId:'heavy-crossbow-copy'};
 g.tiles['1,0'].enemies[0].armor=3;
 assert.equal(rules.options(g,'Lyra',room).maxTargets,1);
 const before=structuredClone(g);
 assert.match(play(g,['adjacent','same-b']).error,/one Attack before it needs a Reload/);
 assert.deepEqual(g,before);
 const [hit]=play(g,['adjacent']).attacks;
 assert.equal(hit.weaponId,'EQ054');
 assert.equal(hit.armor,1);
 assert.equal(Attack.crossbowUnloaded(g,'Lyra'),true);
});

test('Night Sovereign receipts survive routine snapshots and clear on an authenticated new Quest',()=>{
 const g=game();play(g,[]);
 const stale=game();rules.preserve(g,stale);
 assert.deepEqual(stale[rules.field],g[rules.field]);
 const newQuest=game();newQuest.campaign.currentQuest='Q014';
 newQuest[rules.field]=g[rules.field];rules.preserve(g,newQuest,{freshAttempt:true});
 assert.equal(rules.used(newQuest),false);
 const legacy=game();legacy.campaign.levelRuntime3360={quest:'Q013',hero:{Lyra:{used:{16:true}}}};
 assert.match(play(legacy,[]).error,/already used/);
});

test('Night Sovereign applies the Rune on each Basic with its one etched physical primary',()=>{
 const g=game(),D=require('../public/downtime-rules-33622.js');
 const ordinary=play(structuredClone(g),['same-b','same-a','same-c']);
 delete g.equippedInstances1061;
 g.campaign.downtime=true;g.campaign.day=2;g.campaign.professionMastery3280={Enchanting:4};
 g.campaign.lastQuestOutcome={quest:'Q013',day:1,outcome:'Completed'};
 g.tiles['0,0'].facilities=['Enchanting Table'];g.gold=50;
 const foes=g.tiles['0,0'].enemies;g.tiles['0,0'].enemies=[];
 g.inventory={Lyra:[{key:'loot:LT069',id:'LT069',kind:'loot',qty:2},{key:'loot:LT064',id:'LT064',kind:'loot',qty:1}],Aldric:[]};
 assert.equal(D.act(g,'Lyra','Craft').error,undefined);
 const quoted=D.craftState(g,'Lyra','CR183');assert.equal(quoted.error,undefined);
 const target=quoted.targets?.find(row=>row.slot==='Weapon');assert.ok(target,JSON.stringify(quoted));
 const rune=D.craft(g,'Lyra','CR183',{targetReference:target.reference});
 assert.equal(rune.error,undefined);
 g.tiles['0,0'].enemies=foes;g.campaign.downtime=false;
 const disarmed=structuredClone(g);disarmed.lyra.conditions=['Disarmed'];
 assert.equal(play(disarmed,['same-b']).attacks[0].etched,undefined);
 const result=play(g,['same-b','same-a','same-c']);
 assert.equal(result.error,undefined);
 assert.deepEqual(result.attacks.map((hit,index)=>[hit.etched,hit.weaponInstanceId,hit.damage-ordinary.attacks[index].damage]),
  Array.from({length:3},()=>[true,rune.attachment.targetId,1]));
 assert.equal(g.lyra.actions,2);
});

test('EQ114 Night Sovereign rejects an over-limit selection atomically and retains the legal Stealth-only choice',()=>{
 const g=game();
 g.equipped.Lyra.Weapon='EQ114';
 g.equippedInstances1061.Lyra.Weapon.id='EQ114';
 const primary=g.tiles['0,0'].enemies[0];
 assert.equal(rules.options(g,'Lyra',room).maxTargets,2);
 W.damageEnemy(g,primary,0,{attackerId:'Lyra',isAttack:true,eventId:'first'});
 assert.equal(rules.options(g,'Lyra',room).maxTargets,1);
 const before=structuredClone(g);
 assert.match(play(g,['same-a','same-b']).error,/Slow Reload/);
 assert.deepEqual(g,before);
 const allowed=structuredClone(g);
 assert.equal(play(allowed,['same-b']).attacks.length,1);
 assert.equal(W.wargHunterAttackBlocked(allowed,'Lyra'),true);
 W.damageEnemy(g,primary,0,{attackerId:'Lyra',isAttack:true,eventId:'second'});
 const cap=structuredClone(g);
 const offer=rules.options(g,'Lyra',room);
 assert.equal(offer.maxTargets,0);
 assert.deepEqual(offer.targets,[]);
 assert.match(play(g,['same-b']).error,/Slow Reload/);
 assert.deepEqual(g,cap);
 assert.deepEqual(play(g,[]).attacks,[]);
 assert.equal(S.has(g.lyra,'Stealth'),true);
 assert.equal(W.wargHunterAttackBlocked(g,'Lyra'),true);
});
