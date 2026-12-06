'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const C=require('../public/enemy-catalog-v1074.js');
const S=require('../public/status-rules-33627.js');
const HA=require('../public/enemy-hero-attack-v1074.js');
function fixture(id='E001'){
 const row=C.get(id),source={...JSON.parse(JSON.stringify(row)),enemyId:id,roomEnemyId3301:'source',hp:row.hp,max:row.hp,conditions:[]};
 const g={round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,maxHp:12,actions:3,conditions:[],lyra:{x:1,y:0,hp:8,maxHp:8,actions:3,conditions:[]},heroHand:[{id:'one'},{id:'two'}],heroDiscard:[],lyraHand:[],lyraDiscard:[],levels:{Aldric:1,Lyra:1},equipped:{Aldric:{Weapon:'EQ003',Accessory:[]},Lyra:{Weapon:'EQ037',Accessory:[]}},campaign:{instanceId32537:'test',currentQuest:'Q003',day:1},tiles:{'0,0':{id:'L001',name:'Clearing',terrain:'Forest',traits:[],enemies:[source],edges:{E:true,S:true}},'1,0':{id:'L003',name:'Side Path',terrain:'Forest',traits:[],enemies:[],edges:{W:true}},'0,1':{id:'L004',name:'Lower Path',terrain:'Forest',traits:[],enemies:[],edges:{N:true}}}};
 return {g,source};
}
function add(g,id,key='0,0',uid='ally'){const row=C.get(id);const e={...JSON.parse(JSON.stringify(row)),enemyId:id,roomEnemyId3301:uid,hp:row.hp,max:row.hp,conditions:[]};g.tiles[key].enemies.push(e);return e}
function fx(type,fields={}){return {type,sourceId:'E001',sourceUid:'source',ability:'E001.Test',stackingKey:'E001.Test',round:1,phaseToken:'phase1',activationToken:'act1',...fields}}
const hero=(g,h='Aldric')=>W.normalHero(g,h);

test('W.apply supports status/removeStatus with shared immunity and persistent source duration',()=>{
 const {g}=fixture();assert.equal(W.apply(g,fx('status',{targetId:'Aldric',status:'Poisoned',duration:'untilRemoved'})),true);
 assert.equal(S.has(g,'Poisoned'),true);W.heroEnd(g,'Aldric',{token:'next'});assert.equal(S.has(g,'Poisoned'),true);
 W.apply(g,fx('removeStatus',{targetId:'Aldric',statuses:['Poisoned']}));assert.equal(S.has(g,'Poisoned'),false);
 g.conditions=['Venomproof'];assert.equal(W.apply(g,fx('status',{targetId:'Aldric',status:'Poisoned',duration:'untilRemoved'})),false);assert.equal(S.has(g,'Poisoned'),false);
});
test('actual pure plans apply buffs and expire only their source at the next activation',()=>{
 const {g,source}=fixture('E006'),ally=add(g,'E001');const target=hero(g);
 W.run(g,source,'actionPlan',[target]);assert.equal(S.has(ally,'Guarded'),true);
 W.activationStart(g,source);assert.equal(S.has(ally,'Guarded'),false);
 W.apply(g,fx('buff',{targetUid:'ally',stat:'attack',amount:2,duration:'phase'}));
 assert.equal(W.buffs(g,'ally','attack'),2);W.apply(g,fx('buff',{targetUid:'ally',stat:'attack',amount:2,duration:'phase'}));
 assert.equal(W.buffs(g,'ally','attack'),2);W.expire(g,'phaseEnd');assert.equal(W.buffs(g,'ally','attack'),0);
});
test('expire removes a temporary status without removing a preexisting permanent application',()=>{
 const {g}=fixture();g.conditions=['Guarded'];W.apply(g,fx('status',{targetId:'Aldric',status:'Guarded',duration:'phase'}));
 W.expire(g,'phaseEnd');assert.equal(S.has(g,'Guarded'),true);
});
test('Wolf named Move surcharge does not stack; forced movement preserves it and a voluntary Move consumes it',()=>{
 const {g,source}=fixture('E020');W.run(g,source,'afterDamage',[hero(g),2]);W.run(g,source,'afterDamage',[hero(g),2]);
 assert.equal(W.moveCost(g,'Aldric','1,0').cost,1);assert.equal(W.moveCost(g,'Aldric','1,0',{forced:true}).cost,0);
 g.hero={x:1,y:0};W.heroMoved(g,'Aldric','0,0',{forced:true});assert.equal(W.heroEffects(g,'Aldric','movePenalty').length,1);
 g.hero={x:0,y:0};W.heroMoved(g,'Aldric','1,0');assert.equal(W.heroEffects(g,'Aldric','movePenalty').length,0);
});
test('Warg applies Vulnerable and a one-Move surcharge; expiry is tied to the next Hero activation',()=>{
 const {g,source}=fixture('E029');g.statusActivation33627={start:'old'};W.run(g,source,'afterDamage',[hero(g),1]);
 assert.equal(S.has(g,'Vulnerable'),true);assert.equal(S.has(g,'Weakened'),false);
 W.heroEnd(g,'Aldric',{token:'old'});assert.equal(S.has(g,'Vulnerable'),true);
 W.heroStart(g,'Aldric',{token:'next'});W.heroEnd(g,'Aldric',{token:'next'});
 assert.equal(S.has(g,'Vulnerable'),false);assert.equal(W.heroEffects(g,'Aldric','movePenalty').length,0);
});
test('suppressFreeMove and endMovement affect the actual movement-cost query',()=>{
 const {g}=fixture();W.apply(g,fx('suppressFreeMove',{targetId:'Aldric',duration:'endNextHeroActivation'}));
 assert.equal(W.moveCost(g,'Aldric','1,0',{free:true}).allowed,false);assert.equal(W.moveCost(g,'Aldric','1,0').allowed,true);
 W.apply(g,fx('endMovement',{targetId:'Aldric',duration:'round'}));assert.equal(W.moveCost(g,'Aldric','1,0').allowed,false);assert.equal(W.moveCost(g,'Aldric','1,0',{forced:true}).allowed,true);
});
test('immediate Action loss spends current Actions once; delayed Cold Touch waits until next gain',()=>{
 const {g}=fixture();W.apply(g,fx('actionLoss',{targetId:'Aldric',amount:1,timing:'now'}));assert.equal(g.actions,2);
 assert.equal(W.heroEffects(g,'Aldric','actionLoss').length,0);
 W.apply(g,fx('actionLoss',{targetId:'Aldric',amount:1,timing:'nextHeroTurnStartAfterGain',duration:'startNextHeroActivation'}));
 assert.equal(g.actions,2);g.actions=3;W.heroStart(g,'Aldric',{token:'turn2'});assert.equal(g.actions,2);
 W.heroStart(g,'Aldric',{token:'turn2'});assert.equal(g.actions,2);
});
test('heal and damage effects change raw HP through the shared damage rules',()=>{
 const {g,source}=fixture();source.hp=2;W.apply(g,fx('heal',{targetUid:'source',amount:2}));assert.equal(source.hp,4);
 W.apply(g,fx('damage',{targetId:'Aldric',amount:2}));assert.equal(g.hp,10);
 g.conditions=['Protected'];W.apply(g,fx('damage',{targetId:'Aldric',amount:2}));assert.equal(g.hp,9);assert.equal(S.has(g,'Protected'),false);
});
test('discard moves a real card to discard and records this-round discard history',()=>{
 const {g}=fixture();W.apply(g,fx('discard',{targetId:'Aldric',count:1}));
 assert.deepEqual(g.heroHand,[{id:'two'}]);assert.deepEqual(g.heroDiscard,[{id:'one'}]);assert.equal(g.enemyDiscardedRound1074,1);
});
test('choices and immediate combat plans are queued for the owning runtime, never silently resolved',()=>{
 const {g}=fixture();for(const type of ['choice','immediateAttack','immediateActivation','pendingStatusRoll'])W.apply(g,fx(type,{targetId:'Aldric',targetUid:'source',attackerUid:'source',options:[{id:'damage',effects:[{type:'damage',amount:1}]}]}));
 assert.deepEqual(W.state(g).pending.map(e=>e.type),['choice','immediateAttack','immediateActivation','pendingStatusRoll']);assert.equal(g.hp,12);assert.equal(g.actions,3);
});
test('moveHero and moveEnemy effects update real tile ownership and movement receipts',()=>{
 const {g,source}=fixture();W.apply(g,fx('moveHero',{targetId:'Aldric',fromKey:'0,0',toKey:'0,1',forced:true}));
 assert.deepEqual(g.hero,{x:0,y:1});W.apply(g,fx('moveEnemy',{targetUid:'source',fromKey:'0,0',toKey:'1,0',ignoreEngagement:true}));
 assert.equal(g.tiles['0,0'].enemies.includes(source),false);assert.equal(g.tiles['1,0'].enemies.includes(source),true);assert.equal(source.enemyState1074.moved,1);
});
test('forced Enemy movement consults immovability and one-use prevention receipts',()=>{
 const immovable=fixture('E095');assert.equal(W.moveUnit(immovable.g,fx('moveEnemy',{targetUid:'source',toKey:'0,1',forced:true})),false);
 const stone=fixture('E057');assert.equal(W.moveUnit(stone.g,fx('moveEnemy',{targetUid:'source',toKey:'0,1',forced:true})),false);
 assert.equal(W.moveUnit(stone.g,fx('moveEnemy',{targetUid:'source',toKey:'0,1',forced:true})),true);
});
test('Rooted restricts voluntary movement, not a legal forced Enemy move',()=>{
 const {g,source}=fixture();source.conditions=['Rooted'];assert.equal(W.moveUnit(g,fx('moveEnemy',{targetUid:'source',toKey:'0,1',forced:true})),true);
});
test('setState, quest and preventStatus effect types have concrete adapters',()=>{
 const {g,source}=fixture();W.apply(g,fx('setState',{targetUid:'source',values:{markedTargetId:'Aldric'}}));assert.equal(source.enemyState1074.markedTargetId,'Aldric');
 W.apply(g,fx('quest',{event:'crownStrain',amount:1}));assert.equal(W.state(g).questEvents[0].event,'crownStrain');
 assert.equal(W.apply(g,fx('preventStatus',{targetId:'Aldric',status:'Inspired'})),false);assert.equal(S.has(g,'Inspired'),false);
});
test('hostile Totem object remains after its source dies and supplies its actual aura/heal',()=>{
 const {g,source}=fixture('E019'),ally=add(g,'E001');W.activationStart(g,source);
 const totem=W.state(g).pieces.find(p=>p.kind==='TribalTotem');assert.ok(totem);assert.deepEqual([totem.hp,totem.armor,totem.hostile,totem.destructible],[5,0,true,true]);
 source.hp=0;ally.hp-=2;const before=ally.hp;g.round=2;W.phaseStart(g);
 assert.equal(ally.hp,before+1);assert.equal(W.attackMods(g,ally,'Aldric',{preview:true}).attackBonus,2,'one Reckless Assault + one Totem');
 const opt=W.interactionOptions(g,'Aldric').find(o=>o.id===totem.id);assert.equal(opt.kind,'attackPiece');
 const attacked=W.interact(g,'Aldric',{id:totem.id,kind:'attackPiece'},{attackValue:(h,p)=>HA.resolve(g,h,p).attackValue});
 assert.equal(attacked.damage,3);assert.equal(totem.hp,2);assert.equal(g.actions,2);
});
test('Barricade piece has one Armor aura and a removable paid entry cost',()=>{
 const {g,source}=fixture('E016');W.run(g,source,'actionPlan',[hero(g)]);
 const piece=W.state(g).pieces.find(p=>p.kind==='Barricade');assert.ok(piece);assert.equal(W.enemyArmor(g,source),2);assert.equal(W.moveCost(g,'Lyra','0,0').cost,1);
 const removed=W.interact(g,'Aldric',{id:piece.id,kind:'removePiece'});assert.equal(removed.cost,1);assert.equal(g.actions,2);assert.equal(W.state(g).pieces.length,0);
});
test('Snare consumes itself, Fire persists, and encounter cleanup removes both source-owned pieces',()=>{
 const {g}=fixture();W.apply(g,fx('piece',{kind:'Snare',key:'0,0',duration:'encounter'}));W.apply(g,fx('piece',{kind:'Fire',key:'0,0',duration:'encounter'}));
 W.pieceEvent(g,'heroEntry','Aldric');assert.equal(g.hp,8);assert.equal(W.state(g).pieces.length,1);assert.equal(W.state(g).pieces[0].kind,'Fire');
 W.heroStart(g,'Aldric',{token:'turn1'});assert.equal(g.hp,6);W.encounterEnd(g);assert.equal(W.state(g).pieces.length,0);
});
test('actual Brood Call spawns two no-reward units and cleanup removes them',()=>{
 const {g,source}=fixture('E023');W.activationStart(g,source);
 const spawned=W.all(g).filter(x=>x.en.summoned1074);assert.equal(spawned.length,2);
 for(const {en} of spawned){assert.equal(en.hp,2);assert.equal(en.armor,0);assert.equal(en.attack,1);assert.equal(en.noXp1074,true);assert.equal(en.noLoot1074,true)}
 W.encounterEnd(g);assert.equal(W.all(g).filter(x=>x.en.summoned1074).length,0);
});
test('removeEnemy and removePiece effects remove only their selected instances',()=>{
 const {g}=fixture();add(g,'E002');W.apply(g,fx('piece',{kind:'Fire',key:'0,0',duration:'encounter'}));W.apply(g,fx('piece',{kind:'Fire',key:'1,0',duration:'encounter'}));
 const first=W.state(g).pieces[0];W.apply(g,fx('removePiece',{pieceId:first.id}));assert.equal(W.state(g).pieces.length,1);
 W.apply(g,fx('removeEnemy',{targetUid:'ally'}));assert.equal(W.all(g).length,1);assert.equal(W.all(g)[0].uid,'source');
});
test('Constrict depends on a successful Restrained application; releasing preserves Poisoned',()=>{
 const {g,source}=fixture('E027');g.conditions=['Unstoppable'];W.run(g,source,'afterDamage',[hero(g),1]);
 assert.equal(S.has(g,'Poisoned'),true);assert.equal(S.has(g,'Restrained'),false);assert.equal(source.enemyState1074.constrictTargetId,undefined);
 W.run(g,source,'afterDamage',[hero(g),1]);assert.equal(S.has(g,'Restrained'),true);assert.equal(source.enemyState1074.constrictTargetId,'Aldric');
 const before=g.hp;W.heroStart(g,'Aldric',{token:'turn2'});assert.equal(g.hp,before-1);
 W.apply(g,fx('releaseTether',{sourceId:'E027',targetUid:'source',targetId:'Aldric'}));assert.equal(S.has(g,'Restrained'),false);assert.equal(S.has(g,'Poisoned'),true);
});
test('EQ137 Weathered uses the printed Beast for Constrict and only one damage source each Round',()=>{
 const {g,source}=fixture('E027');
 g.equipped={Aldric:{Armor:'EQ137'}};
 W.run(g,source,'afterDamage',[hero(g),1]);
 const before=g.hp;
 W.heroStart(g,'Aldric',{token:'weathered-first'});
 assert.equal(g.hp,before);
 assert.equal(g.armorDefense1061?.rounds.EQ137,g.round);
 const saved=structuredClone(g);
 W.heroStart(saved,'Aldric',{token:'weathered-extra-turn'});
 assert.equal(saved.hp,before-1);
 saved.round++;
 W.heroStart(saved,'Aldric',{token:'weathered-new-round'});
 assert.equal(saved.hp,before-1);
 assert.equal(saved.armorDefense1061.rounds.EQ137,saved.round);
});
test('EQ137 Weathered respects an older spent receipt and exact source rather than an Enemy name',()=>{
 const {g,source}=fixture('E027');
 g.equipped={Aldric:{Armor:'EQ137'}};
 g.equipmentLoot33612={'eq137:round':g.round};
 W.run(g,source,'afterDamage',[hero(g),1]);
 const before=g.hp;
 W.heroStart(g,'Aldric',{token:'weathered-legacy'});
 assert.equal(g.hp,before-1);
 const misnamed=fixture('E001');
 misnamed.g.equipped={Aldric:{Armor:'EQ137'}};
 misnamed.source.name='Wolf-like Goblin';
 const startingHealth=misnamed.g.hp;
 W.apply(misnamed.g,fx('damage',{sourceUid:'source',sourceId:'E001',ability:'Wolf-like Goblin',targetId:'Aldric',amount:1}));
 assert.equal(misnamed.g.hp,startingHealth-1);
 assert.equal(misnamed.g.armorDefense1061,undefined);
});
test('condition IDs are normalized before Paralyzing Venom checks preexisting Poisoned',()=>{
 const {g,source}=fixture('E023');g.conditions=['SE001'];W.run(g,source,'afterDamage',[hero(g),1]);assert.equal(S.has(g,'Stunned'),true);
});
test('Zeal consults the Enemy condition-prevention hook when a hostile status is applied',()=>{
 const {g}=fixture('E109');W.apply(g,fx('status',{targetUid:'source',status:'Poisoned',duration:'untilRemoved'}),{randomRoll:6});assert.equal(S.has(W.find(g,'source').en,'Poisoned'),false);
 assert.equal(W.find(g,'source').en.enemyState1074.receipts.Zeal,W.encounter(g));
 W.apply(g,fx('status',{targetUid:'source',status:'Restrained',duration:'untilRemoved'}),{randomRoll:6});
 assert.equal(S.has(W.find(g,'source').en,'Restrained'),true,'a prevented first status still consumes the encounter receipt');
 const rolled=fixture('E109');W.apply(rolled.g,fx('status',{targetUid:'source',status:'Poisoned',duration:'untilRemoved'}));
 assert.equal(S.has(rolled.source,'Poisoned'),false,'an unresolved roll must not provisionally apply the status');
 assert.equal(W.state(rolled.g).pending.filter(e=>e.type==='pendingStatusRoll').length,1);
});
test('actual Enemy damage consumes one-use defense and Fire regeneration receipts across JSON snapshots',()=>{
 const f=fixture('E015');f.source.hp=12;assert.equal(W.damageEnemy(f.g,f.source,5,{isAttack:true,attackerId:'Aldric'}).damage,3);
 const saved=JSON.parse(JSON.stringify(f.g)),champ=W.find(saved,'source').en;assert.equal(W.damageEnemy(saved,champ,5,{isAttack:true,attackerId:'Aldric'}).damage,5);
 const h=fixture('E030');h.source.hp=20;W.damageEnemy(h.g,h.source,2,{isAttack:true,damageType:'Fire',attackerId:'Aldric'});W.activationStart(h.g,h.source);assert.equal(h.source.hp,18);
 W.activationStart(h.g,h.source);assert.equal(h.source.hp,21);
});
test('objective guards prevent the first actual objective damage; direct-HP interactions are not Armor attacks',()=>{
 const {g}=fixture('E038');const objective={id:'o',kind:'Quest objective',key:'0,0',hp:5};
 assert.equal(W.objectiveArmor(g,objective),1);assert.equal(W.objectiveArmor(g,objective),1,'stat queries do not consume a receipt');
 assert.equal(W.objectiveDamage(g,objective,3,'Aldric',{attack:{isAttack:true}}),2);
 assert.equal(W.objectiveDamage(g,objective,1,'Aldric'),1);
 const guard=fixture('E095');assert.equal(W.objectiveDamage(guard.g,{...objective,kind:'Breakwater'},3,'Aldric'),0);
 assert.equal(W.objectiveDamage(guard.g,{...objective,kind:'Breakwater'},3,'Aldric'),3);
});
test('Demolition Expert augments only the actual Siege Engineer objective attacker',()=>{
 const {g}=fixture('E016');add(g,'E001');const objective={id:'o',kind:'Quest objective',key:'0,0',hp:5};
 assert.equal(W.objectiveDamage(g,objective,1,'ally',{attackerKind:'enemy',attackerUid:'ally'}),1);
 assert.equal(W.objectiveDamage(g,objective,1,'source',{attackerKind:'enemy',attackerUid:'source'}),3);
});
test('Hero Attack grants reach the committed hostile-object Attack value and expire normally',()=>{
 const {g}=fixture();const piece={key:'0,0',kind:'TribalTotem'};
 assert.equal(HA.attackValue(g,'Aldric',piece),3);
 W.apply(g,fx('buff',{targetId:'Aldric',stat:'attack',amount:2,duration:'phase'}));
 W.apply(g,fx('buff',{targetId:'Aldric',stat:'attack',amount:2,duration:'phase'}));
 assert.equal(HA.attackValue(g,'Aldric',piece),5,'same named grant does not stack');
 W.expire(g,'phaseEnd');assert.equal(HA.attackValue(g,'Aldric',piece),3);
});
test('Q045 raw objective normalization gives the Treant exactly one Armor per Feeding Root',()=>{
 const {g,source}=fixture('E084');g.campaign.currentQuest='Q045';g.campaign.c34Quest={id:'Q045',objectives:{one:{loc:'L001',hp:2},two:{loc:'L003',hp:2}}};
 assert.equal(W.enemyArmor(g,source),2);
});
