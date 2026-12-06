'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Sword=require('../public/knights-longsword-1061.js');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');

function fixture(){
 const raider=(id,encounterToken)=>({...W.C.get('E001'),enemyId:'E001',enemyUid1074:id,conditions:[],encounterToken});
 return {hp:12,hero:{x:0,y:0},actions:2,conditions:[],baseArmor:2,
  lyra:{hp:8,x:0,y:0,actions:1,conditions:[],baseArmor:1},
  partyHeroes:['Aldric','Lyra'],round:2,phase:'Enemy Phase',equipped:{Aldric:{Weapon:'EQ005'},Lyra:{}},
  campaign:{currentQuest:'Q003',instanceId32537:'knight-test',day:1},
  tiles:{'0,0':{id:'L001',edges:{E:true},enemies:[raider('raider','travel-1'),raider('ally','travel-1'),raider('next','travel-2')]},
   '1,0':{id:'L003',edges:{W:true},enemies:[]}}};
}
const hit={hitId:'raider-hit',victim:'Lyra',sourceId:'raider',damage:3};

test('EQ005 Defender of the Realm adds one Armor with a living allied Hero only',()=>{
 const g=fixture();
 assert.equal(Sword.armor(g,'Aldric'),1);
 assert.equal(W.normalHero(g,'Aldric').armor,3);
 assert.equal(W.normalHero(g,'Aldric',{heroStats:()=>({armor:3})}).armor,3);
 g.lyra.x=1;
 assert.equal(Sword.armor(g,'Aldric'),0);
 g.lyra.x=0;g.lyra.hp=0;
 assert.equal(Sword.armor(g,'Aldric'),0);
 g.lyra.hp=8;g.conditions=['Disarmed'];
 assert.equal(Sword.armor(g,'Aldric'),0);
});

test('EQ005 Hold the Line pays one general Action and remains spent through rejoin and the same Encounter',()=>{
 const g=fixture(),offer=Sword.offer(g,'Aldric',hit);
 assert.ok(offer);
 assert.equal(g.actions,2);
 assert.deepEqual(Sword.uses(g),[]);
 assert.deepEqual(Sword.accept(g,'Aldric',hit),offer);
 assert.equal(g.actions,1);
 assert.equal(Sword.accept(g,'Aldric',{...hit,hitId:'another-hit',sourceId:'ally'}),null);
 const restored={...g,round:3};delete restored[Sword.field];Sword.preserve(g,restored);
 assert.deepEqual(Sword.uses(restored),[offer]);
 assert.equal(Sword.accept(restored,'Aldric',{...hit,hitId:'next-round'}),null);
 assert.ok(Sword.accept(restored,'Aldric',{...hit,hitId:'next-encounter',sourceId:'next'}));
 assert.equal(restored.actions,0);
 assert.equal(Sword.uses(restored).length,2);
});

test('EQ005 Hold the Line does not apply to non-damaging, out-of-reach or otherwise illegal targets',()=>{
 for(const status of ['Hidden','Stealth','Stunned','Disarmed','Invisible','Downed']){
  const g=fixture();g.conditions=[status];
  assert.equal(Sword.offer(g,'Aldric',hit),null,status);
  assert.equal(g.actions,2);
 }
 const g=fixture();
 assert.equal(Sword.offer(g,'Aldric',{...hit,victim:'Aldric'}),null);
 assert.equal(Sword.offer(g,'Aldric',{...hit,damage:0}),null);
 g.attackOnlyActions=2;
 assert.equal(Sword.offer(g,'Aldric',hit),null);
 g.attackOnlyActions=0;g.lyra.x=1;
 assert.equal(Sword.offer(g,'Aldric',hit),null);
 g.hero.x=g.lyra.x;
 assert.equal(Sword.offer(g,'Aldric',hit),null);
 assert.deepEqual(Sword.uses(g),[]);
});

function namedFixture(id,quest,location){
 const g=fixture();
 g.campaign.currentQuest=quest;
 Object.assign(g.tiles['0,0'],{id:location,enemies:[]});
 const source={...W.C.get(id),enemyId:id,enemyUid1074:id+'-source',conditions:[],encounterToken:'travel-1'};
 g.tiles['0,0'].enemies.push(source);
 return {g,source};
}

test('EQ005 identifies a live Fortress Gate Ballista and spends once on its nearest legal co-located target',()=>{
 const g=fixture();
 g.partyHeroes=['Lyra','Aldric'];g.hero.x=g.lyra.x=2;
 Object.assign(g.campaign,{currentQuest:'Q010',genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[0,8],gateHp:12}}});
 g.tiles=Object.fromEntries(Array.from({length:5},(_,x)=>[`${x},0`,{id:x===0?'L020':'L001',revealed:true,
  edges:{E:x<4,W:x>0},enemies:[]} ]));
 assert.equal(W.q010BallistaShot(g,0),null);
 const shot=W.q010BallistaShot(g,1),proof={...shot,die:4,armor:1};
 assert.deepEqual([shot.victim,shot.distance,shot.sourceKey],['Lyra',2,'0,0']);
 assert.equal(Sword.ballistaOffer(g,'Aldric',{...proof,victim:'Aldric'}),null);
 const redirected=structuredClone(g);
 redirected.equipped.Lyra={Weapon:'EQ005'};redirected.lyra.actions=2;
 const subsequentProof={...proof,victim:'Aldric'};
 assert.equal(Sword.ballistaOffer(redirected,'Lyra',subsequentProof),null);
 assert.equal(Sword.ballistaAccept(redirected,'Lyra',subsequentProof,'Aldric').victim,'Aldric');
 assert.equal(redirected.lyra.actions,1);
 g.hero.x=3;
 assert.equal(Sword.ballistaOffer(g,'Aldric',proof),null);
 g.hero.x=2;g.conditions=['Invisible'];
 assert.equal(Sword.ballistaOffer(g,'Aldric',proof),null);
 g.conditions=[];
 assert.equal(Sword.ballistaOffer(g,'Aldric',{...proof,die:1,armor:2}).cost,1);
 g.lyra.conditions=['Protected','Barrier'];
 assert.equal(Sword.ballistaOffer(g,'Aldric',{...proof,die:1,armor:2}),null);
 assert.deepEqual(g.lyra.conditions,['Protected','Barrier']);
 g.lyra.conditions=[];
 const receipt=Sword.ballistaAccept(g,'Aldric',proof);
 assert.equal(receipt.ballista,2);
 assert.equal(receipt.cost,1);
 assert.equal(g.actions,1);
 const saved=structuredClone(g);saved.round++;
 assert.equal(Sword.ballistaOffer(saved,'Aldric',{...W.q010BallistaShot(saved,1),die:4,armor:1}),null);
 assert.deepEqual(Sword.uses(saved),[receipt]);
 g.hero.x=g.lyra.x=4;
 assert.equal(W.q010BallistaShot(g,1),null);
 g.hero.x=g.lyra.x=2;g.tiles['1,0'].edges.E={blocked:true};
 assert.equal(W.q010BallistaShot(g,1),null);
});

test('EQ005 redirects Drowning Toll only to a printed legal Hero and applies that Hero’s Inspired branch',()=>{
 const {g,source}=namedFixture('E097','Q051','L176');
 const toll=()=>W.activationStart(g,source,{choices:{'E097.DrowningToll':'Lyra'},activationPlan:plan=>plan}).effects
  .find(effect=>effect.ability==='E097.DrowningToll');
 const effect=toll();
 assert.deepEqual([effect.ability,effect.type,effect.targetId],['E097.DrowningToll','damage','Lyra']);
 for(const status of ['Hidden','Stealth','Stunned']){
  g.conditions=[status];assert.equal(Sword.directOffer(g,'Aldric',effect),null,status);
 }
 g.conditions=['Inspired'];g.lyra.conditions=['Protected'];
 assert.equal(Sword.directOffer(g,'Aldric',effect),null);
 g.lyra.conditions=['Inspired'];
 assert.equal(toll().type,'removeStatus');
 assert.equal(Sword.directOffer(g,'Aldric',effect),null);
 g.lyra.conditions=[];
 const redirect=Sword.directAccept(g,'Aldric',effect);
 W.apply(g,redirect.effect);
 assert.deepEqual([g.hp,g.lyra.hp,g.actions,S.has(g,'Inspired')],[12,8,1,false]);
 assert.deepEqual(Sword.uses(g),[redirect.receipt]);
 assert.equal(Sword.offer(g,'Aldric',{...hit,sourceId:effect.sourceUid}),null);
});

for(const [id,quest,location,kind,ability] of [
 ['E087','Q048','L161','Bloom Root','FeedingPulse'],
 ['E106','Q060','L198','Deep Chain','Heartshock'],
 ['E125','Q072','L235','Solar Crown Ward','BurningHalo'],
])test(`EQ005 ${ability} preserves its Location and direct damage when the wearer chooses to take it`,()=>{
 const {g,source}=namedFixture(id,quest,location);
 // These objective pulses choose a living Hero at the named Location even if Hidden.
 g.conditions=['Hidden'];
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[source];
 let receipt;
 W.objectiveAfterDamage(g,{id:'objective',kind,key:'0,0'},1,'Lyra',{choices:{[id+'.'+ability]:'Lyra'},
  holdTheLineDamage(effect){
   assert.equal(effect.targetId,'Lyra');
   assert.equal(Sword.directOffer(g,'Aldric',{...effect,ability:'E087.Unlisted'}),null);
   g.tiles['0,0'].id='L001';assert.equal(Sword.directOffer(g,'Aldric',effect),null);g.tiles['0,0'].id=location;
   g.hero.x=1;assert.equal(Sword.directOffer(g,'Aldric',effect),null);g.hero.x=0;
   const result=Sword.directAccept(g,'Aldric',effect);receipt=result.receipt;return result;
  }});
 assert.deepEqual([g.hp,g.lyra.hp,g.actions],[11,8,1]);
 assert.deepEqual(Sword.uses(g),[receipt]);
 assert.equal(receipt.directAbility,id+'.'+ability);
 assert.equal(g.tiles['1,0'].enemies[0],source);
});

test('EQ005 a saved objective pulse remains answerable after the source dies in the same objective action',()=>{
 const {g,source}=namedFixture('E087','Q048','L161');
 const objective={id:'objective',kind:'Bloom Root',key:'0,0'};
 W.objectiveAfterDamage(g,objective,1,'Lyra',{choices:{'E087.FeedingPulse':'Lyra'},
  holdTheLineDamage:effect=>({pending:Sword.queueDamage(g,effect,hero=>hero==='Aldric')})});
 assert.deepEqual([g.hp,g.lyra.hp,g.actions],[12,8,2]);
 g.tiles['0,0'].enemies=g.tiles['0,0'].enemies.filter(enemy=>enemy!==source);
 const saved=JSON.parse(JSON.stringify(g)),choice=W.state(saved).pending.find(Sword.isDamageChoice);
 assert.equal(Sword.acceptQueuedDamage(saved,'Lyra',choice),null);
 const redirect=Sword.acceptQueuedDamage(saved,'Aldric',choice);
 W.apply(saved,redirect.effect);
 assert.deepEqual([saved.hp,saved.lyra.hp,saved.actions],[11,8,1]);
 assert.equal(Sword.acceptQueuedDamage(saved,'Aldric',choice),null);
});

test('EQ005 Resonant Toll can redirect the selected damage while a chosen discard stays with its Hero',()=>{
 const {g,source}=namedFixture('E096','Q051','L176');
 g.campaign.c56Quest={id:'Q051',objectives:{bell:{loc:'L176',kind:'Bell Lock',hp:1}}};
 g.lyraHand=[{uid:'known-card'}];g.lyraDiscard=[];g.lyra.conditions=['Inspired'];
 const toll=()=>W.activationStart(g,source,{choices:{'E096.ResonantToll':'Lyra'},activationPlan:plan=>plan}).effects
  .find(effect=>effect.ability==='E096.ResonantToll');
 const [discard,damage]=toll().options.map(option=>option.effects[0]);
 assert.equal(Sword.directOffer(g,'Aldric',discard),null);
 W.apply(g,discard);
 assert.deepEqual([g.lyraHand.length,g.lyraDiscard.length,g.actions,Sword.uses(g).length],[0,1,2,0]);
 g.conditions=['Hidden'];assert.equal(Sword.directOffer(g,'Aldric',damage),null);g.conditions=[];
 const redirect=Sword.directAccept(g,'Aldric',damage);W.apply(g,redirect.effect);
 assert.deepEqual([g.hp,g.lyra.hp,g.actions,S.has(g.lyra,'Inspired')],[11,8,1,true]);
 assert.equal(Sword.uses(g).length,1);
 g.campaign.c56Quest.objectives.bell.hp=0;
 assert.equal(toll(),undefined);
});

test('EQ005 recognizes the real saved Spiderling fallback and a single legal melee entry',()=>{
 const {g,source}=namedFixture('E023','Q003','L003');
 W.activationStart(g,source);
 const saved=JSON.parse(JSON.stringify(g)),row=W.all(saved).find(entry=>entry.en.enemyId==='E023_SPIDERLING');
 assert.equal(W.enemyId(row.en),'');
 assert.equal(Sword.legacyEnemy(row.en),true);
 assert.equal(Sword.legacyEnemy({...row.en,summoned1074:false}),false);
 assert.equal(Sword.legacyRoute(saved,row,[row.key,'9,0']),null);
 saved.tiles['0,0'].enemies=[];
 assert.deepEqual(Sword.legacyRoute(saved,row,[row.key,'0,0']),[row.key,'0,0']);
 const offer={victim:'Lyra',sourceId:row.uid,hitId:Sword.legacyHitId(saved,row.en),damage:2,range:0};
 assert.equal(Sword.offer(saved,'Aldric',offer),null);
 row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);saved.tiles['0,0'].enemies.push(row.en);
 const receipt=Sword.accept(saved,'Aldric',offer);
 assert.equal(receipt.cost,1);assert.equal(saved.actions,1);
 assert.equal(Sword.accept(saved,'Aldric',offer),null);
});

test('Q051 final Bell Lock requires the last paid lock, original living boss, clear site, and a general Action',()=>{
 const {g,source}=namedFixture('E097','Q051','L176');
 Object.assign(g,{phase:'Hero Phase',activeHero:'Lyra'});
 source.roomEnemyId3301='room-bell-keeper';
 Object.assign(g.campaign,{activeEvent:'WE017',c56Quest:{id:'Q051',resolved:false,flags:{revealed:{L176:true}},objectives:{
  'L176#0':{loc:'L176',hp:0,max:2},'L176#1':{loc:'L176',hp:0,max:2},'L176#2':{loc:'L176',hp:1,max:2},
 }}});
 const args={tileKey:'0,0',lockId:'L176#2'},opts={commandId:'third-lock'},locks=g.campaign.c56Quest.objectives;
 const pay=()=>W.q051PayFinalBell(g,'Lyra',args,opts);
 assert.equal(W.q051FinalBellTarget(g,args).en,source);
 locks['L176#1'].hp=1;assert.match(pay().error,/final Bell Lock/);locks['L176#1'].hp=0;
 source.summoned1074=true;assert.match(pay().error,/living Bell-Keeper/);source.summoned1074=false;
 g.tiles['0,0'].enemies.push({...W.C.get('E096'),enemyId:'E096'});
 assert.match(pay().error,/living Bell-Keeper/);g.tiles['0,0'].enemies.pop();
 g.tiles['0,0'].revealed=false;assert.match(pay().error,/revealed Bell Vault/);g.tiles['0,0'].revealed=true;
 g.lyra.attackOnlyActions=1;assert.match(pay().error,/general Action/);g.lyra.attackOnlyActions=0;
 const stale=JSON.parse(JSON.stringify(g));
 const result=pay(),[attack]=W.state(g).pending;
 assert.equal(result.cost,1);assert.equal(g.lyra.actions,0);assert.equal(locks['L176#2'].hp,0);
 assert.ok(W.isQ051FinalBellAttack(attack));assert.equal(attack.targetUid,'room-bell-keeper');
 assert.match(pay().error,/final Bell Lock/);
 W.preserve(g,stale);
 assert.equal(stale.campaign.c56Quest.objectives['L176#2'].hp,0);
 assert.deepEqual(W.q051FinalBellReceipt(stale),W.q051FinalBellReceipt(g));
 assert.equal(W.q051FinalBellPhaseError(g,stale,attack),null);
 stale.tiles['0,0'].enemies=[];stale.tiles['1,0'].enemies=[source];
 assert.match(W.q051FinalBellPhaseError(g,stale,attack),/does not move/);
});

test('Q063 queues the Cinder Seer only at the third destroyed Solar Seal and preserves that ordinal in the room',()=>{
 const {g,source}=namedFixture('E115','Q063','L215');
 Object.assign(g,{phase:'Hero Phase',activeHero:'Lyra'});
 source.roomEnemyId3301='room-cinder-seer';
 const first={loc:'L215',hp:1,max:2},second={loc:'L215',hp:0,max:2},last={loc:'L215',hp:1,max:2};
 const objectives={'L215#0':first,'L215#1':second,'L215#2':last};
 Object.assign(g.campaign,{activeEvent:'WE021',c56Quest:{id:'Q063',resolved:false,flags:{revealed:{L215:true}},objectives}});
 const args={tileKey:'0,0',sealId:'L215#0'},opts={op:'Q063_FINAL_SOLAR_SEAL_1074',commandId:'solar-seal-payment'};
 const receipt=()=>W.finalObjectiveAttackReceipt(g),pay=()=>W.payFinalObjectiveAttack(g,'Lyra',args,opts);
 assert.match(pay().error,/final Solar Seal/);
 assert.equal(g.lyra.actions,1);assert.equal(first.hp,1);assert.equal(receipt()??null,null);
 last.hp=0;
 const target=W.finalObjectiveAttackTarget(g,{tileKey:'0,0',objectiveId:args.sealId});
 assert.equal(target.en,source);
 const stale=JSON.parse(JSON.stringify(g));
 delete objectives['L215#2'];assert.match(pay().error,/final Solar Seal/);objectives['L215#2']=last;
 assert.match(W.payFinalObjectiveAttack(g,'Lyra',args,{...opts,op:'Q051_FINAL_BELL_LOCK_1074'}).error,/current Quest/);
 assert.match(W.payFinalObjectiveAttack(g,'Aldric',args,opts).error,/active living Hero/);
 const result=pay(),[attack]=W.state(g).pending;
 assert.deepEqual([result.sealId,result.beforeHp,result.afterHp,g.lyra.actions],['L215#0',1,0,0]);
 assert.deepEqual([attack.sourceId,attack.ability,attack.targetUid,attack.actor],['Q063','Q063.FinalSolarSeal','room-cinder-seer','Lyra']);
 assert.ok(W.isFinalObjectiveAttack(attack));
 assert.equal(W.isFinalObjectiveAttack({type:'immediateActivation',sourceId:'Q066'}),false);
 assert.equal(W.q063Victory(g),false);
 W.preserve(g,stale);
 assert.equal(stale.campaign.c56Quest.objectives['L215#0'].hp,0);
 assert.deepEqual(W.finalObjectiveAttackReceipt(stale),receipt());
 assert.equal(W.finalObjectiveAttackPhaseError(g,stale,attack),null);
 assert.equal(W.q051FinalBellReceipt(g),null);
});

test('Q066 distinguishes the paid Hall Ward from the Vizier’s site and excludes the Ward removed by LT187',()=>{
 const {g,source}=namedFixture('E120','Q066','L223');
 Object.assign(g,{phase:'Hero Phase',activeHero:'Lyra'});
 source.roomEnemyId3301='room-vizier';
 Object.assign(g.tiles['1,0'],{id:'L224',revealed:true});
 const objectives={'L223#0':{loc:'L223',hp:0,max:2},'L223#1':{loc:'L223',hp:0,max:2},'L224#0':{loc:'L224',hp:1,max:2}};
 Object.assign(g.campaign,{activeEvent:'WE022',c56Quest:{id:'Q066',resolved:false,flags:{revealed:{L223:true,L224:true}},objectives}});
 const args={tileKey:'1,0',wardId:'L224#0'},opts={op:'Q066_FINAL_MIRROR_WARD_1074',commandId:'last-mirror-ward'};
 const pay=(game,selection=args)=>W.payFinalObjectiveAttack(game,'Lyra',selection,opts);
 assert.match(pay(g).error,/final Mirror Ward/);
 g.lyra.x=1;
 assert.match(pay(g,{...args,tileKey:'0,0'}).error,/final Mirror Ward/);
 for(const location of ['L223','L224']){
  g.campaign.c56Quest.flags.revealed[location]=false;
  assert.match(pay(g).error,/final Mirror Ward/);
  g.campaign.c56Quest.flags.revealed[location]=true;
 }
 const aid=structuredClone(g),aidedWard=aid.campaign.c56Quest.objectives['L223#0'];
 aid.partyQuestItems=['LT187'];aidedWard.hp=2;
 assert.ok(W.q066WardAid(aid));assert.equal(aidedWard.removedByLT187,true);
 assert.match(pay(aid).error,/final Mirror Ward/);
 assert.deepEqual([aid.lyra.actions,aid.campaign.c56Quest.objectives['L224#0'].hp],[1,1]);
 assert.deepEqual(W.state(aid).pending,[]);
 const older=structuredClone(g);
 older.partyQuestItems=['LT187'];older.lyra.x=0;
 older.campaign.c56Quest.objectives['L223#0'].hp=1;older.campaign.c56Quest.objectives['L224#0'].hp=0;
 assert.match(pay(older,{tileKey:'0,0',wardId:'L223#0'}).error,/final Mirror Ward/);
 assert.deepEqual(W.state(older).pending,[]);
 const blocker={...W.C.get('E112'),enemyId:'E112'};
 g.tiles['1,0'].enemies.push(blocker);assert.match(pay(g).error,/final Mirror Ward/);
 g.tiles['1,0'].enemies=[];g.tiles['0,0'].enemies.push(blocker);
 const result=pay(g),[attack]=W.state(g).pending;
 assert.deepEqual([result.tileKey,result.attackTileKey,result.wardId,g.lyra.actions],['1,0','0,0','L224#0',0]);
 assert.deepEqual([attack.ability,attack.targetUid,attack.key,attack.actor],['Q066.FinalMirrorWard','room-vizier','0,0','Lyra']);
 assert.equal(g.tiles['0,0'].enemies.length,2);
 assert.equal(g.campaign.c56Quest.objectives['L224#0'].hp,0);
});

test('EQ005 Rot Cloud keeps the actual victim and checks Guarded again on the new target',()=>{
 for(const guarded of [false,true]){
  const {g,source}=namedFixture('E069','Q034','L121');
  source.hp=1;if(guarded)g.conditions=['Guarded'];
  let paid;
  const hit=W.damageEnemy(g,source,1,{attackerId:'Lyra',attackerKind:'hero',isAttack:true,eventId:'blightling-defeat'},{
   choices:{'E069.RotCloud':'Lyra'},holdTheLineDamage(effect,context){
    assert.equal(effect.targetId,'Lyra');assert.equal(context.rotCloudDefeat.en,source);
    assert.equal(Sword.directOffer(g,'Aldric',effect),null);
    assert.equal(Sword.directOffer(g,'Aldric',effect,{rotCloudDefeat:{...context.rotCloudDefeat,key:'1,0'}}),null);
    g.hero.x=1;assert.equal(Sword.directOffer(g,'Aldric',effect,context),null);g.hero.x=0;
    g.conditions.push('Hidden');assert.equal(Sword.directOffer(g,'Aldric',effect,context),null);g.conditions.pop();
    paid=Sword.directAccept(g,'Aldric',effect,context);return paid;
   }});
  assert.equal(hit.defeated,true);
  assert.deepEqual([g.lyra.hp,g.hp,g.actions],[8,guarded?12:11,1]);
  assert.deepEqual([paid.receipt.defeatAttacker,paid.receipt.defeatEventId,paid.receipt.cost],['Lyra','blightling-defeat',1]);
  assert.equal(S.has(g,'Guarded'),guarded);
 }
 const {g,source}=namedFixture('E069','Q034','L121');
 source.hp=1;g.lyra.conditions=['Guarded'];
 W.damageEnemy(g,source,1,{attackerId:'Lyra',attackerKind:'hero',isAttack:true,eventId:'guarded-defeat'},
  {choices:{'E069.RotCloud':'Lyra'},holdTheLineDamage(){assert.fail('A Guarded original target emits no damage.');}});
 assert.deepEqual([g.lyra.hp,g.hp,g.actions,Sword.uses(g).length],[8,12,2,0]);
});
