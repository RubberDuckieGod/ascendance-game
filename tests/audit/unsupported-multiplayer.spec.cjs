const {test,expect}=require('@playwright/test');
const {room}=require('./room-helpers.cjs');
test('LT012 room authority: Rest is atomic, rejects off-turn and duplicate spending',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);g.hp=1;g.tiles['0,0'].enemies=[];addInventoryItem('Aldric','LT012','loot',1);return {game:g}});
 try{
  const [p,q]=r.pages,before=await r.game();
  expect((await r.rpc(q,'MECHANICS_COMMAND','REST')).type).toBe('MECHANICS_COMMAND_REJECTED');
  expect((await r.game()).lootDiscard).toEqual(before.lootDiscard);
  const used=await r.rpc(p,'MECHANICS_COMMAND','REST');
  expect(used.type).toBe('MECHANICS_COMMAND_ACK');expect(used.data.result.heal).toBe(4);
  let g=await r.game();expect(g.hp).toBe(5);expect(g.actions).toBe(1);expect(g.inventory.Aldric.some(x=>x.id==='LT012')).toBe(false);
  expect(g.lootDiscard).toEqual([...before.lootDiscard,'LT012']);
  await r.send(p,'MECHANICS_COMMAND',{id:used.data.id,op:'REST',hero:'Aldric',round:1});
  g=await r.game();expect(g.hp).toBe(5);expect(g.actions).toBe(1);expect(g.lootDiscard).toEqual([...before.lootDiscard,'LT012']);
 }finally{await r.close()}
});
test('LT150 room authority: full extra turn draws twice, grants three, rejects chaining',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);addInventoryItem('Aldric','LT150','loot',1);return {game:g}});
 try{const [p,q]=r.pages,before=await r.game();const used=await r.rpc(p,'MECHANICS_COMMAND','EXTRA_TURN');expect(used.type).toBe('MECHANICS_COMMAND_ACK');expect(used.data.result.drawn).toBe(2);let g=await r.game();expect(g.actions).toBe(3);expect(g.heroHand.length).toBe(before.heroHand.length+2);expect(g.roomAuthority3300.startSeqByHero.Aldric).toBe(2);expect((await r.rpc(p,'MECHANICS_COMMAND','EXTRA_TURN')).type).toBe('MECHANICS_COMMAND_REJECTED');expect((await r.rpc(q,'MECHANICS_COMMAND','EXTRA_TURN',{hero:'Aldric'})).type).toBe('MECHANICS_COMMAND_REJECTED');g=await r.game();expect(g.heroHand.length).toBe(before.heroHand.length+2)}finally{await r.close()}
});
test('EQ044 room authority: lethal weapon ledger grants one extra turn even on last Action',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);g.equipped.Aldric.Weapon='EQ044';const en=encounterEnemy320('E001');en.hp=1;g.tiles['0,0'].enemies=[en];return {game:g}});
 try{const p=r.pages[0],before=await r.game(),en=before.tiles['0,0'].enemies[0];const spent=await r.rpc(p,'TURN_COMMAND','ADJUST_ACTIONS',{delta:-3});expect(spent.data.turn.turnHero).toBe('Aldric');const hit=await r.rpc(p,'COMBAT_COMMAND','',{changes:[{enemyId:en.roomEnemyId3301,hpDelta:-1,remove:true}],weaponAttack33621:{enemyId:en.roomEnemyId3301}});expect(hit.type).toBe('COMBAT_COMMAND_ACK');let g=await r.game();expect(g.actions).toBe(3);expect(g.heroHand.length).toBe(before.heroHand.length+2);await r.send(p,'COMBAT_COMMAND',{id:hit.data.id,hero:'Aldric',round:1,changes:[{enemyId:en.roomEnemyId3301,hpDelta:-1,remove:true}],weaponAttack33621:{enemyId:en.roomEnemyId3301}});g=await r.game();expect(g.heroHand.length).toBe(before.heroHand.length+2)}finally{await r.close()}
});
test('EQ103 room authority: offer and keep real server rolls, no fixed/off-turn/repeated rerolls',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);g.equipped.Aldric.Accessory=['EQ103'];g.encDeck=[{id:'EN-AUDIT',name:'Audit',a:'A',b:'B',c:'C',d:'D'}];return {game:g}});
 try{const [p,q]=r.pages;const draw=await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0},worldModifier:1});expect(draw.type).toBe('EXPLORATION_COMMAND_ACK');expect((await r.rpc(q,'EXPLORATION_COMMAND','ENCOUNTER_REROLL')).type).toBe('EXPLORATION_COMMAND_REJECTED');const roll=await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_REROLL');expect(roll.type).toBe('EXPLORATION_COMMAND_ACK');const offer=roll.data.result.pending.truePaths33621;expect(offer.reroll).toBeGreaterThanOrEqual(1);expect(offer.reroll).toBeLessThanOrEqual(6);expect((await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_RESOLVE')).type).toBe('EXPLORATION_COMMAND_REJECTED');const keep=await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_KEEP',{keep:'reroll'});expect(keep.data.result.pending.baseRoll).toBe(offer.reroll);expect(keep.data.result.pending.severity).toBe(offer.reroll+1);expect((await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_REROLL')).type).toBe('EXPLORATION_COMMAND_REJECTED');await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_RESOLVE');await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0},fixedSeverity:3});expect((await r.rpc(p,'EXPLORATION_COMMAND','ENCOUNTER_REROLL')).type).toBe('EXPLORATION_COMMAND_REJECTED')}finally{await r.close()}
});
test('LT026 room authority: failed Search preserves item; successful Search unlocks without Actions',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);const t=g.tiles['0,0'];t.enemies=[];t.locked=true;t.searchLimit=1;t.searchCount=0;g.searchDeck=[{id:'SC-AUDIT',name:'Audit',elig:['Any'],text:'Gain 1 Gold.'}];addInventoryItem('Aldric','LT026','loot',1);return {game:g}});
 try{
  const p=r.pages[0],before=await r.game();
  expect((await r.rpc(p,'MECHANICS_COMMAND','LOCKPICK',{eligibleCardIds:[]})).type).toBe('MECHANICS_COMMAND_REJECTED');
  let g=await r.game();expect(g.tiles['0,0'].locked).toBe(true);expect(g.inventory.Aldric.some(x=>x.id==='LT026')).toBe(true);
  expect(g.lootDiscard).toEqual(before.lootDiscard);
  const used=await r.rpc(p,'MECHANICS_COMMAND','LOCKPICK',{eligibleCardIds:['SC-AUDIT']});
  expect(used.type).toBe('MECHANICS_COMMAND_ACK');expect(used.data.result.pending.card.id).toBe('SC-AUDIT');
  g=await r.game();expect(g.actions).toBe(3);expect(g.tiles['0,0'].locked).toBe(false);expect(g.inventory.Aldric.some(x=>x.id==='LT026')).toBe(false);
  expect(g.lootDiscard).toEqual([...before.lootDiscard,'LT026']);
 }finally{await r.close()}
});
test('EQ068 room authority: cooldown synchronization owns only the actor; Gift refreshes once',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);g.equipped.Aldric.Weapon='EQ068';g.heroAbilityRuntime3362.round={'Lyra::Existing':1};g.heroAbilityRuntime3362.quest={'Aldric::Signature':true};return {game:g}});
 try{const p=r.pages[0];await r.send(p,'REQUEST_RESOURCE_STATE',{});await p.waitForFunction(()=>roomMessages.some(m=>m.type==='RESOURCE_STATE'));const packet=await p.evaluate(()=>roomMessages.filter(m=>m.type==='RESOURCE_STATE').at(-1).data);packet.resources.abilityCooldowns33621={round:{'Aldric::First':1,'Aldric::Second':1,'Lyra::Forged':1},levelRound:{}};const sync=await r.rpc(p,'RESOURCE_COMMAND','',{baseSeq:packet.seq,resources:packet.resources});expect(sync.type).toBe('RESOURCE_COMMAND_ACK');const used=await r.rpc(p,'MECHANICS_COMMAND','REFRESH',{kind:'round',key:'Aldric::First'});expect(used.type).toBe('MECHANICS_COMMAND_ACK');expect((await r.rpc(p,'MECHANICS_COMMAND','REFRESH',{kind:'round',key:'Aldric::Second'})).type).toBe('MECHANICS_COMMAND_REJECTED');const g=await r.game();expect(g.heroAbilityRuntime3362.round['Aldric::First']).toBeUndefined();expect(g.heroAbilityRuntime3362.round['Aldric::Second']).toBe(1);expect(g.heroAbilityRuntime3362.round['Lyra::Existing']).toBe(1);expect(g.heroAbilityRuntime3362.round['Lyra::Forged']).toBeUndefined();expect(g.heroAbilityRuntime3362.quest['Aldric::Signature']).toBe(true)}finally{await r.close()}
});
test('EQ055 room authority: last Action keeps the turn until Rapid Fire finishes, then releases it',async({browser})=>{
 const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);g.equipped.Aldric.Weapon='EQ055';return {game:g}});
 try{const [p,q]=r.pages;await r.rpc(p,'TURN_COMMAND','ADJUST_ACTIONS',{delta:-2});const volley=await r.rpc(p,'MECHANICS_COMMAND','RAPID_FIRE');expect(volley.type).toBe('MECHANICS_COMMAND_ACK');let g=await r.game();expect(g.actions).toBe(0);expect(g.roomAuthority3300.turnHero).toBe('Aldric');expect((await r.rpc(q,'TURN_COMMAND','CLAIM_TURN')).type).toBe('TURN_COMMAND_REJECTED');expect((await r.rpc(p,'MECHANICS_COMMAND','FINISH_RAPID')).type).toBe('MECHANICS_COMMAND_ACK');g=await r.game();expect(g.roomAuthority3300.turnHero).toBeNull();expect(g.passedHeroes32521.Aldric).toBe(true);expect((await r.rpc(q,'TURN_COMMAND','CLAIM_TURN')).type).toBe('TURN_COMMAND_ACK')}finally{await r.close()}
});

test('EQ044 room authority: a nonlethal last-Action Attack releases the turn after combat settles',async({browser})=>{const r=await room(browser,()=>{init('Q003',['Aldric','Lyra']);g.equipped.Aldric.Weapon='EQ044';const en=encounterEnemy320('E001');en.hp=100;en.max=100;g.tiles['0,0'].enemies=[en];return {game:g}});try{const [p,q]=r.pages,before=await r.game(),en=before.tiles['0,0'].enemies[0];await r.rpc(p,'TURN_COMMAND','ADJUST_ACTIONS',{delta:-3});const hit=await r.rpc(p,'COMBAT_COMMAND','',{changes:[{enemyId:en.roomEnemyId3301,hpDelta:-1}],weaponAttack33621:{enemyId:en.roomEnemyId3301}});expect(hit.type).toBe('COMBAT_COMMAND_ACK');const g=await r.game();expect(g.actions).toBe(0);expect(g.tiles['0,0'].enemies[0].hp).toBe(99);expect(g.roomAuthority3300.turnHero).toBeNull();expect((await r.rpc(q,'TURN_COMMAND','CLAIM_TURN')).type).toBe('TURN_COMMAND_ACK')}finally{await r.close()}});
