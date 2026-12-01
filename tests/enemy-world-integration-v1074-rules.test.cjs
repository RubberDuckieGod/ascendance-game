'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
function fixture(id,quest='Q024'){
 const r=C.get(id),enemy={...structuredClone(r),enemyId:id,hp:r.hp,max:r.hp,conditions:[],roomEnemyId3301:'source'};
 const g={round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:40,maxHp:40,actions:3,conditions:[],lyra:{x:1,y:0,hp:40,maxHp:40,actions:3,conditions:[]},campaign:{currentQuest:quest,instanceId32537:'q024',genericQuest:{id:quest,counters:{wardHp:6,haleStrain:1},flags:{haleStrainRound:1}}},tiles:{'0,0':{id:'L087',name:'Veiled Sanctum',enemies:[enemy],edges:{E:true}},'1,0':{id:'L086',name:'Black Cathedral',enemies:[],edges:{W:true}}}};
 return {g,enemy};
}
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
test('Q036 keeps the authored Wards, transforms Kharvek once, and queues one Heartforged activation after damage',()=>{
 for(const wardsRemain of [false,true]){
  const {g,enemy}=fixture('E067','Q036');
  g.partyHeroes.push('Seraphine','Rowan');
  g.seraphine={x:0,y:0,hp:11};
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:9}};
  g.tiles['0,0'].id='L124';
  const quest=g.campaign.c34Quest={id:'Q036',flags:{transformed:false},objectives:{'L124#0':{loc:'L124',hp:wardsRemain?1:0,max:2}}};
  const attack={isAttack:true,attackerId:'Aldric',eventId:'forge-lord'};
  const hit=W.damageEnemy(g,enemy,99,attack);
  assert.equal(hit.damage,14);assert.equal(hit.defeated,false);
  assert.equal(quest.flags.transformed,true);
  assert.deepEqual(g.tiles['0,0'].enemies.map(e=>[W.enemyId(e),e.hp]),[['E068',36],['E063',14]]);
  assert.equal(quest.objectives['L124#0'].hp,wardsRemain?1:0);
  W.damageEnemy(g,enemy,9,attack);
  assert.equal(g.tiles['0,0'].enemies.length,2);
  const king=g.tiles['0,0'].enemies[0],id=W.uid(g,king);
  W.damageEnemy(g,king,wardsRemain?99:18,{...attack,eventId:'king'});
  assert.equal(king.hp,18);
  const saved=structuredClone(g),reloaded=W.find(saved,id).en;
  assert.equal(saved.campaign.c34Quest.flags.heartforgedSurge,true);
  W.damageEnemy(saved,reloaded,1,{...attack,eventId:'repeat'});
  assert.equal(reloaded.hp,wardsRemain?18:17);
  assert.equal(W.state(saved).pending.filter(e=>e.type==='immediateActivation'&&e.targetUid===id).length,1);
 }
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
