'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../public/encounter-effects-v1070.js'),D=require('../public/encounter-deck-rules-33624.js'),S=require('../public/status-rules-33627.js'),R=require('../public/party-resources-v1058.js');
const catalog=[...new Map(D.catalog({}).map(c=>[c.id,c])).values()];
function fixture(card){const n=D.cardCampaign(card),quest='Q'+String(12*(n-1)+1).padStart(3,'0');const zones={hand:[{id:'H005-001',uid:'r1'},{id:'H005-002',uid:'r2'}],deck:[{id:'H005-003',uid:'r3'},{id:'H005-004',uid:'r4'}],discard:[]};return {phase:'Hero Phase',round:1,activeHero:'Aldric',partyHeroes:['Aldric','Rowan'],hero:{x:0,y:0},hp:8,maxHp:12,actions:3,conditions:['Weakened'],heroHand:[{id:'H001-001',uid:'a1'},{id:'H001-002',uid:'a2'}],heroDeck:[{id:'H001-003',uid:'a3'},{id:'H001-004',uid:'a4'}],heroDiscard:[],heroRuntimeStates:{Rowan:{x:0,y:0,hp:5,maxHp:10,actions:3,conditions:['Poisoned'],...zones}},gold:100,inventory:{Aldric:[{key:'loot:LT001',kind:'loot',id:'LT001',qty:2}],Rowan:[]},equipped:{},lootDeck:['LT001','LT003','LT031','LT035','LT055','LT058','LT067','LT034','LT062'],equipmentDecks:{Common:['EQ001'],Rare:['EQ005']},campaign:{instanceId32537:'fixture',currentQuest:quest,day:1,questStatus:{},c3Instability:2,c4Blight:2,c5Doomtide:2,c6Sunfall:2},tiles:card.id==='EN052'?causewayTiles():{'0,0':{name:'Origin',terrain:card.id==='EN056'?'Forge':card.id==='EN074'?'Spirit':card.id==='EN079'?'Dock':card.id==='EN096'?'Oasis':'Forest',traits:[],enemies:[],edges:{E:1}},'1,0':{name:'Forge',terrain:'Forge',enemies:[],edges:{W:1}}},pool:[{id:'L001',name:'First'},{id:'L002',name:'Second'}],encDeck:[{id:'EN001',name:'Other'}],encDiscard:[],mechanics33621:{heroes:{},encounterSerial:1}}}
function causewayTiles(){return {
 '0,0':{id:'L103',name:'Echoing Causeway',terrain:'Ancient',type:'Deep Road',traits:['Ironspine','Deep Road','Bridge'],revealed:true,visited:true,enemies:[],edges:{N:1,S:1,W:1}},
 '0,-1':{id:'L104',name:'Abandoned Clan Hall',terrain:'Ancient',type:'Clan Hall',traits:['Ironspine','Clan','Deep Road'],revealed:true,visited:true,enemies:[],edges:{S:1}},
 '0,1':{id:'L105',name:'Chasm Bridge',terrain:'Ancient',type:'Bridge',traits:['Ironspine','Bridge','Deep Road'],revealed:true,visited:true,enemies:[],edges:{N:1}},
 '-1,0':{id:'L106',name:'Crystal Fault',terrain:'Cavern',type:'Crystal Cavern',traits:['Ironspine','Crystal','Fault'],revealed:true,visited:true,enemies:[],edges:{E:1}},
}}
const pending=(card,severity)=>({card,hero:'Aldric',origin:{x:0,y:0},severity,encounterSerial33621:1});
const canonicalEnemies=require('../server/encounter-core-enemies-v1070.js'),resourceEnemies=require('../server/party-resource-enemies-v1058.js');
const env={makeEnemy:id=>resourceEnemies[id]||canonicalEnemies[id]?structuredClone(resourceEnemies[id]||canonicalEnemies[id]):null,random:()=>0.5};
test('Every enemy ID E001–E125 has a canonical server definition',()=>{for(let i=1;i<=125;i++){const id='E'+String(i).padStart(3,'0'),e=env.makeEnemy(id);assert.ok(e,id);assert.equal(e.workbookId,id);for(const k of ['hp','max','attack','armor','move','range'])assert.ok(Number.isFinite(e[k]),id+' '+k);assert.notEqual(e,env.makeEnemy(id));}assert.equal(env.makeEnemy('E126'),null);});
function play(g,p,preferences={}){const choices={...preferences};for(let i=0;i<80;i++){const r=E.resolve(g,p,choices,env);if(!r.choice)return r;choices[r.choice.key]=r.choice.options[0].value}throw Error('too many choices')}
for(const card of catalog)for(const severity of [1,3,5,7]){const p=pending(card,severity);if(!E.supports(p))continue;test(card.id+' S'+severity+': shared resolver conserves pending draw and rejects duplicate serial',()=>{const g=fixture(card);if(['EN032','EN035'].includes(card.id))g.tiles['0,0'].terrain='Urban';if(card.id==='EN016')g.tiles['0,0'].traits=['Outdoor'];if(card.id==='EN017')g.tiles['0,0'].terrain='Forest';if(card.id==='EN051')g.tiles['0,0'].terrain='Ancient';if(['EN062','EN066'].includes(card.id))g.tiles['0,0'].terrain='Forest';if(['EN047','EN054'].includes(card.id))Object.assign(g.tiles['0,0'],{id:'L095',name:'Outer Mine',terrain:'Mine',revealed:true});if(card.id==='EN055')Object.assign(g.tiles['0,0'],{id:'L098',name:'Survey Chamber',terrain:'Mine',traits:['Ancient'],revealed:true});if(card.id==='EN057')g.tiles['0,0'].terrain='Forge';if(card.id==='EN065')Object.assign(g.tiles['0,0'],{id:'L147',name:'Hollow Grove Edge',terrain:'Ancient Forest',revealed:true});if(card.id==='EN085')g.tiles['0,0'].terrain='Coast';if(card.id==='EN089')g.tiles['0,0'].terrain='Sea';if(card.id==='EN084')g.tiles['0,0'].visited=g.tiles['1,0'].visited=true;const old=JSON.stringify(g),out=play(g,p);assert.ok(!out.error,out.error);assert.ok(out.game);assert.equal(JSON.stringify(g),old,'planning must not mutate current game');const heldByScoutPatrol=['EN003','EN019','EN022','EN026'].includes(card.id)||['EN015','EN016'].includes(card.id)&&severity===7;
 const heldByGuardedMerchant=card.id==='EN011'&&severity>=3;
 const heldWarDrums=card.id==='EN016'&&[3,5].includes(severity);
 const held=heldByScoutPatrol||heldWarDrums||heldByGuardedMerchant||card.id==='EN032'||card.id==='EN035'||card.id==='EN036'||['EN047','EN051','EN054','EN057','EN062','EN066'].includes(card.id)||card.id==='EN055'&&severity>=3||card.id==='EN085'||card.id==='EN013'||['EN090','EN101'].includes(card.id)&&severity===7||card.id==='EN017'&&severity>=5||card.id==='EN021'&&severity===7||card.id==='EN018'&&severity>=3||card.id==='EN023';
 assert.equal(out.game.encDiscard.filter(c=>c.id===card.id).length,held?0:1);
 if(heldByGuardedMerchant)assert.equal(out.game.pendingMerchant320.card.id,card.id);
 if(card.id==='EN013')assert.equal(Object.values(out.game[E.beastRewardKey])[0].card.id,card.id);
 if(heldByScoutPatrol)assert.equal(out.game.scoutPatrol1061.entries[1].card.id,card.id);assert.equal(new Set(out.result.spawned.map(e=>e.roomEnemyId)).size,out.result.spawned.length);assert.ok(E.resolve(out.game,p,{},env).error,'duplicate serial rejected');})}
const card=id=>catalog.find(c=>c.id===id);
for(const id of ['EN060','EN075'])for(const severity of [3,5])test(`${id} severity ${severity} lets each hosted Hero choose only their own Omen discard`,()=>{
 const encounter=card(id),g=fixture(encounter),p=pending(encounter,severity);
 if(id==='EN075')g.heroRuntimeStates.Rowan.conditions.push('Inspired');
 const original=structuredClone(g),room={...env,room:true,authoritativeCrownWhispers:true};
 const resolve=(choices,reply)=>E.resolve(g,p,choices,{...room,crownWhispersReplies:reply});
 const actor={'omen-Aldric':'0:a1'};
 const label=severity===3?'No effect':id==='EN060'?'Suffer 1 damage':'Lose Inspired';
 const open=resolve(actor);
 assert.equal(open.choice,undefined);
 assert.deepEqual(open.crownWhispers?.recipients?.map(({hero,options})=>[hero,options.at(-1)]),[
  ['Rowan',{value:'alternative',label}],
 ]);
 assert.deepEqual(g,original);
 const declined=resolve(actor,{Rowan:'alternative'});
 assert.ok(declined.game,declined.error);
 assert.deepEqual(declined.game.heroHand.map(card=>card.uid),['a2']);
 assert.deepEqual(declined.game.heroRuntimeStates.Rowan.hand.map(card=>card.uid),['r1','r2']);
 assert.equal(declined.game.heroRuntimeStates.Rowan.hp,id==='EN060'&&severity===5?4:5);
 if(id==='EN075')assert.equal(S.has(declined.game.heroRuntimeStates.Rowan,'Inspired'),severity===3);
 const accepted=resolve({...actor,'omen-Rowan':'1:r2'},{Rowan:'1:r2'});
 assert.ok(accepted.game,accepted.error);
 assert.deepEqual(accepted.game.heroRuntimeStates.Rowan.discard.map(card=>card.uid),['r2']);
 assert.equal(accepted.game.heroRuntimeStates.Rowan.hp,5);
 if(id==='EN075')assert.equal(S.has(accepted.game.heroRuntimeStates.Rowan,'Inspired'),true);
 assert.match(resolve(actor,{Rowan:'1:foreign'}).error,/no longer in its owner/);
});
function heartbeatMineFixture(instability){
 const encounter=card('EN050'),game=fixture(encounter);
 game.campaign=Object.assign(game.campaign,{currentQuest:'Q027',activeEvent:'WE009',c3Instability:instability});
 game.tiles={
  '0,0':{id:'L095',name:'Outer Mine',terrain:'Mine',edges:{N:1,E:1},revealed:true,visited:true,enemies:[]},
  '0,-1':{id:'L098',name:'Survey Chamber',terrain:'Mine',traits:['Ancient'],edges:{S:1},revealed:false,enemies:[]},
  '1,0':{id:'L099',name:'Old Ventworks',terrain:'Cavern',edges:{W:1,S:1},revealed:true,visited:true,enemies:[]},
  '1,1':{id:'L100',name:'First Relay Vault',terrain:'Forge',traits:['Ancient'],edges:{N:1},revealed:true,visited:true,enemies:[]},
 };
 return {encounter,game};
}
test('EN050 Heartbeat draws only from Mine, Ancient or Forge terrain',()=>{
 const encounter=card('EN050'),terrain=require('../public/merchant-terrain-rules-33627.js');
 for(const location of [{terrain:'Mine'},{terrain:'Ancient'},{terrain:'Forge'},{terrain:'Urban',traits:['Forge']}])
  assert.equal(terrain.eligibleEncounterIndex([encounter],location,'Travel'),0);
 assert.equal(terrain.eligibleEncounterIndex([encounter],{terrain:'Cavern',traits:['Ventilation']},'Travel'),-1);
});
for(const [kind,pressure,severity,expected] of [
 ['skips a nearer face-down site',5,5,'1,1'],
 ['falls back when an edge is blocked',6,5,'0,0'],
 ['falls back when a revealed candidate is sealed',6,5,'0,0'],
 ['uses only its origin and clears Inspired at high Severity',8,7,'0,0'],
])test(`EN050 Heartbeat ${kind}`,()=>{
 const {encounter,game}=heartbeatMineFixture(pressure),before=structuredClone(game);
 if(kind.includes('edge'))game.tiles['1,0'].edges.S={blocked:true};
 if(kind.includes('sealed'))game.tiles['1,1'].sealed=true;
 if(severity===7){game.conditions.push('Inspired');game.heroRuntimeStates.Rowan.conditions.push('Inspired');}
 const starting=structuredClone(game),p=pending({...encounter,uid:'heartbeat-physical'},severity);
 const result=play(game,p);
 assert.ok(result.game,result.error);
 assert.deepEqual(game,starting);
 const hp=env.makeEnemy('E055').hp+Number(pressure>=6),enemy=result.game.tiles[expected].enemies[0];
 assert.deepEqual(result.result.spawned.map(row=>row.tileKey),[expected]);
 assert.deepEqual([enemy.workbookId,enemy.hp,enemy.max],['E055',hp,hp]);
 assert.equal(R.balances(result.game).lore,R.balances(before).lore);
 assert.deepEqual(result.game.encDiscard.map(card=>card.uid),['heartbeat-physical']);
 if(severity===7){
  assert.equal(S.has(result.game,'Inspired'),false);
  assert.equal(S.has(result.game.heroRuntimeStates.Rowan,'Inspired'),false);
 }
 assert.match(E.resolve(result.game,p,{},env).error,/already resolved/);
});

test('EN036 four Sewer Stalker bands bind real enemies, check only the first phase, and award one physical Loot',()=>{
 const sewer=card('EN036'),merchant=require('../public/merchant-terrain-rules-33627.js');
 assert.equal(merchant.eligibleEncounterIndex([sewer],{terrain:'Underground'}),0);
 assert.equal(merchant.eligibleEncounterIndex([sewer],{terrain:'Urban',traits:['Sewer']}),0);
 assert.equal(merchant.eligibleEncounterIndex([sewer],{terrain:'Road'}),-1);
 assert.equal(merchant.terrainTravelWorldModifier({campaign:{activeEvent:'WE007'}},{terrain:'Underground'}),1);
 assert.equal(merchant.terrainTravelWorldModifier({campaign:{activeEvent:'WE007'}},{terrain:'Urban',traits:['Sewer']}),0);
 const rows=[['E039'],['E039','E039'],['E039','E039','E035'],['E039','E039','E039','E036']];
 for(const [index,roster] of rows.entries()){
  const severity=index*2+1,base=fixture(sewer),uid='physical-sewer-stalker';
  Object.assign(base.tiles['0,0'],{id:'L076',name:'Sewer Junction',terrain:'Underground',traits:['Sewer'],revealed:true});
  Object.assign(base.heroRuntimeStates.Rowan,{x:1,conditions:[]});
  base.lootDeck=[{id:'LT001',qty:2},'LT161','LT157'];
  base.inventory.Rowan=[{kind:'loot',id:'LT001',qty:3}];
  const p=pending({...sewer,uid},severity),run=E.resolve(base,p,{},env);
  assert.ok(run.game,run.error);
  const game=run.game,row=Object.values(game.printedHazardCombat1070)[0];
  assert.deepEqual(game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),roster);
  assert.deepEqual(row.enemyIds,run.result.spawned.map(spawned=>spawned.roomEnemyId));
  assert.equal(row.card.uid,uid);assert.equal(game.encDiscard.length,0);
  const ambient=env.makeEnemy('E039');ambient.roomEnemyId3301='ambient-stalker';
  game.tiles['1,0'].enemies.push(ambient);
  if(severity===7){
   S.body(game,'Aldric').conditions.push('Poisoned');
   S.recordApplication(S.body(game,'Aldric'),'Poisoned',{round:1,source:'Filth Bite',duration:'Until the end of the next turn.'});
  }
  assert.deepEqual(E.settleHazardCombat(game),[]);
  assert.equal(row.poisonCheck,undefined);
  assert.deepEqual(E.settleHazardCombat(game,{completedRound:1}),[]);
  assert.equal(S.has(S.body(game,'Rowan'),'Poisoned'),false);
  assert.equal(S.has(S.body(game,'Aldric'),'Poisoned'),severity===7);
  if(severity===7){
   assert.deepEqual(row.poisonCheck,{round:1,poisoned:['Aldric']});
   assert.ok(S.body(game,'Aldric').statusDurations33628.Poisoned.sources.some(source=>
    source.source===row.id&&source.duration==='Until removed.'));
   S.remove(S.body(game,'Aldric'),'Poisoned');
   E.settleHazardCombat(game,{completedRound:1});
   E.settleHazardCombat(game,{completedRound:2});
   assert.equal(S.has(S.body(game,'Aldric'),'Poisoned'),false);
  }else assert.equal(row.poisonCheck,undefined);

  const departed=structuredClone(game);
  departed.tiles['0,0'].enemies=[];
  assert.equal(E.settleHazardCombat(departed)[0].itemId,undefined);
  assert.deepEqual(departed.lootDeck,base.lootDeck);
  E.recordEncounterDefeats(game,row.enemyIds.map(enemyId=>({enemyId,hpBefore:1,hpAfter:0})));
  game.tiles['0,0'].enemies=[];
  assert.deepEqual(E.settleHazardCombat(game,{random:()=>0})[0].lootIds,['LT001']);
  assert.deepEqual(game.lootDeck,[{id:'LT001',qty:1},'LT161','LT157']);
  assert.equal(game.inventory.Aldric.find(item=>item.id==='LT001').qty,3);
  assert.deepEqual(game.encDiscard.map(card=>card.uid),[uid]);
  assert.equal(game.tiles['1,0'].enemies[0].roomEnemyId3301,'ambient-stalker');
  assert.deepEqual(E.settleHazardCombat(game),[]);
 }
});

test('EN036 party scaling adjusts only the unambiguous Stalker bodies and protects the Elite Agent',()=>{
 const sewer=card('EN036'),g=fixture(sewer);
 Object.assign(g.tiles['0,0'],{id:'L076',name:'Sewer Junction',terrain:'Underground',revealed:true});
 g.lyra={hp:8,x:0,y:0,conditions:[]};
 g.heroRuntimeStates.Elara={hp:8,x:0,y:0,conditions:[]};
 const heroes=['Aldric','Rowan','Lyra','Elara'];
 for(const count of [1,2,3,4]){
  g.partyHeroes=heroes.slice(0,count);
  for(const severity of [1,3,7]){
   const p=pending(sewer,severity),out=E.resolve(g,p,{},env);
   assert.ok(out.game,out.error);
   const names=out.game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId);
   const printed=severity===1?1:severity===3?2:3;
   const expected=Math.max(1,printed+count-2);
   assert.equal(names.filter(id=>id==='E039').length,expected);
   assert.equal(names.filter(id=>id==='E036').length,Number(severity===7));
  }
  const mixed=pending(sewer,5);
  assert.equal(E.supports(mixed,g),count===2);
 }
});

for(const severity of [5,6])test(`EN037 Severity ${severity} accepts each Hero’s eligible Loot and does not resolve its use`,()=>{
 const flooded=card('EN037'),g=fixture(flooded),p=pending(flooded,severity);
 g.tiles['0,0'].terrain='Underground';
 const row=(id,qty=1,kind='loot')=>({key:kind+':'+id,kind,id,qty});
 g.inventory.Aldric=[row('LT001',2),row('LT031',2),row('LT116'),row('EQ001',1,'equipment')];
 g.inventory.Rowan=[row('LT002'),row('LT157')];
 g.lootDiscard=['LT004'];
 const before=structuredClone(g);
 const first=E.resolve(g,p,{},env);
 assert.deepEqual(first.choice,{key:'cross-Aldric',label:'Aldric: discard one eligible Loot card or suffer 1 damage',options:[
  {value:'item:LT001',label:'Discard Minor Healing Potion'},{value:'item:LT031',label:'Discard Iron Ore'},{value:'damage',label:'Suffer 1 damage'},
 ]});
 const material={'cross-Aldric':'item:LT031'};
 assert.match(E.resolve(g,p,{'cross-Aldric':'item:LT116'},env).error,/Invalid or stale choice/);
 const second=E.resolve(g,p,material,env);
 assert.deepEqual(second.choice.options,[{value:'item:LT002',label:'Discard Healing Potion'},{value:'damage',label:'Suffer 1 damage'}]);
 assert.deepEqual(g,before);
 const settled=E.resolve(g,p,{...material,'cross-Rowan':'item:LT002'},env).game;
 assert.deepEqual(settled.inventory,{Aldric:[row('LT001',2),row('LT031'),row('LT116'),row('EQ001',1,'equipment')],Rowan:[row('LT157')]});
 assert.deepEqual(settled.lootDeck,before.lootDeck);
 assert.deepEqual(settled.lootDiscard,['LT004','LT031','LT002']);
 assert.equal(settled.hp,before.hp);assert.equal(settled.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp);
 assert.deepEqual(settled.encDiscard,[flooded]);
 const damage=E.resolve(g,p,{...material,'cross-Rowan':'damage'},env).game;
 assert.equal(damage.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp-1);
 assert.deepEqual(damage.inventory.Rowan,before.inventory.Rowan);
 assert.deepEqual(damage.lootDiscard,['LT004','LT031']);
});
test('EN008 Severity 3–4 offers the donation and resolves exactly 10 Gold for 1 Reputation',()=>{
 const refugees=card('EN008');
 for(const severity of [3,4]){
  const g=fixture(refugees),p=pending(refugees,severity);
  g.gold=10;g.reputation=2;
  const before=structuredClone(g),offer=E.resolve(g,p,{},env);
  assert.deepEqual(offer.choice.options,[{value:'pay',label:'Give 10 Gold for +1 Reputation'},
   {value:'continue',label:'Continue without giving Gold'}]);
  assert.deepEqual(g,before);
  const accepted=E.resolve(g,p,{'refugee-donation':'pay'},env);
  assert.equal(accepted.game.gold,0);
  assert.equal(accepted.game.reputation,3);
  assert.deepEqual(accepted.game.encDiscard,[refugees]);
  assert.deepEqual(accepted.result.spawned,[]);
  assert.match(E.resolve(accepted.game,p,{'refugee-donation':'pay'},env).error,/already resolved/);
  const declined=E.resolve(g,p,{'refugee-donation':'continue'},env);
  assert.equal(declined.game.gold,10);
  assert.equal(declined.game.reputation,2);
  assert.deepEqual(declined.game.encDiscard,[refugees]);
 }
});
test('EN008 refuses a stale donation after the party drops below 10 Gold',()=>{
 const refugees=card('EN008'),g=fixture(refugees),p=pending(refugees,3);
 g.gold=9;
 const before=structuredClone(g);
 assert.match(E.resolve(g,p,{'refugee-donation':'pay'},env).error,/available option/);
 assert.deepEqual(g,before);
 const result=E.resolve(g,p,{},env);
 assert.equal(result.game.gold,9);
 assert.deepEqual(result.game.encDiscard,[refugees]);
 for(const severity of [5,7])assert.equal(E.supports(pending(refugees,severity)),false);
});
test('EQ142 Oasis Echo recovery does not spend the exploring Hero’s Pilgrim Symbol',()=>{
 const oasis=card('EN096'),g=fixture(oasis);
 g.equipped.Aldric={Accessory:['EQ142']};
 g.tiles['0,0'].terrain='Oasis';
 const settled=play(g,pending(oasis,1),{oasis:'Rowan'}).game;
 assert.equal(settled.heroRuntimeStates.Rowan.hp,7);
 assert.equal(settled.heroRuntimeStates.Rowan.equipmentLoot33612?.steadfastPrayerRound,undefined);
 assert.equal(settled.equipmentLoot33612?.['eq142:round'],undefined);
});
test('EN096 distinguishes local cleansing from party-wide recovery and settles an older held card',()=>{
 const oasis=card('EN096'),g=fixture(oasis),local=g.tiles['0,0'];
 Object.assign(local,{id:'L218',name:'Moonwell Ruins',terrain:'Ruins',type:'Spirit Ruin',traits:['Spirit']});
 g.heroRuntimeStates.Rowan.x=1;g.conditions=['Bleeding','Guarded'];g.campaign.c6Sunfall=6;
 const high=play(g,pending(oasis,7),{'oasis-cleanse-Aldric':'Bleeding','oasis-cleanse-Rowan':'Poisoned'}).game;
 assert.equal(high.hp,9);assert.equal(high.heroRuntimeStates.Rowan.hp,6);
 assert.deepEqual(high.conditions,['Guarded']);assert.deepEqual(high.heroRuntimeStates.Rowan.conditions,[]);
 const localOnly=play(g,pending(oasis,5),{'oasis-cleanse-Aldric':'Bleeding'}).game;
 assert.equal(localOnly.hp,8);assert.equal(localOnly.heroRuntimeStates.Rowan.hp,5);
 assert.deepEqual(localOnly.conditions,['Guarded']);assert.deepEqual(localOnly.heroRuntimeStates.Rowan.conditions,['Poisoned']);
 Object.assign(local,{id:'L208',name:'Scorched Road',terrain:'Desert',type:'Road',traits:['Desert','Road']});
 const heldBeforeTerrainRule=play(g,pending(oasis,1),{oasis:'Aldric'}).game;
 assert.deepEqual(heldBeforeTerrainRule.encDiscard,[oasis]);
 assert.equal(heldBeforeTerrainRule.hp,9);
 assert.match(E.resolve(g,{...pending(oasis,1),origin:{x:1,y:0}},{oasis:'Aldric'},env).error,/revealed Encounter Location/);
});
test('EN096 earned Oasis Covenant restores full recovery at Critical Sunfall',()=>{
 const oasis=card('EN096'),g=fixture(oasis);
 Object.assign(g.tiles['0,0'],{id:'L220',name:'Ashen Oasis',terrain:'Grove',type:'Oasis',traits:['Spirit']});
 g.campaign.c6Sunfall=6;g.campaign.c6OasisCovenant=true;
 assert.equal(play(g,pending(oasis,1),{oasis:'Rowan'}).game.heroRuntimeStates.Rowan.hp,7);
 delete g.campaign.c6OasisCovenant;g.campaign.questStatus.Q065='Completed';
 assert.equal(play(g,pending(oasis,1),{oasis:'Rowan'}).game.heroRuntimeStates.Rowan.hp,7);
 delete g.campaign.questStatus.Q065;
 assert.equal(play(g,pending(oasis,1),{oasis:'Rowan'}).game.heroRuntimeStates.Rowan.hp,6);
});
test('LT157 saves the Hero from lethal Magma Vent once without removing Conditions or the held card',()=>{
 const vent=card('EN056'),g=fixture(vent),p={...pending(vent,1),kind:'encounter'};
 const heart={key:'loot:LT157',kind:'loot',id:'LT157',qty:1};
 g.hp=1;g.inventory.Rowan=[heart];
 const before=structuredClone(g);
 assert.match(E.resolve(g,p,{},env).choice.label,/Rowan may prevent Aldric’s Defeat/);
 assert.deepEqual(g,before);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Aldric'),[]);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan').map(option=>option.value),['use-phoenix-heart','decline-phoenix-heart']);
 const decline=E.resolve(g,p,{'phoenix-heart':'decline-phoenix-heart'},env).game;
 assert.equal(decline.hp,0);assert.equal(decline.campaign.heroFates.Aldric.status,'Downed');
 assert.equal(decline.campaign.phoenixHeartSpent33612,undefined);assert.deepEqual(decline.inventory.Rowan,[heart]);
 const saved=E.resolve(g,p,{'phoenix-heart':'use-phoenix-heart'},env).game;
 assert.equal(saved.hp,S.maxHp(saved,'Aldric'));
 assert.deepEqual(saved.conditions,before.conditions);assert.equal(saved.actions,before.actions);
 assert.equal(saved.campaign.heroFates?.Aldric,undefined);assert.equal(saved.campaign.phoenixHeartSpent33612,true);
 assert.deepEqual(saved.campaign.magmaVentPhoenixHeart1061,{owner:'Rowan',target:'Aldric',cardId:'LT157',encounterSerial:1,
  quest:before.campaign.currentQuest,health:S.maxHp(saved,'Aldric')});
 assert.deepEqual(saved.inventory.Rowan,[heart]);assert.deepEqual(saved.lootDiscard,before.lootDiscard);
 assert.match(E.resolve(saved,p,{},env).error,/already resolved/);
 const reloaded=JSON.parse(JSON.stringify(saved));
 reloaded.hp=1;reloaded.campaign.currentQuest='Q029';reloaded.campaign.day++;
 const again=E.resolve(reloaded,{...p,encounterSerial33621:2},{},env);
 assert.equal(again.choice,undefined);assert.equal(again.game.hp,0);
 const stale=structuredClone(before);E.preservePhoenixHeart(saved,stale);
 assert.equal(stale.campaign.phoenixHeartSpent33612,true);
 assert.deepEqual(stale.campaign.magmaVentPhoenixHeart1061,saved.campaign.magmaVentPhoenixHeart1061);
});

test('LT157 Magma Vent waits for the held card after ordinary prevention and leaves other severity bands unchanged',()=>{
 const vent=card('EN056'),g=fixture(vent),p={...pending(vent,2),kind:'encounter'},room={...env,room:true};
 g.hp=1;g.inventory.Aldric.push({key:'loot:LT157',kind:'loot',id:'LT157',qty:1});
 assert.equal(E.hazardOwnerOptions(g,p,'Aldric').length,2);
 assert.match(E.resolve(g,p,{'phoenix-heart':'use-phoenix-heart'},room).error,/Wait for Aldric’s Phoenix Heart choice/);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart'),false);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','use-phoenix-heart'),true);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','decline-phoenix-heart'),false);
 assert.equal(E.resolve(g,p,{},room).game.campaign.phoenixHeartSpent33612,true);
 for(const status of ['Protected','Resolute']){
  const defended=structuredClone(g);defended.conditions.push(status);
  assert.deepEqual(E.hazardOwnerOptions(defended,p,'Aldric'),[]);
  const out=E.resolve(defended,p,{},room).game;
  assert.equal(out.hp,1);assert.equal(out.campaign.phoenixHeartSpent33612,undefined);
  assert.ok(!S.has(out,status));
 }
 const unpreventable=E.resolve(g,{...p,severity:5},{},room).game;
 assert.equal(unpreventable.hp,0);assert.equal(unpreventable.campaign.phoenixHeartSpent33612,undefined);
 const absent=structuredClone(g);absent.inventory.Aldric.pop();absent.lootDeck.push('LT157');
 assert.deepEqual(E.hazardOwnerOptions(absent,p,'Aldric'),[]);
 const legacy=structuredClone(g);legacy.campaign.phoenixHeartSpent33612=true;
 assert.equal(E.resolve(legacy,p,{},room).game.hp,0);
});

for(const [severity,amount] of [[3,1],[7,2]])test(`LT157 Magma Vent severity ${severity} offers only lethal targets to the holder`,()=>{
 const vent=card('EN056'),g=fixture(vent),p={...pending(vent,severity),kind:'encounter'};
 const room={...env,room:true},heart={key:'loot:LT157',kind:'loot',id:'LT157',qty:1};
 g.hp=amount;g.heroRuntimeStates.Rowan.hp=amount;g.inventory.Rowan=[heart];g.lootDeck=['LT034'];
 const before=structuredClone(g);
 const options=['use-phoenix-heart:Aldric','use-phoenix-heart:Rowan','decline-phoenix-heart'];
 assert.deepEqual(E.resolve(g,p,{},env).choice.options.map(option=>option.value),options);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan').map(option=>option.value),options);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Aldric'),[]);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','use-phoenix-heart:Aldric'),false);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart:Elara'),false);
 assert.match(E.resolve(g,p,{'phoenix-heart':'use-phoenix-heart:Rowan'},room).error,/Wait for Rowan’s Phoenix Heart choice/);
 assert.deepEqual(g,before);
 const warded=structuredClone(g);warded.conditions.push('Protected');
 assert.deepEqual(E.hazardOwnerOptions(warded,p,'Rowan').map(option=>option.value),options.slice(1));
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart:Rowan'),true);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart:Aldric'),false);
 const saved=E.resolve(g,p,{},room).game;
 assert.equal(saved.hp,0);assert.equal(saved.campaign.heroFates.Aldric.status,'Downed');
 assert.equal(saved.heroRuntimeStates.Rowan.hp,S.maxHp(g,'Rowan'));
 assert.deepEqual(saved.heroRuntimeStates.Rowan.conditions,before.heroRuntimeStates.Rowan.conditions);
 assert.equal(saved.campaign.phoenixHeartSpent33612,true);
 assert.deepEqual(saved.campaign.magmaVentPhoenixHeart1061,{owner:'Rowan',target:'Rowan',cardId:'LT157',encounterSerial:1,
  quest:g.campaign.currentQuest,health:S.maxHp(g,'Rowan')});
 assert.deepEqual(saved.inventory.Rowan,[heart]);assert.equal(saved.lootDeck.length,0);
 assert.equal(saved.inventory.Aldric.find(item=>item.id==='LT034').qty,1);
 assert.equal(saved.tiles['0,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,Number(severity===7));
 assert.equal(saved.encDiscard.filter(card=>card.id==='EN056').length,1);
 const replay=structuredClone(saved);
 replay.hp=amount;
 assert.match(E.resolve(replay,p,{},room).error,/already resolved/);
});

test('LT157 Black Squall offers its holder the exact otherwise lethal Severity 4 hit',()=>{
 const squall=card('EN076'),g=fixture(squall),room={...env,room:true};
 const p={...pending(squall,4),kind:'encounter'},heart={key:'loot:LT157',kind:'loot',id:'LT157',qty:1};
 g.campaign.currentQuest='Q050';g.tiles['0,0'].id='L173';g.tiles['0,0'].terrain='Coast';
 g.hp=1;g.inventory.Rowan=[heart];
 const before=structuredClone(g);
 assert.match(E.resolve(g,p,{},env).choice.label,/Rowan may prevent Aldric’s Defeat/);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan').map(option=>option.value),['use-phoenix-heart','decline-phoenix-heart']);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Aldric'),[]);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','use-phoenix-heart'),false);
 assert.match(E.resolve(g,p,{'phoenix-heart':'use-phoenix-heart'},room).error,/Wait for Rowan’s Phoenix Heart choice/);
 assert.deepEqual(g,before);
 const blocked=structuredClone(g);blocked.conditions.push('Protected');
 assert.deepEqual(E.hazardOwnerOptions(blocked,p,'Rowan'),[]);
 const unharmed=E.resolve(blocked,p,{},room).game;
 assert.equal(unharmed.hp,1);assert.ok(!S.has(unharmed,'Protected'));
 assert.equal(unharmed.campaign.phoenixHeartSpent33612,undefined);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart'),true);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','decline-phoenix-heart'),false);
 const saved=E.resolve(g,p,{},room).game;
 assert.equal(saved.hp,S.maxHp(g,'Aldric'));assert.equal(saved.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp);
 assert.deepEqual(saved.conditions,before.conditions);assert.equal(saved.actions,before.actions);
 assert.deepEqual(saved.inventory.Rowan,[heart]);assert.equal(saved.campaign.phoenixHeartSpent33612,true);
 assert.deepEqual(saved.campaign.blackSquallPhoenixHeart1061,{owner:'Rowan',target:'Aldric',cardId:'LT157',encounterSerial:1,
  quest:'Q050',health:S.maxHp(g,'Aldric')});
 assert.equal(saved.campaign.magmaVentPhoenixHeart1061,undefined);
 assert.equal(saved.tiles['0,0'].c56Gale,undefined);
 assert.deepEqual(saved.encDiscard.map(card=>card.id),['EN076']);
 const canonical=structuredClone(g);E.preservePhoenixHeart(saved,canonical);
 assert.deepEqual(canonical.campaign.blackSquallPhoenixHeart1061,saved.campaign.blackSquallPhoenixHeart1061);
 const vent=card('EN056'),later={...pending(vent,1),kind:'encounter',encounterSerial33621:2};
 canonical.campaign.currentQuest='Q029';
 Object.assign(canonical.tiles['0,0'],{id:'L106',terrain:'Cavern'});
 assert.deepEqual(E.hazardOwnerOptions(canonical,later,'Rowan'),[]);
 assert.equal(E.resolve(canonical,later,{},room).game.hp,0);
});

test('LT157 Black Squall keeps higher bands outside the Severity 3–4 offer',()=>{
 const squall=card('EN076'),g=fixture(squall),heart={key:'loot:LT157',kind:'loot',id:'LT157',qty:1};
 g.campaign.currentQuest='Q050';g.tiles['0,0'].id='L173';g.tiles['0,0'].terrain='Coast';
 g.hp=1;g.heroRuntimeStates.Rowan.hp=1;g.inventory.Rowan=[heart];g.conditions.push('Protected');
 const group={...pending(squall,6),kind:'encounter'};
 assert.deepEqual(E.hazardOwnerOptions(g,group,'Rowan'),[]);
 const protectedResult=E.resolve(g,group,{},env).game;
 assert.equal(protectedResult.hp,1);assert.equal(protectedResult.heroRuntimeStates.Rowan.hp,0);
 assert.ok(!S.has(protectedResult,'Protected'));assert.equal(protectedResult.tiles['0,0'].c56Gale,true);
 assert.equal(protectedResult.campaign.phoenixHeartSpent33612,undefined);
 const high={...pending(squall,7),kind:'encounter'};
 assert.deepEqual(E.hazardOwnerOptions(g,high,'Rowan'),[]);
 const settled=E.resolve(g,high,{},env).game;
 assert.equal(settled.hp,0);assert.equal(settled.heroRuntimeStates.Rowan.hp,0);
 assert.ok(S.has(settled,'Protected'));assert.equal(settled.tiles['0,0'].c56Gale,true);
 assert.deepEqual(settled.inventory.Rowan,[heart]);
 assert.equal(settled.campaign.phoenixHeartSpent33612,undefined);
 assert.equal(settled.campaign.blackSquallPhoenixHeart1061,undefined);
});

test('LT157 Falling Starfire offers only its lethal Severity 1 active-Hero hit to the holder',()=>{
 const starfire=card('EN104'),g=fixture(starfire),room={...env,room:true};
 const p={...pending(starfire,1),kind:'encounter'},heart={key:'loot:LT157',kind:'loot',id:'LT157',qty:1};
 g.campaign.currentQuest='Q062';g.tiles['0,0'].id='L208';g.tiles['0,0'].terrain='Desert';
 g.hp=1;g.heroRuntimeStates.Rowan.x=1;g.inventory.Rowan=[heart];
 const before=structuredClone(g);
 assert.match(E.resolve(g,p,{},env).choice.label,/Rowan may prevent Aldric’s Defeat/);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan').map(option=>option.value),['use-phoenix-heart','decline-phoenix-heart']);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Aldric'),[]);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','use-phoenix-heart'),false);
 assert.match(E.resolve(g,p,{'phoenix-heart':'use-phoenix-heart'},room).error,/Wait for Rowan’s Phoenix Heart choice/);
 assert.deepEqual(g,before);
 const protectedGame=structuredClone(g);protectedGame.conditions.push('Protected');
 assert.deepEqual(E.hazardOwnerOptions(protectedGame,p,'Rowan'),[]);
 const protectedResult=E.resolve(protectedGame,p,{},room).game;
 assert.equal(protectedResult.hp,1);assert.ok(!S.has(protectedResult,'Protected'));
 assert.equal(protectedResult.campaign.phoenixHeartSpent33612,undefined);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart'),true);
 const restored=E.resolve(g,p,{},room).game;
 const receipt={owner:'Rowan',target:'Aldric',cardId:'LT157',encounterSerial:1,quest:'Q062',health:S.maxHp(g,'Aldric')};
 assert.equal(restored.hp,receipt.health);assert.equal(restored.actions,before.actions);
 assert.equal(restored.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp);
 assert.deepEqual(restored.conditions,before.conditions);assert.deepEqual(restored.inventory.Rowan,[heart]);
 assert.equal(restored.campaign.phoenixHeartSpent33612,true);assert.deepEqual(restored.campaign.fallingStarfirePhoenixHeart1061,receipt);
 assert.equal(restored.tiles['0,0'].c56Heat,undefined);assert.deepEqual(restored.encDiscard.map(card=>card.id),['EN104']);
 const replayed=structuredClone(g);E.preservePhoenixHeart(restored,replayed);
 assert.deepEqual(replayed.campaign.fallingStarfirePhoenixHeart1061,receipt);
 const next={...pending(card('EN076'),4),kind:'encounter',encounterSerial33621:2};
 replayed.campaign.currentQuest='Q050';
 assert.deepEqual(E.hazardOwnerOptions(replayed,next,'Rowan'),[]);
 assert.equal(E.resolve(replayed,next,{},room).game.hp,0);
});

test('LT157 Falling Starfire keeps its higher group damage outside the Severity 1–2 offer',()=>{
 const starfire=card('EN104'),g=fixture(starfire),heart={key:'loot:LT157',kind:'loot',id:'LT157',qty:1};
 g.campaign.currentQuest='Q062';g.tiles['0,0'].id='L208';g.tiles['0,0'].terrain='Desert';g.hp=1;g.inventory.Rowan=[heart];
 for(const severity of [4,6,7]){
  const p={...pending(starfire,severity),kind:'encounter'};
  assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan'),[]);
  const settled=E.resolve(g,p,{},env).game;
  assert.equal(settled.hp,0);assert.equal(settled.heroRuntimeStates.Rowan.hp,4);
  assert.equal(!!settled.tiles['0,0'].c56Heat,severity===7);
  assert.equal(settled.campaign.phoenixHeartSpent33612,undefined);assert.deepEqual(settled.inventory.Rowan,[heart]);
 }
});

test('Runic Ink matches the authored Scholar’s Row alongside the existing Merchant and Ruins sources',()=>{
 const ink=E.LOOT.LT069;
 const scholarsRow={id:'L068',name:"Scholar's Row",terrain:'Urban',type:'District',traits:['Urban','Academic','Arcane']};
 assert.equal(E.locationLootFilter(scholarsRow)(ink,'LT069'),true);
 assert.equal(E.locationLootFilter({...scholarsRow,id:'L085'})(ink,'LT069'),false);
 assert.equal(E.locationLootFilter({id:'L047',terrain:'Road',type:'Caravan'})(ink,'LT069'),true);
 assert.equal(E.locationLootFilter({id:'L005',terrain:'Ruins'})(ink,'LT069'),true);
});

test('LT100 source-matched Loot keeps the printed Rare Mines and Ancient Forge distinct from other Locations',()=>{
 const {LT100:bar,LT035:silverOre}=E.LOOT;
 const matches=tile=>E.locationLootFilter(tile)(bar,'LT100');
 assert.equal(matches({id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine']}),true);
 assert.equal(matches({id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine']}),true);
 assert.equal(matches({id:'L098',name:'Survey Chamber',terrain:'Mine',type:'Survey Station',traits:['Ironspine','Survey','Ancient']}),true);
 assert.equal(matches({id:'L035',name:'Forgotten Forge',terrain:'Forge',traits:['Underground','Ancient Forge']}),true);
 assert.equal(matches({id:'L095',name:'Outer Mine',terrain:'Mine',traits:['Ironspine','Mine','Industrial']}),false);
 assert.equal(matches({id:'L096',name:'Split Shaft',terrain:'Mine',traits:['Ironspine','Mine','Shaft']}),false);
 assert.equal(matches({id:'L097',name:'Broken Gallery',terrain:'Mine',traits:['Ironspine','Mine','Collapse']}),false);
 assert.equal(matches({id:'OTHER',name:'Goblin Mines',terrain:'Mine',type:'Goblin Mine'}),false);
 assert.equal(matches({id:'L031',name:'Goblin Mines',terrain:'Cave'}),false);
 assert.equal(E.locationLootFilter({id:'L095',terrain:'Mine'})(silverOre,'LT035'),true);
});

test('LT111 source-matched Hidden Caches recognize the three printed Shrines',()=>{
 const {LT111:incense}=E.LOOT;
 for(const tile of [
  {id:'L059',name:'Roadside Shrine',traits:['Shrine']},
  {id:'L107',name:'Forge-Shrine',traits:['Ironspine','Shrine','Forge']},
  {id:'L177',name:'Drowned Shrine',traits:['Shrine']},
 ])assert.equal(E.locationLootFilter(tile)(incense,'LT111'),true,tile.name);
 for(const tile of [
  {id:'L053',name:'Waystone',traits:['Road']},
  {id:'L088',name:'Ironhaven',traits:['Settlement','Forge']},
  {id:'L047',name:'Merchant Caravan',traits:['Road']},
 ])assert.equal(E.locationLootFilter(tile)(incense,'LT111'),false,tile.name);
});

test('The printed Ash Druid Rite marks its own surviving fight after two phases and the Sample identifies the source once',()=>{
 const Blight=require('../public/blight-encounter-rules-33624.js');
 const W=require('../public/enemy-world-v1074.js');
 const rite=card('EN068'),g=fixture(rite);
 Object.assign(g.campaign,{currentQuest:'Q041',activeEvent:'WE014',c34Quest:{id:'Q041',flags:{}}});
 g.phase='Hero Phase';g.activeHero='Aldric';g.partyQuestItems=['LT174'];
 g.tiles['0,0'].blightPatches33624=1;
 const prepared=play(g,pending(rite,5)).game;
 assert.deepEqual(prepared.tiles['0,0'].enemies.map(enemy=>W.enemyId(enemy)),['E076','E075']);
 assert.deepEqual(Blight.sampleInspect(prepared,'Aldric'),{identified:false,message:'The origin of this Blight Patch is undetermined.'});
 const cleared=structuredClone(prepared);cleared.tiles['0,0'].enemies=[];
 const anchored=structuredClone(prepared);anchored.campaign.c4SpiritAnchorsRestored=true;
 for(const state of [prepared,cleared,anchored]){
  W.phaseEnd(state);
  assert.equal(state.tiles['0,0'].blightPatches33624,1);
  state.round++;
  W.phaseEnd(state);
 }
 assert.equal(cleared.tiles['0,0'].blightPatches33624,1);
 assert.equal(anchored.tiles['0,0'].blightPatches33624,1);
 assert.equal(prepared.tiles['0,0'].blightPatches33624,2);
 Blight.removePatch(prepared.tiles['0,0']);
 const saved=JSON.parse(JSON.stringify(prepared)),actions=saved.actions;
 assert.equal(Blight.sampleInspect(saved,'Aldric').origin,'thorned-circle');
 assert.equal(saved.actions,actions);
 assert.deepEqual(saved.partyQuestItems,['LT174']);
 assert.match(Blight.sampleInspect(saved,'Aldric').error,/already used/);
 assert.equal(saved.tiles['0,0'].blightPatches33624,1);
});
test('Ironspine Ore rewards draw the available Mythril card once and respect the Common restriction',()=>{
 for(const id of ['EN046','EN049']){
  const encounter=card(id),g=fixture(encounter),draw=pending(encounter,3);
  g.lootDeck=['LT001','LT037','LT031'];
  const result=play(g,draw);
  assert.equal(result.error,undefined,id);
  assert.deepEqual(result.game.lootDeck,['LT001','LT031'],id);
  assert.equal(result.game.inventory.Aldric.find(row=>row.id==='LT037')?.qty,1,id);
  assert.ok(E.resolve(result.game,draw,{},env).error,`${id} cannot award the card twice`);
 }
 const encounter=card('EN049'),g=fixture(encounter);
 g.lootDeck=['LT037','LT031'];
 const result=play(g,pending(encounter,1));
 assert.equal(result.error,undefined);
 assert.deepEqual(result.game.lootDeck,['LT037']);
 assert.equal(result.game.inventory.Aldric.find(row=>row.id==='LT031')?.qty,1);
});
test('ordinary Loot leaves the named Q012 trophies in the supply',()=>{
 const encounter=card('EN009'),g=fixture(encounter);
 g.tiles['0,0'].traits=['Q012 Goblin King Victory'];
 g.lootDeck=['LT094','LT160','LT001'];
 const result=play(g,pending(encounter,3));
 assert.equal(result.error,undefined);
 assert.deepEqual(result.game.lootDeck,['LT094','LT160']);
 assert.ok(result.game.inventory.Aldric.some(item=>item.id==='LT001'));
});
test('EN009 Severity 5–6 draws up to two physically stocked source-matched Loot cards',()=>{
 const encounter=card('EN009');
 assert.equal(encounter.c,'Draw 2 source-matched Loot cards.');
 for(const severity of [5,6]){
  for(const available of [[],['LT073'],['LT073','LT006']]){
   const game=fixture(encounter),draw=pending(encounter,severity);
   game.lootDeck=['LT017',...available];
   const result=play(game,draw);
   assert.equal(result.error,undefined);
   assert.deepEqual(result.game.lootDeck,['LT017']);
   assert.deepEqual(result.game.inventory.Aldric.slice(1).map(item=>item.id),available);
   assert.deepEqual(result.game.equipmentDecks,game.equipmentDecks);
   assert.equal(result.game.gold,game.gold);
   assert.equal(result.game.encDiscard.length,1);
  }
 }
});
test('EN009 Severity 7+ chooses a recipient for an ordinary Equipment card and opens one boosted Saboteur',()=>{
 const encounter=card('EN009'),game=fixture(encounter),draw=pending(encounter,7);
 game.lootDeck=['LT001'];
 game.equipmentDecks={Rare:['EQ005'],'Mythic Artifact':['EQ076']};
 const offered=E.resolve(game,draw,{},env);
 assert.equal(offered.choice.key,'goblin-camp-equipment:EQ005');
 assert.deepEqual(offered.choice.options.map(option=>option.value),['Aldric','Rowan']);
 const result=play(game,draw,{[offered.choice.key]:'Rowan'});
 assert.equal(result.error,undefined);
 assert.deepEqual(result.game.equipmentDecks,{Rare:[],'Mythic Artifact':['EQ076']});
 assert.deepEqual(result.game.inventory.Rowan.map(item=>item.id),['EQ005']);
 assert.equal(result.game.inventory.Aldric[0].qty,3);
 const [enemy]=result.game.tiles['0,0'].enemies;
 assert.equal(enemy.workbookId,'E011');
 assert.equal(enemy.encounterFirstAttack1070,1);
 S.end(enemy,{token:'first-saboteur-activation'});
 assert.equal(enemy.encounterFirstAttack1070,undefined);
});
test('EN009 refreshes old physical copy text without changing its stock or pending Severity',()=>{
 const encounter=card('EN009'),game=fixture(encounter),old='Draw 1 Loot and 1 Item';
 game.encDeck=[{...encounter,uid:'second-copy',c:old}];
 const roomPending={...pending({...encounter,uid:'first-copy',c:old},5),text:old};
 const local=structuredClone(roomPending);
 assert.equal(D.repair(game,{pendingByHero:{Aldric:roomPending},localPending:local}).changed,true);
 for(const pending of [roomPending,local]){
  assert.equal(pending.text,encounter.c);
  assert.equal(pending.card.uid,'first-copy');
  assert.equal(pending.severity,5);
 }
 assert.deepEqual(game.encDeck,[{...encounter,uid:'second-copy'}]);
});
test('EN033 payment or Action loss is explicit and atomic',()=>{const c=card('EN033'),g=fixture(c),p=pending(c,3);assert.equal(E.resolve(g,p,{},env).choice.key,'watch-pay');const a=play(g,p,{'watch-pay':'pay'}),b=play(g,p,{'watch-pay':'action'});assert.equal(a.game.gold,90);assert.equal(a.game.actions,3);assert.equal(b.game.gold,100);assert.equal(b.game.actions,2);assert.ok(E.resolve(g,p,{'watch-pay':'fabricated'},env).error)});
test('EN034 supply grant and next-activation cost are each applied once',()=>{const c=card('EN034'),g=fixture(c),a=play(g,pending(c,1));assert.equal(R.balances(a.game).supply,1);const b=play(g,pending(c,3),{'market-Aldric':'action','market-Rowan':'damage'});assert.equal(b.game.hp,8);assert.equal(b.game.heroRuntimeStates.Rowan.hp,4);assert.equal(S.heroStart(b.game,'Aldric',{token:'a',baseActions:3}).actions,2);assert.equal(S.heroStart(b.game,'Aldric',{token:'a',baseActions:3}).actions,2);assert.equal(S.heroStart(b.game,'Aldric',{token:'b',baseActions:3}).actions,3)});
test('EN064 shows named solo recovery and Poisoned choices and applies the printed Blight reduction',()=>{
 const spring=card('EN064'),g=fixture(spring);
 Object.assign(g.tiles['0,0'],{terrain:'Grove'});g.heroRuntimeStates.Rowan.x=1;
 g.partyHeroes.push('Lyra');g.lyra={x:0,y:0,hp:4,maxHp:8,actions:3,conditions:[]};
 const two=pending(spring,3),start=structuredClone(g);
 assert.deepEqual(E.resolve(g,two,{},env).choice.options.map(option=>option.label),['Aldric','Rowan','Lyra']);
 const selected=E.resolve(g,two,{'spring-0':'Aldric'},env);
 assert.deepEqual(selected.choice.options.map(option=>option.label),['Rowan','Lyra']);
 const a=E.resolve(g,two,{'spring-0':'Aldric','spring-1':'Rowan'},env).game;
 assert.deepEqual(g,start);assert.equal(a.hp,10);assert.equal(a.heroRuntimeStates.Rowan.hp,7);assert.equal(a.lyra.hp,4);
 g.conditions=['Poisoned','Weakened'];g.campaign.c4Blight=6;
 const high=pending(spring,7),before=structuredClone(g),offer=E.resolve(g,high,{},env);
 assert.equal(offer.choice.key,'spring-poison-Aldric');
 assert.deepEqual(offer.choice.options,[{value:'yes',label:'Remove Poisoned'},{value:'no',label:'Keep Poisoned'}]);
 assert.equal(E.resolve(g,high,{'spring-poison-Aldric':'no'},env).choice.key,'spring-poison-Rowan');
 assert.deepEqual(g,before);
 const choices={'spring-poison-Aldric':'no','spring-poison-Rowan':'yes'},b=E.resolve(g,high,choices,env).game;
 assert.equal(b.hp,10);assert.equal(b.heroRuntimeStates.Rowan.hp,7);
 assert.ok(S.has(b,'Poisoned'));assert.ok(!S.has(b.heroRuntimeStates.Rowan,'Poisoned'));
 assert.ok(S.has(b,'Weakened'));
 g.campaign.c4FirstCureDistilled=true;
 const cured=E.resolve(g,high,choices,env).game;
 assert.equal(cured.hp,11);assert.equal(cured.heroRuntimeStates.Rowan.hp,8);
 assert.deepEqual(cured.conditions,b.conditions);
});
test('EN074 both Heroes receive chosen Status without replacing unrelated Status',()=>{const c=card('EN074'),g=fixture(c),a=play(g,pending(c,7),{'boon-status-Aldric':'Inspired','boon-status-Rowan':'Guarded'});assert.ok(S.has(a.game,'Inspired'));assert.ok(S.has(a.game,'Weakened'));assert.ok(S.has(a.game.heroRuntimeStates.Rowan,'Guarded'));assert.ok(S.has(a.game.heroRuntimeStates.Rowan,'Poisoned'))});
test('EN059 high Gold choice does not also grant material',()=>{const c=card('EN059'),g=fixture(c),a=play(g,pending(c,7),{'forge-cache':'gold'});assert.equal(a.game.gold,160);assert.deepEqual(a.game.lootDeck,g.lootDeck)});
test('EN050 high resolves nearest legal Forge spawn without premature Lore',()=>{const c=card('EN050'),g=fixture(c),a=play(g,pending(c,5));assert.equal(a.game.tiles['1,0'].enemies[0].type,'E055');assert.equal(R.balances(a.game).lore,0);assert.equal(a.result.spawned.length,1)});

test('EN037 next departure surcharge is spent exactly once and cannot be restored by a stale snapshot',()=>{const c=card('EN037'),a=play(fixture(c),pending(c,3)).game,stale=structuredClone(a);assert.equal(E.tax(a,'0,0','1,0').cost,1);let result=E.moveHazard(a,'Aldric',{tileKey:'1,0'},{commandId:'move'});assert.equal(result.cost,2);assert.equal(a.actions,1);assert.equal(a.hero.x,1);assert.equal(E.tax(a,'0,0','1,0').cost,0);E.preserve(a,stale);assert.equal(E.tax(stale,'0,0','1,0').cost,0)});
test('EN046 cave-in damage and movement marker, clear costs one general Action',()=>{const c=card('EN046'),g=play(fixture(c),pending(c,7)).game;assert.equal(g.hp,6);assert.equal(g.heroRuntimeStates.Rowan.hp,3);const token=E.hazardsAt(g,'0,0')[0];assert.equal(token.kind,'cave-in');assert.equal(E.tax(g,'0,0','1,0').cost,1);assert.equal(E.clearHazard(g,'Aldric',{tokenId:token.id}).cost,1);assert.equal(g.actions,2);assert.equal(E.hazardsAt(g,'0,0').length,0)});
test('EN052 final Fracture reward once, invalid choice and missing Actions leave state unchanged',()=>{const c=card('EN052'),g=play(fixture(c),pending(c,1)).game,token=E.hazardsAt(g,'0,0')[0];assert.equal(token.kind,'fracture');const before=JSON.stringify(g);assert.ok(E.clearHazard(g,'Aldric',{tokenId:token.id}).error);assert.equal(JSON.stringify(g),before);assert.deepEqual(E.clearHazard(g,'Aldric',{tokenId:token.id,reward:'gold'}).reward,{gold:20});assert.equal(g.gold,120);assert.ok(E.clearHazard(g,'Aldric',{tokenId:token.id,reward:'gold'}).error);assert.equal(g.gold,120)});

test('Watch Checkpoint, Flooded Passage and Fractured Causeway spawn their printed enemies using the actual server registry',()=>{for(const [id,severity,expected] of [['EN033',5,['E038']],['EN033',7,['E036','E038','E038']],['EN037',7,['E039']]]){const c=card(id),out=play(fixture(c),pending(c,severity));assert.ok(!out.error,out.error);assert.deepEqual(Object.values(out.game.tiles).flatMap(t=>t.enemies.map(e=>e.workbookId)).sort(),expected);}const c=card('EN052'),out=play(fixture(c),pending(c,5));assert.ok(!out.error,out.error);assert.ok(out.result.spawned.length>0);});

test('EN030 free Rest retains the exact normal recovery, Regrouped, ration and Rest use',()=>{
 const quiet=card('EN030'),g=fixture(quiet),p=pending(quiet,3),hero=g.heroRuntimeStates.Rowan;
 g.tiles['0,0'].traits=['Outdoor'];g.conditions=['Poisoned'];
 hero.hp=2;hero.actions=0;hero.conditions=['Regrouped','Shaken','Mana Burn','Poisoned'];
 g.inventory.Rowan=[{key:'loot:LT012',kind:'loot',id:'LT012',qty:1}];
 const before=structuredClone(g),opening=E.resolve(g,p,{},env);
 assert.deepEqual(opening.choice.options.map(option=>option.value),['Aldric','Rowan','decline']);
 assert.deepEqual(g,before);
 const declined=play(g,p,{rest:'decline'}).game;
 assert.deepEqual(declined.heroRuntimeStates.Rowan,hero);assert.deepEqual(declined.inventory.Rowan,g.inventory.Rowan);
 const out=play(g,p,{rest:'Rowan'}).game,result=out.heroRuntimeStates.Rowan;
 assert.equal(result.hp,7);assert.equal(result.actions,0);assert.equal(out.actions,3);assert.equal(out.hp,8);
 assert.deepEqual(result.conditions,['Poisoned']);
 assert.deepEqual(result.hand,[...hero.hand,hero.deck[0]]);assert.deepEqual(result.deck,[hero.deck[1]]);
 assert.deepEqual(out.inventory.Rowan,[]);assert.deepEqual(out.lootDiscard,['LT012']);
 const again=E.resolve(out,{...p,encounterSerial33621:2},{},env);
 assert.deepEqual(again.choice.options.map(option=>option.value),['Aldric','decline']);
 g.tiles['1,0'].enemies=[{hp:1}];hero.x=1;
 assert.deepEqual(E.resolve(g,p,{},env).choice.options.map(option=>option.value),['Aldric','decline']);
 g.conditions=['Stunned'];
 const neither=E.resolve(g,p,{},env).game;
 assert.deepEqual(neither.heroRuntimeStates.Rowan,hero);assert.deepEqual(neither.encDiscard,[quiet]);
});

test('EN027 saved WE004 high band awards ordinary Equipment once, discards, and preserves ordered child stock',()=>{
 const wreck=card('EN027'),quiet=card('EN030'),other=card('EN028'),game=fixture(wreck),p={...pending(wreck,7),source:'Travel'};
 const travel=require('../public/search-travel-gold-1061.js');
 game.campaign.activeEvent='WE004';game.campaign.currentQuest='Q010';
 game.encDeck=[quiet,other];game.equipmentDecks={Common:['EQ001']};game.tiles['0,0'].traits=['Outdoor'];
 const before=structuredClone(game);
 assert.deepEqual(E.resolve(game,p,{},env).choice.options.map(row=>row.value),['Aldric','Rowan']);
 assert.deepEqual(game,before);
 const settled=play(game,p,{'wreck-equipment-hero':'Rowan'});
 assert.equal(settled.result.wagonFollowUpSuppressed1061,true);
 assert.deepEqual(settled.game.encDeck,[quiet,other]);assert.deepEqual(settled.game.encDiscard,[wreck]);
 assert.deepEqual(settled.game.equipmentDecks.Common,[]);
 assert.deepEqual(settled.game.inventory.Rowan,[{kind:'equipment',id:'EQ001',key:'equipment:EQ001',qty:1}]);
 assert.deepEqual([settled.game.gold,settled.game.actions],[before.gold,before.actions]);
 assert.ok(E.resolve(settled.game,p,{},env).error);
 for(const source of ['Supply Wagon Wreck Follow-up','Search Card Follow-up','First Visit Follow-up','First Visit follow-up'])
  assert.equal(travel.suppressedWagonDraw(game,source),true);
 assert.equal(travel.suppressedWagonDraw(game,'Scripted Quest'),false);
 const lower=play(game,{...p,severity:1});
 assert.equal(lower.result.wagonFollowUpSuppressed1061,undefined);
 assert.equal(lower.game.gold,game.gold+10);assert.deepEqual(lower.game.equipmentDecks,game.equipmentDecks);
});

test('LT141 increases Quiet Road’s explicit free Rest but leaves its ordinary healing bands unchanged',()=>{
 const c=card('EN030'),g=fixture(c),rowan=g.heroRuntimeStates.Rowan;
 g.inventory.Aldric.push({key:'loot:LT141',kind:'loot',id:'LT141',qty:1});
 rowan.hp=3;rowan.conditions=['Bleeding','Poisoned'];
 const before=structuredClone(g);
 const free=play(g,pending(c,3),{rest:'Rowan'});
 assert.equal(free.error,undefined);
 assert.equal(free.game.heroRuntimeStates.Rowan.hp,7);
 assert.equal(free.game.heroRuntimeStates.Rowan.actions,3);
 assert.deepEqual(free.game.heroRuntimeStates.Rowan.conditions,['Poisoned']);
 assert.deepEqual(free.game.inventory.Aldric,g.inventory.Aldric);
 assert.ok(E.resolve(free.game,pending(c,3),{rest:'Rowan'},env).error);
 const recovery=play(g,pending(c,1));
 assert.equal(recovery.game.heroRuntimeStates.Rowan.hp,4);
 assert.deepEqual(recovery.game.heroRuntimeStates.Rowan.conditions,['Bleeding','Poisoned']);
 assert.deepEqual(g,before);
});

test('LT139 Quest stock draws its Crown at the Royal Crypt and exact Rare Ruins, not an Uncommon Ruin',()=>{
 const discovery=card('EN009'),search=pending(discovery,3);
 for(const [id,terrain,eligible] of [
  ['L083','Crypt',true],['L011','Ruins',true],['L024','Ruins',true],['L082','Ruins',true],
  ['L152','Ruins',true],['L184','Ruins',true],['L210','Ruins',true],['L218','Ruins',true],
  ['L005','Ruins',false],['L079','Crypt',false],['L082','Forest',false],
 ]){
  const g=fixture(discovery);
  Object.assign(g.tiles['0,0'],{id,terrain});g.lootDeck=['LT139'];
  const result=play(g,search);
  assert.equal(E.forgottenKingCrownSource(g.tiles['0,0']),eligible,id);
  assert.equal(result.error,undefined,id);
  assert.deepEqual(result.game.lootDeck,eligible?[]:['LT139'],id);
  assert.equal(result.game.inventory.Aldric.filter(item=>item.id==='LT139').length,Number(eligible),id);
  assert.ok(E.resolve(result.game,search,{},env).error,id);
 }
});

test('Warg Hunt gates the real Gold or Loot choice on the roster and matches Warg physical stock',()=>{
 const c=card('EN005'),g=fixture(c);
 g.lootDeck=['LT084','LT087','LT082','LT086','LT094'];
 const state=play(g,pending(c,5)).game;
 assert.deepEqual(state.tiles['0,0'].enemies.map(enemy=>enemy.workbookId).sort(),['E020','E029']);
 assert.deepEqual(E.beastRewardOffers(state,'Aldric'),[]);
 state.tiles['0,0'].enemies[0].hp=0;
 assert.deepEqual(E.settleBeastRewards(state),[]);
 state.tiles['0,0'].enemies[1].hp=0;
 assert.equal(E.settleBeastRewards(state).length,1);
 const [offer]=E.beastRewardOffers(state,'Aldric');
 assert.equal(offer.loot,true);
 assert.ok(E.claimBeastReward(state,'Rowan',{receipt:offer.id,choice:'loot'}).error);
 const gold=structuredClone(state);
 assert.equal(E.claimBeastReward(gold,'Aldric',{receipt:offer.id,choice:'gold'}).beastReward.gold,25);
 assert.equal(gold.gold,125);
 assert.deepEqual(gold.lootDeck,g.lootDeck);
 for(const [roll,item] of [[0,'LT087'],[0.4,'LT082'],[0.8,'LT086']]){
  const material=structuredClone(state);
  const award=E.claimBeastReward(material,'Aldric',{receipt:offer.id,choice:'loot'},{random:()=>roll});
  assert.deepEqual(award.beastReward.lootIds,[item]);
  assert.equal(material.gold,100);
  assert.equal(material.lootDeck.includes(item),false);
  assert.equal(material.inventory.Aldric.find(row=>row.id===item).qty,1);
  assert.ok(E.claimBeastReward(material,'Aldric',{receipt:offer.id,choice:'gold'}).error);
 }
 const wolfOnly=play(g,pending(c,2)).game;
 wolfOnly.tiles['0,0'].enemies[0].hp=0;
 E.settleBeastRewards(wolfOnly);
 assert.deepEqual(E.beastRewardOffers(wolfOnly,'Aldric').map(offer=>offer.loot),[false]);
});

test('Beast Heart can come from an actual stocked Warg but never from the wolf-only Hunt',()=>{
 const cardDef=card('EN005'),game=fixture(cardDef),sealed={id:'LT085',qty:1,sealed:true};
 game.lootDeck=['LT084','LT085',sealed];
 for(const severity of [2,3]){
  const state=play(game,pending(cardDef,severity)).game;
  const [enemy]=state.tiles['0,0'].enemies;
  assert.equal(enemy.workbookId,severity===2?'E020':'E029');
  assert.deepEqual(E.beastRewardOffers(state,'Aldric'),[]);
  enemy.hp=0;
  E.settleBeastRewards(state);
  const [offer]=E.beastRewardOffers(state,'Aldric');
  assert.equal(offer.loot,severity===3);
  const award=E.claimBeastReward(state,'Aldric',{receipt:offer.id,choice:'loot'},{random:()=>0});
  if(severity===2){
   assert.match(award.error,/No eligible Loot/);
   assert.deepEqual(state.lootDeck,game.lootDeck);
  }else{
   assert.deepEqual(award.beastReward.lootIds,['LT085']);
   assert.deepEqual(state.lootDeck,['LT084',sealed]);
   assert.deepEqual(state.inventory.Aldric,[...game.inventory.Aldric,{id:'LT085',kind:'loot',key:'loot:LT085',qty:1}]);
   assert.ok(E.claimBeastReward(state,'Aldric',{receipt:offer.id,choice:'loot'}).error);
  }
 }
});

test('Bear Territory uses all four printed bands and pays exactly one post-combat reward',()=>{
 const c=card('EN014'),bear=env.makeEnemy('E025'),wolf=env.makeEnemy('E020');
 assert.deepEqual([c.a,c.b,c.c,c.d],[
  'Signs only; may avoid encounter','1 E025','1 E025 with +2 Health','1 E025 + 1 E020',
 ]);
 for(const [severity,expected] of [
  [2,[]],[3,[['E025',bear.hp,bear.max]]],[5,[['E025',bear.hp+2,bear.max+2]]],
  [7,[['E025',bear.hp,bear.max],['E020',wolf.hp,wolf.max]]],
 ]){
  const initial=fixture(c);initial.lootDeck=['LT088','LT082','LT080','LT084','LT055','LT001'];
  const {game,result}=play(initial,pending(c,severity));
  const roster=game.tiles['0,0'].enemies;
  assert.deepEqual(roster.map(e=>[e.workbookId,e.hp,e.max]),expected);
  assert.deepEqual(E.beastRewardOffers(game,'Aldric'),[]);
  assert.equal(game.gold,100);
  assert.deepEqual(game.lootDeck,initial.lootDeck);
  assert.deepEqual(game.encDiscard.map(card=>card.id),['EN014']);
  if(!roster.length){assert.deepEqual(result.spawned,[]);assert.equal(game.beastEncounterRewards1061,undefined);continue;}
  const [receipt]=Object.values(game.beastEncounterRewards1061);
  assert.deepEqual(receipt.enemyIds,roster.map(e=>e.roomEnemyId3301));
  assert.ok(E.claimBeastReward(game,'Aldric',{receipt:receipt.id,choice:'gold'}).error);
  roster[0].hp=0;
  if(severity===7){
   assert.deepEqual(E.settleBeastRewards(game),[]);
   assert.ok(E.claimBeastReward(game,'Aldric',{receipt:receipt.id,choice:'loot'}).error);
   roster[1].hp=0;
  }
  assert.equal(E.settleBeastRewards(game).length,1);
  assert.deepEqual(E.beastRewardOffers(game,'Rowan'),[]);
  assert.deepEqual(E.beastRewardOffers(game,'Aldric'),[{id:receipt.id,name:'Bear Territory',gold:30,loot:true}]);
  const cmd={receipt:receipt.id,choice:'loot'};
  assert.ok(E.claimBeastReward(game,'Rowan',cmd).error);
  const paid=structuredClone(game);
  assert.equal(E.claimBeastReward(paid,'Aldric',{...cmd,choice:'gold'}).beastReward.gold,30);
  assert.deepEqual(paid.lootDeck,initial.lootDeck);
  assert.equal(paid.gold,130);
  assert.ok(E.claimBeastReward(paid,'Aldric',cmd).error);
  assert.deepEqual(E.settleBeastRewards(paid),[]);
  for(const [random,item] of [[0,'LT088'],[0.51,'LT082'],[0.99,severity===7?'LT080':'LT082']]){
   const saved=JSON.parse(JSON.stringify(game));
   const claim=E.claimBeastReward(saved,'Aldric',cmd,{random:()=>random});
   assert.deepEqual(claim.beastReward.lootIds,[item]);
   assert.equal(saved.inventory.Aldric.find(row=>row.id===item).qty,1);
   assert.deepEqual(saved.lootDeck,initial.lootDeck.filter(id=>id!==item));
   assert.equal(saved.gold,100);
   assert.ok(E.claimBeastReward(saved,'Aldric',cmd).error);
  }
  const depleted=structuredClone(game);depleted.lootDeck=['LT084','LT055','LT001'];
  assert.equal(E.beastRewardOffers(depleted,'Aldric')[0].loot,false);
  assert.match(E.claimBeastReward(depleted,'Aldric',cmd).error,/30 Gold option/);
  assert.equal(E.claimBeastReward(depleted,'Aldric',{...cmd,choice:'gold'}).beastReward.gold,30);
 }
});

test('H006-018 Spider Webs allows its owner to decline or discard one exact copy before Rooted',()=>{
 const c=card('EN012'),g=fixture(c),hero='Seraphine';
 const held={id:'H006-018',uid:'H006-018-1',name:'Stand Firm',speed:'Reaction',cost:0},other={...held,uid:'H006-018-0'};
 Object.assign(g,{partyHeroes:[hero,'Rowan'],activeHero:hero,seraphine:{x:0,y:0,hp:11,maxHp:11,actions:0,conditions:[]},
  seraphineHand:[held,other],seraphineDeck:[],seraphineDiscard:[]});
 const p={...pending(c,5),hero},before=structuredClone(g),key='webs-stand-firm';
 assert.deepEqual(E.resolve(g,p,{},env).choice.options.map(option=>option.value),[held.uid,'decline']);
 assert.match(E.resolve(g,p,{[key]:other.uid},env).error,/Invalid or stale choice/);
 assert.deepEqual(g,before);
 const played=E.resolve(g,p,{[key]:held.uid},env),declined=E.resolve(g,p,{[key]:'decline'},env);
 assert.deepEqual(played.game.seraphineHand,[other]);assert.deepEqual(played.game.seraphineDiscard,[held]);
 assert.deepEqual(declined.game.seraphineHand,[held,other]);assert.deepEqual(declined.game.seraphineDiscard,[]);
 assert.equal(played.game.seraphine.actions,0);assert.equal(S.has(played.game.seraphine,'Rooted'),false);
 assert.equal(S.has(declined.game.seraphine,'Rooted'),true);
 assert.equal(E.spiderWebs(played.game,hero).length,0);assert.equal(E.spiderWebs(declined.game,hero).length,1);
 assert.deepEqual(played.result.spawned,declined.result.spawned);assert.equal(played.result.spawned.length,2);
 assert.match(E.resolve(played.game,p,{[key]:held.uid},env).error,/already resolved/);
 const ward=structuredClone(g);ward.seraphine.conditions=['Ward'];
 const defended=E.resolve(ward,p,{},env).game;
 assert.deepEqual(defended.seraphineHand,[held,other]);assert.deepEqual(defended.seraphine.conditions,[]);
 const noCombat=E.resolve(g,{...p,severity:1},{},env).game;
 assert.deepEqual(noCombat.seraphineHand,[held,other]);assert.deepEqual(noCombat.seraphine.conditions,[]);
});

test('Spider Webs earns one source-matched draw with cleared webs, or two physical copies only after its Severity-five fight',()=>{
 const c=card('EN012'),g=fixture(c);
 g.lootDeck=['LT087',{id:'LT084',qty:2},'LT094','LT091'];
 const low=play(g,pending(c,2)).game;
 assert.equal(low.tiles['0,0'].enemies.length,0);
 assert.equal(low.inventory.Aldric.find(row=>row.id==='LT084').qty,1);
 assert.deepEqual(low.lootDeck,['LT087',{id:'LT084',qty:1},'LT094','LT091']);
 const high=play(g,pending(c,5)).game;
 assert.equal(high.tiles['0,0'].enemies.length,2);
 assert.equal(S.has(high,'Rooted'),true);
 const [web]=E.spiderWebs(high,'Aldric');
 assert.ok(E.clearSpiderWebs(high,'Rowan',web.id).error);
 const unbound=structuredClone(high);
 assert.equal(E.clearSpiderWebs(unbound,'Aldric',web.id).cost,1);
 assert.equal(unbound.actions,2);
 assert.equal(S.has(unbound,'Rooted'),false);
 assert.ok(E.clearSpiderWebs(unbound,'Aldric',web.id).error);
 g.conditions.push('Rooted');
 const layered=play(g,pending(c,3)).game;
 assert.equal(E.clearSpiderWebs(layered,'Aldric',E.spiderWebs(layered,'Aldric')[0].id).cost,1);
 assert.equal(S.has(layered,'Rooted'),true,'an independent source remains Rooted');
 assert.deepEqual(high.lootDeck,g.lootDeck);
 high.tiles['0,0'].enemies[0].hp=0;
 assert.deepEqual(E.settleBeastRewards(high),[]);
 high.tiles['0,0'].enemies[1].hp=0;
 const [award]=E.settleBeastRewards(high,{random:()=>0});
 assert.deepEqual(award.lootIds,['LT084','LT084']);
 assert.deepEqual(high.lootDeck,['LT087','LT094','LT091']);
 assert.equal(high.inventory.Aldric.find(row=>row.id==='LT084').qty,2);
 assert.deepEqual(E.settleBeastRewards(high),[]);
});

test('Spider Matriarch Fang matches the bound E023 in Spider Webs without drawing unrelated Boss Loot',()=>{
 const c=card('EN012'),source=fixture(c),sealed={id:'LT091',qty:1,sealed:true};
 const otherBossLoot=['LT030','LT037','LT062','LT066','LT103'];
 source.lootDeck=[...otherBossLoot,'LT091','LT083',sealed];
 const battle=play(source,pending(c,7)).game;
 const enemies=battle.tiles['0,0'].enemies;
 assert.deepEqual(enemies.map(enemy=>enemy.workbookId),['E022','E022','E023']);
 enemies[0].hp=0;enemies[1].hp=0;
 assert.deepEqual(E.settleBeastRewards(battle),[]);
 assert.deepEqual(battle.lootDeck,source.lootDeck);
 for(const older of [false,true]){
  const saved=JSON.parse(JSON.stringify(battle)),[receipt]=Object.values(saved[E.beastRewardKey]);
  if(older)receipt.tags=['Spider','Venomous Beast'];
  saved.tiles['0,0'].enemies.find(enemy=>enemy.workbookId==='E023').hp=0;
  const [award]=E.settleBeastRewards(saved,{random:()=>0});
  assert.deepEqual(award.lootIds,['LT091','LT083']);
  assert.deepEqual(saved.lootDeck,[...otherBossLoot,sealed]);
  assert.deepEqual(saved.inventory.Aldric.find(row=>row.id==='LT091'),{id:'LT091',key:'loot:LT091',kind:'loot',qty:1});
  assert.deepEqual(E.settleBeastRewards(saved),[]);
 }
});

test('legacy beast stock migration adds only one new copy of each approved material and preserves physical zones',()=>{
 const stock=require('../public/downtime-rules-33622.js');
 const g=fixture(card('EN005'));
 g.lootDeck=['LT087','LT086'];
 g.lootDiscard=['LT084'];
 g.inventory.Aldric=[{id:'LT082',kind:'loot',key:'loot:LT082',qty:1}];
 const fixed=structuredClone(g);fixed.fixedLootDeck=true;
 stock.migrateExpandedMaterialStock(fixed);
 assert.deepEqual(fixed.lootDeck,g.lootDeck);
 for(let attempt=0;attempt<2;attempt++)stock.migrateExpandedMaterialStock(g);
 assert.deepEqual(g.lootDeck.filter(id=>['LT082','LT084','LT086','LT087'].includes(id)).sort(),['LT082','LT084','LT086','LT086','LT087','LT087']);
 assert.deepEqual(g.lootDiscard,['LT084']);
 assert.equal(g.inventory.Aldric[0].qty,1);
 assert.equal(g.campaign.thickBeastHideStock1061,2);
 assert.equal(g.campaign.venomSacStock1061,2);
 assert.equal(g.campaign.wargFangStock1061,2);
});

test('Wolf Pack awards one available source-matched Wolf Pelt or Fang only after the actual pack is defeated',()=>{
 const encounter=card('EN004');
 const lineups=[[1,['E020']],[3,['E020','E020']],[5,['E021','E020','E020']],[7,['E021','E021','E020','E020']]];
 for(const [severity,printed] of lineups){
  const source=fixture(encounter);
  Object.assign(source.tiles['0,0'],{name:'Open Meadow',terrain:'Meadow',traits:['Outdoor']});
  source.lootDeck=['LT084','LT079','LT080','LT086'];
  const played=play(source,pending(encounter,severity));
  assert.equal(played.error,undefined);
  const g=played.game,tile=g.tiles['0,0'];
  assert.deepEqual(tile.enemies.map(enemy=>enemy.workbookId),printed);
  assert.equal(g.activeEncounter320.failure,encounter.failure);
  const [receipt]=Object.values(g[E.beastRewardKey]);
  assert.deepEqual(receipt.tags,['Wolf','Beast',...(severity>=5?['Dire Wolf']:[])]);
  assert.equal(receipt.draws,1);
  assert.deepEqual(E.beastRewardOffers(g,'Aldric'),[]);
  assert.ok(E.claimBeastReward(g,'Aldric',{receipt:receipt.id,choice:'loot'}).error);
  for(const enemy of tile.enemies.slice(1))enemy.hp=0;
  assert.deepEqual(E.settleBeastRewards(g),[]);
  assert.deepEqual(g.lootDeck,source.lootDeck);
  const unrelated=env.makeEnemy('E020');unrelated.roomEnemyId3301='unrelated-wolf';
  tile.enemies.push(unrelated);
  tile.enemies[0].hp=0;
  for(const [roll,id] of [[0,'LT079'],[0.9,'LT080']]){
   const state=structuredClone(g),reward=E.settleBeastRewards(state,{random:()=>roll});
   assert.deepEqual(reward[0].lootIds,[id]);
   assert.deepEqual(state.lootDeck,source.lootDeck.filter(card=>card!==id));
   assert.deepEqual(state.inventory.Aldric.filter(row=>row.id===id),[{id,key:'loot:'+id,kind:'loot',qty:1}]);
   assert.deepEqual(E.settleBeastRewards(state),[]);
   assert.equal(state.tiles['0,0'].enemies.at(-1).hp,unrelated.hp);
  }
 }
});

test('EN004 records an exact bound Wolf or Dire Wolf defeat and discards one chosen carried Consumable',()=>{
 const encounter=card('EN004');
 for(const [severity,type] of [[1,'E020'],[5,'E021']]){
  const g=play(fixture(encounter),pending(encounter,severity)).game;
  const source=g.tiles['0,0'].enemies.find(enemy=>enemy.workbookId===type);
  const unrelated={...source,roomEnemyId3301:'unrelated-wolf'};
  g.inventory.Aldric.push(
   {key:'loot:LT002',kind:'loot',id:'LT002',qty:1},
   {key:'loot:LT079',kind:'loot',id:'LT079',qty:1},
   {key:'equipment:EQ005',kind:'equipment',id:'EQ005',qty:1},
  );
  g.inventory.Rowan=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:1}];
  const first={hpBefore:1,hitId:`${type}/first`};
  assert.equal(E.beginWolfPackLoss(g,'Aldric',source,first),null);
  S.heroDamage(g,'Aldric',g.hp);
  assert.equal(g.hp,0);
  assert.equal(E.beginWolfPackLoss(g,'Aldric',unrelated,first),null);
  assert.equal(E.beginWolfPackLoss(g,'Aldric',source,{...first,hpBefore:0}),null);
  assert.equal(E.beginWolfPackLoss(g,'Rowan',source,first),null);
  const offer=E.beginWolfPackLoss(g,'Aldric',source,first);
  assert.equal(offer?.stage,'pending');
  assert.deepEqual(E.wolfPackConsumables(g,'Aldric').map(({id,qty})=>[id,qty]),[['loot:LT001',2],['loot:LT002',1]]);
  const restored=structuredClone(g),before=structuredClone(restored);
  assert.deepEqual(E.pendingWolfPackLoss(restored,'Aldric'),offer);
  assert.match(E.discardWolfPackConsumable(restored,'Rowan',offer.id,'loot:LT001').error,/defeated Hero/);
  assert.match(E.discardWolfPackConsumable(restored,'Aldric',offer.id,'loot:LT079').error,/currently carried/);
  assert.deepEqual(restored,before);
  assert.deepEqual(E.discardWolfPackConsumable(restored,'Aldric',offer.id,'loot:LT001'),{discarded:'LT001'});
  assert.deepEqual(restored.inventory.Aldric.map(({id,qty})=>[id,qty]),[['LT001',1],['LT002',1],['LT079',1],['EQ005',1]]);
  assert.deepEqual(restored.inventory.Rowan,before.inventory.Rowan);
  assert.deepEqual(restored.lootDiscard,['LT001']);
  assert.deepEqual(restored.lootDeck,before.lootDeck);
  assert.deepEqual(restored[E.beastRewardKey],before[E.beastRewardKey]);
  assert.equal(E.pendingWolfPackLoss(restored,'Aldric'),null);
  assert.equal(E.beginWolfPackLoss(restored,'Aldric',source,first),null);
  assert.match(E.discardWolfPackConsumable(restored,'Aldric',offer.id,'loot:LT001').error,/current Wolf Pack discard/);
  assert.deepEqual(restored.lootDiscard,['LT001']);
 }
});

test('EN004 can discard an exact crafted physical Consumable without spending its use effect',()=>{
 const encounter=card('EN004'),g=play(fixture(encounter),pending(encounter,1)).game;
 const [source]=g.tiles['0,0'].enemies;
 g.inventory.Aldric=['LT192','LT193','LT194'].map(id=>({id,key:'loot:'+id,kind:'loot',qty:1}));
 const offered=E.wolfPackConsumables(g,'Aldric');
 assert.deepEqual(offered.map(({name})=>name),['Owlbear Fletching Bundle','Goblinbane Oil','Warg-Hunter Salve']);
 S.heroDamage(g,'Aldric',g.hp);
 const current=E.beginWolfPackLoss(g,'Aldric',source,{hpBefore:1,hitId:'wolf/crafted'});
 assert.deepEqual(E.discardWolfPackConsumable(g,'Aldric',current.id,offered[2].id),{discarded:'LT194'});
 assert.deepEqual(g.inventory.Aldric.map(({id})=>id),['LT192','LT193']);
 assert.deepEqual(g.lootDiscard,['LT194']);
 assert.equal(g.wargHunterSalve1061,undefined);
});

test('EN004 recognizes an older active physical Wolf token and offers nothing without a carried Consumable',()=>{
 const encounter=card('EN004'),g=play(fixture(encounter),pending(encounter,1)).game;
 const [source]=g.tiles['0,0'].enemies;
 delete g[E.beastRewardKey];
 S.heroDamage(g,'Aldric',g.hp);
 const hit={hpBefore:1,hitId:'older-wolf/first'};
 assert.equal(E.beginWolfPackLoss(g,'Aldric',{...source,encounterToken:'different physical card'},hit),null);
 const offer=E.beginWolfPackLoss(g,'Aldric',source,hit);
 assert.equal(offer?.pack,g.activeEncounter320.token);
 const other=play(fixture(encounter),pending(encounter,1)).game;
 other.inventory.Aldric=[{key:'loot:LT079',kind:'loot',id:'LT079',qty:1}];
 S.heroDamage(other,'Aldric',other.hp);
 assert.equal(E.beginWolfPackLoss(other,'Aldric',other.tiles['0,0'].enemies[0],hit),null);
 assert.deepEqual(other.lootDiscard??[],[]);
});

test('EN004 accepted room hit binds mandatory physical loss to the actual downed Hero and blocks only that recovery',()=>{
 const room=require('../server/wolf-pack-defeat-1061.js'),W=require('../public/enemy-world-v1074.js');
 const M=require('../public/mechanics-rules-33621.js'),H=require('../public/healing-summons-rules-33627.js');
 const encounter=card('EN004'),before=play(fixture(encounter),pending(encounter,1)).game;
 const [wolf]=before.tiles['0,0'].enemies,enemyId=wolf.roomEnemyId3301;
 before.inventory.Rowan=[{kind:'loot',id:'LT002',key:'loot:LT002',qty:1}];
 const next=structuredClone(before);
 S.heroDamage(next,'Aldric',next.hp);S.markHeroDefeated(next,'Aldric');
 const hit={hero:'Aldric',enemyId,enemyKey:'0,0',hpBefore:before.hp,hitId:`${W.phaseToken(before)}:${wolf.enemyUid1074||enemyId}:1/1`};
 next[E.wolfPackWitnessField]=[hit];
 const proof=room.prepare(before,next);
 assert.equal(proof.losses?.length,1);
 assert.equal(E.pendingWolfPackLoss(next,'Aldric'),null);
 E.preserveWolfPackLosses(before,next);room.commit(next,proof.losses);
 const pendingLoss=E.pendingWolfPackLoss(next,'Aldric');
 assert.equal(pendingLoss?.stage,'pending');
 assert.equal(next[E.wolfPackWitnessField],undefined);
 assert.equal(next.campaign.heroFates.Aldric.status,'Downed');
 const resumed=structuredClone(next),originalStock=structuredClone(resumed.inventory);
 // A pending loss cannot be changed by another Hero or by a stale inventory view.
 assert.match(E.discardWolfPackConsumable(resumed,'Rowan',pendingLoss.id,'loot:LT001').error,/defeated Hero/);
 const forged=structuredClone(resumed);E.discardWolfPackConsumable(forged,'Aldric',pendingLoss.id,'loot:LT001');
 E.preserveWolfPackLosses(resumed,forged);
 assert.equal(E.pendingWolfPackLoss(forged,'Aldric')?.id,pendingLoss.id);
 assert.deepEqual(M.healingPotionOptions1082(resumed,'Rowan','loot:LT002').targets,['Rowan']);
 assert.equal(H.heal(resumed,'Aldric',2,{},'Rowan'),0);
 assert.equal(resumed.hp,0);
 const decline=M.action(resumed,'Rowan','HEALING_POTION_1082',{itemKey:'loot:LT002',targetHero:'Aldric'});
 assert.match(decline.error,/eligible injured or Downed/);
 assert.deepEqual(resumed.inventory,originalStock);
 assert.equal(resumed.heroRuntimeStates.Rowan.actions,3);
 assert.deepEqual(E.discardWolfPackConsumable(resumed,'Aldric',pendingLoss.id,'loot:LT001'),{discarded:'LT001'});
 assert.equal(resumed.inventory.Aldric[0].qty,1);
 assert.deepEqual(resumed.lootDiscard,['LT001']);
 assert.deepEqual(M.healingPotionOptions1082(resumed,'Rowan','loot:LT002').targets,['Aldric','Rowan']);
 const healed=M.action(resumed,'Rowan','HEALING_POTION_1082',{itemKey:'loot:LT002',targetHero:'Aldric'});
 assert.equal(healed.heal,4);
 assert.equal(resumed.hp,4);
 assert.deepEqual(resumed.lootDiscard,['LT001','LT002']);
});

test('EN004 room proof rejects another Enemy, stale activation, unrelated Location and nonlethal survival results',()=>{
 const room=require('../server/wolf-pack-defeat-1061.js'),W=require('../public/enemy-world-v1074.js');
 const c=card('EN004'),before=play(fixture(c),pending(c,1)).game;
 const [wolf]=before.tiles['0,0'].enemies,enemyId=wolf.roomEnemyId3301;
 const next=structuredClone(before);
 S.heroDamage(next,'Aldric',next.hp);S.markHeroDefeated(next,'Aldric');
 const hit={hero:'Aldric',enemyId,enemyKey:'0,0',hpBefore:before.hp,hitId:`${W.phaseToken(before)}:${wolf.enemyUid1074||enemyId}:1/1`};
 for(const invalid of [{...hit,enemyId:'unrelated-same-named-wolf'},{...hit,hitId:'old-activation'},
  {...hit,enemyKey:'1,0'},{...hit,hero:'Rowan'},{...hit,hpBefore:0}]){
  next[E.wolfPackWitnessField]=[invalid];
  assert.match(room.prepare(before,next).error,/current bound Wolf Attack/);
 }
 next[E.wolfPackWitnessField]=[hit,hit];
 assert.match(room.prepare(before,next).error,/current bound Wolf Attack/);
 next[E.wolfPackWitnessField]=[hit];next.hp=1;
 assert.match(room.prepare(before,next).error,/actual defeated Hero/);
 assert.equal(E.pendingWolfPackLoss(next,'Aldric'),null);
});

test('Wolf Pack ignores unmatched Forest and Any stock even if no Wolf trophy remains',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 assert.equal(merchant.salePrice(merchant.definition('LT079','loot')),5);
 assert.equal(merchant.salePrice(merchant.definition('LT080','loot')),0);
 const c=card('EN004'),g=fixture(c),sealed={id:'LT079',qty:1,sealed:true};
 Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor']});
 g.lootDeck=['LT041','LT001','LT084',sealed];
 const battle=play(g,pending(c,3)).game;
 for(const enemy of battle.tiles['0,0'].enemies)enemy.hp=0;
 const [effect]=E.settleBeastRewards(battle,{random:()=>0});
 assert.deepEqual(effect.lootIds,[]);
 assert.deepEqual(battle.lootDeck,g.lootDeck);
 assert.deepEqual(battle.inventory,g.inventory);
 assert.deepEqual(E.settleBeastRewards(battle),[]);
});

test('Beastmaster Hunt grants 35 Gold and one matched physical trophy after its printed roster, with scoped Beast Movement',()=>{
 const encounter=card('EN025'),W=require('../public/enemy-world-v1074.js');
 const lineups=[
  [1,['E020','E001'],'LT075','LT074'],
  [3,['E007','E020'],'LT074','LT075'],
  [5,['E007','E021','E001'],'LT075','LT086'],
  [7,['E007','E029','E001','E001'],'LT071','LT080'],
 ];
 for(const [severity,printed,item,excluded] of lineups){
  const source=fixture(encounter);source.round=4;
  source.lootDeck=[excluded,item,'LT084'];
  const played=play(source,pending(encounter,severity));
  assert.equal(played.error,undefined);
  const g=played.game,tile=g.tiles['0,0'];
  assert.deepEqual(tile.enemies.map(enemy=>enemy.workbookId),printed);
  const [receipt]=Object.values(g[E.beastRewardKey]);
  for(const en of tile.enemies){
   const printedEnemy=W.C.get(en.workbookId),bonus=Number(printedEnemy.type==='Beast');
   assert.equal(W.context(g,en).enemy.move,Number(en.move)+bonus);
   g.round++;
   assert.equal(W.context(g,en).enemy.move,Number(en.move));
   g.round--;
  }
  const unrelated=env.makeEnemy('E020');unrelated.roomEnemyId3301='unrelated-hunt-wolf';
  tile.enemies.push(unrelated);
  assert.equal(W.context(g,unrelated).enemy.move,Number(unrelated.move));
  for(const enemy of tile.enemies.slice(1,-1))enemy.hp=0;
  assert.deepEqual(E.settleBeastRewards(g),[]);
  assert.equal(g.gold,source.gold);assert.deepEqual(g.lootDeck,source.lootDeck);
  tile.enemies[0].hp=0;
  const reward=E.settleBeastRewards(g,{random:()=>0});
  assert.deepEqual(reward,[{id:receipt.id,hero:'Aldric',cardId:'EN025',choice:'loot',gold:35,lootIds:[item]}]);
  assert.equal(g.gold,source.gold+35);
  assert.deepEqual(g.lootDeck,[excluded,'LT084']);
  assert.equal(g.inventory.Aldric.find(row=>row.id===item)?.qty,1);
  assert.deepEqual(E.settleBeastRewards(g),[]);
 }
 const empty=fixture(encounter);empty.lootDeck=['LT084'];
 const {game}=play(empty,pending(encounter,1));
 game.tiles['0,0'].enemies.forEach(enemy=>{enemy.hp=0});
 assert.deepEqual(E.settleBeastRewards(game)[0].lootIds,[]);
 assert.equal(game.gold,empty.gold+35);
 assert.deepEqual(game.lootDeck,empty.lootDeck);
});

test('LT078 can be drawn from E007’s actual EN025 defeat and remains stocked after the Common lineup',()=>{
 const encounter=card('EN025'),W=require('../public/enemy-world-v1074.js');
 const beastmaster=W.C.get('E007');
 assert.deepEqual([beastmaster.type,beastmaster.difficulty],['Goblin','Elite']);
 for(const [severity,result] of [[1,'LT075'],[3,'LT078']]){
  const source=fixture(encounter);
  source.lootDeck=['LT078','LT075'];
  const {game}=play(source,pending(encounter,severity));
  const enemies=game.tiles['0,0'].enemies;
  const wolf=enemies.find(enemy=>enemy.workbookId==='E020');
  const goblin=enemies.find(enemy=>enemy.workbookId===(severity===3?'E007':'E001'));
  const strike=enemy=>W.damageEnemy(game,enemy,enemy.hp,{attackerId:'Aldric',attackerKind:'hero',
   isAttack:true,weaponAttack:true,eventId:`crest-hunt-${enemy.workbookId}`});
  assert.equal(strike(wolf).defeated,true);
  assert.deepEqual(E.settleBeastRewards(game,{random:()=>0}),[]);
  assert.deepEqual(game.lootDeck,source.lootDeck);
  assert.equal(strike(goblin).defeated,true);
  const settled=E.settleBeastRewards(game,{random:()=>0});
  assert.deepEqual(settled.map(row=>row.lootIds),[[result]]);
  assert.deepEqual(game.lootDeck,source.lootDeck.filter(id=>id!==result));
  assert.equal(game.inventory.Aldric.find(row=>row.id===result).qty,1);
  assert.equal(game.gold,source.gold+35);
  assert.deepEqual(E.settleBeastRewards(game),[]);
 }
});

test('LT082 Beastmaster Hunt uses the two-copy stock only in the actual Warg lineup',()=>{
 const encounter=card('EN025'),W=require('../public/enemy-world-v1074.js');
 for(const severity of [1,3,5,7]){
  const source=fixture(encounter);source.lootDeck=['LT082','LT082'];
  source.tiles['0,0'].traits=['Warg','Cave Bear','Large Beast'];
  assert.equal(E.locationLootFilter(source.tiles['0,0'])(E.LOOT.LT082,'LT082'),false);
  const {game}=play(source,pending(encounter,severity));
  const [receipt]=Object.values(game[E.beastRewardKey]),enemies=game.tiles['0,0'].enemies;
  const hasWarg=severity===7;
  assert.equal(enemies.some(enemy=>enemy.workbookId==='E029'),hasWarg);
  assert.equal(receipt.tags.includes('Large Beast'),hasWarg);
  for(const [index,enemy] of enemies.entries()){
   const strike=W.damageEnemy(game,enemy,enemy.hp,{attackerId:'Aldric',attackerKind:'hero',isAttack:true,
    weaponAttack:true,eventId:`beast-hide-${severity}-${index}`});
   assert.equal(strike.defeated,true);
   if(index<enemies.length-1)assert.deepEqual(E.settleBeastRewards(game,{random:()=>0}),[]);
  }
  assert.deepEqual(E.settleBeastRewards(game,{random:()=>0}).map(row=>row.lootIds),[hasWarg?['LT082']:[]]);
  assert.deepEqual(game.lootDeck,hasWarg?['LT082']:source.lootDeck);
  assert.equal(game.inventory.Aldric.find(item=>item.id==='LT082')?.qty??0,Number(hasWarg));
  assert.equal(game.gold,source.gold+35);
  assert.deepEqual(E.settleBeastRewards(game,{random:()=>0}),[]);
 }
});

test('EN091 resolves only its printed choice, Health and Mirage for each Severity band',()=>{
 const c=card('EN091');
 assert.equal(c.type,'Hazard');
 for(const severity of [2,4,6,7]){
  const g=fixture(c),p=pending(c,severity);
  g.tiles['0,0'].id='L206';
  const low=severity===2,marker=severity>=5,group=severity>=7;
  const original=structuredClone(g);
  const choices=low?{'heat-mirage-discard':'1:a2'}:{};
  const result=E.resolve(g,p,choices,env);
  assert.deepEqual(g,original);
  assert.equal(result.error,undefined);
  assert.equal(result.game.hp,g.hp-Number(!low));
  assert.equal(result.game.heroRuntimeStates.Rowan.hp,g.heroRuntimeStates.Rowan.hp-Number(group));
  assert.equal(Boolean(result.game.tiles['0,0'].c56Mirage),marker);
  assert.equal(Boolean(result.game.tiles['1,0'].c56Mirage),false);
  assert.equal(result.game.actions,g.actions);
  assert.deepEqual(result.game.heroDiscard.map(card=>card.uid),low?['a2']:[]);
  assert.equal(result.game.encDiscard.at(-1).id,c.id);
  assert.match(E.resolve(result.game,p,choices,env).error,/already resolved/);
 }
 const g=fixture(c),p=pending(c,7),empty=fixture(c);
 g.heroRuntimeStates.Rowan.x=1;
 g.equipped.Aldric={Armor:'EQ085'};
 const result=E.resolve(g,p,{},env);
 assert.equal(result.game.hp,g.hp);
 assert.equal(result.game.heroRuntimeStates.Rowan.hp,g.heroRuntimeStates.Rowan.hp);
 assert.match(result.game.equipmentLoot33612.eq085Enc,/^ENC1070-/);
 const saved=structuredClone(result.game),stale=structuredClone(g);
 E.preserve(saved,stale);
 assert.equal(stale.tiles['0,0'].c56Mirage,true);
 delete saved.tiles['0,0'].c56Mirage;
 E.preserve(saved,stale);
 assert.equal(stale.tiles['0,0'].c56Mirage,undefined);
 empty.heroHand=[];
 assert.deepEqual(E.resolve(empty,pending(c,1),{},env).game.heroDiscard,[]);
 assert.match(E.resolve(g,pending(c,1),{'heat-mirage-discard':'1:made-up'},env).error,/stale choice/);
 assert.deepEqual(E.resolve(g,pending(c,1),{'heat-mirage-discard':'alternative'},env).game.heroHand,g.heroHand);
});

test('EN091 uses one normal Sunfall increase per Quest, or Round under Eclipse Pressure',()=>{
 const c=card('EN091'),g=fixture(c);
 g.campaign.c6Sunfall=6;
 assert.equal(E.heatMiragePressure(g,c,'fixed'),0);
 assert.equal(E.heatMiragePressure(g,c,'rolled'),1);
 assert.equal(E.heatMiragePressure(g,c,'rolled'),0);
 const stale=fixture(c);
 E.preserve(g,stale);
 assert.equal(E.heatMiragePressure(stale,c,'rolled'),0);
 g.round++;
 assert.equal(E.heatMiragePressure(g,c,'rolled'),0);
 g.campaign.currentQuest='Q067';
 g.campaign.c6Sunfall=4;
 assert.equal(E.heatMiragePressure(g,c,'rolled'),1);
 assert.equal(E.heatMiragePressure(g,c,'rolled'),0);
 g.round++;
 assert.equal(E.heatMiragePressure(g,c,'rolled'),1);
 const trusted=fixture(c);
 trusted.campaign.c6Sunfall=3;
 trusted.campaign.factionReputation3342={glasswrights:3};
 assert.equal(E.heatMiragePressure(trusted,c,'rolled'),0);
 assert.equal(trusted.campaign.repPerks3360.quest.Q061.glassTrustedHazard,true);
 const legacy=fixture(c);
 legacy.campaign.c6Sunfall=3;
 legacy.campaign.parity3360={quest:{Q061:{hazardQuest:true}}};
 assert.equal(E.heatMiragePressure(legacy,c,'rolled'),0);
});

test('Quiet Road offers an explicit decline even when one Hero could Rest',()=>{
 const encounter=card('EN030'),g=fixture(encounter),draw=pending(encounter,4);
 g.partyHeroes=['Aldric'];g.conditions=['Bleeding','Weakened'];
 const before=structuredClone(g);
 assert.deepEqual(E.resolve(g,draw,{},env).choice.options.map(option=>option.value),['Aldric','decline']);
 assert.match(E.resolve(g,draw,{rest:'Rowan'},env).error,/Invalid or stale choice/);
 const declined=E.resolve(g,draw,{rest:'decline'},env).game;
 assert.equal(declined.hp,8);assert.equal(declined.actions,3);
 assert.deepEqual(declined.conditions,['Bleeding','Weakened']);
 const rested=E.resolve(g,draw,{rest:'Aldric'},env).game;
 assert.equal(rested.hp,11);assert.equal(rested.actions,3);
 assert.deepEqual(rested.conditions,['Weakened']);
 assert.deepEqual(g,before);
});

test('Quiet Road applies only the printed party recovery and condition effects, with one severe-roll modifier',()=>{
 const encounter=card('EN030'),g=fixture(encounter);
 const recovered=play(g,pending(encounter,2)).game;
 assert.equal(recovered.hp,9);assert.equal(recovered.heroRuntimeStates.Rowan.hp,6);
 assert.equal(recovered.searchNextEncounterMod,undefined);
 const cleansed=play(g,pending(encounter,6),{'cleanse-hero':'Rowan'}).game;
 assert.equal(cleansed.hp,9);assert.equal(cleansed.heroRuntimeStates.Rowan.hp,6);
 assert.deepEqual(cleansed.conditions,['Weakened']);assert.deepEqual(cleansed.heroRuntimeStates.Rowan.conditions,[]);
 const high=pending(encounter,7),warned=play(g,high).game;
 assert.equal(warned.hp,10);assert.equal(warned.heroRuntimeStates.Rowan.hp,7);
 assert.equal(warned.searchNextEncounterMod,1);
 assert.match(E.resolve(warned,high,{},env).error,/already resolved/);
 assert.equal(warned.searchNextEncounterMod,1);
});

test('Quiet Road removes a Condition from the only Hero who has one',()=>{
 const encounter=card('EN030'),g=fixture(encounter);
 g.conditions=[];
 const result=play(g,pending(encounter,5)).game;
 assert.equal(result.hp,9);
 assert.equal(result.heroRuntimeStates.Rowan.hp,6);
 assert.deepEqual(result.heroRuntimeStates.Rowan.conditions,[]);
});

test('Black Squall applies its discard, ordinary Trailwise, local Gale, and unavoidable party bands',()=>{
 const W=require('../public/enemy-world-v1074.js'),squall=card('EN076'),g=fixture(squall);
 Object.assign(g.tiles['0,0'],{id:'L191',terrain:'Ruins',keywords:['Storm','Difficult']});
 g.tiles['1,0'].id='L185';
 g.equipped.Aldric={Armor:'EQ085'};
 g.heroRuntimeStates.Rowan.x=1;
 g.conditions=['Protected'];g.heroRuntimeStates.Rowan.conditions=[{name:'Barrier',remaining:2}];
 for(const [severity,choice] of [[1,{'black-squall-discard':'1:a2'}],[4,{}],[6,{}],[7,{}]]){
  const next=E.resolve(g,pending(squall,severity),choice,env).game;
  assert.equal(next.hp,8-Number(severity===7));
  assert.equal(next.heroRuntimeStates.Rowan.hp,5-Number(severity===7));
  assert.deepEqual(next.conditions,g.conditions);
  assert.deepEqual(next.heroRuntimeStates.Rowan.conditions,g.heroRuntimeStates.Rowan.conditions);
  assert.equal(Boolean(next.equipmentLoot33612?.eq085Enc),[4,6].includes(severity));
  assert.equal(next.heroDiscard.length,Number(severity===1));
  assert.equal(Boolean(next.tiles['0,0'].c56Gale),severity>=5);
  assert.equal(W.moveCost(next,'Aldric','1,0').markers.cost,Number(severity>=5));
 }
 const inland=structuredClone(g);
 inland.tiles['0,0'].keywords=[];inland.tiles['0,0'].terrain='Road';
 assert.equal(E.resolve(inland,pending(squall,6),{},env).game.tiles['0,0'].c56Gale,undefined);
 const saved=E.resolve(inland,pending(squall,7),{},env).game;
 assert.equal(saved.tiles['0,0'].c56Gale,true);
 const stale=structuredClone(inland);
 E.preserve(saved,stale);
 assert.equal(stale.tiles['0,0'].c56Gale,true);
 assert.equal(stale.tiles['0,0'].enemyGale1074,true);
 W.apply(saved,{type:'removePiece',pieceId:saved.enemyRules1074.pieces[0].id});
 E.preserve(saved,stale);
 assert.equal(stale.tiles['0,0'].c56Gale,undefined);
 inland.heroHand=[];
 const empty=E.resolve(inland,pending(squall,1),{},env).game;
 assert.equal(empty.hp,8);assert.deepEqual(empty.heroDiscard,[]);
 assert.ok(E.resolve(g,{...pending(squall,7),origin:{x:1,y:0}}, {},env).error);
});

test('Falling Starfire selects two distinct party Heroes, limits the next band to here, and bypasses protection on its top band',()=>{
 const spell=card('EN104'),g=fixture(spell);
 Object.assign(g.tiles['0,0'],{id:'L208',terrain:'Desert'});
 g.partyHeroes.push('Lyra');
 g.lyra={x:1,y:0,hp:7,actions:3,conditions:['Protected']};
 g.heroRuntimeStates.Rowan.x=1;
 g.equipped.Aldric={Armor:'EQ085'};
 const damage=(state)=>[state.hp,state.heroRuntimeStates.Rowan.hp,state.lyra.hp];
 const ordinary=E.resolve(g,pending(spell,2),{},env).game;
 assert.deepEqual(damage(ordinary),[8,5,7]);assert.ok(ordinary.equipmentLoot33612.eq085Enc);
 const n2=E.resolve(g,pending(spell,4),{},env);
 assert.deepEqual(n2.choice.options.map(option=>option.value),['Aldric','Rowan','Lyra']);
 const exact=E.resolve(g,pending(spell,4),{'starfire-target-0':'Rowan','starfire-target-1':'Lyra'},env).game;
 assert.deepEqual(damage(exact),[8,4,7]);assert.equal(S.has(exact.lyra,'Protected'),false);
 assert.ok(E.resolve(g,pending(spell,4),{'starfire-target-0':'Rowan','starfire-target-1':'Rowan'},env).error);
 const here=E.resolve(g,pending(spell,6),{},env).game;
 assert.deepEqual(damage(here),[8,5,7]);assert.ok(S.has(here.lyra,'Protected'));
 const high=E.resolve(g,pending(spell,7),{},env).game;
 assert.deepEqual(damage(high),[7,4,6]);assert.ok(S.has(high.lyra,'Protected'));
 assert.equal(high.equipmentLoot33612?.eq085Enc,undefined);
 assert.ok(high.tiles['0,0'].c56Heat);
 const stale=structuredClone(g);stale.tiles['1,0'].c56Heat=true;
 E.preserve(high,stale);
 assert.equal(stale.tiles['0,0'].c56Heat,true);
 assert.equal(stale.tiles['0,0'].enemyHeat1074,true);
 assert.equal(stale.tiles['1,0'].c56Heat,undefined);
 assert.equal(high.enemyRules1074.pieces.filter(p=>p.sourceId==='EN104'&&p.kind==='Heat').length,1);
 assert.match(E.resolve(high,pending(spell,7),{},env).error,/already resolved/);
 assert.equal(E.resolve(g,pending(spell,6),{},env).game.tiles['0,0'].c56Heat,undefined);
});

test('The regional Hazard cadence shares the first eligible roll, skips fixed draws, and resets at the printed boundaries',()=>{
 const squall=card('EN076'),undertow=card('EN084'),starfire=card('EN104'),mirage=card('EN091');
 const storm=fixture(squall);
 storm.campaign.currentQuest='Q055';
 storm.campaign.c5Doomtide=3;
 assert.equal(E.regionalPressure(storm,squall,'fixed'),0);
 assert.equal(E.regionalPressure(storm,undertow,'rolled'),1);
 assert.equal(E.regionalPressure(storm,squall,'rolled'),0);
 storm.round++;
 assert.equal(E.regionalPressure(storm,squall,'rolled'),1);
 const solar=fixture(starfire);solar.campaign.c6Sunfall=4;
 assert.equal(E.regionalPressure(solar,starfire,'fixed'),0);
 assert.equal(E.regionalPressure(solar,starfire,'rolled'),1);
 solar.round++;
 assert.equal(E.regionalPressure(solar,mirage,'rolled'),0);
 const stale=fixture(starfire);stale.campaign.c6Sunfall=4;
 E.preserve(solar,stale);
 assert.equal(E.regionalPressure(stale,starfire,'rolled'),0);
 solar.campaign.currentQuest='Q067';
 assert.equal(E.regionalPressure(solar,mirage,'rolled'),1);
 assert.equal(E.regionalPressure(solar,starfire,'rolled'),0);
 solar.round++;
 assert.equal(E.regionalPressure(solar,starfire,'rolled'),1);
 solar.round++;solar.campaign.c6Sunfall=8;
 assert.equal(E.regionalPressure(solar,starfire,'rolled'),0);
});

test('Heat Hazards apply only the printed local Scorched Road and Sandstorm Pass movement rules',()=>{
 const W=require('../public/enemy-world-v1074.js'),spell=card('EN104'),g=fixture(spell);
 Object.assign(g.tiles['0,0'],{id:'L208',terrain:'Desert'});
 g.tiles['1,0'].id='L217';
 let next=E.resolve(g,pending(spell,7),{},env).game;
 assert.equal(W.moveCost(next,'Aldric','1,0').markers.cost,0);
 next.campaign.c6Sunfall=3;
 assert.equal(W.moveCost(next,'Aldric','1,0').markers.cost,1);
 W.M.entry(next,'Aldric','0,0','1,0',W.state(next).pieces,{forced:true});
 assert.equal(W.moveCost(next,'Aldric','1,0').markers.cost,1);
 W.M.entry(next,'Aldric','0,0','1,0',W.state(next).pieces);
 assert.equal(W.moveCost(next,'Aldric','1,0').markers.cost,0);
 next.round++;
 assert.equal(W.moveCost(next,'Aldric','1,0').markers.cost,1);
 next.hero.x=1;
 const other={...pending(spell,7),origin:{x:1,y:0},encounterSerial33621:2};
 next=E.resolve(next,other,{},env).game;
 const markers=W.moveCost(next,'Aldric','0,0').markers;
 assert.deepEqual(markers.reasons.map(m=>[m.kind,m.source,m.direction]),
  [['Heat','Locations!L219','leave'],['Heat','Locations!L210','enter']]);
});

test('Undertow pauses before the next forced connection for actual First Visit and preserves the owned card',()=>{
 const H=require('../public/healing-summons-rules-33627.js'),encounter=card('EN084'),g=fixture(encounter);
 g.campaign.c5Doomtide=6;
 g.conditions=['Rooted'];
 Object.assign(g.tiles['0,0'],{id:'L173',visited:true,traits:['Difficult Terrain'],enemies:[{id:'E089',hp:3}]});
 Object.assign(g.tiles['1,0'],{id:'L172',visited:false,edges:{W:true,E:true},enc:true});
 g.tiles['2,0']={id:'L185',name:'Channel',terrain:'Sea',visited:true,enemies:[],edges:{W:true}};
 const draw=pending(encounter,1),first=E.resolve(g,draw,{},env);
 assert.equal(first.game.hero.x,1);
 assert.equal(first.game.actions,3);
 assert.deepEqual(first.game.conditions,['Rooted']);
 assert.equal(first.game.encDiscard.length,0);
 assert.deepEqual(first.result.undertow.entry,{hero:'Aldric',tileKey:'1,0'});
 assert.equal(first.game.healingEntries33627.Aldric.firstVisit1063,true);
 assert.match(E.continueUndertow(first.game,'Aldric',{serial:1}).error,/First Visit/);
 const saved=structuredClone(first.game);
 const afterDraw=structuredClone(saved);
 delete afterDraw.healingEntries33627.Aldric;
 assert.equal(E.undertowWaiting(afterDraw,E.undertow(afterDraw)),true);
 assert.match(E.continueUndertow(afterDraw,'Aldric',{serial:1}).error,/First Visit/);
 saved.tiles['1,0'].visited=true;
 H.completeEntry(saved,'Aldric',{tileKey:'1,0'},{authoritativeFirstVisit:true});
 assert.match(E.continueUndertow(saved,'Rowan',{serial:1}).error,/no longer/);
 assert.match(E.continueUndertow(saved,'Aldric',{serial:9}).error,/no longer/);
 const resume=E.continueUndertow(saved,'Aldric',{serial:1,choices:{'undertow-move-Aldric-1':'2,0'}});
 assert.equal(resume.game.hero.x,2);
 assert.equal(resume.game.actions,3);
 assert.equal(E.undertow(resume.game),null);
 assert.deepEqual(resume.game.encDiscard.map(card=>card.id),['EN084']);
 assert.match(E.continueUndertow(resume.game,'Aldric',{serial:1}).error,/no longer/);
});

test('EQ005 redirects only the selected EN084 Severity 7+ casualty from the wearer’s final Location',()=>{
 const sword=require('../public/knights-longsword-1061.js');
 const encounter=card('EN084'),g=fixture(encounter),draw=pending(encounter,7);
 g.equipped.Rowan={Weapon:'EQ005'};
 Object.assign(g.tiles['0,0'],{id:'L173',visited:true});
 Object.assign(g.tiles['1,0'],{id:'L180',visited:true,edges:{W:true}});
 const target={'undertow-damage':'Aldric'};
 assert.equal(E.resolve(g,draw,{},env).choice.key,'undertow-damage');
 assert.equal(E.resolve(g,draw,target,env).choice.key,'undertow-hold-the-line');
 assert.equal(g.hero.x,0);
 const settle=(game,answer)=>E.resolve(game,draw,{...target,'undertow-hold-the-line':answer},env).game;
 const redirected=settle(g,'redirect'),declined=settle(g,'decline');
 assert.deepEqual([redirected.hero.x,redirected.heroRuntimeStates.Rowan.x],[1,1]);
 assert.deepEqual([redirected.hp,redirected.heroRuntimeStates.Rowan.hp,redirected.heroRuntimeStates.Rowan.actions],[8,4,2]);
 assert.deepEqual([declined.hp,declined.heroRuntimeStates.Rowan.hp,declined.heroRuntimeStates.Rowan.actions],[7,5,3]);
 assert.deepEqual(sword.uses(redirected).map(({hero,victim,tile,cost})=>[hero,victim,tile,cost]),[['Rowan','Aldric','1,0',1]]);
 assert.deepEqual(redirected.encDiscard.map(row=>row.id),['EN084']);
 assert.match(E.resolve(redirected,draw,target,env).error,/already resolved/);
 const sameEncounter=structuredClone(g);
 sameEncounter[sword.field]=redirected[sword.field];
 assert.equal(E.resolve(sameEncounter,draw,target,env).game.hp,7);
 const separated=structuredClone(g);
 separated.heroRuntimeStates.Rowan.conditions=['Immovable'];
 const missed=E.resolve(separated,draw,target,env).game;
 assert.deepEqual([missed.hero.x,missed.heroRuntimeStates.Rowan.x,missed.hp,missed.heroRuntimeStates.Rowan.actions],[1,0,7,3]);
 const onlyAttack=structuredClone(g);
 onlyAttack.heroRuntimeStates.Rowan.attackOnlyActions=3;
 assert.equal(E.resolve(onlyAttack,draw,target,env).game.hp,7);
 const warded=structuredClone(g);
 warded.equipped.Aldric={Armor:'EQ085'};
 const protectedTarget=E.resolve(warded,draw,target,env).game;
 assert.equal(protectedTarget.hp,8);
 assert.match(protectedTarget.equipmentLoot33612.eq085Enc,/^ENC1070-/);
 const protectedWearer=structuredClone(g);
 protectedWearer.equipped.Rowan.Armor='EQ085';
 const protectedRedirect=settle(protectedWearer,'redirect');
 assert.deepEqual([protectedRedirect.hp,protectedRedirect.heroRuntimeStates.Rowan.hp,protectedRedirect.heroRuntimeStates.Rowan.actions],[8,5,2]);
 assert.match(protectedRedirect.heroRuntimeStates.Rowan.equipmentLoot33612.eq085Enc,/^ENC1070-/);
 const lower=E.resolve(g,pending(encounter,5),{},env).game;
 assert.deepEqual([lower.hero.x,lower.heroRuntimeStates.Rowan.x,lower.hp,lower.heroRuntimeStates.Rowan.hp],[1,1,8,5]);
 assert.deepEqual(sword.uses(lower),[]);
});

test('Undertow moves each living Hero for no Actions and separately applies one ordinary Hazard damage',()=>{
 const encounter=card('EN084'),g=fixture(encounter);
 Object.assign(g.tiles['0,0'],{id:'L173',visited:true});
 Object.assign(g.tiles['1,0'],{id:'L185',visited:true,edges:{W:true}});
 g.equipped.Aldric={Armor:'EQ085'};
 g.heroRuntimeStates.Rowan.x=1;
 const damageChoice=E.resolve(g,pending(encounter,7),{},env).choice;
 assert.equal(damageChoice.key,'undertow-damage');
 const warded=E.resolve(g,pending(encounter,7),{'undertow-damage':'Aldric'},env).game;
 assert.equal(warded.hero.x,1);assert.equal(warded.heroRuntimeStates.Rowan.x,1);
 assert.equal(warded.hp,8);assert.equal(warded.heroRuntimeStates.Rowan.hp,5);
 assert.equal(warded.actions,3);assert.equal(warded.heroRuntimeStates.Rowan.actions,3);
 assert.match(warded.equipmentLoot33612.eq085Enc,/^ENC1070-/);
 const rowan=E.resolve(g,pending(encounter,7),{'undertow-damage':'Rowan'},env).game;
 assert.equal(rowan.heroRuntimeStates.Rowan.hp,4);
 assert.equal(rowan.equipmentLoot33612?.eq085Enc,undefined);
 const blocked=structuredClone(g);blocked.heroRuntimeStates.Rowan.conditions=['Immovable'];
 blocked.tiles['1,0'].id='L172';
 assert.equal(E.resolve(blocked,pending(encounter,5),{},env).game.heroRuntimeStates.Rowan.x,1);
 const discard=E.resolve(g,pending(encounter,3),{'undertow-discard':'1:a2'},env).game;
 assert.deepEqual(discard.heroDiscard.map(card=>card.uid),['a2']);
 assert.equal(discard.heroRuntimeStates.Rowan.x,1);
});

test('EN084 settles blocked movement during paid Legendary Bastion and preserves the separate Hazard damage',()=>{
 const bastion=require('../public/aldric-legendary-bastion-1061.js'),encounter=card('EN084'),g=fixture(encounter);
 g.xp={Aldric:13500};
 g.levels={Aldric:16};
 Object.assign(g.tiles['0,0'],{id:'L173',revealed:true,visited:true});
 Object.assign(g.tiles['1,0'],{id:'L185',revealed:true,visited:false});
 assert.equal(bastion.start(g,'Aldric').cost,1);
 for(const severity of [1,7]){
  const result=E.resolve(g,pending(encounter,severity),{'undertow-damage':'Rowan'},env);
  assert.equal(result.error,undefined,severity);
  assert.ok(result.game,severity);
  const settled=result.game;
  assert.equal(settled.hero.x,0,severity);
  assert.equal(settled.heroRuntimeStates.Rowan.x,0,severity);
  assert.equal(settled.actions,2,severity);
  assert.equal(settled.hp,8,severity);
  assert.equal(settled.heroRuntimeStates.Rowan.hp,severity===7?4:5,severity);
  assert.equal(settled.tiles['1,0'].visited,false,severity);
  assert.equal(E.undertow(settled),null,severity);
  assert.deepEqual(settled.encDiscard.map(c=>c.id),['EN084']);
 }
});

test('Undertow retains Stormgate arrival pressure without crediting a voluntary Move',()=>{
 const encounter=card('EN084'),g=fixture(encounter);
 Object.assign(g.campaign,{currentQuest:'Q055',activeEvent:'WE019',c5Doomtide:6});
 g.tiles['0,0'].visited=true;
 Object.assign(g.tiles['1,0'],{id:'L185',name:'Undertow Channel',terrain:'Sea',visited:true});
 g.partyQuestItems=['LT182'];
 g.equipped.Aldric={Armor:'EQ085'};
 const result=play(g,pending(encounter,1));
 const {game}=result;
 assert.deepEqual(game.campaign.parity3360.tempest,{'tempest:1:Aldric':true,'lens:1':true});
 assert.equal(game.hero.x,0);
 assert.equal(game.hp,8);
 assert.equal(game.actions,3);
 assert.equal(game.movedTurn,undefined);
 assert.equal(game.equipmentLoot33612?.eq085Enc,undefined);
 assert.deepEqual(game.encDiscard.map(card=>card.id),['EN084']);
});

test('The Undertow owner can finish a reserved hazard after becoming Downed in its First Visit',()=>{
 const H=require('../public/healing-summons-rules-33627.js'),encounter=card('EN084'),g=fixture(encounter);
 g.tiles['0,0'].visited=true;
 Object.assign(g.tiles['1,0'],{visited:false,enc:true});
 const {game}=play(g,pending(encounter,7));
 game.hp=0;
 game.tiles['1,0'].visited=true;
 H.completeEntry(game,'Aldric',{tileKey:'1,0'},{authoritativeFirstVisit:true});
 const next=E.continueUndertow(game,'Aldric',{serial:1});
 assert.equal(next.game.hero.x,1);
 assert.equal(next.game.hp,0);
 assert.equal(next.game.heroRuntimeStates.Rowan.x,1);
 assert.equal(next.game.heroRuntimeStates.Rowan.hp,4);
 assert.deepEqual(next.game.encDiscard.map(card=>card.id),['EN084']);
});

test('Burning Cart commits the chosen paid low band and applies one ordinary terminal damage event per Hero',()=>{
 const encounter=card('EN007'),g=fixture(encounter);
 Object.assign(g.tiles['0,0'],{id:'L047',terrain:'Road'});
 g.equipped.Aldric={Armor:'EQ085'};
 const low=pending(encounter,1),price=E.resolve(g,low,{'cart-extinguish':'pay'},env);
 assert.equal(price.game.actions,2);
 assert.equal(price.game.gold,110);
 assert.equal(g.actions,3);
 const decline=E.resolve(g,low,{'cart-extinguish':'decline'},env);
 assert.equal(decline.game.gold,100);
 const noActions=structuredClone(g);noActions.actions=0;
 const blocked=E.resolve(noActions,low,{'cart-extinguish':'pay'},env);
 assert.equal(blocked.game.gold,100);
 assert.equal(blocked.game.actions,0);
 const high=play(g,pending(encounter,7)).game;
 assert.deepEqual(high.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E014','E002']);
 assert.equal(E.hazardsAt(high,'0,0').filter(token=>token.kind==='cart-fire').length,2);
 assert.deepEqual(E.settleHazardCombat(high),[]);
 high.tiles['0,0'].enemies=[];
 assert.equal(E.settleHazardCombat(high)[0].gold,25);
 assert.equal(high.hp,8);
 assert.equal(high.heroRuntimeStates.Rowan.hp,3);
 assert.equal(high.gold,125);
 assert.deepEqual(E.settleHazardCombat(high),[]);
 assert.equal(E.hazardsAt(high,'0,0').length,0);
});

test('Clearing this cart through Interact spends one general Action and awards one finite matched Loot copy',()=>{
 const encounter=card('EN007'),g=fixture(encounter);
 Object.assign(g.tiles['0,0'],{id:'L047',terrain:'Road'});g.lootDeck=['LT066','LT025'];
 const {game}=play(g,pending(encounter,3));
 const [token]=E.hazardsAt(game,'0,0');
 assert.equal(E.clearHazard(game,'Aldric',{tokenId:'forged'}).error,'Choose a current clearable hazard at your Location.');
 assert.equal(E.clearHazard(game,'Aldric',{tokenId:token.id}).cost,1);
 assert.equal(game.actions,2);
 game.tiles['0,0'].enemies=[];
 assert.equal(E.settleHazardCombat(game,{random:()=>0})[0].itemId,'LT025');
 assert.deepEqual(game.lootDeck,['LT066']);
 assert.equal(game.inventory.Aldric.find(item=>item.id==='LT025').qty,1);
 assert.equal(game.heroRuntimeStates.Rowan.hp,5);
});

test('LT077 matches the bound Burning Cart Goblin Archer after both fires and both Enemies',()=>{
 const encounter=card('EN007'),g=fixture(encounter),sealed={id:'LT077',qty:1,sealed:true};
 Object.assign(g.tiles['0,0'],{id:'L047',terrain:'Road'});
 g.lootDeck=['LT066','LT077',sealed];
 const high=play(g,pending(encounter,7)).game;
 const [fire,secondFire]=E.hazardsAt(high,'0,0');
 const [firestarter,archer]=high.tiles['0,0'].enemies;
 assert.deepEqual([firestarter.workbookId,archer.workbookId],['E014','E002']);
 assert.equal(E.clearHazard(high,'Aldric',{tokenId:fire.id}).cost,1);
 const missedFire=structuredClone(high);
 missedFire.tiles['0,0'].enemies=[];
 assert.equal(E.settleHazardCombat(missedFire)[0].itemId,undefined);
 assert.deepEqual(missedFire.lootDeck,g.lootDeck);
 assert.equal(E.clearHazard(high,'Aldric',{tokenId:secondFire.id}).cost,1);
 high.tiles['0,0'].enemies=[archer];
 assert.deepEqual(E.settleHazardCombat(high),[]);
 assert.deepEqual(high.lootDeck,g.lootDeck);
 high.tiles['0,0'].enemies=[];
 const exhausted=structuredClone(high);
 exhausted.lootDeck=['LT066',sealed];
 assert.equal(E.settleHazardCombat(exhausted)[0].itemId,undefined);
 assert.deepEqual(exhausted.lootDeck,['LT066',sealed]);
 const [reward]=E.settleHazardCombat(high,{random:()=>0});
 assert.equal(reward.itemId,'LT077');
 assert.equal(reward.gold,25);
 assert.deepEqual(high.lootDeck,['LT066',sealed]);
 assert.deepEqual(high.inventory.Aldric,[...g.inventory.Aldric,{kind:'loot',id:'LT077',key:'loot:LT077',qty:1}]);
 assert.deepEqual(E.settleHazardCombat(high),[]);

 for(const severity of [3,5]){
  const lower=play(g,pending(encounter,severity)).game;
  for(const token of E.hazardsAt(lower,'0,0'))assert.equal(E.clearHazard(lower,'Aldric',{tokenId:token.id}).cost,1);
  // A board Goblin Archer outside this Encounter never qualifies its lower reward.
  lower.tiles['0,0'].enemies=[{...archer,roomEnemyId3301:'unrelated-archer'}];
  const [reward]=E.settleHazardCombat(lower,{random:()=>0});
  assert.equal(reward.itemId,undefined);
  assert.equal(reward.gold,25);
  assert.deepEqual(lower.lootDeck,g.lootDeck);
 }
});

test('LT075 matches only the bound Burning Cart Goblin Raider after the fire and fight',()=>{
 const encounter=card('EN007'),g=fixture(encounter),sealed={id:'LT075',qty:1,sealed:true};
 Object.assign(g.tiles['0,0'],{id:'L047',name:'Merchant Caravan',terrain:'Road',traits:['Outdoor','Caravan']});
 g.lootDeck=['LT066','LT075',sealed];
 const game=play(g,pending(encounter,3)).game;
 const [raider]=game.tiles['0,0'].enemies;
 assert.equal(raider.workbookId,'E001');
 const [fire]=E.hazardsAt(game,'0,0');
 const missedFire=structuredClone(game);
 missedFire.tiles['0,0'].enemies=[];
 assert.equal(E.settleHazardCombat(missedFire)[0].itemId,undefined);
 assert.deepEqual(missedFire.lootDeck,g.lootDeck);

 assert.equal(E.clearHazard(game,'Aldric',{tokenId:fire.id}).cost,1);
 assert.deepEqual(E.settleHazardCombat(game),[]);
 assert.deepEqual(game.lootDeck,g.lootDeck);
 game.tiles['0,0'].enemies=[];
 const legacy=structuredClone(game);
 const [legacyReceipt]=Object.values(legacy.printedHazardCombat1070);
 delete legacyReceipt.burningCartLootTags;
 const wrongEncounter=structuredClone(legacy);
 wrongEncounter.activeEncounter320.token='another-encounter';
 assert.equal(E.settleHazardCombat(wrongEncounter)[0].itemId,undefined);
 assert.deepEqual(wrongEncounter.lootDeck,g.lootDeck);
 assert.equal(E.settleHazardCombat(legacy,{random:()=>0})[0].itemId,'LT075');
 assert.deepEqual(legacy.lootDeck,['LT066',sealed]);
 const exhausted=structuredClone(game);
 exhausted.lootDeck=['LT066',sealed];
 assert.equal(E.settleHazardCombat(exhausted)[0].itemId,undefined);
 assert.deepEqual(exhausted.lootDeck,['LT066',sealed]);
 const [reward]=E.settleHazardCombat(game,{random:()=>0});
 assert.equal(reward.itemId,'LT075');
 assert.equal(reward.gold,25);
 assert.deepEqual(game.lootDeck,['LT066',sealed]);
 assert.deepEqual(game.inventory.Aldric,[...g.inventory.Aldric,{kind:'loot',id:'LT075',key:'loot:LT075',qty:1}]);
 assert.deepEqual(E.settleHazardCombat(game),[]);

 for(const severity of [5,7]){
  const otherRoster=play(g,pending(encounter,severity)).game;
  for(const token of E.hazardsAt(otherRoster,'0,0')){
   assert.equal(E.clearHazard(otherRoster,'Aldric',{tokenId:token.id}).cost,1);
  }
  otherRoster.tiles['0,0'].enemies=[{...raider,roomEnemyId3301:'unrelated-raider'}];
  assert.equal(E.settleHazardCombat(otherRoster)[0].itemId,undefined);
  assert.deepEqual(otherRoster.lootDeck,g.lootDeck);
 }
});

test('Broken Bridge room requires each authenticated choice and its party payment remains an alternative',()=>{
 const encounter=card('EN010'),g=fixture(encounter);
 const p={...pending(encounter,3),kind:'encounter'};
 assert.equal(E.recordHazardOwnerChoice(g,p,'Elara','action'),false);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','action'),false);
 const missing=E.resolve(g,p,{'bridge-Aldric':'action','bridge-Rowan':'action'},{...env,room:true});
 assert.match(missing.error,/Waiting for Rowan/);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','damage'),true);
 const outcome=E.resolve(g,p,{'bridge-Aldric':'action','bridge-Rowan':'action'},{...env,room:true}).game;
 assert.equal(outcome.encounterNextActionPenalty1070,1);
 assert.equal(outcome.heroRuntimeStates.Rowan.hp,4);
 assert.equal(outcome.heroRuntimeStates.Rowan.encounterNextActionPenalty1070,undefined);
 const paid=E.resolve(g,pending(encounter,5),{'bridge-supplies':'gold'},env).game;
 assert.equal(paid.gold,85);
 assert.equal(paid.heroRuntimeStates.Rowan.hp,5);
});

test('Flooded Crossing crosses safely at Severity 1–2 and gives each Hero their own damage roll at Severity 3–4',()=>{
 const encounter=card('EN021'),g=fixture(encounter);
 Object.assign(g.tiles['0,0'],{id:'L004',terrain:'Forest',keywords:['River']});
 g.heroRuntimeStates.Rowan.x=1;
 for(const [severity,seed,rolls,damage] of [
  [1,'Flooded Crossing',[],[0,0]],[2,'EN021',[],[0,0]],
  [3,'Flooded Crossing',[1,6],[1,0]],[4,'EN021',[3,1],[0,1]],
 ]){
  const opened={...pending(encounter,severity),effectSeed1070:seed};
  const outcome=E.resolve(g,opened,{},env);
  assert.equal(outcome.error,undefined);
  assert.deepEqual(outcome.result.messages.filter(line=>/ rolls /.test(line)),
   ['Aldric','Rowan'].slice(0,rolls.length).map((hero,index)=>hero+' rolls '+rolls[index]+'.'));
  assert.deepEqual([g.hp-outcome.game.hp,g.heroRuntimeStates.Rowan.hp-outcome.game.heroRuntimeStates.Rowan.hp],damage);
  assert.deepEqual([outcome.game.actions,outcome.game.heroRuntimeStates.Rowan.actions],[3,3]);
  assert.deepEqual(outcome.game.encDiscard.map(card=>card.id),['EN021']);
  assert.deepEqual(outcome.game.lootDeck,g.lootDeck);
  assert.equal(outcome.game.gold,g.gold);
  assert.equal(E.hazardFollowUp(outcome.game),undefined);
  assert.match(E.resolve(outcome.game,opened,{},env).error,/already resolved/);
 }
});

test('Flooded Crossing commits only a volunteered physical Rope and arms its follow-up at the real end of the encounter round',()=>{
 const encounter=card('EN021'),g=fixture(encounter),p={...pending(encounter,5),kind:'encounter'};
 g.inventory.Rowan=[{id:'LT025',key:'loot:LT025',kind:'loot',qty:2}];
 assert.match(E.resolve(g,p,{'crossing-rope':'Rowan'},{...env,room:true}).error,/Invalid or stale/);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','offer'),true);
 const roped=E.resolve(g,p,{'crossing-rope':'Rowan'},{...env,room:true}).game;
 assert.equal(roped.inventory.Rowan[0].qty,1);
 assert.deepEqual(roped.lootDiscard,['LT025']);
 assert.equal(roped.heroRuntimeStates.Rowan.hp,5);
 assert.equal(roped.heroRuntimeStates.Rowan.x,0);
 assert.equal(roped.heroRuntimeStates.Rowan.actions,3);
 assert.equal(g.inventory.Rowan[0].qty,2);
 const high=play({...g,round:6},pending(encounter,7)).game;
 assert.deepEqual(high.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E027']);
 assert.equal(S.has(high,'Slowed'),true);
 assert.equal(S.has(high.heroRuntimeStates.Rowan,'Slowed'),true);
 assert.deepEqual(high.encDiscard,[]);
 const prompt=structuredClone(high);E.settleHazardCombat(prompt,{completedRound:5});
 prompt.tiles['0,0'].enemies=[];
 E.settleHazardCombat(prompt,{completedRound:6});
 assert.equal(E.hazardFollowUp(prompt),undefined);
 assert.equal(prompt.encDiscard[0].id,'EN021');
 E.settleHazardCombat(high,{completedRound:6});
 assert.equal(E.hazardFollowUp(high),undefined);
 high.round=7;high.tiles['0,0'].enemies=[];
 E.settleHazardCombat(high);
 const next=E.hazardFollowUp(high);
 assert.equal(next.hero,'Aldric');
 assert.deepEqual(high.encDiscard,[]);
 assert.equal(E.completeHazardFollowUp(high,'invalid'),false);
 assert.equal(E.completeHazardFollowUp(high,next.id),true);
 assert.equal(E.completeHazardFollowUp(high,next.id),false);
 assert.deepEqual(high.encDiscard.map(card=>card.id),['EN021']);
});

test('A Flooded Crossing drawn by a First Visit cache cannot open that cache before its follow-up',()=>{
 const cache=require('../server/first-visit-cache-1061.js'),encounter=card('EN021'),g=fixture(encounter);
 Object.assign(g.tiles['0,0'],{id:'L010',name:'Goblin Encampment',terrain:'Forest',revealed:true});
 const opened={...pending(encounter,7),kind:'encounter',source:'First Visit',firstVisitTileKey:'0,0'};
 const outcome=play(g,opened),game=outcome.game;
 cache.bind(game,opened,outcome.result.spawned,env);
 E.settleHazardCombat(game,{completedRound:1});
 game.tiles['0,0'].enemies=[];
 E.settleHazardCombat(game);
 const entry=game.firstVisitCaches1061.entries.L010;
 assert.equal(entry.stage,'waiting');
 assert.equal(cache.settle(game,env).length,0);
 const offer=E.hazardFollowUp(game);
 assert.equal(E.completeHazardFollowUp(game,offer.id),true);
 entry.followUpSerial=2;
 entry.followUpHero='Rowan';
 assert.equal(cache.settle(game,env).length,0);
 const followUp={kind:'encounter',hero:'Rowan',card:card('EN020'),source:'Flooded Crossing Follow-up',
  firstVisitCacheLocation1061:'L010',encounterSerial33621:2};
 const resolved=cache.bind(game,followUp,[],{drawLoot:()=>null});
 assert.equal(resolved.stage,'resolved');
 assert.deepEqual(game.encDiscard.map(card=>card.id),['EN021']);
 assert.equal(cache.settle(game,env).length,0);
});


test('Bear Claw is one finite Cave Bear reward and has the ordinary 10 Gold sale price',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 const def=merchant.definition('LT081','loot');
 assert.equal(def.value,20);
 assert.equal(merchant.salePrice(def),10);
 const c=card('EN014'),initial=fixture(c),sealed={id:'LT081',qty:1,sealed:true};
 initial.lootDeck=['LT081','LT080',sealed];
 const signs=play(initial,pending(c,2)).game;
 assert.deepEqual(E.beastRewardOffers(signs,'Aldric'),[]);
 assert.deepEqual(signs.lootDeck,initial.lootDeck);
 const battle=play(initial,pending(c,3)).game;
 const [bear]=battle.tiles['0,0'].enemies;
 assert.equal(bear.workbookId,'E025');
 assert.deepEqual(E.beastRewardOffers(battle,'Aldric'),[]);
 bear.hp=0;
 E.settleBeastRewards(battle);
 const [offer]=E.beastRewardOffers(battle,'Aldric');
 assert.ok(E.claimBeastReward(battle,'Rowan',{receipt:offer.id,choice:'loot'}).error);
 const claimed=E.claimBeastReward(battle,'Aldric',{receipt:offer.id,choice:'loot'},{random:()=>0});
 assert.deepEqual(claimed.beastReward.lootIds,['LT081']);
 assert.deepEqual(battle.lootDeck,['LT080',sealed]);
 assert.ok(E.claimBeastReward(battle,'Aldric',{receipt:offer.id,choice:'loot'}).error);
});

test('Sunscar Wayglass cancels the first actual Q063 Heat Mirage marker without changing its damage',()=>{
 const c=card('EN091'),starting=fixture(c);
 Object.assign(starting.campaign,{currentQuest:'Q063',activeEvent:'WE021'});
 starting.partyQuestItems=[{id:'LT185',qty:1}];
 starting.tiles['0,0'].id='L214';
 // A lower band harms its actor but never spends the marker prevention.
 const lower=E.resolve(starting,pending(c,4),{},env).game;
 assert.equal(lower.hp,starting.hp-1);
 assert.equal(lower.enemyRules1074?.markerReceipts?.routeAid,undefined);
 const first={...pending(c,7),encounterSerial33621:2};
 const prevented=E.resolve(lower,first,{},env);
 assert.equal(prevented.error,undefined);
 assert.equal(prevented.game.tiles['0,0'].c56Mirage,undefined);
 assert.equal(prevented.game.hp,starting.hp-2);
 assert.equal(prevented.game.heroRuntimeStates.Rowan.hp,starting.heroRuntimeStates.Rowan.hp-1);
 assert.deepEqual(prevented.game.partyQuestItems,starting.partyQuestItems);
 assert.match(prevented.result.messages.join(' '),/Sunscar Wayglass ignores the first Mirage Marker/);
 const saved=JSON.parse(JSON.stringify(prevented.game));
 const incoming=structuredClone(lower),W=require('../public/enemy-world-v1074.js');
 incoming.tiles['0,0'].c56Mirage=true;
 W.preserve(saved,incoming);E.preserve(saved,incoming);
 assert.equal(incoming.tiles['0,0'].c56Mirage,undefined);
 assert.equal(incoming.enemyRules1074.markerReceipts.routeAid.item,'LT185');
 assert.match(E.resolve(incoming,first,{},env).error,/already resolved/);
 const next=E.resolve(saved,{...first,encounterSerial33621:3},{},env).game;
 assert.equal(next.tiles['0,0'].c56Mirage,true);
 assert.equal(next.hp,starting.hp-3);

 for(const entry of [[{id:'LT185',qty:0}],[]]){
  const noAid=structuredClone(starting);noAid.partyQuestItems=entry;
  assert.equal(E.resolve(noAid,pending(c,7),{},env).game.tiles['0,0'].c56Mirage,true);
 }
 starting.campaign.currentQuest='Q062';
 assert.equal(E.resolve(starting,pending(c,7),{},env).game.tiles['0,0'].c56Mirage,true);
});

for(const severity of [3,4])test('EN101 Severity '+severity+' draws two physical cards and discards the named copy with zero Lore',()=>{
 const encounter={...card('EN101'),uid:'mirage-middle-copy'},g=fixture(encounter),p=pending(encounter,severity);
 g.partyLore1058=2;
 const before=structuredClone(g),open=E.resolve(g,p,{},env);
 assert.deepEqual(open.choice?.options.map(row=>row.value),['0:a1','1:a2','2:a3','3:a4']);
 assert.equal(open.choice.key,'memory-discard');
 assert.match(E.resolve(g,p,{'memory-discard':'3:stale'},env).error,/invalid or stale choice/i);
 assert.deepEqual(g,before);
 const outcome=E.resolve(g,p,{'memory-discard':'3:a4'},env);
 assert.ok(outcome.game,outcome.error);
 assert.equal(R.balances(outcome.game).lore,2);
 assert.deepEqual(outcome.game.heroHand.map(row=>row.uid),['a1','a2','a3']);
 assert.deepEqual(outcome.game.heroDiscard.map(row=>row.uid),['a4']);
 assert.deepEqual(outcome.game.heroDeck,[]);
 assert.deepEqual(outcome.game.heroRuntimeStates.Rowan,g.heroRuntimeStates.Rowan);
 assert.deepEqual(outcome.game.encDiscard,[encounter]);
 assert.match(E.resolve(outcome.game,p,{},env).error,/already resolved/i);
});

test('EN101 Severity 1–2 still awards one Lore without cycling Hero cards',()=>{
 const encounter=card('EN101'),g=fixture(encounter);
 g.partyLore1058=2;
 const outcome=E.resolve(g,pending(encounter,2),{},env);
 assert.ok(outcome.game,outcome.error);
 assert.equal(R.balances(outcome.game).lore,3);
 assert.deepEqual(outcome.game.heroHand,g.heroHand);
 assert.deepEqual(outcome.game.heroDeck,g.heroDeck);
});

test('EN101 7+ holds the physical card and releases it with Lore only for the bound Mirage Stalker defeat',()=>{
 const World=require('../public/enemy-world-v1074.js');
 const Sources=require('../public/party-resource-sources-v1058.js');
 const encounter={...card('EN101'),uid:'mirage-original-copy'};
 const g=fixture(encounter);
 const p=pending(encounter,7);
 const oldDiscard={...card('EN091'),uid:'unrelated-discard'};
 g.encDiscard=[oldDiscard];
 g.partyLore1058=0;
 const bystander={...env.makeEnemy('E110'),hp:1,roomEnemyId3301:'unrelated-mirage-stalker'};
 g.tiles['0,0'].enemies=[bystander];
 const stale=structuredClone(g);
 const resolved=E.resolve(g,p,{},env);
 assert.equal(resolved.error,undefined);
 const game=resolved.game,uid=resolved.result.spawned[0].roomEnemyId,battle=game.partyResourceSources1058.battles[1];
 assert.deepEqual(g,stale);
 assert.deepEqual(battle.card,encounter);
 assert.deepEqual(battle.remaining,[uid]);
 assert.deepEqual(game.encDiscard,[oldDiscard]);
 assert.equal(R.balances(game).lore,0);
 assert.equal(World.find(game,uid).en.hp,13);
 const attack={attackerKind:'hero',attackerId:'Aldric',isAttack:true,melee:true,damageType:'Physical'};
 assert.equal(World.damageEnemy(game,World.find(game,bystander.roomEnemyId3301).en,4,attack).defeated,true);
 assert.equal(R.balances(game).lore,0);
 assert.deepEqual(game.encDiscard,[oldDiscard]);
 assert.deepEqual(battle.remaining,[uid]);
 assert.equal(World.damageEnemy(game,World.find(game,uid).en,6,attack).defeated,false);
 assert.deepEqual(game.partyResourceSources1058.battles[1].remaining,[uid]);
 assert.equal(R.balances(game).lore,0);
 const reopened=JSON.parse(JSON.stringify(game));
 const target=World.find(reopened,uid).en;
 assert.equal(World.damageEnemy(reopened,target,20,attack).defeated,true);
 assert.equal(R.balances(reopened).lore,1);
 assert.deepEqual(reopened.encDiscard,[oldDiscard,encounter]);
 assert.deepEqual(reopened.partyResourceSources1058.battles,{});
 const replay=Sources.combat(reopened,[{enemyId:uid,hpBefore:1,hpAfter:0,removed:true}]);
 assert.equal(replay.granted,0);
 assert.deepEqual(reopened.encDiscard,[oldDiscard,encounter]);
 assert.equal(R.balances(reopened).lore,1);
});

test('EN101 held physical copy survives a stale room projection with premature deck or discard custody',()=>{
 const Sources=require('../public/party-resource-sources-v1058.js');
 const encounter={...card('EN101'),uid:'authoritative-held-mirage'};
 const nextCard={...card('EN091'),uid:'next-unrelated-copy'};
 const previousCard={...card('EN091'),uid:'discarded-unrelated-copy'};
 const g=fixture(encounter),resolved=E.resolve(g,pending(encounter,7),{},env);
 const authoritative=resolved.game,proposed=structuredClone(authoritative);
 authoritative.encDeck=[nextCard];
 authoritative.encDiscard=[previousCard];
 proposed.encDeck=[encounter,nextCard];
 proposed.encDiscard=[previousCard,encounter];
 delete proposed.partyResourceSources1058;
 Sources.preserve(authoritative,proposed);
 assert.deepEqual(proposed.encDeck,[nextCard]);
 assert.deepEqual(proposed.encDiscard,[previousCard]);
 assert.deepEqual(proposed.partyResourceSources1058.battles[1].card,encounter);
});

test('EN101 old saves with an already discarded physical copy still award only one victory Lore',()=>{
 const World=require('../public/enemy-world-v1074.js');
 const encounter={...card('EN101'),uid:'old-mirage-discard'};
 const g=fixture(encounter),resolved=E.resolve(g,pending(encounter,7),{},env);
 assert.equal(resolved.error,undefined);
 const game=resolved.game,uid=resolved.result.spawned[0].roomEnemyId;
 delete game.partyResourceSources1058.battles[1].card;
 game.encDiscard=[encounter];
 game.partyLore1058=0;
 const enemy=World.find(game,uid).en;
 assert.equal(World.damageEnemy(game,enemy,20,{attackerKind:'hero',attackerId:'Aldric',isAttack:true,melee:true}).defeated,true);
 assert.equal(R.balances(game).lore,1);
 assert.deepEqual(game.encDiscard,[encounter]);
 assert.deepEqual(game.partyResourceSources1058.battles,{});
});

test('Mirage City still offers its separately printed Sunscar Wayglass discard or damage protection',()=>{
 const c=card('EN101'),g=fixture(c),p=pending(c,5);
 g.partyQuestItems=[{id:'LT185',qty:1}];
 const exact=E.resolve(g,p,{},env);
 assert.equal(exact.choice?.key,'mirage-ignore-Aldric');
 const continued=E.resolve(g,p,{'mirage-ignore-Aldric':'yes'},env);
 assert.equal(continued.choice?.key,'memory-Rowan');
 const resolved=play(g,p,{'mirage-ignore-Aldric':'yes'});
 assert.equal(resolved.game.hp,g.hp);
 assert.equal(resolved.game.heroHand.length,g.heroHand.length);
 assert.equal(resolved.game.heroRuntimeStates.Rowan.hand.length,g.heroRuntimeStates.Rowan.hand.length-1);
 assert.deepEqual(resolved.game.partyQuestItems,g.partyQuestItems);
 assert.equal(resolved.game.enemyRules1074?.markerReceipts?.routeAid,undefined);
});

test('Arrows of the Dead uses the printed Ambush roster and only its first canonical arrival can spend the Ward',()=>{
 const Ward=require('../public/arcane-ward-1061.js'),Snare=require('../public/snare-rules-33622.js');
 const encounter=card('EN040'),wardCard={id:'H004-019',uid:'arrows-ward',name:'Arcane Ward',speed:'Action',cost:2};
 const outcomes=[['E041'],['E041','E041'],['E041','E041','E040'],['E041','E041','E044']];
 for(const [index,roster] of outcomes.entries()){
  const g=fixture(encounter);
  g.partyHeroes.push('Vaelis');
  (g.heroRuntimeStates??={}).Vaelis={x:0,y:0,hp:4,actions:3,hand:[wardCard],discard:[],conditions:[]};
  const tile=g.tiles['0,0'];tile.enemies.push({...env.makeEnemy('E041'),enemyUid1074:'original-archer'});
  assert.equal(Ward.place(g,'Vaelis',{cardUid:wardCard.uid,tileKey:'0,0'},{turnHero:'Vaelis',commandId:'arrows-ward-play'}).cost,2);
  Snare.arm(g,'0,0','Rowan','existing-snare');
  const draw=pending(encounter,1+index*2),before=JSON.stringify(g);
  const result=E.resolve(g,draw,{},env);
  assert.equal(result.error,undefined);
  assert.equal(JSON.stringify(g),before);
  const after=result.game,units=after.tiles['0,0'].enemies;
  assert.deepEqual(units.map(enemy=>[enemy.enemyId,enemy.hp]),[['E041',9],...roster.map((id,i)=>[id,env.makeEnemy(id).hp-(i===0?4:0)])]);
  assert.equal(S.has(units[1],'Rooted'),true);
  assert.equal(after.tiles['0,0'].snare32526,undefined);
  assert.equal(Ward.active(after).triggers,1);
  assert.equal(Ward.active(after).roundTriggered,g.round);
  const second=E.resolve(after,{...draw,encounterSerial33621:2},{},env);
  assert.equal(second.error,undefined);
  assert.equal(second.game.tiles['0,0'].enemies.at(-roster.length).hp,9);
  assert.equal(Ward.active(second.game).triggers,1);
  assert.match(E.resolve(after,draw,{},env).error,/already resolved/);
  const loot=[];
  const drawLoot=(game,hero,tile)=>{loot.push([hero,tile.id]);return 'LT002'};
  assert.deepEqual(E.settleHazardCombat(after,{drawLoot}),[]);
  after.tiles['0,0'].enemies=units.slice(0,1);
  assert.equal(E.settleHazardCombat(after,{drawLoot})[0].itemId,'LT002');
  assert.deepEqual(loot,[['Aldric',tile.id]]);
  assert.deepEqual(E.settleHazardCombat(after,{drawLoot}),[]);
 }
});

test('Arrows of the Dead charges the party once for its first voluntary Move and expires with its own Encounter',()=>{
 const W=require('../public/enemy-world-v1074.js'),encounter=card('EN040'),start=fixture(encounter);
 Object.assign(start.tiles['0,0'],{id:'L082',revealed:true});
 Object.assign(start.tiles['1,0'],{id:'L080',revealed:true});
 const low=play(start,pending(encounter,4)).game,high=play(start,pending(encounter,5)).game;
 assert.equal(W.moveCost(low,'Aldric','1,0').cost,0);
 const receipt=Object.values(high.printedHazardCombat1070)[0];
 const expected={ids:[receipt.id],cost:1,road:false};
 assert.deepEqual(W.moveCost(high,'Aldric','1,0',{moveAction:true}).arrows,expected);
 assert.deepEqual(W.moveCost(high,'Rowan','1,0',{free:true,moveAction:true}).arrows,expected);
 assert.equal(W.moveCost(high,'Aldric','1,0',{forced:true}).cost,0);
 assert.equal(W.moveCost(high,'Aldric','1,0',{arrowsMove:false}).cost,0);
 assert.equal(W.heroMoved(high,'Rowan','0,0',{arrowsMove:expected}),false);
 assert.equal(W.moveUnit(high,{type:'moveHero',targetId:'Aldric',toKey:'1,0',forced:true}),true);
 assert.equal(receipt.firstMove,undefined);
 const stale=structuredClone(high);
 const moved=E.arrowsMove(high,'0,0','1,0');
 high.heroRuntimeStates.Rowan.x=1;high.heroRuntimeStates.Rowan.actions-=moved.cost;
 W.heroMoved(high,'Rowan','0,0',{arrowsMove:moved});
 assert.deepEqual(receipt.firstMove,{hero:'Rowan',round:1});
 assert.equal(W.moveCost(high,'Aldric','0,0',{moveAction:true}).cost,0);
 assert.equal(high.heroRuntimeStates.Rowan.actions,2);
 E.preserve(high,stale);
 assert.deepEqual(E.arrowsMoveState(stale),{[receipt.id]:receipt.firstMove});
 stale.round++;
 assert.equal(W.moveCost(stale,'Aldric','0,0').cost,0);
 const road=play(start,pending(encounter,5)).game;road.tiles['0,0'].id='L052';
 const waiver=W.moveCost(road,'Aldric','1,0',{moveAction:true}).arrows;
 assert.equal(waiver.cost,0);assert.equal(waiver.road,true);
 road.hero.x=1;W.heroMoved(road,'Aldric','0,0',{arrowsMove:waiver});
 assert.equal(road.tiles['0,0'].royalHighwayRound1063,1);
 assert.equal(W.moveCost(road,'Rowan','1,0',{moveAction:true}).cost,0);
 const dead=play(start,pending(encounter,7)).game;dead.tiles['0,0'].enemies=[];
 assert.equal(W.moveCost(dead,'Aldric','1,0').cost,0);
});

test('An Ambush charges only the first Hero in Elara’s native two-Hero Move',()=>{
 const H=require('../public/healing-summons-rules-33627.js'),encounter=card('EN040'),start=fixture(encounter);
 Object.assign(start.tiles['0,0'],{id:'L082',revealed:true});
 Object.assign(start.tiles['1,0'],{id:'L080',revealed:true,visited:true});
 const g=play(start,pending(encounter,5)).game;
 g.tiles['0,1']={id:'L079',name:'Forgotten Crypt',revealed:true,edges:{N:1},enemies:g.tiles['0,0'].enemies.splice(0)};
 g.tiles['0,0'].edges.S=1;
 g.partyHeroes.push('Elara');g.activeHero='Elara';g.actions=0;
 g.heroRuntimeStates.Elara={x:0,y:0,hp:6,maxHp:10,actions:2,conditions:[],
  hand:[{id:'H003-016',uid:'shepherd-first-ambush',cost:1,speed:'Action'}],deck:[],discard:[]};
 const result=H.playCard(g,'Elara',{cardId:'H003-016',cardUid:'shepherd-first-ambush',tileKey:'1,0',allyHero:'Aldric',healHero:'Aldric'});
 assert.equal(result.error,undefined,result.error);
 assert.equal(g.heroRuntimeStates.Elara.x,1);assert.equal(g.hero.x,1);
 assert.equal(g.heroRuntimeStates.Elara.actions,0);assert.equal(g.actions,0);
 assert.deepEqual(Object.values(E.arrowsMoveState(g)),[{hero:'Elara',round:1}]);
});

test('Evasive Maneuver pays the first Ambush Move and leaves the Armor choice independent',()=>{
 const E041=card('EN040'),before=fixture(E041);
 before.partyHeroes.push('Lyra');
 before.lyra={x:0,y:0,hp:6,maxHp:8,actions:2,conditions:[]};
 const physical={id:'H002-007',uid:'held-evasive',cost:1,speed:'Reaction',name:'Evasive Maneuver'};
 before.lyraHand=[physical];before.lyraDiscard=[];
 Object.assign(before.tiles['0,0'],{id:'L082',revealed:true,visited:true});
 Object.assign(before.tiles['1,0'],{id:'L084',revealed:true,visited:true});
 const fight=play(before,pending(E041,5)).game;
 fight.tiles['0,1']={id:'L079',name:'Forgotten Crypt',revealed:true,visited:true,edges:{N:1},enemies:fight.tiles['0,0'].enemies.splice(0)};
 fight.tiles['0,0'].edges.S=1;
 const blocked=structuredClone(fight);blocked.lyra.conditions=['Rooted'];
 assert.deepEqual(E.arrowsEvasiveChoices(blocked,physical.uid).map(row=>row.id),['armor']);
 blocked.lyra.conditions=[];blocked.lyra.actions=1;
 assert.deepEqual(E.arrowsEvasiveChoices(blocked,physical.uid).map(row=>row.id),['armor']);
 assert.deepEqual(E.arrowsEvasiveChoices(fight,'a-different-card'),[]);
 const options=E.arrowsEvasiveChoices(fight,physical.uid),move=options.find(row=>row.id==='move:1,0');
 assert.equal(move?.cost,2);
 const ready=E.arrowsMoveState(fight);
 assert.deepEqual(Object.values(ready),[null]);
 assert.equal(E.applyArrowsEvasive(fight,physical.uid,{...move,cost:1}),null);
 assert.deepEqual(E.arrowsMoveState(fight),ready);
 const armor=structuredClone(fight);
 assert.deepEqual(E.applyArrowsEvasive(armor,physical.uid,options[0]),{beforeActions:2,afterActions:1,to:null});
 assert.deepEqual(E.arrowsMoveState(armor),ready);
 assert.deepEqual(E.applyArrowsEvasive(fight,physical.uid,move),{beforeActions:2,afterActions:0,to:'1,0'});
 assert.equal(fight.lyra.x,1);
 assert.deepEqual(fight.lyraHand,[]);assert.deepEqual(fight.lyraDiscard,[physical]);
 assert.deepEqual(Object.values(E.arrowsMoveState(fight)),[{hero:'Lyra',round:1}]);
 assert.equal(E.applyArrowsEvasive(fight,physical.uid,move),null);
});

test('Ordinary Evasive Maneuver offers only legal branches and consumes one physical saved-Action Reaction',()=>{
 const game=fixture(card('EN040')),physical={id:'H002-007',uid:'ordinary-evasive',cost:1,speed:'Reaction',name:'Evasive Maneuver'};
 game.partyHeroes.push('Lyra');game.lyra={x:0,y:0,hp:8,maxHp:8,actions:1,conditions:[],stealth:false};
 game.lyraHand=[physical];game.lyraDiscard=[];
 Object.assign(game.tiles['0,0'],{id:'L082',visited:true,revealed:true});
 Object.assign(game.tiles['1,0'],{id:'L084',visited:true,revealed:true});
 assert.deepEqual(E.arrowsMoveState(game),{});
 const choices=(state,options)=>E.arrowsReactionChoices(state,'Lyra',physical.uid,0,options);
 assert.deepEqual(choices(game).map(row=>[row.id,row.cost]),[['armor',1],['move:1,0',1]]);
 game.tiles['1,0'].visited=false;
 assert.deepEqual(choices(game).map(row=>row.id),['armor']);
 assert.deepEqual(choices(game,{includeUnvisited:true}).map(row=>row.id),['armor','move:1,0']);
 game.tiles['1,0'].visited=true;
 game.tiles['0,0'].enemies=[{hp:3}];
 assert.deepEqual(choices(game).map(row=>row.id),['armor']);
 game.tiles['0,0'].enemies=[];game.lyra.conditions=['Rooted'];
 assert.deepEqual(choices(game).map(row=>row.id),['armor']);
 game.lyra.conditions=['Stunned'];assert.deepEqual(choices(game),[]);
 game.lyra.conditions=[];game.lyra.attackOnlyActions=1;assert.deepEqual(choices(game),[]);
 delete game.lyra.attackOnlyActions;
 for(const optionId of ['armor','move:1,0']){
  const trial=structuredClone(game),option=choices(trial).find(row=>row.id===optionId),to=option.to||null;
  assert.deepEqual(E.applyArrowsEvasive(trial,physical.uid,option),{beforeActions:1,afterActions:0,to});
  assert.equal(trial.lyra.x,to?1:0);assert.equal(trial.lyra.stealth,false);
  assert.deepEqual(trial.lyraHand,[]);assert.deepEqual(trial.lyraDiscard,[physical]);
  assert.equal(E.applyArrowsEvasive(trial,physical.uid,option),null);
 }
});

test('Ordinary Sidestep offers exact paid legal moves without an Arrows Encounter',()=>{
 const game=fixture(card('EN040'));
 const physical={id:'H015-014',uid:'ordinary-sidestep',cost:1,speed:'Reaction',name:'Sidestep'};
 game.partyHeroes.push('Lucien');
 const lucien={x:0,y:0,hp:6,maxHp:10,actions:2,conditions:[],hand:[physical],deck:[],discard:[]};
 game.heroRuntimeStates.Lucien=lucien;
 Object.assign(game.tiles['0,0'],{id:'L053',visited:true,revealed:true});
 Object.assign(game.tiles['1,0'],{id:'L052',name:'King’s Road',visited:true,revealed:true});
 assert.deepEqual(E.arrowsMoveState(game),{});
 const choices=options=>E.arrowsReactionChoices(game,'Lucien',physical.uid,0,options);
 assert.deepEqual(choices().map(row=>[row.id,row.cost]),[['move:1,0',1]]);
 game.tiles['1,0'].visited=false;
 assert.deepEqual(choices(),[]);
 assert.deepEqual(choices({includeUnvisited:true}).map(row=>row.id),['move:1,0']);
 game.tiles['1,0'].visited=true;
 game.tiles['1,0'].edges.W={blocked:true};
 assert.deepEqual(choices(),[]);
 game.tiles['1,0'].edges.W=1;
 lucien.conditions=['Rooted'];
 assert.deepEqual(choices(),[]);
 lucien.conditions=[];
 const [approved]=choices();
 assert.equal(E.applyArrowsReaction(game,'Lucien',physical.uid,{...approved,to:'2,0'}),null);
 assert.equal(lucien.actions,2);
 assert.deepEqual(lucien.hand,[physical]);
 assert.deepEqual(E.applyArrowsReaction(game,'Lucien',physical.uid,approved),{beforeActions:2,afterActions:1,to:'1,0'});
 assert.deepEqual([lucien.x,lucien.y],[1,0]);
 assert.deepEqual(lucien.hand,[]);
 assert.deepEqual(lucien.discard,[physical]);
 assert.deepEqual(E.arrowsMoveState(game),{});
});

test('Sidestep requires the exact held card and pays the first voluntary Move to a visited Location',()=>{
 const W=require('../public/enemy-world-v1074.js'),ambush=card('EN040'),before=fixture(ambush);
 const physical={id:'H015-014',uid:'lucien-sidestep',cost:1,speed:'Reaction',name:'Sidestep'};
 before.partyHeroes.push('Lucien');
 before.heroRuntimeStates.Lucien={x:0,y:0,hp:6,maxHp:10,actions:2,conditions:[],hand:[physical],deck:[],discard:[]};
 Object.assign(before.tiles['0,0'],{id:'L082',revealed:true,visited:true});
 Object.assign(before.tiles['1,0'],{id:'L084',revealed:true,visited:true});
 const fight=play(before,pending(ambush,5)).game;
 fight.tiles['0,1']={id:'L079',revealed:true,visited:true,edges:{N:1},enemies:fight.tiles['0,0'].enemies.splice(0)};
 fight.tiles['0,0'].edges.S=1;
 const choices=()=>E.arrowsReactionChoices(fight,'Lucien',physical.uid);
 const lucien=fight.heroRuntimeStates.Lucien;
 assert.deepEqual(E.arrowsReactionChoices(fight,'Lucien','stale-physical-card'),[]);
 assert.deepEqual(E.arrowsReactionChoices(fight,'Lyra',physical.uid),[]);
 lucien.conditions=['Rooted'];
 assert.deepEqual(choices(),[]);
 lucien.conditions=[];lucien.actions=1;
 assert.deepEqual(choices(),[]);
 lucien.actions=2;fight.tiles['1,0'].visited=false;
 assert.deepEqual(choices().map(choice=>choice.id),['move:0,1']);
 fight.tiles['1,0'].visited=true;
 const move=choices().find(choice=>choice.to==='1,0');
 assert.equal(move.cost,2);
 assert.equal(E.applyArrowsReaction(fight,'Lucien',physical.uid,{...move,cost:1}),null);
 assert.deepEqual(Object.values(E.arrowsMoveState(fight)),[null]);
 assert.deepEqual(E.applyArrowsReaction(fight,'Lucien',physical.uid,move),{beforeActions:2,afterActions:0,to:'1,0'});
 assert.equal(lucien.x,1);
 assert.deepEqual(lucien.hand,[]);assert.deepEqual(lucien.discard,[physical]);
 assert.deepEqual(Object.values(E.arrowsMoveState(fight)),[{hero:'Lucien',round:1}]);
 assert.equal(W.moveCost(fight,'Aldric','1,0',{moveAction:true}).cost,0);
 assert.equal(E.applyArrowsReaction(fight,'Lucien',physical.uid,move),null);
});

test('Smoke Bomb applies Stealth before quoting its optional paid route and leaves EN040 armed on Stay',()=>{
 const ambush=card('EN040'),before=fixture(ambush),hero='Lyra';
 const physical={id:'H002-008',uid:'lyra-smoke',cost:1,speed:'Reaction',name:'Smoke Bomb'};
 before.partyHeroes.push(hero);
 before.lyra={x:0,y:0,hp:6,maxHp:8,actions:2,conditions:[],stealth:false};
 before.lyraHand=[physical];before.lyraDiscard=[];
 Object.assign(before.tiles['0,0'],{id:'L082',revealed:true,visited:true});
 Object.assign(before.tiles['1,0'],{id:'L084',revealed:true,visited:true});
 const fight=play(before,pending(ambush,5)).game;
 assert.ok(fight.tiles['0,0'].enemies.some(enemy=>enemy.hp>0));
 const choices=()=>E.arrowsReactionChoices(fight,hero,physical.uid);
 assert.deepEqual(E.arrowsReactionChoices(fight,hero,'stale-smoke'),[]);
 assert.deepEqual(E.arrowsEvasiveChoices(fight,physical.uid),[]);
 const options=choices(),stay=options.find(choice=>choice.id==='stay'),move=options.find(choice=>choice.id==='move:1,0');
 assert.equal(stay.cost,1);assert.equal(move.cost,2);
 assert.equal(fight.lyra.stealth,false);
 assert.deepEqual(Object.values(E.arrowsMoveState(fight)),[null]);
 fight.lyra.conditions=['Rooted'];
 assert.deepEqual(choices().map(choice=>choice.id),['stay']);
 fight.lyra.conditions=[];
 fight.lyra.actions=1;
 assert.deepEqual(choices().map(choice=>choice.id),['stay']);
 fight.lyra.actions=2;
 assert.equal(E.applyArrowsReaction(fight,hero,physical.uid,{...move,cost:1}),null);
 const stayed=structuredClone(fight);
 assert.deepEqual(E.applyArrowsReaction(stayed,hero,physical.uid,stay),{beforeActions:2,afterActions:1,to:null});
 assert.equal(stayed.lyra.stealth,true);assert.equal(stayed.lyra.x,0);
 assert.deepEqual(stayed.lyraHand,[]);assert.deepEqual(stayed.lyraDiscard,[physical]);
 assert.deepEqual(Object.values(E.arrowsMoveState(stayed)),[null]);
 assert.deepEqual(E.applyArrowsReaction(fight,hero,physical.uid,move),{beforeActions:2,afterActions:0,to:'1,0'});
 assert.equal(fight.lyra.stealth,true);assert.equal(fight.lyra.x,1);
 assert.deepEqual(fight.lyraHand,[]);assert.deepEqual(fight.lyraDiscard,[physical]);
 assert.deepEqual(Object.values(E.arrowsMoveState(fight)),[{hero,round:1}]);
 assert.equal(E.applyArrowsReaction(fight,hero,physical.uid,move),null);
});

for(const [id,name] of [['H002-008','Smoke Bomb'],['H002-011','Acrobatic Escape']])
test(`${name} qualifies Woodland Clearing’s First Visit only with earned Hidden Trail and no prior Enemy`,()=>{
 const Trail=require('../public/hotfix-rules-v1067.js'),F=require('../public/first-visit-rules-v1061.js');
 const escape=id==='H002-011',hit={before:8,after:5};
 const game=fixture(card('EN028')),physical={id,uid:'trail-lyra-reaction',cost:1,speed:'Reaction',name};
 Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
 game.partyHeroes.push('Lyra');game.lyra={x:0,y:0,hp:escape?hit.after:8,maxHp:8,actions:2,conditions:[],stealth:false};
 game.lyraHand=[physical];game.lyraDiscard=[];
 Object.assign(game.tiles['0,0'],{id:'L001',name:'Forest Path',visited:true,revealed:true});
 Object.assign(game.tiles['1,0'],{id:'L003',name:'Woodland Clearing',visited:false,revealed:true,enc:true});
 game.encDeck=[card('EN002')];game.encDiscard=[card('EN028')];
 game.forceNextEncounterSeverity320=1;
 const quote=()=>E.arrowsReactionChoices(game,'Lyra',physical.uid);
 const noMove=[escape?'stealth':'stay'];
 assert.deepEqual(quote().map(row=>row.id),noMove);
 assert.equal(Trail.hiddenTrail(game,7,null).changed,true);
 game.tiles['1,0'].enemies.push({hp:1});
 assert.deepEqual(quote().map(row=>row.id),noMove);
 game.tiles['1,0'].enemies=[];
 const options=quote(),move=options.find(row=>row.id==='move:1,0'),before=structuredClone(game);
 assert.ok(move?.firstVisit,'the legal connected Move may spend the earned Trail');
 assert.equal(Trail.hiddenTrailPending(game),true);assert.equal(game.tiles['1,0'].visited,false);assert.deepEqual(F.rows(game),{});
 assert.equal(E.applyArrowsReaction(game,'Lyra',physical.uid,{...move,firstVisit:undefined},{hit}),null);
 if(escape){
  assert.equal(E.applyArrowsReaction(game,'Lyra',physical.uid,move,{hit:{before:5,after:5}}),null);
  assert.equal(E.applyArrowsReaction(game,'Lyra',physical.uid,move,{hit:{before:5,after:0}}),null);
 }
 assert.deepEqual(game,before);
 const paid=E.applyArrowsReaction(game,'Lyra',physical.uid,move,{hit});
 assert.deepEqual(paid,{beforeActions:2,afterActions:1,to:'1,0',firstVisit:move.firstVisit,
  ...(escape?{reduced:1,beforeHealth:8,afterHealth:6}:{})});
 assert.equal(Trail.hiddenTrailPending(game),false);assert.equal(game.forceNextEncounterSeverity320,undefined);
 assert.equal(game.tiles['1,0'].visited,true);assert.equal(game.lyra.x,1);assert.equal(game.lyra.stealth,!escape);
 assert.equal(game.lyra.hp,escape?6:8);
 assert.deepEqual(F.rows(game).L003,{id:'L003',key:'1,0',hero:'Lyra',stage:'ready',round:1,starting:false,arrived:true});
 assert.deepEqual(game.encDeck,before.encDeck);assert.deepEqual(game.encDiscard,before.encDiscard);
 assert.deepEqual(game.lyraDiscard,[physical]);
 assert.equal(E.settleLyraTrailFirstVisit(game,paid.firstVisit),false);
});

test('Acrobatic Escape reduces an actual positive Health loss by one and chooses exactly one legal benefit',()=>{
 const game=fixture(card('EN040')),uid='actual-escape';
 const held={id:'H002-011',uid,cost:1,speed:'Reaction',name:'Acrobatic Escape'};
 game.partyHeroes.push('Lyra');game.lyra={x:0,y:0,hp:3,maxHp:8,actions:1,conditions:[],stealth:false};
 game.lyraHand=[held];game.lyraDiscard=[];
 Object.assign(game.tiles['0,0'],{id:'L082',revealed:true,visited:true,enemies:[]});
 Object.assign(game.tiles['1,0'],{id:'L084',revealed:true,visited:true,enemies:[]});
 const options=E.arrowsReactionChoices(game,'Lyra',uid);
 const [stealth,move]=options;assert.deepEqual(options.map(option=>option.id),['stealth','move:1,0']);
 const before=structuredClone(game);
 assert.equal(E.applyArrowsReaction(game,'Lyra',uid,stealth,{hit:{before:3,after:3}}),null);
 assert.equal(E.applyArrowsReaction(game,'Lyra',uid,stealth,{hit:{before:4,after:2}}),null);
 assert.deepEqual(game,before);
 const moved=structuredClone(game),hit={before:6,after:3};
 assert.deepEqual(E.applyArrowsReaction(moved,'Lyra',uid,move,{hit}),{beforeActions:1,afterActions:0,to:'1,0',reduced:1,beforeHealth:6,afterHealth:4});
 assert.equal(moved.lyra.x,1);assert.equal(moved.lyra.hp,4);assert.equal(moved.lyra.stealth,false);
 assert.equal(E.applyArrowsReaction(moved,'Lyra',uid,stealth,{hit}),null);
 game.tiles['0,0'].enemies=[{hp:6}];
 assert.deepEqual(E.arrowsReactionChoices(game,'Lyra',uid).map(option=>option.id),['stealth']);
 assert.equal(E.applyArrowsReaction(game,'Lyra',uid,stealth,{hit}).reduced,1);
 assert.equal(game.lyra.stealth,true);assert.equal(game.lyra.hp,4);assert.equal(game.lyra.x,0);
 assert.deepEqual(game.lyraDiscard,[held]);assert.deepEqual(game.lyraHand,[]);
});

test('SD090 waits while the late Flooded Crossing prepares and resolves the exact follow-up',()=>{
 const search=require('../public/search-travel-gold-1061.js'),crossing=card('EN021'),g=fixture(crossing);
 g.gold=100;
 const opened={...pending(crossing,7),kind:'encounter',source:'Search Card',encounterSerial33621:1};
 assert.equal(search.link(g,opened,'SD090'),true);
 const outcome=play(g,opened),game=outcome.game,spawned=outcome.result.spawned;
 assert.equal(search.bind(game,opened,spawned).registered,true);
 E.settleHazardCombat(game,{completedRound:game.round});
 game.round++;
 const snake=game.tiles['0,0'].enemies[0];
 search.recordDefeats(game,[{enemyId:snake.roomEnemyId3301,hpBefore:snake.hp,hpAfter:0}]);
 game.tiles['0,0'].enemies=[];
 assert.deepEqual(search.settle(game),[]);
 E.settleHazardCombat(game);
 assert.deepEqual(search.settle(game),[]);
 const offer=E.hazardFollowUp(game);
 const follow={kind:'encounter',hero:'Aldric',card:card('EN030'),source:'Flooded Crossing Follow-up',encounterSerial33621:2};
 assert.equal(search.continueWith(game,offer.serial,follow),true);
 assert.equal(E.completeHazardFollowUp(game,offer.id),true);
 assert.deepEqual(search.settle(game),[]);
 assert.equal(game.gold,100);
 assert.equal(search.bind(game,follow,[]).award.amount,25);
 assert.equal(game.gold,125);
 assert.deepEqual(search.settle(game),[]);
});

test('Shamanic Totem uses the printed four bands, one party Attack penalty, and its bound combat award',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const encounter=card('EN018'),before=fixture(encounter);
 const low=play(before,pending(encounter,2)).game;
 assert.equal(low.gold,before.gold+10);
 assert.equal(low.actions,before.actions);
 assert.deepEqual(low.tiles['0,0'].enemies,[]);
 assert.deepEqual(low.encDiscard.map(card=>card.id),['EN018']);
 assert.match(low.adventureLog.join('\n'),/Destroy the Totem/);
 for(const [level,roster] of [[3,['E005']],[4,['E005']],[5,['E005','E001','E001']],[6,['E005','E001','E001']],[7,['E017','E005','E001']]]){
  const {game}=play(before,pending(encounter,level));
  const enemies=game.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId),roster);
  assert.equal(game.gold,before.gold);
  assert.deepEqual(game.encDiscard,[]);
  const [receipt]=E.shamanicTotemAttack(game);
  assert.ok(receipt);
  assert.deepEqual(E.settleHazardCombat(game),[]);
  assert.deepEqual(E.shamanicTotemAttack(game),[receipt],'a preview does not consume the first Attack');
  game.heroRuntimeStates.Rowan.conditions=['Weakened','Burning'];
  const enemy=enemies[0];
  W.damageEnemy(game,enemy,0,{attackerId:'Rowan',isAttack:false});
  assert.deepEqual(E.shamanicTotemAttack(game),[receipt]);
  W.damageEnemy(game,enemy,0,{attackerId:'Rowan',isAttack:true,attackerKind:'hero'});
  assert.deepEqual(E.shamanicTotemAttack(game),[],'the first completed Attack counts even for zero damage');
  W.damageEnemy(game,enemy,1,{attackerId:'Aldric',isAttack:true,attackerKind:'hero'});
  assert.deepEqual(E.shamanicTotemAttack(game),[]);
  const saved=JSON.parse(JSON.stringify(game));
  assert.deepEqual(E.shamanicTotemAttack(saved),[]);
  saved.round++;
  assert.deepEqual(E.shamanicTotemAttack(saved),[receipt]);
  const [earlier,...others]=saved.tiles['0,0'].enemies;
  others.forEach(enemy=>W.damageEnemy(saved,enemy,enemy.hp,{attackerId:'Aldric',isAttack:false}));
  saved.tiles['1,0'].enemies=[earlier];
  saved.tiles['0,0'].enemies=[];
  assert.deepEqual(E.settleHazardCombat(saved),[],'the living bound Enemy can move without clearing the Totem');
  earlier.hp=0;
  const [award]=E.settleHazardCombat(saved);
  assert.deepEqual(award,{id:receipt,cardId:'EN018',gold:25,hero:'Aldric',name:'Shamanic Totem',cleansed:['Aldric','Rowan']});
  assert.equal(saved.gold,before.gold+25);
  assert.deepEqual(saved.conditions,[]);
  assert.deepEqual(saved.heroRuntimeStates.Rowan.conditions,['Burning']);
  assert.deepEqual(saved.lootDeck,before.lootDeck);
  assert.deepEqual(saved.encDiscard.map(card=>card.id),['EN018']);
  assert.deepEqual(E.settleHazardCombat(saved),[]);
  assert.deepEqual(E.shamanicTotemAttack(saved),[]);
 }
});

test('Forest Shrine heals the entire living party, cleanses the selected Condition, and defers only its own expiry',()=>{
 const shrine=card('EN020'),before=fixture(shrine);
 before.heroRuntimeStates.Rowan.conditions=['Guarded','Burning'];
 before.heroRuntimeStates.Rowan.x=1;
 const low=play(before,pending(shrine,2)).game;
 assert.deepEqual([low.hp,low.heroRuntimeStates.Rowan.hp],[9,6]);
 assert.deepEqual(low.heroRuntimeStates.Rowan.conditions,['Guarded','Burning']);
 const cleanse=pending(shrine,4);
 const chooseHero=E.resolve(before,cleanse,{},env);
 assert.deepEqual(chooseHero.choice.options.map(row=>row.value),['Aldric','Rowan']);
 const chooseCondition=E.resolve(before,cleanse,{'cleanse-hero':'Rowan'},env);
 assert.deepEqual(chooseCondition.choice.options.map(row=>row.value),['Guarded','Burning']);
 assert.match(E.resolve(before,cleanse,{'cleanse-hero':'Elara','cleanse':'Guarded'},env).error,/stale choice/);
 const cleansed=play(before,cleanse,{'cleanse-hero':'Rowan',cleanse:'Guarded'}).game;
 assert.deepEqual(cleansed.heroRuntimeStates.Rowan.conditions,['Burning']);
 assert.deepEqual(cleansed.conditions,['Weakened']);
 assert.equal(cleansed.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp);
 const medium=play(before,pending(shrine,6)).game;
 assert.deepEqual([medium.hp,medium.heroRuntimeStates.Rowan.hp],[10,7]);
 assert.equal(medium.campaign.forestShrineInspired1070,undefined);
 const earned=play(before,pending(shrine,7)).game;
 assert.deepEqual([earned.hp,earned.heroRuntimeStates.Rowan.hp],[10,7]);
 for(const h of earned.partyHeroes)assert.ok(S.has(S.body(earned,h),'Inspired'));
 assert.deepEqual(Object.keys(earned.campaign.forestShrineInspired1070).sort(),['Aldric','Rowan']);
 for(const result of [low,cleansed,medium,earned]){
  assert.deepEqual(result.encDiscard.map(row=>row.id),['EN020']);
  assert.deepEqual(result.lootDeck,before.lootDeck);
  assert.equal(result.gold,before.gold);
  assert.equal(result.actions,before.actions);
 }
 S.expireRound(earned,1);
 assert.equal(S.has(earned,'Inspired'),true);
 const saved=JSON.parse(JSON.stringify(earned)),next=fixture(shrine);
 next.conditions=['Inspired'];
 S.recordApplication(next,'Inspired',{round:1});
 next.heroRuntimeStates.Rowan.conditions=[];
 E.preserveForestShrine(saved,next);
 assert.deepEqual(next.campaign.forestShrineInspired1070,saved.campaign.forestShrineInspired1070);
 assert.deepEqual(E.setupForestShrine(saved,next),['Aldric','Rowan']);
 assert.equal(next.campaign.forestShrineInspired1070,undefined);
 assert.equal(S.has(next.heroRuntimeStates.Rowan,'Inspired'),true);
 S.expireRound(next,1);
 assert.equal(S.has(next.heroRuntimeStates.Rowan,'Inspired'),false);
 assert.equal(S.has(next,'Inspired'),true,'the Shrine does not remove an independent Inspired grant');
 assert.deepEqual(E.setupForestShrine(next,fixture(shrine)),[]);
 const replaced=fixture(shrine);
 replaced.conditions=[];replaced.heroRuntimeStates.Rowan.conditions=[];
 assert.deepEqual(E.setupForestShrine(saved,replaced,['Rowan']),['Aldric']);
 S.remove(saved,'Inspired');
 assert.deepEqual(E.setupForestShrine(saved,fixture(shrine)),['Rowan'],'an earlier removal ends that Hero’s Shrine source');
});

test('Forest Shrine remains queued across a finished World Event until the next Quest actually begins',()=>{
 const events=require('../public/world-event-chain-rules-33627.js'),shrine=card('EN020');
 const before=fixture(shrine);
 Object.assign(before.campaign,{currentQuest:'Q001',activeEvent:'WE001'});
 const earned=play(before,pending(shrine,7)).game;
 const finished={event:'WE001',quest:'Q001',outcome:'Completed',day:3};
 Object.assign(earned.campaign,{downtime:true,day:4,history:[finished],lastQuestOutcome:finished,
  questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Available'}});
 const advanced=events.advance(earned,{id:'SHRINE-NEW-WORLD-EVENT',baseRevision:8,fromEvent:'WE001',fromQuest:'Q001',questEpoch33626:0},
  {actor:'Aldric',isHost:true,revision:8});
 assert.equal(advanced.error,undefined);
 assert.equal(advanced.game.campaign.activeEvent,'WE002');
 assert.equal(advanced.game.campaign.downtime,true);
 assert.deepEqual(advanced.game.campaign.forestShrineInspired1070,earned.campaign.forestShrineInspired1070);
 const q004=fixture(shrine);
 Object.assign(q004.campaign,{...advanced.game.campaign,downtime:false});
 assert.deepEqual(E.setupForestShrine(advanced.game,q004),['Aldric','Rowan']);
 S.expireRound(q004,1);
 assert.equal(S.has(q004,'Inspired'),false);
 assert.equal(q004.campaign.forestShrineInspired1070,undefined);
});

test('Forest Shrine recovery belongs to the Location and retains the Heroes’ ordinary recovery restrictions',()=>{
 const shrine=card('EN020'),g=fixture(shrine);
 g.partyHeroes=['Elara','Rowan'];
 g.activeHero='Elara';
 g.heroRuntimeStates.Elara={hp:5,maxHp:10,actions:3,x:0,y:0,conditions:['Diseased'],deck:[],hand:[],discard:[]};
 g.heroRuntimeStates.Rowan.hp=3;
 g.equipped.Elara={Weapon:'EQ065'};
 const result=play(g,{...pending(shrine,5),hero:'Elara'}).game;
 assert.equal(result.heroRuntimeStates.Elara.hp,6,'Diseased still reduces recovery');
 assert.equal(result.heroRuntimeStates.Rowan.hp,5,'Elara’s Staff augments her own healing, not the Shrine');
});

test('Wolf Rider Sweep uses four authored rosters, an exact Hidden exception, and no second activation that Round',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const sweep=card('EN023'),before=fixture(sweep);
 before.heroRuntimeStates.Rowan.x=1;
 const rogue={...env.makeEnemy('E002'),enemyId:'E002'};
 for(const [severity,expected] of [[1,['E013']],[2,['E013']],[3,['E013']],[4,['E013']],
  [5,['E013','E004']],[6,['E013','E004']],[7,['E013','E013','E004']]]){
  const saved=structuredClone(before);
  saved.tiles['1,0'].enemies.push(structuredClone(rogue));
  const {game}=play(saved,pending(sweep,severity)),riders=game.tiles['0,0'].enemies;
  assert.deepEqual(riders.map(enemy=>enemy.workbookId),expected);
  const first=riders[0],printed=env.makeEnemy('E013');
  assert.equal(first.hp,printed.hp-Number(severity<=2));
  assert.equal(first.max,printed.max,'starting damage is not lower maximum Health');
  assert.deepEqual(game.encDiscard,[]);
  assert.equal(game.gold,before.gold);
  const seen=[];
  while(E.pendingWolfRiderSweep(game)){
   const next=E.pendingWolfRiderSweep(game),actor=W.find(game,next.targetUid).en;
   assert.equal(E.wolfRiderActivated(game,actor),false);
   seen.push(actor.workbookId);
   E.recordWolfRiderActivation(game,next);
   assert.equal(E.wolfRiderActivated(game,actor),true);
   assert.equal(actor.activatedRound,1);
  }
  assert.deepEqual(seen,severity>=5?expected:[]);
  assert.equal(E.wolfRiderActivated(game,game.tiles['1,0'].enemies[0]),false);
  game.round++;
  assert.ok(riders.every(enemy=>!E.wolfRiderActivated(game,enemy)));
  for(const enemy of riders.slice(1))enemy.hp=0;
  assert.deepEqual(E.settleHazardCombat(game),[]);
  first.hp=0;
  const [reward]=E.settleHazardCombat(game);
  assert.equal(reward.gold,30);assert.equal(game.gold,before.gold+30);
  assert.deepEqual(game.encDiscard.map(card=>card.id),['EN023']);
  assert.deepEqual(game.lootDeck,before.lootDeck);
  assert.deepEqual(E.settleHazardCombat(game),[]);
 }
 for(const [conditions,blocked] of [[['Hidden'],true],[['Stealth'],false]]){
  const party=structuredClone(before);
  party.heroRuntimeStates.Rowan.conditions=conditions;
  const {game}=play(party,pending(sweep,7));
  assert.equal(!!E.pendingWolfRiderSweep(game),!blocked);
  assert.deepEqual(game.heroRuntimeStates.Rowan.conditions,conditions);
 }
});

test('Wolf Rider Sweep scales only the printed ordinary Goblin Scouts for one to four Heroes',()=>{
 const W=require('../public/enemy-world-v1074.js'),sweep=card('EN023');
 for(const size of [1,2,3,4])for(const severity of [2,4,6,7]){
  const saved=fixture(sweep);
  saved.partyHeroes=['Aldric','Rowan','Elara','Vaelis'].slice(0,size);
  for(const hero of ['Elara','Vaelis'])saved.heroRuntimeStates[hero]={x:1,y:0,hp:8,actions:3,conditions:[]};
  const {game}=play(saved,pending(sweep,severity));
  const riderCount=severity>=7?2:1,scoutCount=severity>=5?size-1:0;
  const roster=[...Array(riderCount).fill('E013'),...Array(scoutCount).fill('E004')];
  assert.deepEqual(game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),roster,`${size} Heroes at Severity ${severity}`);
  assert.equal(game.tiles['0,0'].enemies[0].hp,env.makeEnemy('E013').hp-Number(severity===2));
  const activations=game.enemyRules1074?.pending||[];
  assert.deepEqual(activations.map(job=>W.find(game,job.targetUid).en.workbookId),severity>=5?roster:[]);
 }
});

function screeBones(severity){
 const scree=card('EN046'),game=fixture(scree),p={...pending(scree,severity),kind:'encounter'};
 const Battlefield=require('../public/battlefield-support-v1071.js');
 const shield={id:'H014-012',uid:'scree-shield',name:'Bone Shield',cost:1,speed:'Reaction'};
 const interpose={id:'H014-013',uid:'scree-interpose',name:'Dead Interpose',cost:1,speed:'Reaction'};
 game.partyHeroes.push('Mordren');game.levels={Mordren:2};
 game.heroRuntimeStates.Mordren={x:0,y:0,hp:8,maxHp:8,actions:2,conditions:[],hand:[shield,interpose],deck:[],discard:[]};
 game.tiles['0,0'].terrain='Mountain';
 for(let i=0;i<2;i++)assert.ok(Battlefield.place(game,'0,0'));
 const [wounded,healthy]=Battlefield.pieces(game);Battlefield.damage(game,wounded.id,1);
 return {game,p,Battlefield,shield,interpose,wounded,healthy};
}

test('EN046 offers every eligible victim before simultaneous damage and spends only Mordren’s chosen cards and Servants',()=>{
 const {game,p,Battlefield,shield,interpose,wounded,healthy}=screeBones(7),room={...env,room:true};
 const before=structuredClone(game);
 assert.deepEqual(E.hazardOwnerOptions(game,p,'Aldric'),[]);
 const possible=E.hazardOwnerOptions(game,p,'Mordren');
 assert.ok(possible.some(option=>option.label.startsWith('Aldric · Dead Interpose')));
 assert.ok(possible.some(option=>option.label.startsWith('Rowan · Dead Interpose')));
 assert.ok(possible.some(option=>option.label.startsWith('Mordren · Bone Shield')));
 const legacy=E.resolve(game,p,{},room);
 assert.ok(legacy.screePending1071);assert.deepEqual(game,before);
 p.screeBoneProtection1071=legacy.screePending1071;
 const first=possible.find(option=>option.label.startsWith('Aldric · Dead Interpose')&&option.label.includes('2/2 Health'));
 assert.equal(E.recordHazardOwnerChoice(game,p,'Aldric',first.value),false);
 assert.equal(E.recordHazardOwnerChoice(game,p,'Mordren',first.value),true);
 const remaining=E.hazardOwnerOptions(game,p,'Mordren');
 assert.ok(remaining.every(option=>!option.label.includes('Dead Interpose')&&!option.label.includes('2/2 Health')));
 const second=remaining.find(option=>option.label.startsWith('Mordren · Bone Shield'));
 assert.equal(E.recordHazardOwnerChoice(game,p,'Mordren',second.value),true);
 assert.deepEqual(E.hazardOwnerOptions(game,p,'Mordren'),[]);
 assert.deepEqual(game,before,'saved owner choices reserve no paid resources before resolution');
 const out=E.resolve(game,p,{},room);
 assert.ok(out.game,out.error);
 assert.equal(out.game.hp,8);
 assert.equal(out.game.heroRuntimeStates.Mordren.hp,8);
 assert.equal(out.game.heroRuntimeStates.Rowan.hp,3);
 assert.equal(out.game.heroRuntimeStates.Mordren.actions,0);
 assert.deepEqual(out.game.heroRuntimeStates.Mordren.discard,[interpose,shield]);
 assert.deepEqual(Battlefield.pieces(out.game),[]);
 assert.deepEqual(out.game.boneRetired1071,[healthy.id,wounded.id]);
 assert.equal(E.hazardsAt(out.game,'0,0').length,1);
 assert.equal(out.game.encDiscard.filter(row=>row.id==='EN046').length,1);
 assert.match(E.resolve(out.game,p,{},room).error,/already resolved/);
});

test('EN046 severity 1 waits to offer Dead Interpose until Aldric chooses damage rather than discarding',()=>{
 const {game,p,interpose}=screeBones(1),room={...env,room:true};
 assert.deepEqual(E.hazardOwnerOptions(game,p,'Mordren'),[]);
 const prompt=E.resolve(game,p,{},room).choice;
 assert.equal(prompt.key,'scree');
 const discard=prompt.options.find(row=>row.value!=='alternative');
 const defended=E.resolve(game,p,{scree:discard.value},room);
 assert.ok(defended.game,defended.error);assert.equal(defended.game.heroDiscard.length,1);
 const awaiting=E.resolve(game,p,{scree:'alternative'},room);
 assert.equal(awaiting.screePending1071.damageChosen,true);
 p.screeBoneProtection1071=awaiting.screePending1071;
 const choices=E.hazardOwnerOptions(game,p,'Mordren');
 assert.ok(choices.every(option=>!option.label.includes('Bone Shield')&&!option.label.startsWith('Rowan')));
 const choice=choices.find(option=>option.label.includes('Dead Interpose'));
 assert.ok(E.recordHazardOwnerChoice(game,p,'Mordren',choice.value));
 const out=E.resolve(game,p,{},room);
 assert.ok(out.game,out.error);assert.equal(out.game.hp,8);
 assert.deepEqual(out.game.heroRuntimeStates.Mordren.discard,[interpose]);
 assert.equal(out.game.heroDiscard.length,0);
});

for(const {id,terrain,flag,marker} of [
 {id:'EN083',terrain:['Coast','Storm'],flag:'c5BeaconRestored',marker:'Gale'},
 {id:'EN102',terrain:['Solar','Desert'],flag:'c6DawnBeaconRestored',marker:'Mirage'},
]){
 test(id+' uses either printed terrain keyword and skips a mismatched physical draw',()=>{
  const M=require('../public/merchant-terrain-rules-33627.js');
  const physical=card(id);
  assert.equal(M.eligibleEncounterIndex([physical,card('EN001')],{terrain:'Urban'}),1);
  assert.equal(M.eligibleEncounterIndex([physical],{terrain:'Forest'}),-1);
  for(const keyword of terrain){
   assert.equal(M.eligibleEncounterIndex([physical],{terrain:keyword}),0);
   assert.equal(M.eligibleEncounterIndex([physical],{terrain:'Ruins',traits:[keyword]}),0);
  }
 });
 test(id+' grants authored recipients in each Severity band and clears one marker only after restoration',()=>{
  const W=require('../public/enemy-world-v1074.js'),physical=card(id);
  const bands=[
   {severity:1,choices:{'boon-hero':'Lyra'},statuses:{Lyra:'Guarded'}},
   {severity:3,choices:{'boon-hero':'Rowan'},statuses:{Rowan:'Inspired'}},
   {severity:5,choices:{'boon-0':'Lyra','boon-1':'Rowan','boon-status-Lyra':'Inspired','boon-status-Rowan':'Guarded'},statuses:{Lyra:'Inspired',Rowan:'Guarded'}},
   {severity:7,choices:{'boon-status-Aldric':'Inspired','boon-status-Rowan':'Guarded','boon-status-Lyra':'Inspired'},statuses:{Aldric:'Inspired',Rowan:'Guarded',Lyra:'Inspired'}},
  ];
  for(const {severity,choices,statuses} of bands)for(const restored of [false,true]){
   const g=fixture(physical);
   g.partyHeroes.push('Lyra');
   g.lyra={x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[]};
   g.campaign[flag]=restored;
   g.tiles['0,0']['c56'+marker]=true;
   for(const id of ['first-marker','second-marker'])assert.equal(W.apply(g,{type:'piece',id,key:'1,0',kind:marker,sourceId:'source-encounter'}),true);
   const p=pending(physical,severity),before=structuredClone(g);
   const out=E.resolve(g,p,restored?{...choices,['marker-'+marker]:'1,0|c56'+marker}:choices,env);
   assert.ok(out.game,JSON.stringify(out));
   assert.deepEqual(g,before);
   for(const h of g.partyHeroes){
    for(const status of ['Inspired','Guarded'])assert.equal(S.has(S.body(out.game,h),status),statuses[h]===status,h+' '+status);
   }
   assert.equal(out.game.tiles['0,0']['c56'+marker],true,'the unselected Location keeps its marker');
   assert.equal(out.game.tiles['1,0']['c56'+marker],true,'stacked marker remains');
   assert.deepEqual(out.game.enemyRules1074.pieces.map(row=>row.id),restored?['second-marker']:['first-marker','second-marker']);
   assert.deepEqual(out.game.encDiscard.map(c=>c.id),[id]);
   assert.match(E.resolve(out.game,p,choices,env).error,/already resolved/);
  }
 });
}

test('EN085 uses the exact four printed rosters and adjusts only Standard allies',()=>{
 const herald=card('EN085'),terrain=require('../public/merchant-terrain-rules-33627.js');
 const rosters=[
  [1,['E104'],null],[3,['E104','E088'],'E088'],[5,['E104','E090'],'E090'],[7,['E104','E092'],null],
 ];
 for(const [severity,printed,ordinary] of rosters)for(const size of [1,2,3,4]){
  const g=fixture(herald);
  if(size===1)g.partyHeroes.splice(1);
  for(const h of ['Mira','Elara'].slice(0,Math.max(0,size-2))){
   g.partyHeroes.push(h);g.heroRuntimeStates[h]={x:0,y:0,hp:8};
  }
  Object.assign(g.tiles['0,0'],{id:'L173',name:'Wreckers’ Beach',terrain:'Coast',revealed:true});
  g.encDeck=[];
  const p=pending(herald,severity),out=E.resolve(g,p,{},env);
  assert.equal(out.error,undefined);
  const expected=ordinary?['E104',...Array(size-1).fill(ordinary)]:printed;
  assert.deepEqual(out.game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),expected);
  assert.equal(out.game.gold,g.gold);
  assert.deepEqual(out.game.encDiscard,[]);
  assert.deepEqual(out.game.tiles['1,0'].enemies,[]);
  for(const enemy of out.game.tiles['0,0'].enemies)assert.equal(enemy.encounterToken,out.game.activeEncounter320.token);
  assert.deepEqual(E.beastRewardOffers(out.game,'Aldric'),[]);
 }
 assert.equal(terrain.eligibleEncounterIndex([herald],{terrain:'Sea',traits:['Storm']}),0);
 assert.equal(terrain.eligibleEncounterIndex([herald],{terrain:'Coast'}),0);
 assert.equal(terrain.eligibleEncounterIndex([herald],{terrain:'Dock',traits:['Storm Coast']}),-1);
});

test('EN085 holds its physical card for the owner’s choice after every confirmed defeat',()=>{
 const W=require('../public/enemy-world-v1074.js'),herald={...card('EN085'),uid:'physical-tempest-herald'};
 const game=fixture(herald);game.lootDeck=['LT179','LT055','LT001'];
 Object.assign(game.tiles['0,0'],{id:'L173',name:'Wreckers’ Beach',terrain:'Coast',revealed:true});
 const out=E.resolve(game,pending(herald,3),{},env);
 assert.equal(out.error,undefined);
 const g=out.game,rows=g.tiles['0,0'].enemies;
 W.damageEnemy(g,rows[0],80,{attackerId:'Aldric',attackerKind:'hero',isAttack:true,damageType:'Physical'});
 assert.deepEqual(E.settleBeastRewards(g),[]);
 assert.deepEqual(E.beastRewardOffers(g,'Aldric'),[]);
 const escaped=structuredClone(g);
 escaped.tiles['0,0'].enemies.pop();
 E.settleBeastRewards(escaped);
 assert.equal(escaped.gold,game.gold);
 assert.deepEqual(E.beastRewardOffers(escaped,'Aldric'),[]);
 assert.deepEqual(escaped.encDiscard,[herald]);
 W.damageEnemy(g,rows[1],80,{attackerId:'Aldric',attackerKind:'hero',isAttack:true,damageType:'Physical'});
 E.settleBeastRewards(g);
 const [offer]=E.beastRewardOffers(g,'Aldric');
 assert.deepEqual({...offer,id:null},{id:null,name:'Tempest Herald',gold:45,loot:true});
 assert.deepEqual(E.beastRewardOffers(g,'Rowan'),[]);
 assert.equal(g.gold,game.gold);
 assert.deepEqual(g.encDiscard,[]);
 const claim={receipt:offer.id,choice:'loot'};
 assert.ok(E.claimBeastReward(g,'Rowan',claim).error);
 const gold=structuredClone(g);gold.lootDeck=['LT179','LT055'];
 assert.equal(E.beastRewardOffers(gold,'Aldric')[0].loot,false);
 assert.ok(E.claimBeastReward(gold,'Aldric',claim).error);
 assert.equal(E.claimBeastReward(gold,'Aldric',{...claim,choice:'gold'}).beastReward.gold,45);
 assert.equal(gold.gold,game.gold+45);
 assert.deepEqual(gold.encDiscard,[herald]);
 assert.deepEqual(E.claimBeastReward(g,'Aldric',claim,{random:()=>0}).beastReward.lootIds,['LT001']);
 assert.deepEqual(g.lootDeck,['LT179','LT055']);
 assert.equal(g.inventory.Aldric[0].qty,3);
 assert.deepEqual(g.encDiscard,[herald]);
 assert.ok(E.claimBeastReward(g,'Aldric',{...claim,choice:'gold'}).error);
});

test('EN052 WE010 cancellation follows ordered eligible placements and does not spend on an empty plan',()=>{
 const fracture=card('EN052'),g=fixture(fracture),p=pending(fracture,7);
 Object.assign(g.campaign,{currentQuest:'Q028',activeEvent:'WE010',c3SurveyNetworkRestored:true});
 const prior=structuredClone(g);
 assert.deepEqual(E.resolve(g,p,{},env).choice.options.map(option=>option.value).sort(),['0,-1','0,1']);
 assert.match(E.resolve(g,p,{'fracture-location-0':'-1,0'},env).error,/invalid or stale choice/i);
 assert.deepEqual(g,prior);
 const noEligible=structuredClone(g);noEligible.tiles['0,1'].faceDown=true;noEligible.tiles['0,-1'].edges.S=0;
 const empty=E.resolve(noEligible,p,{},env).game;
 assert.equal(empty.surveyFractureScope1061,undefined);
 assert.deepEqual(E.hazardsAt(empty,'-1,0'),[]);
 assert.equal(empty.gold,g.gold);
 const order={'fracture-location-0':'0,-1','fracture-location-1':'0,1'};
 assert.match(E.resolve(g,p,{'fracture-location-0':'0,-1','fracture-location-1':'0,-1'},env).error,/eligible connected Location/);
 assert.equal(E.hazardsAt(E.resolve(g,p,{'fracture-location-0':'0,-1'},env).game,'0,1').length,1);
 const settled=E.resolve(g,p,order,env).game;
 assert.equal(settled.surveyFractureScope1061,R.scope(g));
 assert.deepEqual(E.hazardsAt(settled,'0,-1'),[]);
 assert.equal(E.hazardsAt(settled,'0,1').length,1);
 assert.deepEqual(E.hazardsAt(settled,'-1,0'),[]);
 assert.equal(settled.gold,g.gold);
 assert.match(E.resolve(settled,p,order,env).error,/already resolved/);
 const stale=structuredClone(g);E.preserve(settled,stale);
 assert.equal(stale.surveyFractureScope1061,R.scope(g));
 assert.deepEqual(E.hazardsAt(stale,'0,1'),E.hazardsAt(settled,'0,1'));
 const newQuest=structuredClone(stale);newQuest.campaign.currentQuest='Q029';E.preserve(settled,newQuest);
 assert.equal(newQuest.surveyFractureScope1061,undefined);
 assert.deepEqual(E.hazardsAt(newQuest,'0,1'),[]);
});

test('EN052 Survey Network ignores one Fracture without waiving printed damage, discards, or E057',()=>{
 const fracture=card('EN052');
 for(const severity of [3,5]){
  const g=fixture(fracture),p=pending(fracture,severity);
  Object.assign(g.campaign,{currentQuest:'Q028',activeEvent:'WE010',c3SurveyNetworkRestored:true});
  const out=E.resolve(g,p,severity===3?{'fracture-discard':'alternative'}:{},env);
  assert.ok(out.game,out.error);
  assert.equal(out.game.surveyFractureScope1061,R.scope(g));
  assert.deepEqual(E.hazardsAt(out.game,'0,0'),[]);
  assert.equal(out.game.hp,g.hp-Number(severity===3));
  assert.deepEqual(Object.values(out.game.tiles).flatMap(tile=>tile.enemies.map(enemy=>enemy.workbookId)),severity===5?['E057']:[]);
  if(severity===3){
   const discarded=E.resolve(g,p,{'fracture-discard':'0:a1'},env);
   assert.ok(discarded.game,discarded.error);
   assert.equal(discarded.game.hp,g.hp);
   assert.deepEqual(discarded.game.heroDiscard.map(card=>card.uid),['a1']);
   assert.deepEqual(E.hazardsAt(discarded.game,'0,0'),[]);
  }
  assert.equal(out.game.gold,g.gold);
 }
 const otherEvent=fixture(fracture);
 Object.assign(otherEvent.campaign,{currentQuest:'Q025',activeEvent:'WE009',c3SurveyNetworkRestored:true});
 const unaffected=E.resolve(otherEvent,pending(fracture,1),{},env).game;
 assert.equal(unaffected.surveyFractureScope1061,undefined);
 assert.equal(E.hazardsAt(unaffected,'0,0').length,1);
});

test('EN035 resolves the four printed rosters only where the acting Hero is present',()=>{
 const terrain=require('../public/merchant-terrain-rules-33627.js'),quietCell=card('EN035');
 const bands=[['E035'],['E035','E035'],['E037','E035','E035'],['E046','E037','E035','E035']];
 for(const [offset,expected] of bands.entries()){
  const g=fixture(quietCell),p=pending(quietCell,1+2*offset);
  Object.assign(g.tiles['0,0'],{id:'L082',name:'Buried Plaza',terrain:'Ruins',traits:['Underground','Buried City'],revealed:true});
  g.campaign.activeEvent='WE007';
  g.campaign.currentQuest='Q020';
  assert.equal(terrain.eligibleEncounterIndex([quietCell],g.tiles['0,0']),0);
  assert.equal(terrain.terrainTravelWorldModifier(g,g.tiles['0,0']),1);
  const out=E.resolve(g,p,{},env);
  assert.ok(out.game,out.error);
  const roster=out.game.tiles['0,0'].enemies;
  assert.deepEqual(roster.map(enemy=>enemy.workbookId),expected);
  assert.deepEqual(roster.map(enemy=>enemy.roomEnemyId3301),out.result.spawned.map(row=>row.roomEnemyId));
  assert.ok(roster.every(enemy=>enemy.encounterToken===out.game.activeEncounter320.token));
  assert.equal(out.game.gold,g.gold);
  assert.deepEqual(out.game.encDiscard,[]);
  assert.equal(E.blocksSearchReward(out.game,p.encounterSerial33621),true);
  assert.equal(E.hazardBlocksFirstVisit(out.game,{encounterSerial:p.encounterSerial33621,tileKey:'0,0'}),false);
  assert.match(E.resolve(out.game,p,{},env).error,/already resolved/);
  for(const size of [1,3,4]){
   const group=structuredClone(g);
   if(size===1)group.partyHeroes.pop();
   for(const hero of ['Mira','Elara'].slice(0,Math.max(0,size-2))){
    group.partyHeroes.push(hero);
    group.heroRuntimeStates[hero]={x:0,y:0,hp:8};
   }
   const scaled=E.resolve(group,p,{},env).game;
   const expectedScaled=size===1?expected.slice(0,Math.max(1,expected.length-1)):[...expected,...Array(size-2).fill('E035')];
   assert.deepEqual(scaled.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),expectedScaled);
  }
  for(const badTile of [{revealed:false},{faceDown:true},{unrevealed:true},
   {terrain:'Underground',traits:[],id:'L076',name:'Sewer Junction'}]){
   const invalid=structuredClone(g);
   Object.assign(invalid.tiles['0,0'],badTile);
   assert.match(E.resolve(invalid,p,{},env).error,/revealed Urban, Structure, or Ruins/);
  }
  const elsewhere=structuredClone(g);
  elsewhere.hero.x=1;
  assert.match(E.resolve(elsewhere,p,{},env).error,/revealed Urban, Structure, or Ruins/);
 }
 for(const location of [{terrain:'Urban'},{terrain:'Outpost',type:'Structure'},{terrain:'Ruins'}]){
  assert.equal(terrain.eligibleEncounterIndex([quietCell],location),0);
  assert.equal(terrain.terrainTravelWorldModifier({campaign:{activeEvent:'WE007'}},location),0);
 }
 assert.equal(terrain.eligibleEncounterIndex([quietCell],{terrain:'Underground',type:'Sewer'}),-1);
});

test('EN035 solo awards the printed Evidence and WE006 Suspicion after the last assigned Enemy',()=>{
 const quietCell=card('EN035');
 const cases=[
  {quest:'Q015',event:'WE005',evidence:1,markers:0},
  {quest:'Q016',event:'WE006',evidence:1,markers:2},
  {quest:'Q016',event:'WE006',evidence:1,markers:1,testimony:true},
  {quest:'Q016',event:'WE006',evidence:1,markers:1,priorMarker:true},
  {quest:'Q016',event:'WE006',evidence:0,markers:0,saturated:true},
  {quest:'Q017',event:'WE006',evidence:0,markers:0},
  {quest:'Q020',event:'WE007',evidence:0,markers:0},
 ];
 for(const row of cases){
  const initial=fixture(quietCell);
  Object.assign(initial.tiles['0,0'],{id:'L082',name:'Buried Plaza',terrain:'Ruins',revealed:true});
  Object.assign(initial.campaign,{currentQuest:row.quest,activeEvent:row.event,
   genericQuest:{id:row.quest,flags:row.priorMarker?{we006Evidence1058:true}:{},counters:{evidence:0,suspicion:0}}});
  initial.partyEvidence1058=row.saturated?Number.MAX_SAFE_INTEGER:0;
  if(row.testimony)initial.partyQuestItems=['LT162'];
  const out=E.resolve(initial,pending(quietCell,3),{},env);
  assert.ok(out.game,out.error);
  const g=structuredClone(out.game),enemies=g.tiles['0,0'].enemies;
  assert.deepEqual(E.settleHazardCombat(g),[]);
  enemies[0].hp=0;
  assert.deepEqual(E.settleHazardCombat(g),[]);
  assert.equal(g.gold,initial.gold);
  assert.deepEqual(g.encDiscard,[]);
  enemies[1].hp=0;
  assert.deepEqual(E.settleHazardCombat(g).map(({cardId,gold})=>({cardId,gold})),[{cardId:'EN035',gold:25}]);
  assert.deepEqual(E.settleHazardCombat(g),[]);
  assert.equal(g.gold,initial.gold+25);
  assert.equal(g.activeEncounter320,null);
  assert.deepEqual(g.encDiscard,[quietCell]);
  assert.equal(g.partyEvidence1058,initial.partyEvidence1058+row.evidence);
  assert.equal(g.campaign.genericQuest.counters.suspicion,row.markers);
 }
});

test('EN035 a saved solo combat from the previous build can still award Evidence once',()=>{
 const C=require('../public/party-resource-extras-v1058.js'),quietCell=card('EN035'),g=fixture(quietCell);
 Object.assign(g.campaign,{currentQuest:'Q016',activeEvent:'WE006',genericQuest:{id:'Q016',flags:{},counters:{suspicion:0}}});
 g.activeEncounter320={id:'EN035',token:'legacy-quiet-crown-cell',reward:quietCell.reward};
 g.tiles['0,0'].enemies=[{workbookId:'E035',encounterToken:g.activeEncounter320.token,hp:1}];
 const active=g.activeEncounter320;
 assert.equal(C.quietCrownVictory(g,active.token,active).granted,0);
 g.tiles['0,0'].enemies=[];
 assert.equal(C.quietCrownVictory(g,active.token,{...active}).granted,0);
 assert.equal(C.quietCrownVictory(g,active.token,active).granted,1);
 assert.equal(C.quietCrownVictory(g,active.token,active).granted,0);
 assert.equal(g.partyEvidence1058,1);
 assert.equal(g.campaign.genericQuest.counters.suspicion,2);
});

function ironspineVanish(id,pressure=6){
 const encounter=card(id),game=fixture(encounter);
 Object.assign(game.campaign,{currentQuest:'Q025',activeEvent:'WE009',c3Instability:pressure});
 const mine=['EN046','EN049'].includes(id);
 game.tiles={
  '0,0':{id:mine?'L095':'L089',name:mine?'Outer Mine':'High Forge',terrain:mine?'Mine':'Urban',
   traits:mine?['Ironspine','Mine']:['Ironspine','Forge'],revealed:true,visited:true,enemies:[],edges:{S:1}},
  '0,1':{id:'L094',name:'Stonegate Pass',terrain:'Mountain',traits:['Ironspine','Mountain'],
   revealed:true,visited:true,enemies:[],edges:{N:1}},
 };
 game.equipped.Aldric={Accessory:['EQ108']};
 game.equippedInstances1061={Aldric:{'Accessory:0':{
  id:'EQ108',kind:'equipment',key:'equipment:EQ108',qty:1,instanceId:'physical-ironspine-cloak',
 }}};
 game.lootDeck=mine?['LT001','LT060','LT065']:['LT037','LT065'];
 return {game,encounter};
}

for(const route of [
 {id:'EN072',quest:'Q039',event:'WE013',track:'c4Blight',site:['L138','Moonherb Glade','Grove'],dest:['L136','Rootway Crossing','Forest'],
  stock:['LT031','LT055','LT058'],item:'LT058',choice:'herb-cache',cure:true},
 {id:'EN086',quest:'Q050',event:'WE017',track:'c5Doomtide',site:['L173',"Wreckers' Beach",'Coast'],dest:['L169','Breakwater','Coast'],
  stock:['LT001','LT065','LT039'],item:'LT039',choice:'wreck-cache'},
 {id:'EN098',quest:'Q061',event:'WE021',track:'c6Sunfall',site:['L207','Salt Dunes','Desert'],dest:['L208','Scorched Road','Desert'],
  stock:['LT039','LT069','LT063'],item:'LT069',choice:'wreck-cache'},
])test(`EQ108 ${route.id} surviving cache damage opens the connected Move before the printed reward`,()=>{
 const encounter=card(route.id),game=fixture(encounter),plan=pending({...encounter,uid:'physical-'+route.id},5);
 const tile=([id,name,terrain],edges)=>({id,name,terrain,revealed:true,visited:true,enemies:[],edges});
 game.tiles={'0,0':tile(route.site,{S:1}),'0,1':tile(route.dest,{N:1})};
 Object.assign(game.campaign,{currentQuest:route.quest,activeEvent:route.event,[route.track]:6});
 game.equipped.Aldric={Accessory:['EQ108']};
 game.equippedInstances1061={Aldric:{'Accessory:0':{
  id:'EQ108',kind:'equipment',key:'equipment:EQ108',qty:1,instanceId:'physical-cache-cloak',
 }}};
 game.lootDeck=[...route.stock];
 const before=structuredClone(game),wanted={[route.choice]:'material'},move={'cloak-vanish':'0,1'};
 assert.deepEqual(E.resolve(game,plan,wanted).choice?.options,[{value:'stay',label:'Stay here'},{value:'0,1',label:route.dest[1]}]);
 assert.equal(E.resolve(game,plan,move).choice.key,route.choice);
 assert.deepEqual(game,before);
 const result=E.resolve(game,plan,{...wanted,...move});
 assert.ok(result.game,result.error);
 const settled=result.game;
 assert.deepEqual(settled.hero,{x:0,y:1});
 assert.equal(settled.actions,before.actions);
 assert.equal(settled.hp,before.hp-1);
 assert.deepEqual(settled.heroRuntimeStates.Rowan,before.heroRuntimeStates.Rowan);
 assert.equal(settled.cloakVanish1061.uses.Aldric.length,1);
 assert.ok(S.has(settled,'Hidden'));
 assert.deepEqual(settled.lootDeck,route.stock.filter(id=>id!==route.item));
 assert.equal(settled.inventory.Aldric.find(row=>row.id===route.item).qty,1);
 assert.deepEqual(settled.encDiscard.map(row=>row.uid),['physical-'+route.id]);
 assert.match(E.resolve(settled,plan,{...wanted,...move}).error,/already resolved/);

 if(route.cure)game.campaign.c4FirstCureDistilled=true;else game.conditions.push('Guarded');
 const prevented=E.resolve(game,plan,wanted).game;
 assert.equal(prevented.hp,before.hp);
 assert.equal(prevented.cloakVanish1061,undefined);
 assert.deepEqual(prevented.lootDeck,settled.lootDeck);
 assert.match(E.resolve(game,plan,{...wanted,...move}).error,/requires damage/);

 delete game.campaign.c4FirstCureDistilled;
 game.conditions=before.conditions;
 game.hp=1;
 const defeated=E.resolve(game,plan,wanted).game;
 assert.equal(defeated.hp,0);
 assert.equal(defeated.cloakVanish1061,undefined);
});

test('EQ108 Falling Scree spends Vanish after the single surviving hit and before the physical Ore',()=>{
 const {game,encounter}=ironspineVanish('EN046',6),plan=pending({...encounter,uid:'physical-falling-scree'},2);
 game.lootDeck=['LT001','LT037'];
 const before=structuredClone(game),damage={scree:'alternative'},move={'cloak-vanish':'0,1'};
 assert.equal(E.resolve(game,plan).choice.key,'scree');
 assert.deepEqual(E.resolve(game,plan,damage).choice.options,[
  {value:'stay',label:'Stay here'},{value:'0,1',label:'Stonegate Pass'},
 ]);
 assert.deepEqual(game,before);
 const settled=E.resolve(game,plan,{...damage,...move});
 assert.ok(settled.game,settled.error);
 assert.deepEqual(settled.game.hero,{x:0,y:1});
 assert.equal(settled.game.actions,before.actions-1,'only the Critical Cave-In surcharge is due');
 assert.equal(settled.game.hp,before.hp-1);
 assert.equal(settled.game.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp);
 assert.ok(S.has(settled.game,'Hidden'));
 assert.equal(settled.game.cloakVanish1061.uses.Aldric.length,1);
 assert.deepEqual(E.hazardsAt(settled.game,'0,0').map(token=>token.kind),['cave-in']);
 assert.deepEqual(settled.game.lootDeck,['LT001']);
 assert.equal(settled.game.inventory.Aldric.find(row=>row.id==='LT037').qty,1);
 assert.deepEqual(settled.game.encDiscard.map(card=>card.uid),['physical-falling-scree']);
 assert.match(settled.result.messages[0],/Aldric suffers 1 damage/);
 assert.match(settled.result.messages[1],/Aldric gains Hidden/);
 assert.match(settled.result.messages.at(-1),/Aldric gains/);
 assert.match(E.resolve(settled.game,plan,{...damage,...move}).error,/already resolved/);
});

test('EQ108 Falling Scree discards, armor preventions and shifted group hits leave the narrow Vanish use untouched',()=>{
 const {game,encounter}=ironspineVanish('EN046',2),plan=pending(encounter,1);
 const alternate={scree:'alternative'},stay={'cloak-vanish':'stay'};
 const discarded=E.resolve(game,plan,{scree:'0:a1'}).game;
 assert.equal(discarded.hp,game.hp);
 assert.deepEqual(discarded.heroDiscard.map(card=>card.uid),['a1']);
 assert.equal(discarded.cloakVanish1061,undefined);
 assert.match(E.resolve(game,plan,{scree:'0:a1',...stay}).error,/requires damage/);
 game.equipped.Aldric.Armor='EQ137';
 const weathered=E.resolve(game,plan,alternate).game;
 assert.equal(weathered.hp,game.hp);
 assert.equal(weathered.armorDefense1061.rounds.EQ137,game.round);
 assert.equal(weathered.cloakVanish1061,undefined);
 delete game.equipped.Aldric.Armor;
 game.campaign.c3Instability=3;
 const shifted=E.resolve(game,plan).game;
 assert.equal(shifted.hp,game.hp-1);
 assert.equal(shifted.heroRuntimeStates.Rowan.hp,game.heroRuntimeStates.Rowan.hp-1);
 assert.equal(shifted.cloakVanish1061,undefined);
});

test('EQ108 EN049 Vanish follows an extracted reward and closes the optional legal Move',()=>{
 const {game,encounter}=ironspineVanish('EN049'),plan=pending({...encounter,uid:'physical-rich-ore'},5);
 const start=structuredClone(game),reward={'ore-reward':'material'};
 assert.equal(E.resolve(game,plan).choice.key,'ore-reward');
 assert.deepEqual(E.resolve(game,plan,reward).choice.options,[{value:'stay',label:'Stay here'},{value:'0,1',label:'Stonegate Pass'}]);
 assert.match(E.resolve(game,plan,{...reward,'cloak-vanish':'2,0'}).error,/connected revealed Location/);
 assert.deepEqual(game,start);
 const result=E.resolve(game,plan,{...reward,'cloak-vanish':'0,1'});
 assert.ok(result.game,result.error);
 const settled=result.game,logs=result.result.messages;
 assert.match(logs[0],/Aldric gains/);
 assert.equal(logs[1],'Aldric suffers 1 damage.');
 assert.match(logs[2],/gains Hidden/);
 assert.deepEqual(result.result.cloakVanishMove1061,{hero:'Aldric',fromKey:'0,0',toKey:'0,1'});
 assert.deepEqual(settled.hero,{x:0,y:1});
 assert.equal(settled.actions,start.actions);
 assert.equal(settled.hp,start.hp-1);
 assert.equal(settled.heroRuntimeStates.Rowan.hp,start.heroRuntimeStates.Rowan.hp);
 assert.equal(settled.gold,start.gold);
 assert.deepEqual(settled.lootDeck,['LT001','LT065']);
 assert.equal(settled.inventory.Aldric.find(row=>row.id==='LT060').qty,1);
 assert.deepEqual(settled.encDiscard.map(card=>card.uid),['physical-rich-ore']);
 assert.equal(settled.cloakVanish1061.uses.Aldric.length,1);
 assert.match(E.resolve(settled,plan,{...reward,'cloak-vanish':'0,1'}).error,/already resolved/);
});

test('EQ108 EN059 Vanish precedes the cache choice and keeps its finite reward on Stay',()=>{
 const {game,encounter}=ironspineVanish('EN059',7),plan=pending({...encounter,uid:'physical-forge-cache'},7);
 const start=structuredClone(game),stay={'cloak-vanish':'stay'};
 assert.equal(E.resolve(game,plan,{'forge-cache':'material'}).choice.key,'cloak-vanish');
 assert.equal(E.resolve(game,plan,stay).choice.key,'forge-cache');
 assert.deepEqual(game,start);
 const paid=E.resolve(game,plan,{...stay,'forge-cache':'material'});
 assert.ok(paid.game,paid.error);
 const settled=paid.game,logs=paid.result.messages;
 assert.equal(logs[0],'Aldric suffers 1 damage.');
 assert.match(logs[1],/gains Hidden/);
 assert.match(logs[2],/Aldric gains/);
 assert.deepEqual(settled.hero,start.hero);
 assert.equal(settled.actions,start.actions);
 assert.equal(settled.hp,start.hp-1);
 assert.equal(settled.heroRuntimeStates.Rowan.hp,start.heroRuntimeStates.Rowan.hp);
 assert.equal(settled.gold,start.gold);
 assert.deepEqual(settled.lootDeck,['LT037']);
 assert.equal(settled.inventory.Aldric.find(row=>row.id==='LT065').qty,1);
 assert.deepEqual(settled.encDiscard.map(card=>card.uid),['physical-forge-cache']);
 assert.equal(settled.cloakVanish1061.uses.Aldric.length,1);
});

test('EQ108 Ironspine discovery rejects Vanish without damage and keeps concealment when blocked',()=>{
 const seam=ironspineVanish('EN049'),cache=ironspineVanish('EN059');
 const pSeam=pending(seam.encounter,1),pCache=pending(cache.encounter,7),move={'cloak-vanish':'0,1'};
 const empty=E.resolve(seam.game,pSeam).game;
 assert.equal(empty.hp,seam.game.hp);
 assert.equal(empty.cloakVanish1061,undefined);
 assert.deepEqual(empty.lootDeck,seam.game.lootDeck);
 assert.match(E.resolve(seam.game,pSeam,move).error,/requires damage/);
 const calm=ironspineVanish('EN059',5);
 const quiet=E.resolve(calm.game,pCache,{'forge-cache':'gold'}).game;
 assert.equal(quiet.hp,calm.game.hp);
 assert.equal(quiet.gold,calm.game.gold+60);
 assert.equal(quiet.cloakVanish1061,undefined);

 cache.game.lootDeck=['LT037'];
 cache.game.conditions=['Rooted'];
 const blocked=E.resolve(cache.game,pCache).game;
 assert.equal(blocked.hp,cache.game.hp-1);
 assert.equal(blocked.gold,cache.game.gold+60);
 assert.ok(S.has(blocked,'Hidden'));
 assert.deepEqual(blocked.hero,cache.game.hero);
 assert.deepEqual(blocked.lootDeck,cache.game.lootDeck);
 assert.equal(blocked.cloakVanish1061.uses.Aldric.length,1);
 assert.match(E.resolve(cache.game,pCache,move).error,/connected revealed Location/);

 const guarded=ironspineVanish('EN059');
 guarded.game.equipped.Aldric.Armor='EQ083';
 const prevented=E.resolve(guarded.game,pending(guarded.encounter,1)).game;
 assert.equal(prevented.hp,guarded.game.hp);
 assert.equal(prevented.gold,guarded.game.gold+15);
 assert.equal(prevented.cloakVanish1061,undefined);
 const unworn=ironspineVanish('EN059');
 unworn.game.equipped.Aldric.Accessory=[];
 unworn.game.equipped.Rowan={Accessory:['EQ108']};
 const bypass=E.resolve(unworn.game,pending(unworn.encounter,1)).game;
 assert.equal(bypass.hp,unworn.game.hp-1);
 assert.equal(bypass.cloakVanish1061,undefined);
 assert.equal(bypass.heroRuntimeStates.Rowan.hp,unworn.game.heroRuntimeStates.Rowan.hp);
});

function magmaVanishFixture(severity,{hero='Rowan',rowanAtVent=true,heart=false}={}){
 const vent=card('EN056'),g=fixture(vent);
 Object.assign(g.campaign,{currentQuest:'Q029',activeEvent:'WE010'});
 g.tiles={
  '0,0':{id:'L114',name:'Magma Channel',terrain:'Magma',revealed:true,visited:true,enemies:[],edges:{W:1}},
  '-1,0':{id:'L106',name:'Crystal Fault',terrain:'Cavern',revealed:true,visited:false,enemies:[],edges:{E:1}},
 };
 g.equipped[hero]={Accessory:['EQ108']};
 g.equippedInstances1061={[hero]:{'Accessory:0':{
  id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:hero+'-magma-cloak',
 }}};
 if(!rowanAtVent)g.heroRuntimeStates.Rowan.x=-1;
 if(heart){g.hp=1;g.inventory.Rowan=[{id:'LT157',key:'loot:LT157',kind:'loot',qty:1}]}
 g.lootDeck=['LT031','LT034'];
 return {g,p:{...pending({...vent,uid:'live-magma'},severity),kind:'encounter'}};
}

test('EQ108 EN056 solo applies all group damage before offering the exact wearer a legal Move',()=>{
 const {g,p}=magmaVanishFixture(3),before=structuredClone(g);
 const offer=E.resolve(g,p,{},env).choice;
 assert.equal(offer.key,'magma-vanish-Rowan');
 assert.match(offer.label,/Rowan gains Hidden/);
 assert.deepEqual(offer.options,[{value:'stay',label:'Vanish · Stay here'},{value:'-1,0',label:'Vanish · Crystal Fault'}]);
 assert.deepEqual(g,before);
 assert.match(E.resolve(g,p,{'magma-vanish-Rowan':'2,0'},env).error,/Invalid or stale choice/);
 const result=E.resolve(g,p,{'magma-vanish-Rowan':'-1,0'},env),settled=result.game;
 assert.ok(settled,result.error);
 assert.equal(settled.hp,before.hp-1);
 assert.equal(settled.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp-1);
 assert.ok(S.has(settled.heroRuntimeStates.Rowan,'Hidden'));
 assert.ok(!S.has(settled,'Hidden'));
 assert.equal(settled.heroRuntimeStates.Rowan.x,-1);
 assert.equal(settled.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 assert.deepEqual(result.result.magmaVanishMoves1061,[{hero:'Rowan',fromKey:'0,0',toKey:'-1,0'}]);
 assert.equal(settled.healingEntries33627.Rowan.magmaVanishActor1061,'Aldric');
 assert.ok(result.result.messages.indexOf('Rowan suffers 1 damage.')<result.result.messages.findIndex(message=>message.includes('Rowan moves')));
 assert.deepEqual(settled.lootDeck,['LT031']);
 assert.equal(settled.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
 assert.deepEqual(settled.encDiscard.map(card=>card.uid),['live-magma']);
 assert.equal(settled.cloakVanish1061.uses.Rowan.length,1);
 assert.match(E.resolve(settled,p,{},env).error,/already resolved/);
});

test('EQ108 EN056 reserves Phoenix Heart before the wearing Hero’s independent room reply',()=>{
 const {g,p}=magmaVanishFixture(7,{heart:true}),before=structuredClone(g),room={...env,room:true};
 assert.equal(E.hazardOwnerOptions(g,p,'Aldric').length,0);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan').map(option=>option.value),['use-phoenix-heart:Aldric','decline-phoenix-heart']);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','-1,0'),false);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','use-phoenix-heart:Aldric'),true);
 assert.match(E.resolve(g,p,{},room).error,/Wait for Rowan’s Cloak/);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Aldric','-1,0'),false);
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan').map(option=>option.value),['stay','-1,0']);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','-1,0'),true);
 assert.equal(E.recordHazardOwnerChoice(g,p,'Rowan','stay'),false);
 assert.deepEqual(g,before);
 const settled=E.resolve(g,p,{},room).game;
 assert.equal(settled.hp,S.maxHp(before,'Aldric'));
 assert.equal(settled.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp-2);
 assert.equal(settled.campaign.magmaVentPhoenixHeart1061.target,'Aldric');
 assert.equal(settled.campaign.phoenixHeartSpent33612,true);
 assert.equal(settled.healingEntries33627.Rowan.firstVisit1063,true);
 assert.equal(settled.tiles['0,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,1);
 assert.equal(settled.tiles['-1,0'].enemies.length,0);
});

test('EQ108 EN056 ignores prevention and untouched wearers, and keeps Hidden if trapped or damaged unavoidably',()=>{
 const active=magmaVanishFixture(1,{hero:'Aldric'});
 active.g.equipped.Aldric.Armor='EQ083';
 const prevented=E.resolve(active.g,active.p,{},env).game;
 assert.equal(prevented.hp,active.g.hp);
 assert.equal(prevented.cloakVanish1061,undefined);
 const restored=magmaVanishFixture(1,{hero:'Aldric',heart:true});
 const healed=E.resolve(restored.g,restored.p,{'phoenix-heart':'use-phoenix-heart'},env).game;
 assert.equal(healed.hp,S.maxHp(restored.g,'Aldric'));
 assert.equal(healed.cloakVanish1061,undefined);
 const distant=magmaVanishFixture(3,{rowanAtVent:false});
 const untouched=E.resolve(distant.g,distant.p,{},env).game;
 assert.equal(untouched.heroRuntimeStates.Rowan.hp,distant.g.heroRuntimeStates.Rowan.hp);
 assert.equal(untouched.cloakVanish1061,undefined);
 const trapped=magmaVanishFixture(5,{heart:true});
 trapped.g.heroRuntimeStates.Rowan.conditions=['Rooted'];
 assert.deepEqual(E.hazardOwnerOptions(trapped.g,trapped.p,'Rowan'),[]);
 const unavoidable=E.resolve(trapped.g,trapped.p,{},env).game;
 assert.equal(unavoidable.hp,0);
 assert.equal(unavoidable.campaign.phoenixHeartSpent33612,undefined);
 assert.equal(unavoidable.heroRuntimeStates.Rowan.hp,trapped.g.heroRuntimeStates.Rowan.hp-1);
 assert.ok(S.has(unavoidable.heroRuntimeStates.Rowan,'Hidden'));
 assert.equal(unavoidable.heroRuntimeStates.Rowan.x,0);
 assert.equal(unavoidable.cloakVanish1061.uses.Rowan.length,1);
 assert.equal(unavoidable.tiles['0,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,1);
});

test('EN056 terrain filters new draws and preserves a legacy reserved physical card',()=>{
 const {g,p}=magmaVanishFixture(1),terrain=require('../public/merchant-terrain-rules-33627.js');
 const vent=p.card,forest=card('EN004');
 assert.equal(terrain.eligibleEncounterIndex([vent,forest],{terrain:'Forest'}),1);
 assert.equal(terrain.eligibleEncounterIndex([vent],{terrain:'Ancient',keywords:['Forge']}),0);
 for(const name of ['Forge','Magma','Cavern'])assert.equal(terrain.eligibleEncounterIndex([vent],{terrain:name}),0);
 g.tiles['0,0'].terrain='Road';
 const reserved=E.resolve(g,p,{'magma-vanish-Aldric':'stay'},env).game;
 assert.deepEqual(reserved.encDiscard.map(card=>card.uid),['live-magma']);
 assert.equal(reserved.hp,g.hp-1);
 g.tiles['0,0'].terrain='Magma';
 g.tiles['0,0'].faceDown=true;
 assert.match(E.resolve(g,p,{},env).error,/acting Hero’s revealed Encounter Location/);
});

function forgeRiteFixture(severity){
 const {g,p}=magmaVanishFixture(severity);
 const {gameRuntime}=require('./ironspine-survey-fixture.cjs'),runtime=gameRuntime();
 runtime.init('Q029',['Aldric']);
 const authored=(id,visited)=>({...structuredClone(runtime.LOCS.find(tile=>tile.id===id)),revealed:true,visited,enemies:[]});
 g.tiles={'0,0':authored('L106',true),'1,0':authored('L107',false)};
 p.origin={x:1,y:0};p.firstVisitTileKey='1,0';
 return {g,p};
}

test('L107 Ancestral Forge-Rite prevents each present Hero’s first Magma Vent damage before Phoenix Heart or Vanish',()=>{
 const W=require('../public/enemy-world-v1074.js'),{g,p}=forgeRiteFixture(3);
 g.hero.x=1;W.heroMoved(g,'Aldric','0,0');
 g.heroRuntimeStates.Rowan.x=1;
 g.hp=1;g.inventory.Rowan=[{id:'LT157',kind:'loot',key:'loot:LT157',qty:1}];
 assert.deepEqual(E.hazardOwnerOptions(g,p,'Rowan'),[]);
 assert.equal(g.enemyRules1074?.receipts.ancestralForgeRite1061,undefined);
 const result=E.resolve(g,p,{},env),game=result.game;
 assert.ok(game,result.error);
 assert.equal(game.hp,1);
 assert.equal(game.heroRuntimeStates.Rowan.hp,g.heroRuntimeStates.Rowan.hp);
 assert.deepEqual(game.enemyRules1074.receipts.ancestralForgeRite1061,{round:1,byHero:{
  Aldric:{tileKey:'1,0',type:'heat',prevented:1},Rowan:{tileKey:'1,0',type:'heat',prevented:1},
 }});
 assert.equal(game.campaign.phoenixHeartSpent33612,undefined);
 assert.equal(game.cloakVanish1061,undefined);
 assert.equal(game.inventory.Aldric.find(row=>row.id==='LT034').qty,1);
 assert.deepEqual(game.encDiscard.map(row=>row.uid),['live-magma']);
 assert.match(E.resolve(game,p,{},env).error,/already resolved/);
 const loaded=JSON.parse(JSON.stringify(game)),later={...p,source:'Travel',encounterSerial33621:2,firstVisitTileKey:null};
 assert.deepEqual(E.hazardOwnerOptions(loaded,later,'Rowan').map(option=>option.value),[
  'use-phoenix-heart:Aldric','decline-phoenix-heart',
 ]);
 const saved=E.resolve(loaded,later,{'phoenix-heart':'use-phoenix-heart:Aldric','magma-vanish-Rowan':'stay'},env).game;
 assert.equal(saved.hp,S.maxHp(game,'Aldric'));
 assert.equal(saved.heroRuntimeStates.Rowan.hp,loaded.heroRuntimeStates.Rowan.hp-1);
 assert.ok(S.has(saved.heroRuntimeStates.Rowan,'Hidden'));
 assert.equal(saved.cloakVanish1061.uses.Rowan.length,1);
});

test('L107 Ancestral Forge-Rite retains its first reduction after no loss and unavoidable Heat',()=>{
 const W=require('../public/enemy-world-v1074.js'),{g,p}=forgeRiteFixture(5);
 g.hero.x=1;W.heroMoved(g,'Aldric','0,0');
 g.conditions=['Guarded','Protected'];
 const result=E.resolve(g,p,{},env),after=result.game;
 assert.ok(after,result.error);
 assert.equal(after.hp,g.hp-1);
 assert.ok(S.has(after,'Guarded'));
 assert.ok(S.has(after,'Protected'));
 assert.equal(after.enemyRules1074.receipts.ancestralForgeRite1061,undefined);
 assert.equal(after.tiles['1,0'].enemies.filter(enemy=>enemy.workbookId==='E061').length,1);
 const next={...p,severity:1,source:'Travel',firstVisitTileKey:null,encounterSerial33621:2};
 const zero=E.resolve(after,next,{},env).game;
 assert.equal(zero.hp,after.hp);
 assert.ok(!S.has(zero,'Protected'));
 assert.equal(zero.enemyRules1074.receipts.ancestralForgeRite1061,undefined);
 const ready=E.resolve(zero,{...next,encounterSerial33621:3},{},env).game;
 assert.equal(ready.hp,zero.hp);
 assert.equal(ready.enemyRules1074.receipts.ancestralForgeRite1061.byHero.Aldric.prevented,1);
 assert.ok(S.has(ready,'Guarded'));
});

test('L107 an actual Fire entry consumes the same Hero reduction as Heat and a new Round restores it',()=>{
 const W=require('../public/enemy-world-v1074.js'),{g,p}=forgeRiteFixture(1);
 W.state(g).pieces.push({id:'forge-fire',kind:'Fire',key:'1,0',sourceId:'E014',sourceUid:'forge-bomber',
  ability:'E014.FireBomb',active:true});
 g.hero.x=1;W.heroMoved(g,'Aldric','0,0');
 assert.equal(g.hp,7);
 assert.deepEqual(W.state(g).receipts.ancestralForgeRite1061.byHero.Aldric,{tileKey:'1,0',type:'fire',prevented:1});
 const after=E.resolve(g,p,{},env).game;
 assert.equal(after.hp,6);
 assert.equal(after.enemyRules1074.receipts.ancestralForgeRite1061.byHero.Aldric.type,'fire');
 const loaded=JSON.parse(JSON.stringify(after));
 W.preserve(after,loaded);
 loaded.round++;
 const next=E.resolve(loaded,{...p,source:'Travel',firstVisitTileKey:null,encounterSerial33621:2},{},env).game;
 assert.equal(next.hp,6);
 assert.deepEqual(next.enemyRules1074.receipts.ancestralForgeRite1061,{round:2,byHero:{
  Aldric:{tileKey:'1,0',type:'heat',prevented:1},
 }});
});

test('EN016 carries each lower-band effect to the next Goblin Encounter and holds the physical card until resolution',()=>{
 const patrol=require('../public/scout-patrol-1061.js'),world=require('../public/enemy-world-v1074.js');
 const warDrums=catalog.find(card=>card.id==='EN016'),scouts=catalog.find(card=>card.id==='EN003');
 const wolves=catalog.find(card=>card.id==='EN004');
 for(const severity of [3,5]){
  const game=fixture(warDrums);
  game.tiles['0,0'].traits=['Outdoor','Forest'];
  const armed=play(game,pending(warDrums,severity));
  assert.ok(armed.game,armed.error);assert.equal(patrol.warDrumsArmed(armed.game),true);
  assert.equal(armed.game.encDiscard.length,0);assert.equal(armed.game.gold,100);
  const beasts=play(armed.game,{...pending(wolves,1),encounterSerial33621:2});
  assert.ok(beasts.game,beasts.error);assert.equal(patrol.warDrumsArmed(beasts.game),true);
  const wolf=beasts.game.tiles['0,0'].enemies.at(-1);
  assert.equal(world.buffs(beasts.game,world.uid(beasts.game,wolf),'movement'),0);
  const resolved=play(beasts.game,{...pending(scouts,1),encounterSerial33621:3});
  const state=structuredClone(resolved.game);
  const enemies=state.tiles['0,0'].enemies.filter(enemy=>enemy.encounterToken===state.activeEncounter320.token);
  assert.deepEqual(enemies.map(world.enemyId),severity===3?['E004']:['E004','E008']);
  assert.deepEqual(enemies.map(enemy=>world.buffs(state,world.uid(state,enemy),'movement')),severity===3?[1]:[0,0]);
  world.expire(state,'roundEnd');
  assert.equal(world.buffs(state,world.uid(state,enemies[0]),'movement'),0);
  assert.deepEqual(patrol.settle(state),[]);
  for(const enemy of enemies)enemy.hp=0;
  patrol.settle(state);
  assert.equal(state.encDiscard.filter(card=>card.id==='EN016').length,1);
  patrol.settle(state);
  assert.equal(state.encDiscard.filter(card=>card.id==='EN016').length,1);
 }
});

test('EN016 immediate combat binds the printed 20 Gold to every actual defeat',()=>{
 const patrol=require('../public/scout-patrol-1061.js'),world=require('../public/enemy-world-v1074.js');
 const warDrums=catalog.find(card=>card.id==='EN016');
 for(const escaped of [false,true]){
  const game=fixture(warDrums);
  game.tiles['0,0'].traits=['Outdoor','Forest'];
  const done=play(game,pending(warDrums,7));
  assert.ok(done.game,done.error);
  const state=done.game,enemies=state.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(world.enemyId),['E008','E001','E001']);
  assert.equal(state.gold,100);
  const hits=enemies.slice(0,escaped?2:3).map(enemy=>({enemyId:enemy.roomEnemyId3301,hpBefore:enemy.hp,hpAfter:0}));
  for(const enemy of enemies)enemy.hp=0;
  if(escaped)enemies.pop();
  patrol.recordDefeats(state,hits);
  patrol.settle(state);patrol.settle(state);
  assert.equal(state.gold,escaped?100:120);
  assert.equal(state.encDiscard.filter(card=>card.id==='EN016').length,1);
 }
});

test('EN016 gives only its newly created Goblin War Drummers +1 current and maximum Health under WE002',()=>{
 const patrol=require('../public/scout-patrol-1061.js'),world=require('../public/enemy-world-v1074.js');
 const printed=card('EN016'),scouts=card('EN003');
 assert.equal(world.C.get('E008').hp,7);
 assert.equal(world.C.get('E008').keywords,'Leader');
 for(const [event,quest] of [['WE001','Q003'],['WE002','Q004'],['WE003','Q007']])for(const severity of [5,7]){
  const game=fixture(printed);
  Object.assign(game.campaign,{currentQuest:quest,activeEvent:event});
  game.tiles['0,0'].traits=['Outdoor','Forest'];
  const prior={...env.makeEnemy('E008'),hp:4,roomEnemyId3301:'prior-drummer'};
  game.tiles['0,0'].enemies.push(prior);
  const draw=pending(printed,severity);
  const opened=E.resolve(game,draw,{},env);assert.ok(!opened.error,opened.error);
  let state=opened.game;
  if(severity===5){
   assert.equal(patrol.warDrumsArmed(state),true);
   assert.deepEqual(state.tiles['0,0'].enemies,[prior]);
   const settled=E.resolve(state,{...pending(scouts,1),encounterSerial33621:2},{},env);
   assert.ok(!settled.error,settled.error);
   state=settled.game;
  }
  assert.deepEqual(state.tiles['0,0'].enemies[0],prior);
  const tracked=severity===7?state[patrol.field].entries['1']:state[patrol.field].warDrums;
  const bound=state.tiles['0,0'].enemies.filter(enemy=>tracked.enemyIds.includes(enemy.roomEnemyId3301));
  const [drummer]=bound.filter(enemy=>world.enemyId(enemy)==='E008');
  assert.ok(drummer);
  const expected=event==='WE002'?8:7;
  assert.deepEqual([drummer.hp,drummer.max],[expected,expected],`${event}, Severity ${severity}`);
  for(const enemy of bound.filter(enemy=>world.enemyId(enemy)!=='E008')){
   const hp=world.C.get(world.enemyId(enemy)).hp;
   assert.deepEqual([enemy.hp,enemy.max],[hp,hp]);
  }
  assert.equal(E.resolve(state,draw,{},env).game,undefined);
  assert.equal(drummer.hp,expected);assert.equal(drummer.max,expected);
  assert.equal(state.gold,game.gold);
 }
});

test('EN089 Trusted Beacon changes the reward band without changing fixed Severity or consuming the separate faction perk',()=>{
 const horizon=card('EN089'),choices={'marker-Gale or Flood':'0,0|c56Gale','horizon-heal':'Rowan'};
 const cases=[
  {score:2,severity:1,draw:false,clear:false,heal:0},
  {score:3,severity:1,draw:true,clear:false,heal:0},
  {score:3,severity:3,draw:false,clear:true,heal:0},
  {score:3,severity:5,draw:false,clear:true,heal:2},
  {score:5,severity:7,draw:false,clear:true,heal:2,legacy:true},
 ];
 for(const item of cases){
  const g=fixture(horizon);g.tiles['0,0'].terrain='Sea';g.campaign.currentQuest='Q057';g.campaign.activeEvent='WE019';
  g.campaign[item.legacy?'reputation3342':'factionReputation3342']={beaconOrder:item.score};
  g.tiles['0,0'].c56Gale=true;g.tiles['1,0'].c56Flood=true;
  const p={...pending(horizon,item.severity),severityMode:'fixed',fixedSeverity:item.severity};
  const resolved=E.resolve(g,p,choices,env);
  assert.ok(resolved.game,resolved.error);
  assert.equal(p.severity,item.severity);
  assert.equal(resolved.game.heroHand.length,g.heroHand.length+Number(item.draw));
  assert.equal(resolved.game.tiles['0,0'].c56Gale===true,!item.clear);
  assert.equal(resolved.game.tiles['1,0'].c56Flood,true);
  assert.equal(resolved.game.heroRuntimeStates.Rowan.hp,g.heroRuntimeStates.Rowan.hp+item.heal);
  assert.deepEqual(resolved.game.campaign.repPerks3360,g.campaign.repPerks3360);
  assert.deepEqual(resolved.game.encDiscard,[horizon]);
 }
});

test('EN074 allied recovery is optional, applies once to the chosen Hero, and respects recovery rules',()=>{
 const lanterns=card('EN074');
 const choices={'boon-status-Aldric':'Inspired','boon-status-Rowan':'Guarded'};
 function resolve(target,condition){
  const game=fixture(lanterns);
  Object.assign(game.campaign,{currentQuest:'Q045',activeEvent:'WE015',c4FreeSpiritsAllied:true});
  if(condition)game.heroRuntimeStates.Rowan.conditions.push(condition);
  const p=pending(lanterns,7);
  const offer=E.resolve(game,p,choices,env);
  assert.deepEqual(offer.choice?.options.map(row=>row.value),['Aldric','Rowan','none']);
  assert.ok(E.resolve(game,p,{...choices,'spirit-lanterns-recovery':'Seraphine'},env).error);
  assert.equal(game.heroRuntimeStates.Rowan.hp,5);
  const settled=E.resolve(game,p,{...choices,'spirit-lanterns-recovery':target},env);
  assert.ok(settled.game,settled.error);
  assert.equal(settled.game.encDiscard.filter(entry=>entry.id==='EN074').length,1);
  assert.ok(E.resolve(settled.game,p,choices,env).error);
  return settled.game;
 }
 assert.equal(resolve('Rowan').heroRuntimeStates.Rowan.hp,6);
 assert.equal(resolve('none').heroRuntimeStates.Rowan.hp,5);
 assert.equal(resolve('Rowan','Diseased').heroRuntimeStates.Rowan.hp,5);
 const full=fixture(lanterns);
 Object.assign(full.campaign,{currentQuest:'Q045',activeEvent:'WE015',c4FreeSpiritsAllied:true});
 full.heroRuntimeStates.Rowan.hp=full.heroRuntimeStates.Rowan.maxHp;
 const result=E.resolve(full,pending(lanterns,7),{...choices,'spirit-lanterns-recovery':'Rowan'},env);
 assert.equal(result.game.heroRuntimeStates.Rowan.hp,full.heroRuntimeStates.Rowan.maxHp);
});

test('EN074 applies the first qualifying Hollow Pressure roll without duplicating the Heartseed Ward',()=>{
 const lanterns=card('EN074');
 for(const ward of [false,true]){
  const game=fixture(lanterns);
  Object.assign(game.campaign,{currentQuest:'Q045',activeEvent:'WE015',c4Blight:6,c4FreeSpiritsAllied:true});
  game.partyQuestItems=ward?['LT176']:[];
  const p={...pending(lanterns,7),effectSeed1070:'spirit-lanterns-1'};
  const result=E.resolve(game,p,{'boon-status-Aldric':'Inspired','boon-status-Rowan':'Guarded','spirit-lanterns-recovery':'Rowan'},env);
  assert.ok(result.game,result.error);
  const receipt=result.game.hollowPressure1061;
  assert.equal(receipt.hero,'Aldric');
  assert.ok(receipt.roll<=2,String(receipt.roll));
  assert.equal(receipt.ward,ward);assert.equal(receipt.lost,!ward);
  assert.equal(S.has(result.game,'Inspired'),ward);
  assert.equal(S.has(result.game.heroRuntimeStates.Rowan,'Guarded'),true);
  assert.equal(result.game.heroRuntimeStates.Rowan.hp,6);
  assert.deepEqual(result.game.partyQuestItems,game.partyQuestItems);
 }
});

test('EN079 Hostile standing is a no-effect result in every printed band and respects saved standing',()=>{
 const sloop=card('EN079');
 for(const severity of [1,3,5,7])for(const oldSave of [false,true]){
  const current=fixture(sloop);
  current.campaign.currentQuest='Q050';current.campaign.activeEvent='WE017';
  current.campaign[oldSave?'reputation3342':'factionReputation3342']={freewake:-3};
  current.tiles['0,0'].c56Flood=true;
  const before=structuredClone(current);
  const settled=E.resolve(current,pending(sloop,severity),{},env);
  assert.ok(settled.game,settled.error);
  assert.deepEqual(current,before);
  assert.equal(settled.game.gold,before.gold);
  assert.equal(settled.game.tiles['0,0'].c56Flood,true);
  assert.deepEqual(settled.game.heroHand,before.heroHand);
  assert.deepEqual(settled.game.heroDeck,before.heroDeck);
  assert.deepEqual(settled.game.encDiscard,[sloop]);
  assert.match(settled.result.messages.join(' '),/Hostile. No effect/);
 }
 const distrusted=fixture(sloop);
 distrusted.campaign.factionReputation3342={freewake:-2};
 distrusted.campaign.reputation3342={freewake:-5};
 const settled=E.resolve(distrusted,pending(sloop,1),{},env);
 assert.equal(settled.game.gold,distrusted.gold+15);
});

test('EN079 Coast or Dock excludes an Urban Storm Coast hub and a moved resolving Hero',()=>{
 const sloop=card('EN079'),terrain=require('../public/merchant-terrain-rules-33627.js');
 const g=fixture(sloop);
 const ash={id:'L162',terrain:'Urban',type:'Campaign Hub',traits:['Storm Coast','City','Harbor']};
 assert.equal(terrain.eligibleEncounterIndex([sloop],ash),-1);
 for(const site of [{id:'L168',terrain:'Dock'},{id:'L173',terrain:'Coast'}]){
  assert.equal(terrain.eligibleEncounterIndex([sloop],site),0);
  g.tiles['0,0']={...site,revealed:true,enemies:[]};
  assert.ok(E.resolve(g,pending(sloop,1),{},env).game);
 }
 g.hero.x=1;
 assert.match(E.resolve(g,pending(sloop,1),{},env).error,/revealed Coast or Dock/);
});

test('LT073 Signal Flags preserves one finite draw and rejects escaped or unrelated Captain defeat',()=>{
 const signal=require('../server/goblin-signal-1061.js');
 const stockRules=require('../public/search-pack-cache-1061.js');
 const make=(quest='Q004',site='L006',severity=7)=>{
  const tile={id:site,name:'Goblin Lookout',terrain:'Forest',enemies:[
   {id:'E006',hp:10,roomEnemyId3301:'bound-captain',spawnScope:'ROOM-ENCOUNTER-1'},
   {id:'E001',hp:6,roomEnemyId3301:'bound-raider',spawnScope:'ROOM-ENCOUNTER-1'},
   {id:'E006',hp:10,roomEnemyId3301:'unrelated-captain',spawnScope:'ROOM-ENCOUNTER-0'},
  ]};
  const game={campaign:{currentQuest:quest},lootDeck:['LT002',{id:'LT073',qty:2},{id:'LT073',qty:1,sealed:true},'LT078'],
   partyHeroes:['Aldric'],inventory:{Aldric:[]},tiles:{'0,0':tile}};
  const pending={card:{id:'EN001'},severity,encounterSerial33621:1,
   [signal.pendingKey]:signal.stamp(game,{hero:'Aldric',tileKey:'0,0'})};
  const spawned=['bound-captain','bound-raider'].map(roomEnemyId=>({roomEnemyId}));
  const draw=(g,hero,location,options)=>stockRules.drawLoot(g,hero,location,total=>total-1,{physical:true,...options});
  assert.deepEqual(signal.bind(game,pending,spawned,draw,'spawnScope'),[]);
  return {game,tile,draw};
 };
 const hit=enemyId=>({enemyId,hpBefore:10,hpAfter:0});
 const completed=make();
 signal.recordDefeats(completed.game,[hit('bound-captain')]);
 completed.tile.enemies.shift();
 assert.deepEqual(signal.settle(completed.game,completed.draw),[]);
 completed.tile.enemies.shift();
 assert.deepEqual(signal.settle(completed.game,completed.draw).map(r=>r.itemId),['LT073']);
 assert.deepEqual(signal.settle(completed.game,completed.draw),[]);
 assert.deepEqual(completed.game.lootDeck,['LT002',{id:'LT073',qty:1},{id:'LT073',qty:1,sealed:true},'LT078']);
 assert.equal(completed.game.inventory.Aldric[0].qty,1);
 for(const args of [[],['Q005'],['Q004','L007'],['Q004','L006',6]]){
  const other=make(...args);
  signal.recordDefeats(other.game,[hit('unrelated-captain'),{...hit('bound-captain'),hpAfter:null},
   ...(args.length?[hit('bound-captain')]:[])]);
  other.tile.enemies.splice(0,2);
  assert.deepEqual(signal.settle(other.game,other.draw).map(r=>r.itemId),['LT002']);
  assert.deepEqual(other.game.lootDeck,[{id:'LT073',qty:2},{id:'LT073',qty:1,sealed:true},'LT078']);
 }
 const sealed=make();
 sealed.game.lootDeck.splice(0,2);
 signal.recordDefeats(sealed.game,[hit('bound-captain')]);
 sealed.tile.enemies.splice(0,2);
 assert.deepEqual(signal.settle(sealed.game,sealed.draw).map(r=>r.itemId),[null]);
 assert.deepEqual(sealed.game.lootDeck,[{id:'LT073',qty:1,sealed:true},'LT078']);
 assert.deepEqual(sealed.game.inventory.Aldric,[]);
 const local=make(),captain=local.tile.enemies[0],world=require('../public/enemy-world-v1074.js');
 local.game.goblinSignalLocalBattles1061=[{captainId:'bound-captain'},{captainId:'unrelated-captain'}];
 assert.equal(world.recordCraftingDefeat(local.game,captain),false);
 captain.hp=0;
 assert.equal(world.recordCraftingDefeat(local.game,captain),true);
 assert.equal(local.game.goblinSignalLocalBattles1061[0].captainDefeated,true);
 assert.equal(local.game.goblinSignalLocalBattles1061[1].captainDefeated,undefined);
});

test('Evasive Maneuver quotes a paid Woodland Clearing First Visit only with the current Hidden Trail',()=>{
 const Trail=require('../public/hotfix-rules-v1067.js'),F=require('../public/first-visit-rules-v1061.js');
 const game=fixture(card('EN040')),held={id:'H002-007',uid:'evasive-hidden-trail',cost:1,speed:'Reaction',name:'Evasive Maneuver'};
 Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
 game.partyHeroes.push('Lyra');
 game.lyra={x:0,y:0,hp:8,actions:1,conditions:[]};game.lyraHand=[held];game.lyraDiscard=[];
 Object.assign(game.tiles['0,0'],{id:'L009',name:'Rocky Pass',revealed:true,visited:true,enemies:[]});
 Object.assign(game.tiles['1,0'],{id:'L003',name:'Woodland Clearing',revealed:true,visited:false,enc:true,enemies:[]});
 const choices=g=>E.arrowsEvasiveChoices(g,held.uid);
 assert.deepEqual(choices(game).map(row=>row.id),['armor']);
 assert.equal(Trail.hiddenTrail(game,7).changed,true);
 const move=choices(game).find(row=>row.id==='move:1,0');
 assert.equal(move.cost,1);
 assert.equal(move.firstVisit.entry.id,'L003');
 assert.equal(move.firstVisit.entry.key,'1,0');
 for(const change of [
  trial=>{trial.tiles['1,0'].faceDown=true;},
  trial=>{trial.tiles['1,0'].enemies=[{id:'E001',hp:6}];},
  trial=>{trial.campaign.activeEvent='WE004';},
  trial=>{trial.lyra.conditions=['Rooted'];},
 ]){
  const trial=structuredClone(game);change(trial);
  assert.deepEqual(choices(trial).map(row=>row.id),['armor']);
 }
 const prior=structuredClone(game);
 assert.equal(E.applyArrowsEvasive(game,held.uid,{...move,firstVisit:undefined}),null);
 assert.deepEqual(game,prior);
 assert.deepEqual(E.applyArrowsEvasive(game,held.uid,move),{beforeActions:1,afterActions:0,to:'1,0',firstVisit:move.firstVisit});
 assert.deepEqual(game.lyraHand,[]);
 assert.deepEqual(game.lyraDiscard,[held]);
 assert.equal(game.tiles['1,0'].visited,true);
 assert.deepEqual(F.rows(game).L003,move.firstVisit.entry);
 assert.equal(Trail.hiddenTrailPending(game),false);
 assert.equal(E.applyArrowsEvasive(game,held.uid,move),null);
});

test('EN032 randomly includes either living Hero before setup and preserves that choice across an attempt retry',()=>{
 const draw=card('EN032'),g=fixture(draw);
 Object.assign(g.tiles['0,0'],{id:'L052',name:"King's Road",terrain:'Road',revealed:true});
 g.heroRuntimeStates.Rowan.x=1;
 const hitHeroes=new Set();
 for(let index=0;index<32;index++){
  const state={...pending(draw,5),effectSeed1070:'authored-crossbows-'+index};
  const first=E.resolve(g,state,{},env),retry=E.resolve(g,state,{},env);
  assert.equal(first.error,undefined);
  const hit=first.game.hp===g.hp?'Rowan':'Aldric';
  assert.equal((g.hp-first.game.hp)+(g.heroRuntimeStates.Rowan.hp-first.game.heroRuntimeStates.Rowan.hp),1);
  assert.deepEqual(retry.game,first.game);
  assert.deepEqual(first.game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E034','E034','E033']);
  hitHeroes.add(hit);
 }
 assert.deepEqual(hitHeroes,new Set(['Aldric','Rowan']));
});

test('WE005 Curfew waits for enemy-producing Urban Travel, then persists one bound Cutthroat through the same Quest',()=>{
 const crossbows=card('EN032'),checkpoint=card('EN033'),base=fixture(crossbows);
 Object.assign(base.campaign,{currentQuest:'Q014',activeEvent:'WE005',questStatus:{Q014:'Available'}});
 Object.assign(base.tiles['0,0'],{id:'L069',name:'Low Ward',terrain:'Urban',revealed:true});
 const travel=(draw,severity,serial,source='Travel')=>({...pending(draw,severity),encounterSerial33621:serial,source});
 const noncombat=E.resolve(base,travel(checkpoint,1,1),{},env);
 assert.equal(noncombat.error,undefined);
 assert.deepEqual(noncombat.result.spawned,[]);
 assert.equal(E.valewatchCurfewReady(noncombat.game,travel(crossbows,2,2)),true);

 for(const source of ['Quest Script','Quest Reveal']){
  const scripted=E.resolve(noncombat.game,travel(crossbows,2,2,source),{},env);
  assert.equal(scripted.error,undefined);
  assert.deepEqual(scripted.game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E034']);
  assert.equal(E.valewatchCurfewReady(scripted.game,travel(crossbows,2,3)),true);
 }
 const road=structuredClone(noncombat.game);
 Object.assign(road.tiles['0,0'],{id:'L052',name:"King's Road",terrain:'Road',traits:['Outdoor','Road']});
 const roadCombat=E.resolve(road,travel(crossbows,2,2),{},env);
 assert.deepEqual(roadCombat.game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E034']);
 assert.equal(roadCombat.game.valewatchCurfewWE005,undefined);
 const urban=travel(crossbows,2,2,'First Visit');
 const alert=E.resolve(noncombat.game,urban,{},env),settled=alert.game;
 assert.deepEqual(settled.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E034','E033']);
 assert.ok(settled.tiles['0,0'].enemies.every(enemy=>enemy.encounterToken===settled.activeEncounter320.token));
 assert.equal(E.valewatchCurfewReady(settled,urban),false);
 assert.equal(E.resolve(settled,urban,{},env).error,'This Encounter already resolved.');

 const stale=structuredClone(noncombat.game);
 E.preserve(settled,stale);
 assert.equal(E.valewatchCurfewReady(stale,travel(crossbows,2,3)),false);
 const later=E.resolve(stale,travel(crossbows,2,3),{},env);
 assert.deepEqual(later.game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E034']);
 const next=structuredClone(stale);
 Object.assign(next.campaign,{currentQuest:'Q015',questStatus:{Q015:'Available'}});
 E.preserve(settled,next,{freshAttempt:true});
 assert.equal(E.valewatchCurfewReady(next,travel(crossbows,2,1)),true);
 assert.deepEqual(E.resolve(next,travel(crossbows,2,1),{},env).game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E034','E033']);
});

for(const [severity,roster,payout] of [
 [2,['E001'],15],[4,['E001','E001'],15],[6,['E001','E001','E003'],15],[7,['E006','E001','E001'],20],
])test(`EN001 normal Travel Severity ${severity} holds the physical Roadblock and pays only for its defeated roster`,()=>{
 const roadblock={...card('EN001'),uid:'roadblock-copy'};
 const prior={...card('EN001'),uid:'another-roadblock-copy'};
 const p={...pending(roadblock,severity),source:'Travel'},g=fixture(roadblock);
 const t=g.tiles['0,0'];
 Object.assign(t,{id:'L003',terrain:'Forest',revealed:true});
 g.campaign.activeEvent='WE001';
 g.gold=37;
 g.encDiscard=[prior];
 t.enemies=[{...env.makeEnemy('E006'),roomEnemyId3301:'unrelated-elite'}];
 const opened=E.resolve(g,p,{},env);
 assert.equal(opened.error,undefined);
 const game=JSON.parse(JSON.stringify(opened.game));
 const [battle]=Object.values(game[E.beastRewardKey]);
 const bound=game.tiles['0,0'].enemies.filter(enemy=>battle.enemyIds.includes(enemy.roomEnemyId3301));
 assert.deepEqual(bound.map(enemy=>enemy.workbookId),roster);
 assert.deepEqual(battle.eliteEnemyIds,bound.filter(enemy=>enemy.difficulty==='Elite').map(enemy=>enemy.roomEnemyId3301));
 assert.equal(battle.card.uid,roadblock.uid);
 assert.deepEqual(game.encDiscard.map(card=>card.uid),[prior.uid]);
 assert.equal(game.gold,37);

 E.recordEncounterDefeats(game,[{enemyId:'unrelated-elite',hpBefore:4,hpAfter:0}],{confirmedRoadblock:true});
 assert.deepEqual(battle.defeatedIds,[]);
 assert.deepEqual(E.settleBeastRewards(game),[]);
 const defeat=enemy=>{
  const hit={enemyId:enemy.roomEnemyId3301,hpBefore:enemy.hp,hpAfter:0};
  E.recordEncounterDefeats(game,[hit,hit],{confirmedRoadblock:true});
  enemy.hp=0;
 };
 for(const enemy of bound.slice(0,-1)){
  defeat(enemy);
  assert.deepEqual(E.settleBeastRewards(game),[]);
 }
 const fled=structuredClone(game);
 fled.tiles['0,0'].enemies=fled.tiles['0,0'].enemies.filter(enemy=>enemy.roomEnemyId3301!==bound.at(-1).roomEnemyId3301);
 assert.equal(E.settleBeastRewards(fled)[0].gold,undefined);
 assert.equal(fled.gold,37);
 assert.deepEqual(fled.encDiscard.map(card=>card.uid),[prior.uid,roadblock.uid]);

 defeat(bound.at(-1));
 const [award]=E.settleBeastRewards(game);
 assert.deepEqual(award,{id:battle.id,hero:'Aldric',cardId:'EN001',name:roadblock.name,choice:'gold',gold:payout,lootIds:[]});
 assert.equal(game.gold,37+payout);
 assert.deepEqual(game.encDiscard.map(card=>card.uid),[prior.uid,roadblock.uid]);
 assert.deepEqual(battle.defeatedIds,battle.enemyIds);
 assert.deepEqual(E.settleBeastRewards(game),[]);
 assert.match(E.resolve(game,p,{},env).error,/already resolved/);
});

test('EN001 ordinary scope retains the Site restriction, supported body adjustments and separate Goblin Signal Flags flow',()=>{
 const roadblock=card('EN001'),p={...pending(roadblock,7),source:'First Visit'},g=fixture(roadblock),tile=g.tiles['0,0'];
 Object.assign(tile,{id:'L003',terrain:'Forest',revealed:true});
 g.campaign.activeEvent='WE001';
 for(const hero of ['lyra','seraphine'])g[hero]={x:0,y:0,hp:9};
 for(const [party,roster] of [
  [['Aldric'],['E006','E001']],
  [['Aldric','Rowan','Lyra'],['E006','E001','E001','E001']],
  [['Aldric','Rowan','Lyra','Seraphine'],['E006','E001','E001','E001','E001']],
 ]){
  g.partyHeroes=party;
  const result=E.resolve(g,p,{},env);
  assert.deepEqual(result.game?.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),roster,result.error);
  assert.equal(E.supports({...p,severity:5},g),false);
 }
 for(const source of [
  {...p,source:'Search Card'},
  {...p,goblinSignalSearch1061:{key:'paid-signal'}},
  {...p,card:{...roadblock,goblinSignalLocal1061:{key:'paid-signal'}}},
 ])assert.equal(E.supports(source,g),false);
 for(const event of ['WE002','WE003','WE004']){
  g.campaign.activeEvent=event;
  assert.equal(E.supports(p,g),false);
 }
 assert.equal(D.suppressesOrdinaryTravel(g,'First Visit'),true);
 g.campaign.activeEvent='WE001';
 g.partyHeroes=['Aldric','Rowan'];
 tile.terrain='Cave';
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 assert.equal(merchant.eligibleEncounterIndex([roadblock],tile,'First Visit'),-1);
 assert.equal(merchant.eligibleEncounterIndex([roadblock],tile,'Search Card'),0);
 assert.match(E.resolve(g,p,{},env).error,/revealed Road, Forest, or Plains/);
 tile.terrain='Forest';
 tile.revealed=false;
 assert.match(E.resolve(g,p,{},env).error,/revealed Road, Forest, or Plains/);
});



test('EN090 accepts the actual Abyssal terrain independently of World Event suppression',()=>{
 const {readFileSync}=require('node:fs'),{join}=require('node:path');
 const source=readFileSync(join(__dirname,'../public/campaign56-3350.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const abyssal=JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).filter(tile=>tile.terrain==='Abyssal');
 assert.deepEqual(abyssal.map(tile=>tile.id),['L198']);
 const terrain=require('../public/merchant-terrain-rules-33627.js');
 assert.equal(terrain.eligibleEncounterIndex([card('EN090')],abyssal[0],'Travel'),0);
});

test('EN047 Deep Nest admits only its Mine and Cavern draw, leaving skipped physical cards in order',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 const nest={...card('EN047'),uid:'deep-nest-physical'};
 const deck=[nest,{...card('EN059'),uid:'forge-cache-physical'}];
 assert.equal(merchant.eligibleEncounterIndex(deck,{terrain:'Mine'}),0);
 assert.equal(merchant.eligibleEncounterIndex(deck,{terrain:'Cavern'}),0);
 assert.equal(merchant.eligibleEncounterIndex(deck,{terrain:'Forge'}),1);
 assert.equal(merchant.eligibleEncounterIndex(deck,{terrain:'Forest'}),-1);
 assert.deepEqual(deck.map(row=>row.uid),['deep-nest-physical','forge-cache-physical']);
});

function deepNestCase(severity,heroes=2,instability=6){
 const nest={...card('EN047'),uid:'deep-nest-physical'},game=fixture(nest);
 game.campaign.activeEvent='WE009';
 game.campaign.c3Instability=instability;
 Object.assign(game.tiles['0,0'],{id:'L095',name:'Outer Mine',terrain:'Mine',revealed:true});
 if(heroes===1)game.partyHeroes=['Aldric'];
 for(const hero of ['Kael','Mira'].slice(0,Math.max(0,heroes-2))){
  game.partyHeroes.push(hero);
  game.heroRuntimeStates[hero]={x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[]};
 }
 return {game,p:{...pending(nest,severity),source:'First Visit',firstVisitTileKey:'0,0'}};
}
const deepNestBattle=game=>Object.values(game[E.beastRewardKey]||{}).find(row=>row.cardId==='EN047');

test('EN047 Deep Nest resolves each printed roster with ordinary party adjustment and only the first Critical Health bonus',()=>{
 const rosters=[['E051'],['E051','E051'],['E052','E051'],['E052','E051','E051']];
 for(const [band,printed] of rosters.entries())for(const heroes of [1,2,3,4])for(const instability of [5,6,8]){
  const {game,p}=deepNestCase(band*2+1,heroes,instability);
  const before=structuredClone(game),out=E.resolve(game,p,{},env);
  assert.ok(out.game,out.error);
  assert.deepEqual(game,before);
  assert.deepEqual(out.game.encDiscard,[]);
  const enemies=out.game.tiles['0,0'].enemies,roster=printed.slice();
  if(heroes===1&&roster.length>1)roster.pop();
  if(heroes>2)roster.push(...Array(heroes-2).fill('E051'));
  assert.deepEqual(enemies.map(unit=>unit.workbookId),roster);
  assert.deepEqual(enemies.map(({hp,max})=>[hp,max]),roster.map((id,index)=>{
   const health=(id==='E052'?18:10)+Number(index===0&&instability>=6);
   return [health,health];
  }));
  const battle=deepNestBattle(out.game);
  assert.equal(battle.card.uid,'deep-nest-physical');
  assert.equal(battle.stage,'combat');
  assert.deepEqual(battle.enemyIds,enemies.map(unit=>unit.roomEnemyId3301));
  assert.equal(new Set(battle.enemyIds).size,enemies.length);
  assert.equal(out.game.activeEncounter320.severity,p.severity);
  assert.match(E.resolve(out.game,p,{},env).error,/already resolved/);
 }
 const {game,p}=deepNestCase(2);
 for(const change of [{terrain:'Forest'},{faceDown:true},{revealed:false}]){
  const invalid=structuredClone(game);
  Object.assign(invalid.tiles['0,0'],change);
  assert.match(E.resolve(invalid,p,{},env).error,/revealed Mine or Cavern/);
 }
 assert.match(E.resolve(game,{...p,origin:{x:1,y:0}},{},env).error,/revealed Mine or Cavern/);
});

test('EN047 Deep Nest waits for exact defeats before the one stocked material or 25 Gold choice',()=>{
 const world=require('../public/enemy-world-v1074.js');
 const {game,p}=deepNestCase(3),stock=['LT001','LT041','LT117','LT031','LT031'];
 game.lootDeck=stock.slice();
 game.inventory.Aldric.push({kind:'loot',id:'LT031',key:'loot:LT031',qty:10});
 const open=()=>{
  const out=E.resolve(game,p,{},env);
  assert.ok(out.game,out.error);
  return out.game;
 };
 const state=open(),battle=deepNestBattle(state),claim={id:'nest-claim',receipt:battle.id,choice:'loot',recipient:'Rowan'};
 assert.match(E.claimBeastReward(state,'Aldric',claim).error,/No Encounter reward is ready/);
 const defeat=(g,id)=>{
  const unit=world.find(g,id).en;
  assert.equal(world.damageEnemy(g,unit,unit.hp).defeated,true);
 };
 defeat(state,battle.enemyIds[0]);
 assert.deepEqual(E.settleBeastRewards(state),[]);
 assert.equal(battle.stage,'combat');
 assert.equal(state.gold,100);
 assert.deepEqual(state.lootDeck,stock);
 defeat(state,battle.enemyIds[1]);
 E.settleBeastRewards(state);
 assert.equal(battle.stage,'ready');
 assert.deepEqual(state.encDiscard,[]);
 assert.deepEqual(E.beastRewardOffers(state,'Aldric'),[
  {id:battle.id,name:'Deep Nest',gold:25,loot:true,recipients:['Rowan'],lootLabel:'Draw one source-matched Crafting Material'},
 ]);
 assert.match(E.claimBeastReward(state,'Rowan',claim).error,/No Encounter reward is ready/);
 assert.match(E.claimBeastReward(state,'Aldric',{...claim,recipient:'Aldric'}).error,/source-matched Crafting Material/);
 const material=structuredClone(state),earned=E.claimBeastReward(material,'Aldric',claim,{random:()=>0.99});
 assert.deepEqual(earned.beastReward.lootIds,['LT031']);
 assert.equal(earned.beastReward.recipient,'Rowan');
 assert.equal(material.gold,100);
 assert.deepEqual(material.lootDeck,['LT001','LT041','LT117','LT031']);
 assert.deepEqual(material.inventory.Rowan,[{kind:'loot',id:'LT031',key:'loot:LT031',qty:1}]);
 assert.deepEqual(material.encDiscard.map(row=>row.uid),['deep-nest-physical']);
 assert.match(E.claimBeastReward(material,'Aldric',claim).error,/No Encounter reward is ready/);
 const gold=structuredClone(state);
 assert.equal(E.claimBeastReward(gold,'Aldric',{...claim,choice:'gold',recipient:undefined}).beastReward.gold,25);
 assert.equal(gold.gold,125);
 assert.deepEqual(gold.lootDeck,stock);
 assert.deepEqual(gold.encDiscard.map(row=>row.uid),['deep-nest-physical']);
 const disappeared=open();
 disappeared.tiles['0,0'].enemies=[];
 E.settleBeastRewards(disappeared);
 assert.equal(deepNestBattle(disappeared).stage,'resolved');
 assert.deepEqual(E.beastRewardOffers(disappeared,'Aldric'),[]);
 assert.equal(disappeared.gold,100);
 assert.deepEqual(disappeared.lootDeck,stock);
});

const stalkerRules=require('../public/enemy-world-v1074.js');
const stalkerTerrain=require('../public/merchant-terrain-rules-33627.js');
function stalkerEncounterFixture({severity=4,event='WE010',withFracture=true}={}){
 const draw=pending({...card('EN051'),uid:'printed-deep-stalkers'},severity);
 const game=fixture(draw.card);
 Object.assign(game.campaign,{activeEvent:'WE010',currentQuest:'Q028',c3Instability:withFracture?3:2});
 game.tiles=causewayTiles();
 E.setupDeepRoadFractures(game);
 game.campaign.activeEvent=event;
 return {game,draw};
}
test('EN051 Stalkers on the Road comes from Ancient, Deep Road or Cavern Travel terrain',()=>{
 const stalkers=card('EN051');
 for(const location of [{terrain:'Ancient'},{type:'Deep Road'},{terrain:'Cavern'}])
  assert.equal(stalkerTerrain.eligibleEncounterIndex([stalkers],location,'Travel'),0);
 for(const location of [{terrain:'Mine'},{terrain:'Forge'},{name:'Deep Road Village',terrain:'Urban'}])
  assert.equal(stalkerTerrain.eligibleEncounterIndex([stalkers],location,'Travel'),-1);
});
test('EN051 exact two-Hero rosters hold one physical card and only offer rewards after tracked defeats',()=>{
 for(const [severity,roster] of [[2,['E058']],[4,['E058','E058']],[6,['E058','E058','E057']],[7,['E058','E058','E059']]]){
  const {game,draw}=stalkerEncounterFixture({severity});
  game.lootDeck=['LT117','LT041','LT001','LT001'];
  const result=E.resolve(game,draw,{},env);assert.ok(!result.error,result.error);
  const opened=result.game;
  assert.deepEqual(opened.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),roster);
  const [battle]=Object.values(opened[E.beastRewardKey]);
  assert.equal(battle.card.uid,'printed-deep-stalkers');assert.deepEqual(opened.encDiscard,[]);
  assert.deepEqual(E.beastRewardOffers(opened,'Aldric'),[]);
  const opponents=opened.tiles['0,0'].enemies.slice();
  for(const enemy of opponents.slice(0,-1))stalkerRules.damageEnemy(opened,enemy,enemy.hp);
  assert.deepEqual(E.settleBeastRewards(opened),[]);
  stalkerRules.damageEnemy(opened,opponents.at(-1),opponents.at(-1).hp);
  E.settleBeastRewards(opened);
  const [option]=E.beastRewardOffers(opened,'Aldric');
  assert.equal(option.gold,25);
  const choice=severity===2?'loot':'gold';
  const staff=E.claimBeastReward(opened,'Aldric',{receipt:option.id,choice,recipient:choice==='loot'?'Rowan':undefined},env);
  assert.equal(staff.error,undefined);
  if(choice==='loot'){
   assert.equal(opened.gold,game.gold);
   assert.deepEqual(staff.beastReward.lootIds,['LT001']);
   assert.deepEqual(opened.lootDeck,['LT117','LT041','LT001']);
   assert.deepEqual(opened.inventory.Rowan.map(item=>item.id),['LT001']);
  }else{
   assert.equal(opened.gold,game.gold+25);
   assert.deepEqual(opened.lootDeck,game.lootDeck);
  }
  assert.deepEqual(opened.encDiscard.map(copy=>copy.uid),['printed-deep-stalkers']);
  assert.match(E.claimBeastReward(opened,'Aldric',{receipt:option.id,choice}).error,/No Encounter/);
 }
});
test('EN051 WE010 Fracture affects only the first placed Stalker’s first actual Attack',()=>{
 for(const [event,fracture,expected] of [['WE010',true,1],['WE010',false,0],['WE011',true,0]]){
  const {game,draw}=stalkerEncounterFixture({event,withFracture:fracture});
  const opened=E.resolve(game,draw,{},env).game;
  assert.ok(opened);
  const [first,second]=opened.tiles['0,0'].enemies;
  opened.phase='Enemy Phase';
  stalkerRules.activationStart(opened,first);
  stalkerRules.activationEnd(opened,first);
  S.end(first,{token:'held-without-attacking'});
  opened.round++;
  stalkerRules.activationStart(opened,first);stalkerRules.activationStart(opened,second);
  const attack={isAttack:true,melee:true};
  assert.equal(stalkerRules.attackMods(opened,second,'Aldric',attack).attackBonus,0);
  assert.equal(stalkerRules.attackMods(opened,first,'Aldric',{...attack,preview:true}).attackBonus,expected);
  assert.equal(stalkerRules.attackMods(opened,first,'Aldric',attack).attackBonus,expected);
  assert.equal(stalkerRules.attackMods(opened,first,'Rowan',attack).attackBonus,expected,'redirect keeps the same Attack modifier');
  stalkerRules.run(opened,first,'afterAttack',[stalkerRules.context(opened,first).heroes.find(hero=>hero.id==='Rowan')],{attack:{...attack,damage:1}});
  assert.equal(stalkerRules.attackMods(opened,first,'Rowan',attack).attackBonus,0);
 }
});

test('EN051 unambiguous party scaling changes only printed ordinary Stalkers and protects the Elite',()=>{
 for(const [severity,ordinary,elite] of [[1,1,[]],[3,2,[]],[7,2,['E059']]]){
  for(const size of [1,2,3,4]){
   const {game,draw}=stalkerEncounterFixture({severity});
   const extras=['Lyra','Elara'].slice(0,Math.max(0,size-2));
   game.partyHeroes=['Aldric','Rowan'].slice(0,size).concat(extras);
   for(const hero of extras){
    if(hero==='Lyra')game.lyra={hp:8,maxHp:8,x:0,y:0};
    else game.heroRuntimeStates[hero]={hp:8,maxHp:8,x:0,y:0};
   }
   const expected=Math.max(1,ordinary+size-2);
   const outcome=E.resolve(game,draw,{},env);
   assert.deepEqual(outcome.game?.tiles['0,0'].enemies.map(en=>en.workbookId).sort(),[...Array(expected).fill('E058'),...elite]);
  }
 }
});


test('EN055 Dormant Sentinel only draws at Ancient, Forge or Deep Road sites',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js'),sentinel=card('EN055');
 for(const site of [{terrain:'Ancient'},{terrain:'Forge'},{terrain:'Cavern',traits:['Deep Road']},
  {terrain:'Mine',traits:['Ancient']}])assert.equal(merchant.eligibleEncounterIndex([sentinel],site),0);
 for(const site of [{terrain:'Mine'},{terrain:'Forest'},{terrain:'Road'}])
  assert.equal(merchant.eligibleEncounterIndex([sentinel],site),-1);
});

function dormantSentinelCase(severity,instability=6,highGroupApplied=false){
 const sentinel={...card('EN055'),uid:'dormant-sentinel-physical'},game=fixture(sentinel);
 Object.assign(game.campaign,{activeEvent:'WE009',currentQuest:'Q027',c3Instability:instability,
  c34Quest:{id:'Q027',resolved:false,counters:{},flags:{highGroupApplied},objectives:{}}});
 Object.assign(game.tiles['0,0'],{id:'L098',name:'Survey Chamber',terrain:'Mine',traits:['Ironspine','Ancient'],revealed:true});
 const p={...pending(sentinel,severity),source:'First Visit',firstVisitTileKey:'0,0'};
 return {game,p};
}
const dormantSentinelBattle=game=>Object.values(game[E.beastRewardKey]||{}).find(row=>row.cardId==='EN055');

test('EN055 Dormant Sentinel inspection awards one Lore without waking or spending Critical',()=>{
 const {game,p}=dormantSentinelCase(2),result=E.resolve(game,p,{},env);
 assert.ok(result.game,result.error);
 const out=result.game;
 assert.equal(out.partyLore1058,1);
 assert.equal(out.gold,game.gold);
 assert.deepEqual(out.lootDeck,game.lootDeck);
 assert.equal(out.campaign.c34Quest.flags.highGroupApplied,false);
 assert.deepEqual(out.tiles['0,0'].enemies,[]);
 assert.equal(dormantSentinelBattle(out),undefined);
 assert.deepEqual(out.encDiscard.map(card=>card.uid),['dormant-sentinel-physical']);
 assert.match(E.resolve(out,p,{},env).error,/already resolved/);
});

test('EN055 Dormant Sentinel keeps Elite bodies and applies the first Critical Construct bonus only once',()=>{
 const rosters=[['E055'],['E055','E059'],['E055','E055']];
 for(const [index,ids] of rosters.entries())for(const [pressure,spent] of [[5,false],[6,false],[7,false],[7,true],[8,false]]){
  const {game,p}=dormantSentinelCase(index*2+3,pressure,spent);
  game.partyHeroes.push('Kael','Mira');
  for(const hero of ['Kael','Mira'])game.heroRuntimeStates[hero]={x:0,y:0,hp:8,maxHp:8,conditions:[]};
  const result=E.resolve(game,p,{},env);
  assert.ok(result.game,result.error);
  const out=result.game,first=pressure>=6&&pressure<=7&&!spent,units=out.tiles['0,0'].enemies;
  assert.deepEqual(units.map(unit=>unit.workbookId),ids);
  assert.deepEqual(units.map(({hp,max})=>[hp,max]),ids.map((id,i)=>i===0&&first?[18,18]:[17,17]));
  assert.equal(out.campaign.c34Quest.flags.highGroupApplied,spent||first);
  assert.equal(out.partyLore1058||0,0);
  assert.equal(out.gold,game.gold);
  assert.deepEqual(out.encDiscard,[]);
  assert.deepEqual(dormantSentinelBattle(out).enemyIds,units.map(unit=>unit.roomEnemyId3301));
  assert.match(E.resolve(out,p,{},env).error,/already resolved/);
 }
 const {game,p}=dormantSentinelCase(7,6);
 const out=E.resolve(game,p,{},env).game;
 const later=E.resolve(out,{...p,card:{...p.card,uid:'later-reshuffled-copy'},encounterSerial33621:2},{},env).game;
 assert.deepEqual(later.tiles['0,0'].enemies.map(enemy=>enemy.max),[18,17,17,17]);
});

test('EN055 Dormant Sentinel Gold waits for exact victory and never substitutes stock for Mechanical Part',()=>{
 const {game,p}=dormantSentinelCase(7),resolve=()=>E.resolve(game,p,{},env).game,out=resolve();
 assert.ok(out,'the authored battle must open');
 const world=require('../public/enemy-world-v1074.js');
 const row=dormantSentinelBattle(out),choice={id:'dormant-sentinel-gold',receipt:row.id,choice:'gold'};
 assert.match(E.claimBeastReward(out,'Aldric',choice).error,/No Encounter reward is ready/);
 for(const [index,id] of row.enemyIds.entries()){
  const {en}=world.find(out,id);
  assert.equal(world.damageEnemy(out,en,en.hp).defeated,true);
  E.settleBeastRewards(out);
  assert.equal(row.stage,index===0?'combat':'ready');
  assert.equal(out.gold,game.gold);
 }
 assert.deepEqual(E.beastRewardOffers(out,'Aldric'),[
  {id:row.id,name:'Dormant Sentinel',gold:25,loot:false,lootLabel:'Take one Mechanical Part'},
 ]);
 assert.match(E.claimBeastReward(out,'Aldric',{...choice,choice:'loot',recipient:'Aldric'}).error,/Mechanical Part/);
 assert.deepEqual(out.lootDeck,game.lootDeck);
 assert.match(E.claimBeastReward(out,'Rowan',choice).error,/No Encounter reward is ready/);
 assert.equal(E.claimBeastReward(out,'Aldric',choice).beastReward.gold,25);
 assert.equal(out.gold,game.gold+25);
 assert.deepEqual(out.lootDeck,game.lootDeck);
 assert.deepEqual(out.encDiscard.map(card=>card.uid),['dormant-sentinel-physical']);
 assert.match(E.claimBeastReward(out,'Aldric',choice).error,/No Encounter reward is ready/);
 const noVictory=resolve();
 noVictory.tiles['0,0'].enemies=[];
 E.settleBeastRewards(noVictory);
 assert.deepEqual(E.beastRewardOffers(noVictory,'Aldric'),[]);
 assert.equal(noVictory.gold,game.gold);
 assert.deepEqual(noVictory.lootDeck,game.lootDeck);
});

const rotfangWorld=require('../public/enemy-world-v1074.js');
const rotfangTerrain=require('../public/merchant-terrain-rules-33627.js');
function rotfangPackFixture(severity){
 const draw=pending({...card('EN062'),uid:'rotfang-physical-copy'},severity);
 const game=fixture(draw.card);
 Object.assign(game.campaign,{currentQuest:'Q037',activeEvent:'WE013',c4Blight:5});
 Object.assign(game.tiles['0,0'],{id:'L133',name:'Moss Road',terrain:'Forest',type:'Forest Road',revealed:true,visited:true});
 game.lootDeck=['LT117','LT031','LT001','LT001'];
 return {game,draw};
}
test('EN062 Rotfang Pack draws only from Forest and Ancient Forest',()=>{
 const printed=card('EN062');
 for(const terrain of ['Forest','Ancient Forest'])assert.equal(rotfangTerrain.eligibleEncounterIndex([printed],{terrain},'Travel'),0);
 for(const terrain of ['Grove','Urban','Cavern'])assert.equal(rotfangTerrain.eligibleEncounterIndex([printed],{terrain},'Travel'),-1);
});
test('EN062 Rotfang Pack binds the four printed rosters and one physical card',()=>{
 const rosters=[['E070'],['E070','E070'],['E070','E070','E069'],['E070','E070','E070','E071']];
 for(const [index,severity] of [2,4,6,7].entries()){
  const {game,draw}=rotfangPackFixture(severity);
  const outcome=E.resolve(game,draw,{},env);assert.ok(!outcome.error,outcome.error);
  const settled=outcome.game,foes=settled.tiles['0,0'].enemies;
  assert.deepEqual(foes.map(enemy=>enemy.workbookId),rosters[index]);
  assert.deepEqual(foes.map(enemy=>[enemy.hp,enemy.max]),rosters[index].map(id=>Array(2).fill(rotfangWorld.C.get(id).hp)));
  const [battle]=Object.values(settled[E.beastRewardKey]);
  assert.deepEqual(battle.enemyIds,foes.map(enemy=>enemy.roomEnemyId3301));
  assert.equal(battle.card.uid,'rotfang-physical-copy');
  assert.deepEqual(settled.encDiscard,[]);
  assert.deepEqual(E.beastRewardOffers(settled,'Aldric'),[]);
 }
});
test('EN062 exact victory pays 25 Gold or one stocked source-matched Loot to a named Hero',()=>{
 for(const choice of ['gold','loot',null]){
  const {game,draw}=rotfangPackFixture(2);
  const outcome=E.resolve(game,draw,{},env);assert.ok(!outcome.error,outcome.error);
  const settled=outcome.game,[battle]=Object.values(settled[E.beastRewardKey]);
  const [wolf]=settled.tiles['0,0'].enemies;
  if(choice===null)settled.tiles['0,0'].enemies=[];
  else rotfangWorld.damageEnemy(settled,wolf,wolf.hp);
  E.settleBeastRewards(settled);
  if(choice===null){
   assert.deepEqual(E.beastRewardOffers(settled,'Aldric'),[]);assert.equal(battle.stage,'resolved');
  }else{
   const command={choice,receipt:battle.id,...(choice==='loot'?{recipient:'Rowan'}:{})};
   assert.equal(E.claimBeastReward(settled,'Aldric',command,env).error,undefined);
   assert.match(E.claimBeastReward(settled,'Aldric',command,env).error,/No Encounter/);
  }
  assert.equal(settled.gold,game.gold+(choice==='gold'?25:0));
  assert.deepEqual(settled.lootDeck,choice==='loot'?['LT117','LT031','LT001']:game.lootDeck);
  assert.deepEqual(settled.inventory.Rowan.map(item=>item.id),choice==='loot'?['LT001']:[]);
  assert.deepEqual(settled.encDiscard.map(card=>card.uid),['rotfang-physical-copy']);
 }
});

test('EN062 first eligible high-Blight group gives every bound Enemy one shared Health increase',()=>{
 for(const track of [5,6,7,8]){
  const {game,draw}=rotfangPackFixture(7);
  game.campaign.c4Blight=track;
  game.campaign.c34Quest={id:'Q037',resolved:false,objectives:{},flags:{}};
  const outcome=E.resolve(game,draw,{},env);assert.ok(!outcome.error,outcome.error);
  const opened=outcome.game,foes=opened.tiles['0,0'].enemies;
  const expected=[11,11,11,20].map(hp=>hp+Number(track>=6));
  assert.deepEqual(foes.map(enemy=>[enemy.hp,enemy.max]),expected.map(hp=>[hp,hp]));
  assert.equal(!!opened.campaign.c34Quest.flags.highGroupApplied,track>=6);
  assert.equal(E.resolve(opened,draw,{},env).game,undefined);
  const stale=structuredClone(game);
  E.preserve(opened,stale);
  assert.equal(!!stale.campaign.c34Quest.flags.highGroupApplied,track>=6);
  opened.tiles['0,0'].enemies=[];
  const later={...draw,severity:2,encounterSerial33621:2};
  const repeat=E.resolve(opened,later,{},env).game;
  assert.deepEqual(repeat.tiles['0,0'].enemies.map(enemy=>[enemy.hp,enemy.max]),[[11,11]]);
 }
 const {game,draw}=rotfangPackFixture(4);
 Object.assign(game.campaign,{c4Blight:7,c34Quest:{id:'Q037',resolved:false,flags:{highGroupApplied:true}}});
 const fromOlderSave=E.resolve(game,draw,{},env).game;
 assert.deepEqual(fromOlderSave.tiles['0,0'].enemies.map(enemy=>[enemy.hp,enemy.max]),[[11,11],[11,11]]);
});


function fungalBloomFixture(severity,blight=5){
 const draw=pending({...card('EN066'),uid:'fungal-bloom-physical-copy'},severity);
 const game=fixture(draw.card);
 Object.assign(game.campaign,{currentQuest:'Q038',activeEvent:'WE013',c4Blight:blight,
  c34Quest:{id:'Q038',resolved:false,flags:{}}});
 Object.assign(game.tiles['0,0'],{id:'L137',name:'Fungal Hollow',terrain:'Forest',revealed:true,visited:true});
 game.lootDeck=['LT057','LT001','LT002'];
 return {game,draw};
}
const fungalBattle=game=>Object.values(game[E.beastRewardKey]||{}).find(row=>row.cardId==='EN066');
test('EN066 Fungal Bloom binds its four terrain rosters and scales only the printed Standard enemy',()=>{
 const printed=card('EN066');
 for(const terrain of ['Forest','Fungal'])assert.equal(rotfangTerrain.eligibleEncounterIndex([printed],{terrain},'Travel'),0);
 for(const terrain of ['Grove','Ancient Forest','Cavern'])assert.equal(rotfangTerrain.eligibleEncounterIndex([printed],{terrain},'Travel'),-1);
 const expected=[
  [['E069'],['E069'],['E069','E069'],['E069','E069','E069']],
  [['E079'],['E079'],['E079'],['E079']],
  [['E079'],['E079','E069'],['E079','E069','E069'],['E079','E069','E069','E069']],
  [['E079','E079'],['E079','E079','E069'],['E079','E079','E069','E069'],['E079','E079','E069','E069','E069']],
 ];
 for(const [band,severity] of [2,4,6,7].entries())for(const count of [1,2,3,4]){
  const {game,draw}=fungalBloomFixture(severity);
  game.partyHeroes=['Aldric','Rowan','Elara','Kael'].slice(0,count);
  for(const hero of game.partyHeroes.slice(2))game.heroRuntimeStates[hero]={x:0,y:0,hp:7};
  const result=E.resolve(game,draw,{},env);assert.ok(result.game,result.error);
  const state=result.game,foes=state.tiles['0,0'].enemies,battle=fungalBattle(state);
  assert.deepEqual(foes.map(enemy=>enemy.workbookId),expected[band][count-1]);
  assert.deepEqual(battle.enemyIds,foes.map(enemy=>enemy.roomEnemyId3301));
  assert.deepEqual(state.encDiscard,[]);
  assert.equal(battle.card.uid,draw.card.uid);
 }
});
test('EN066 Fungal Bloom applies the shared first Blight group flag to every printed enemy only once',()=>{
 for(const blight of [5,6,7,8]){
  const {game,draw}=fungalBloomFixture(7,blight);
  const state=E.resolve(game,draw,{},env).game;
  const battle=fungalBattle(state),foes=state.tiles['0,0'].enemies;
  const expected=[16,16,9].map(hp=>hp+Number(blight>=6));
  assert.deepEqual(foes.map(enemy=>[enemy.hp,enemy.max]),expected.map(hp=>[hp,hp]));
  assert.equal(!!state.campaign.c34Quest.flags.highGroupApplied,blight>=6);
  const resume=structuredClone(game);E.preserve(state,resume);
  assert.equal(!!resume.campaign.c34Quest.flags.highGroupApplied,blight>=6);
  assert.equal(battle.stage,'combat');
 }
 const {game,draw}=fungalBloomFixture(2,6),previous={...draw,card:card('EN062')};
 const first=E.resolve(game,previous,{},env).game;
 const state=E.resolve(first,{...draw,encounterSerial33621:2},{},env).game;
 assert.equal(state.tiles['0,0'].enemies.at(-1).hp,9);
});
test('EN066 Fungal Bloom penalizes every local recovery, then only an exact victory offers 25 Gold',()=>{
 for(const victory of [false,true]){
  const {game,draw}=fungalBloomFixture(2);
  game.hp=3;game.actions=3;
  game.inventory.Aldric=[{kind:'loot',id:'LT002',key:'loot:LT002',qty:2}];
  const opened=E.resolve(game,draw,{},env).game,battle=fungalBattle(opened),[enemy]=opened.tiles['0,0'].enemies;
  const M=require('../public/mechanics-rules-33621.js'),potion={itemKey:'loot:LT002',targetHero:'Aldric'};
  const recover=h=>S.recoveryAmount(S.body(opened,h),3,{game:opened,hero:h,round:opened.round,capacity:6});
  const goldClaim={id:'fungal-victory-gold',receipt:battle.id,choice:'gold'};
  assert.equal(recover('Aldric'),2);assert.equal(recover('Rowan'),2);
  opened.heroRuntimeStates.Rowan.x=1;
  assert.equal(recover('Rowan'),3);
  assert.equal(M.useHealingPotion1082(opened,'Aldric',potion).heal,3);
  assert.equal(M.useHealingPotion1082(opened,'Aldric',potion).heal,3);
  assert.equal(opened.hp,9);assert.equal(opened.actions,1);
  assert.match(E.claimBeastReward(opened,'Aldric',goldClaim,env).error,/No Encounter reward is ready/);
  if(victory)rotfangWorld.damageEnemy(opened,enemy,enemy.hp);
  else opened.tiles['0,0'].enemies=[];
  E.settleBeastRewards(opened);
  assert.equal(recover('Aldric'),3);
  if(victory){
   assert.deepEqual(E.beastRewardOffers(opened,'Aldric').map(({gold,loot,lootLabel})=>({gold,loot,lootLabel})),
    [{gold:25,loot:false,lootLabel:'Take one Fungal material'}]);
   assert.match(E.claimBeastReward(opened,'Rowan',goldClaim,env).error,/No Encounter reward is ready/);
   assert.match(E.claimBeastReward(opened,'Aldric',{...goldClaim,choice:'loot',recipient:'Rowan'},env).error,/Fungal material/);
   assert.equal(E.claimBeastReward(opened,'Aldric',goldClaim,env).beastReward.gold,25);
   assert.match(E.claimBeastReward(opened,'Aldric',goldClaim,env).error,/No Encounter reward is ready/);
  }else assert.deepEqual(E.beastRewardOffers(opened,'Aldric'),[]);
  assert.equal(opened.gold,game.gold+(victory?25:0));
  assert.deepEqual(opened.lootDeck,game.lootDeck);
  assert.deepEqual(opened.encDiscard.map(card=>card.uid),[draw.card.uid]);
 }
});

test('EN057 Construct Wake draws at Forge, Ancient or Worldforge only',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js'),target={...card('EN057'),uid:'construct-wake-physical'};
 const other={...card('EN049'),uid:'other-encounter-physical'},deck=[target,other];
 for(const location of [{terrain:'Forge'},{terrain:'Ancient'},{terrain:'Magma',traits:['Forge']},
  {terrain:'Stone',type:'Worldforge'}])assert.equal(merchant.eligibleEncounterIndex(deck,location),0);
 assert.equal(merchant.eligibleEncounterIndex(deck,{terrain:'Mine'}),1);
 assert.equal(merchant.eligibleEncounterIndex(deck,{terrain:'Road'}),-1);
 assert.deepEqual(deck.map(card=>card.uid),['construct-wake-physical','other-encounter-physical']);
});

function constructWakeCase(severity,instability=6,used=false,heroes=2){
 const wake={...card('EN057'),uid:'construct-wake-physical'},game=fixture(wake);
 Object.assign(game.campaign,{activeEvent:'WE011',currentQuest:'Q031',c3Instability:instability,
  c34Quest:{id:'Q031',resolved:false,counters:{},flags:{highGroupApplied:used},objectives:{}}});
 Object.assign(game.tiles['0,0'],{id:'L111',name:'Smelter Walk',terrain:'Forge',traits:['Ironspine','Forge'],revealed:true});
 if(heroes===1)game.partyHeroes=['Aldric'];
 for(const hero of ['Kael','Mira'].slice(0,Math.max(0,heroes-2))){
  game.partyHeroes.push(hero);
  game.heroRuntimeStates[hero]={x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[]};
 }
 return {game,p:{...pending(wake,severity),source:'First Visit',firstVisitTileKey:'0,0'}};
}
const constructWakeBattle=game=>Object.values(game[E.beastRewardKey]||{}).find(row=>row.cardId==='EN057');

test('EN057 Construct Wake preserves all Elite rosters, printed prior damage and first Critical group Health',()=>{
 const rosters=[['E062'],['E062'],['E062','E063'],['E062','E062','E063']];
 for(const [band,ids] of rosters.entries())for(const [pressure,used] of [[5,false],[6,false],[7,false],[7,true],[8,false]]){
  for(const party of [1,2,3,4]){
   const {game,p}=constructWakeCase(band*2+1,pressure,used,party),out=E.resolve(game,p,{},env);
   assert.ok(out.game,out.error);
   const first=pressure>=6&&pressure<=7&&!used,units=out.game.tiles['0,0'].enemies;
   assert.deepEqual(units.map(unit=>unit.workbookId),ids);
   assert.deepEqual(units.map(({hp,max})=>[hp,max]),ids.map(id=>{
    if(id==='E063')return [14,14];
    const max=20+Number(first);
    return [max-(band===0?2:0),max];
   }));
   assert.equal(out.game.campaign.c34Quest.flags.highGroupApplied,used||first);
   assert.deepEqual(out.game.encDiscard,[]);
   assert.deepEqual(constructWakeBattle(out.game).enemyIds,units.map(unit=>unit.roomEnemyId3301));
   assert.match(E.resolve(out.game,p,{},env).error,/already resolved/);
  }
 }
 const world=require('../public/enemy-world-v1074.js');
 const {game,p}=constructWakeCase(7,6),sentinel={...card('EN055'),uid:'prior-dormant-sentinel'};
 const first=E.resolve(game,{...p,card:sentinel,severity:4},{},env).game;
 const [sentry]=first.tiles['0,0'].enemies;
 assert.equal(sentry.max,18);
 assert.equal(world.damageEnemy(first,sentry,sentry.hp+1).defeated,true);
 E.settleBeastRewards(first);
 const precedent=dormantSentinelBattle(first);
 assert.equal(E.claimBeastReward(first,'Aldric',{receipt:precedent.id,choice:'gold'}).beastReward.gold,25);
 const later=E.resolve(first,{...p,encounterSerial33621:2},{},env).game;
 assert.deepEqual(later.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).map(enemy=>enemy.max),[20,20,14]);
 assert.deepEqual(later.encDiscard.map(card=>card.uid),['prior-dormant-sentinel']);
 const wounded=constructWakeCase(1,6),out=E.resolve(wounded.game,wounded.p,{},env).game;
 const [golem]=out.tiles['0,0'].enemies;
 const strike={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,eventId:'construct-wake-paid'};
 assert.equal(world.damageEnemy(out,golem,5,strike).damage,4);
 assert.equal(golem.hp,15);
});

test('EN057 Construct Wake waits for all exact defeats and transfers one available matched Loot or forfeits it',()=>{
 const {game,p}=constructWakeCase(7),world=require('../public/enemy-world-v1074.js');
 game.lootDeck=['LT031','LT168','LT039','LT039'];
 game.inventory.Aldric.push({id:'LT039',kind:'loot',key:'loot:LT039',qty:8});
 const opened=E.resolve(game,p,{},env).game;
 assert.ok(opened);
 const row=constructWakeBattle(opened),request={id:'take-bound-wake-loot',receipt:row.id,choice:'loot',recipient:'Rowan'};
 assert.match(E.claimBeastReward(opened,'Aldric',request).error,/No Encounter reward is ready/);
 for(const [index,id] of row.enemyIds.entries()){
  const {en}=world.find(opened,id);
  assert.equal(world.damageEnemy(opened,en,en.hp+1).defeated,true);
  E.settleBeastRewards(opened);
  assert.equal(row.stage,index<2?'combat':'ready');
  assert.equal(opened.gold,game.gold);
 }
 const [offer]=E.beastRewardOffers(opened,'Aldric');
 assert.deepEqual(offer.recipients,['Rowan']);
 assert.equal(offer.gold,undefined);
 assert.equal(offer.unavailableLabel,'Take one Mechanical Part');
 assert.match(E.claimBeastReward(opened,'Aldric',{...request,choice:'gold'}).error,/draw one source-matched Loot/);
 assert.match(E.claimBeastReward(opened,'Aldric',{...request,recipient:'Aldric'}).error,/source-matched Loot/);
 assert.match(E.claimBeastReward(opened,'Rowan',request).error,/No Encounter reward is ready/);
 const earned=E.claimBeastReward(opened,'Aldric',request,{random:()=>0.99});
 assert.deepEqual(earned.beastReward.lootIds,['LT039']);assert.equal(earned.beastReward.recipient,'Rowan');
 assert.deepEqual(opened.inventory.Rowan,[{id:'LT039',kind:'loot',key:'loot:LT039',qty:1}]);
 assert.deepEqual(opened.lootDeck,['LT031','LT168','LT039']);
 assert.equal(opened.gold,game.gold);
 assert.deepEqual(opened.encDiscard.map(card=>card.uid),['construct-wake-physical']);
 assert.match(E.claimBeastReward(opened,'Aldric',request).error,/No Encounter reward is ready/);
 for(const confirmed of [true,false]){
  const barren=structuredClone(game);
  barren.lootDeck=['LT031','LT168'];
  const result=E.resolve(barren,p,{},env).game,done=constructWakeBattle(result);
  if(confirmed){
   for(const id of done.enemyIds){
    const {en}=world.find(result,id);
    assert.equal(world.damageEnemy(result,en,en.hp+1).defeated,true);
   }
  }else result.tiles['0,0'].enemies=[];
  E.settleBeastRewards(result);
  assert.equal(done.stage,'resolved');assert.deepEqual(E.beastRewardOffers(result,'Aldric'),[]);
  assert.deepEqual(result.lootDeck,barren.lootDeck);assert.equal(result.gold,barren.gold);
  assert.deepEqual(result.encDiscard.map(card=>card.uid),['construct-wake-physical']);
 }
});

test('EN057 Construct Wake preserves spent Critical across a same-attempt stale snapshot',()=>{
 const {game,p}=constructWakeCase(7,6);
 const opened=E.resolve(game,p,{},env).game;
 assert.equal(opened.campaign.c34Quest.flags.highGroupApplied,true);
 const stale=structuredClone(opened);
 stale.campaign.c34Quest.flags.highGroupApplied=false;
 E.preserve(opened,stale);
 assert.equal(stale.campaign.c34Quest.flags.highGroupApplied,true);
 const fresh=structuredClone(game);
 E.preserve(opened,fresh,{freshAttempt:true});
 assert.equal(fresh.campaign.c34Quest.flags.highGroupApplied,false);
 const advanced=structuredClone(game);
 advanced.campaign.currentQuest=advanced.campaign.c34Quest.id='Q032';
 E.preserve(opened,advanced);
 assert.equal(advanced.campaign.c34Quest.flags.highGroupApplied,false);
});
