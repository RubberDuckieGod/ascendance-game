'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const H=require('../public/healing-summons-rules-33627.js');
const R=require('../public/party-resource-extras-v1058.js');

function game(){
 return {
  partyHeroes:['Aldric','Lyra','Thorne'],
  campaign:{instanceId32537:'lava-proof',currentQuest:'Q009',day:1,questAttempt:1},
  round:3,phase:'Hero Phase',hp:6,hero:{x:0,y:0},actions:2,conditions:[],
  lyra:{hp:6,x:0,y:0,actions:3,conditions:[]},
  heroRuntimeStates:{Thorne:{hp:6,x:1,y:0,actions:3,conditions:[]}},
  tiles:{'0,0':{id:'L026',enemies:[]},'1,0':{id:'L033',enemies:[]}},
 };
}

function endEnemyPhase(g){
 g.phase='World Phase';
 assert.equal(W.phaseEnd(g),true);
}

function enemy(id,hp,conditions=[]){
 const source=W.C.byId.E001;
 return {...source,hp,armor:20,conditions,enemyUid1074:id};
}

test('Lava Vent Blast of Heat claims its first physical reveal, harms the revealing Hero only, and never replays',()=>{
 const g=game();
 assert.deepEqual(W.lavaVentReveal(g,'1,0','Aldric'),{hero:'Aldric',damage:1});
 assert.equal(g.hp,5);
 assert.equal(g.lyra.hp,6);
 assert.equal(g.actions,2);
 assert.deepEqual(g.tiles['1,0'].firstReveal33627,{location:'L033',hero:'Aldric',round:3,damage:1});
 assert.equal(W.lavaVentReveal(structuredClone(g),'1,0','Lyra'),null);
 const legacy=game();
 legacy.tiles['1,0'].revealResolved=true;
 assert.equal(W.lavaVentReveal(legacy,'1,0','Aldric'),null);
 assert.equal(legacy.hp,6);
});

test('Lava Vent fixed Fire respects Fireproof without spending Trailwise',()=>{
 const g=game();
 g.equipped={Aldric:{Armor:'EQ085'}};
 g.conditions=['Fireproof'];
 assert.deepEqual(W.lavaVentReveal(g,'1,0','Aldric'),{hero:'Aldric',damage:0});
 assert.equal(g.equipmentLoot33612,undefined);
 const fresh=game();
 fresh.equipped=g.equipped;
 assert.deepEqual(W.lavaVentReveal(fresh,'1,0','Aldric'),{hero:'Aldric',damage:0});
 assert.equal(fresh.equipmentLoot33612.eq085Enc,W.encounter(fresh));
});

test('Volcanic Burst respects Fireproof, then Scorching Heat uses the same Trailwise protection as the next Burst',()=>{
 const g=game();
 g.hero.x=1;
 g.equipped={Aldric:{Armor:'EQ085'}};
 g.conditions=['Fireproof'];
 g.activeEncounter320={token:'volcanic-test'};
 assert.equal(R.attack(g,'Aldric','protected',()=>1,false).source,'L033_BURST');
 assert.equal(R.finishRoll(g,'Aldric').roll,1);
 assert.equal(g.hp,6);
 assert.equal(g.equipmentLoot33612,undefined);

 g.conditions=[];
 endEnemyPhase(g);
 assert.ok(W.lavaVentRoundEnd(g));
 assert.equal(g.hp,6);
 assert.equal(g.equipmentLoot33612.eq085Enc,'volcanic-test');
 g.round++;
 g.phase='Hero Phase';
 assert.equal(R.attack(g,'Aldric','unprotected',()=>1,false).source,'L033_BURST');
 assert.equal(R.finishRoll(g,'Aldric').roll,1);
 assert.equal(g.hp,5);
});

test('Lava Vent Scorching Heat runs at a genuine round end, damages living figures, retains objects and cleans defeated figures up',()=>{
 const g=game(),tile=g.tiles['1,0'];
 g.hero.x=1;g.lyra.x=1;g.hp=1;g.lyra.hp=1;
 tile.revealResolved=true;
 const outside=enemy('outside',5),survivor=enemy('survivor',4),fallen=enemy('fallen',1),protectedEnemy=enemy('fireproof',4,['Fireproof']);
 g.tiles['0,0'].enemies=[outside];
 tile.enemies=[survivor,fallen,protectedEnemy];
 g.campaign.genericQuest={id:'Q009',flags:{rolandFreed:true,rolandHero:'Thorne'},counters:{rolandHp:2}};
 g.heroCreatedPieces3294=[
  {id:'wolf',type:'wolf',owner:'Thorne',locationKey:'1,0',hp:1,maxHp:3},
  {id:'turret',type:'turret',owner:'Mira',locationKey:'1,0',hp:4,maxHp:4},
  {id:'totem',type:'spiritTotem',owner:'Asha',locationKey:'1,0'},
 ];
 g.heroRuntimeStates.Thorne.spiritWolf32526={pieceId33627:'wolf',hp:1,x:1,y:0};
 assert.equal(W.lavaVentRoundEnd(g),null);
 const before=structuredClone(g);
 endEnemyPhase(g);
 const receipt=W.lavaVentRoundEnd(g);
 assert.deepEqual(receipt.heroes,['Aldric','Lyra','Thorne']);
 assert.deepEqual(receipt.enemies,['survivor','fallen','fireproof']);
 assert.deepEqual(receipt.wolf,{id:'wolf',locationKey:'1,0',before:1,after:0});
 assert.deepEqual([g.hp,g.lyra.hp,g.heroRuntimeStates.Thorne.hp],[0,0,5]);
 assert.equal(g.campaign.heroFates.Aldric.status,'Downed');
 assert.equal(g.campaign.heroFates.Lyra.status,'Downed');
 assert.deepEqual(tile.enemies.map(row=>[row.enemyUid1074,row.hp]),[['survivor',3],['fireproof',4]]);
 assert.equal(outside.hp,5);
 assert.equal(g.campaign.genericQuest.counters.rolandHp,1);
 assert.deepEqual(g.heroCreatedPieces3294.map(piece=>piece.id),['turret','totem']);
 assert.equal(g.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
 assert.deepEqual([g.xp,g.heroKills3259],[undefined,undefined]);
 assert.equal(W.lavaVentRoundEnd(g),null);
 g.round++;
 assert.equal(W.lavaVentRoundError(before,g),null);
 const noHeat=structuredClone(g);
 delete noHeat.enemyRules1074.receipts.lavaVent1061;
 assert.match(W.lavaVentRoundError(before,noHeat),/resolve Scorching Heat/);
 const altered=structuredClone(g);
 altered.enemyRules1074.receipts.lavaVent1061.wolf.before++;
 assert.match(W.lavaVentRoundError(before,altered),/unrelated Spirit Wolf/);
 assert.match(W.lavaVentRoundError(before,g,{roundEnd:false}),/end of a round/);
 H.preserveCanonical(before,g,{phaseResult:true});
 assert.equal(g.heroCreatedPieces3294.some(piece=>piece.id==='wolf'),false);
});

test('Lava Vent preserves a damaged Spirit Wolf from an old save containing only its Hero mirror',()=>{
 const before=game(),legacy={hp:2,x:1,y:0,damage:2};
 before.heroRuntimeStates.Thorne.spiritWolf32526=legacy;
 const next=structuredClone(before);
 endEnemyPhase(next);
 const {wolf}=W.lavaVentRoundEnd(next);
 assert.deepEqual(wolf,{id:'HCP-WOLF-1',locationKey:'1,0',before:2,after:1});
 next.round++;
 assert.equal(W.lavaVentRoundError(before,next),null);
 assert.equal(before.heroCreatedPieces3294,undefined);
 H.preserveCanonical(before,next,{phaseResult:true});
 assert.equal(next.heroCreatedPieces3294[0].hp,1);
 assert.equal(next.heroRuntimeStates.Thorne.spiritWolf32526.hp,1);
});

test('Lava Vent old reveals start with the next round; a face-down tile and a captured Roland take no heat',()=>{
 const g=game();
 g.tiles['1,0'].faceDown=true;
 g.campaign.genericQuest={id:'Q009',flags:{roland:true,rolandHero:'Thorne'},counters:{rolandHp:5}};
 assert.equal(W.lavaVentReveal(g,'1,0','Aldric'),null);
 endEnemyPhase(g);
 assert.equal(W.lavaVentRoundEnd(g),null);
 delete g.tiles['1,0'].faceDown;
 g.tiles['1,0'].revealResolved=true;
 assert.equal(W.lavaVentReveal(g,'1,0','Thorne'),null);
 g.round++;
 endEnemyPhase(g);
 assert.equal(W.lavaVentRoundEnd(g).round,4);
 assert.equal(g.heroRuntimeStates.Thorne.hp,5);
 assert.equal(g.campaign.genericQuest.counters.rolandHp,5);
});
