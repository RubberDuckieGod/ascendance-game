'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
function fixture(id,quest='Q024'){
 const r=C.get(id),enemy={...structuredClone(r),enemyId:id,hp:r.hp,max:r.hp,conditions:[],roomEnemyId3301:'source'};
 const g={round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:40,maxHp:40,actions:3,conditions:[],lyra:{x:1,y:0,hp:40,maxHp:40,actions:3,conditions:[]},campaign:{currentQuest:quest,instanceId32537:'q024',genericQuest:{id:quest,counters:{wardHp:6,haleStrain:1},flags:{haleStrainRound:1}}},tiles:{'0,0':{id:'L087',name:'Veiled Sanctum',enemies:[enemy],edges:{E:true}},'1,0':{id:'L086',name:'Black Cathedral',enemies:[],edges:{W:true}}}};
 return {g,enemy};
}
test('World phase-end resolves due Charges while Round cleanup waits for its separate boundary',()=>{
 const {g}=fixture('E001','Q003');
 g.phase='World Phase';
 const effects=[
  {id:'charge',type:'piece',kind:'Charge',key:'0,0',sourceId:'E053',sourceUid:'sapper',ability:'E053.SetCharge',dueRound:g.round,duration:'encounter'},
  {id:'trail',type:'piece',kind:'BurningTrail',key:'0,0',sourceId:'E061',sourceUid:'trail-maker',ability:'E061.BurningTrail',duration:'round'},
  {type:'buff',targetId:'Aldric',stat:'armor',amount:1,sourceId:'E001',sourceUid:'source',ability:'E001.PhaseBuff',duration:'phase'},
  {type:'endMovement',targetId:'Aldric',sourceId:'E001',sourceUid:'source',ability:'E001.RoundMovement',duration:'round'},
 ];
 for(const effect of effects)W.apply(g,effect);
 assert.equal(W.roundEnd(g),false);
 assert.equal(W.phaseEnd(g),true);
 assert.equal(g.hp,38);
 assert.deepEqual(W.state(g).pieces.map(piece=>piece.id),['trail']);
 assert.deepEqual(W.state(g).effects.map(effect=>effect.duration),['round']);
 assert.equal(W.state(g).receipts.phaseEnd,W.phaseToken(g));
 assert.equal(W.state(g).receipts.roundEnd,undefined);
 assert.equal(W.phaseEnd(g),false);
 assert.equal(g.hp,38);

 const replacement=structuredClone(g);
 replacement.campaign.day=2;
 const unchanged=structuredClone(replacement);
 assert.equal(W.roundEnd(replacement),false);
 assert.deepEqual(replacement,unchanged);

 const persisted=structuredClone(g);
 assert.equal(W.roundEnd(persisted),true);
 assert.equal(W.roundEnd(persisted),false);
 assert.equal(persisted.hp,38);
 assert.deepEqual(W.state(persisted).pieces,[]);
 assert.deepEqual(W.state(persisted).effects,[]);
 assert.equal(W.state(persisted).receipts.roundEnd,W.phaseToken(persisted));
});
test('Volcanic Burst rolls once for a living authored Enemy on Lava Vent, and only a one deals Fire damage',()=>{
 for(const face of [1,2,3,4,5,6]){
  const {g,enemy}=fixture('E001','Q003');
  g.tiles['0,0'].id='L033';
  const hp=enemy.hp;
  let rolls=0;
  const result=W.volcanicBurst(g,enemy,{hazardRandom:()=>{rolls++;return (face-0.5)/6}});
  assert.deepEqual(result,{roll:face,damage:face===1?1:0,defeated:false});
  assert.equal(rolls,1);
  assert.equal(enemy.hp,hp-result.damage);
  assert.equal(!!enemy.enemyState1074?.fireSinceActivation,face===1);
 }
 const {g,enemy}=fixture('E001','Q003');
 const unused=()=>{throw Error('No die should be rolled for an ineligible Enemy.')};
 assert.equal(W.volcanicBurst(g,enemy,{hazardRandom:unused}),null);
 g.tiles['0,0'].id='L033';
 enemy.hp=0;
 assert.equal(W.volcanicBurst(g,enemy,{hazardRandom:unused}),null);
});
test('Volcanic Burst uses the typed defense and canonical Enemy defeat path without Hero attack credit',()=>{
 for(const condition of ['Fireproof','Arcane Shield']){
  const {g,enemy}=fixture('E001','Q003');
  g.tiles['0,0'].id='L033';
  enemy.hp=1;
  enemy.conditions=[condition,'Burning'];
  assert.deepEqual(W.volcanicBurst(g,enemy,{hazardRandom:()=>0}),{roll:1,damage:0,defeated:false});
  assert.equal(enemy.hp,1);
  assert.equal(W.S.has(enemy,condition),condition==='Fireproof');
  assert.equal(W.S.has(enemy,'Burning'),true);
 }
 const {g,enemy}=fixture('E001','Q003');
 g.tiles['0,0'].id='L033';
 enemy.hp=1;
 assert.deepEqual(W.volcanicBurst(g,enemy,{hazardRandom:()=>0}),{roll:1,damage:1,defeated:true});
 assert.equal(enemy.enemyState1074.defeatProcessed,true);
 assert.equal(enemy.enemyState1074.lastAttackerId,undefined);
 assert.equal(W.find(g,enemy,false),null);
 assert.equal(g.heroKills3259,undefined);
});
test('Ancient Ward reduces only Undead and Demonic Enemy attacks made from Forgotten Shrine',()=>{
 for(const {id,type,penalty} of [
  {id:'E040',penalty:1},
  {id:'E088',penalty:1},
  {id:'E001',penalty:0},
  {id:'E040',type:'Demonic',penalty:1},
 ]){
  const {g,enemy}=fixture(id,'Q003');
  if(type){
   delete enemy.id;
   delete enemy.enemyId;
   enemy.name='Demonic test Enemy';
   enemy.type=type;
   enemy.traits=[];
  }
  const attackBonus=()=>W.attackMods(g,enemy,'Aldric',{preview:true}).attackBonus;
  const baseline=attackBonus();
  g.tiles['0,0'].id='L011';
  assert.equal(attackBonus(),baseline-penalty,`${type||id} at the shrine`);
  g.tiles['0,0'].enemies.pop();
  g.tiles['1,0'].enemies.push(enemy);
  assert.equal(attackBonus(),baseline,`${type||id} away from the shrine`);
 }
});
test('Cave Entrance reduces Ranged Attack Range in either direction and preserves Reach and True Sight',()=>{
 const {g,enemy}=fixture('E002','Q009');
 g.tiles['0,0'].id='L012';
 const range=(from,to,d)=>{const ctx=W.context(g,enemy);return W.B.attackRange(ctx,ctx.enemy,from,to,d,2)};
 assert.equal(range('0,0','1,0',1),1);
 assert.equal(range('1,0','0,0',1),1);
 assert.equal(range('0,0','0,0',0),1);
 assert.equal(W.B.locationRangedRange(0,g.tiles['0,0'],g.tiles['1,0']),0);
 enemy.conditions.push('True Sight');
 assert.equal(range('0,0','1,0',1),2);
 const reach=fixture('E003','Q009');
 reach.g.tiles['0,0'].id='L012';
 const ctx=W.context(reach.g,reach.enemy);
 assert.equal(W.B.attackRange(ctx,ctx.enemy,'0,0','1,0',1,1),1);
});
test('Echoing Sounds follows the first revealed Enemy for its Round and cannot transfer or reset on reconnect',()=>{
 const {g,enemy}=fixture('E002','Q009'),other={...structuredClone(enemy),roomEnemyId3301:'second'};
 const entrance=g.tiles['0,0'];entrance.id='L012';entrance.revealed=false;
 assert.equal(W.caveEnemyRevealed(g,entrance,enemy),false);
 entrance.revealed=true;entrance.enemies.push(other);
 const echoDelta=(game,en)=>{const withoutEcho=structuredClone(game);delete withoutEcho.enemyRules1074?.caveEcho1061;return W.attackMods(game,en,'Aldric',{preview:true}).attackBonus-W.attackMods(withoutEcho,W.find(withoutEcho,en.roomEnemyId3301).en,'Aldric',{preview:true}).attackBonus};
 assert.equal(W.caveEnemyRevealed(g,entrance,enemy),true);
 assert.equal(W.caveEnemyRevealed(g,entrance,other),false);
 assert.equal(echoDelta(g,enemy),1);
 assert.equal(echoDelta(g,other),0);
 entrance.enemies.shift();g.tiles['1,0'].enemies.push(enemy);
 const saved=structuredClone(g),restored=W.find(saved,'source').en;
 assert.equal(echoDelta(saved,restored),1);
 saved.round++;
 assert.equal(echoDelta(saved,restored),0);
 assert.equal(W.caveEnemyRevealed(saved,saved.tiles['0,0'],W.find(saved,'second').en),false);
});
test('Crown Strain shares the existing start-of-Round Quest receipt and never increments twice',()=>{
 const {g,enemy}=fixture('E049');W.phaseStart(g);assert.equal(g.campaign.genericQuest.counters.haleStrain,1);assert.equal(enemy.enemyState1074.crownStrain,1);
 g.round=2;W.phaseStart(g);assert.equal(g.campaign.genericQuest.counters.haleStrain,2);assert.equal(g.campaign.genericQuest.flags.haleStrainRound,2);W.phaseStart(g);assert.equal(g.campaign.genericQuest.counters.haleStrain,2);
});
test('Hale transforms at the printed half-Health threshold while preserving Crown Wards',()=>{
 const {g,enemy}=fixture('E049');const out=W.damageEnemy(g,enemy,99,{isAttack:true,attackerId:'Aldric',eventId:'hale'});assert.equal(out.damage,13);assert.equal(out.defeated,false);
 assert.equal(W.all(g).some(x=>W.enemyId(x.en)==='E049'),false);const sovereign=W.all(g).find(x=>W.enemyId(x.en)==='E050');assert.ok(sovereign);assert.equal(sovereign.en.hp,30);assert.equal(sovereign.en.noXp1074,false);assert.equal(g.campaign.genericQuest.counters.wardHp,6);
});
test('Q024 half-Health floor queues one real Sovereign activation, durable through serialization',()=>{
 const {g,enemy}=fixture('E050');const out=W.damageEnemy(g,enemy,99,{isAttack:true,attackerId:'Aldric',eventId:'surge'});assert.equal(out.damage,15);assert.equal(enemy.hp,15);assert.equal(g.campaign.genericQuest.flags.sovereignSurge,true);
 assert.equal(W.state(g).pending.filter(e=>e.type==='immediateActivation').length,1);const saved=structuredClone(g),again=W.find(saved,'source').en;W.damageEnemy(saved,again,9,{isAttack:true,attackerId:'Aldric',eventId:'again'});assert.equal(again.hp,15);assert.equal(W.state(saved).pending.filter(e=>e.type==='immediateActivation').length,1);
 saved.campaign.genericQuest.counters.wardHp=0;W.damageEnemy(saved,again,99,{isAttack:true,attackerId:'Aldric',eventId:'final'});assert.equal(again.hp,0);
});
test('actual Hero attacks persist the attacker preference even when a defense prevents all damage',()=>{
 const {g,enemy}=fixture('E032','Q003');W.damageEnemy(g,enemy,0,{isAttack:true,attackerId:'Lyra',eventId:'zero'});assert.equal(enemy.enemyState1074.lastAttackerId,'Lyra');
 W.damageEnemy(g,enemy,0,{isAttack:false,attackerId:'Aldric',eventId:'hazard'});assert.equal(enemy.enemyState1074.lastAttackerId,'Lyra');
});

test('Shepherd validates the allied Hero surcharge before spending its card, then consumes exactly one Hamstring',()=>{
 const R=require('../public/healing-summons-rules-33627.js'),{g,enemy}=fixture('E020','Q003');
 g.partyHeroes=['Elara','Lyra'];g.lyra.x=0;g.lyra.actions=0;g.heroRuntimeStates={Elara:{x:0,y:0,hp:8,maxHp:10,actions:2,conditions:[],hand:[{id:'H003-016',uid:'shepherd',name:'Shepherd the Faithful'}],discard:[]}};
 W.run(g,enemy,'afterDamage',[W.normalHero(g,'Lyra'),1]);g.tiles['0,0'].enemies=[];
 const args={cardId:'H003-016',cardUid:'shepherd',allyHero:'Lyra',healHero:'Elara',tileKey:'1,0'},before=structuredClone(g),blocked=R.playCard(g,'Elara',args);assert.match(blocked.error,/Lyra needs 1 additional Action/);assert.deepEqual(g,before);
 g.lyra.actions=1;const played=R.playCard(g,'Elara',args);assert.equal(played.error,undefined);assert.equal(g.heroRuntimeStates.Elara.actions,1);assert.equal(g.lyra.actions,0);assert.equal(g.lyra.x,1);assert.equal(W.heroEffects(g,'Lyra','movePenalty').length,0);assert.deepEqual(played.enemyEntries1074.map(e=>e.hero),['Elara','Lyra']);
});
test('card-granted movement respects Suppressing Bolt and triggers Burning Trail entry once',()=>{
 const R=require('../public/healing-summons-rules-33627.js'),{g}=fixture('E061','Q003');g.tiles['0,0'].enemies=[];g.partyHeroes=['Mira'];g.heroRuntimeStates={Mira:{x:0,y:0,hp:8,maxHp:10,actions:3,conditions:[],hand:[{id:'H010-015',uid:'grapple',name:'Grapple Launcher'}],discard:[]}};
 W.apply(g,{type:'suppressFreeMove',targetId:'Mira',sourceId:'E058',sourceUid:'bolt',ability:'E058.SuppressingBolt',duration:'endNextHeroActivation'});
 const args={cardId:'H010-015',cardUid:'grapple',tileKey:'1,0'};assert.match(R.playCard(g,'Mira',args).error,/prevents a free Move/);assert.equal(g.heroRuntimeStates.Mira.actions,3);
 W.state(g).effects=[];W.apply(g,{type:'piece',kind:'BurningTrail',key:'1,0',entryDamage:1,consumeOnEntry:true,sourceId:'E061',sourceUid:'flame',ability:'E061.BurningTrail',duration:'round'});const out=R.playCard(g,'Mira',args);assert.equal(out.error,undefined);assert.equal(g.heroRuntimeStates.Mira.hp,7);assert.equal(W.state(g).pieces.length,0);assert.equal(out.enemyEntries1074.length,1);
});
