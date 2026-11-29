'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');
const H=require('../public/healing-summons-rules-33627.js');
const E=require('../public/encounter-effects-v1070.js');
const R=require('../public/party-resources-v1058.js');

function fixture(){
 const hero=()=>({hp:8,maxHp:8,actions:3,x:0,y:0,conditions:[],hand:[],deck:[],discard:[]});
 return {round:1,phase:'Hero Phase',activeHero:'Lyra',partyHeroes:['Aldric','Lyra','Seraphine','Rowan','Asha'],
  hp:12,maxHp:12,actions:3,hero:{x:0,y:0},conditions:[],heroHand:[],heroDeck:[],heroDiscard:[],
  lyra:hero(),lyraHand:[],lyraDeck:[],lyraDiscard:[],seraphine:hero(),heroRuntimeStates:{Rowan:hero()},extraHeroes:{Asha:hero()},
  equipped:{},levels:{},inventory:{},campaign:{currentQuest:'Q002',instanceId32537:'stealth-rules',day:1,heroFates:{}},
  tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:[],edges:{E:1},visited:true,revealResolved:true,enemies:[{id:'E001',hp:5}]},
   '1,0':{id:'L003',name:'Destination',terrain:'Road',traits:[],edges:{W:1},visited:true,revealResolved:true,enemies:[]}}};
}

test('Hidden and Stealth aliases protect every Hero storage layout, even at an enemy Location',()=>{
 const g=fixture();
 for(const hero of g.partyHeroes)for(const condition of ['Hidden','SE011',{name:'Hidden'},{name:'SE011'},'Stealth','Stealthed','SE102',{name:'Stealthed'},{name:'SE102'}]){
  const b=S.body(g,hero);b.conditions=[condition];
  assert.equal(S.isConcealed(b),true,hero+' '+JSON.stringify(condition));
  assert.equal(S.ignoresEngagement(b),true);
  assert.equal(S.canEnemyTarget(g,hero),false);
  assert.equal(H.moveError(g,hero),null,'concealment bypasses living enemy engagement');
  b.conditions=[];
 }
 for(const hero of g.partyHeroes){const b=S.body(g,hero);b.stealth=true;assert.equal(S.canEnemyTarget(g,hero),false);assert.equal(H.moveError(g,hero),null);b.stealth=false;assert.equal(S.canEnemyTarget(g,hero),true);assert.match(H.moveError(g,hero),/Engaged/)}
});

test('concealment never bypasses physical movement restrictions or an ended movement allowance',()=>{
 const g=fixture(),b=g.lyra;b.stealth=true;
 for(const condition of ['Stunned','Frozen','Restrained','Rooted','Knocked Down']){b.conditions=['Hidden',condition];assert.match(H.moveError(g,'Lyra'),/cannot Move/);assert.ok(S.movementError(b));}
 b.conditions=['Hidden'];b.movementEndedRound=1;assert.match(H.moveError(g,'Lyra'),/movement has ended/);
});

test('revealing clears both concealment conditions, legacy flags and all alias duration receipts',()=>{
 const b={hp:8,stealth:true,vanishUntargetable:true,conditions:['Hidden','SE011',{name:'Stealth'},'SE102',{name:'Stealthed'},'Guarded'],
  statusDurations33628:{Hidden:{},SE011:{},Stealth:{},SE102:{},Stealthed:{},Guarded:{duration:'Until removed.'}}};
 assert.equal(S.breakConcealment(b),true);
 assert.deepEqual(b.conditions,['Guarded']);assert.equal(b.stealth,false);assert.equal(b.vanishUntargetable,true);
 assert.deepEqual(b.statusDurations33628,{Guarded:{duration:'Until removed.'}});
 assert.equal(S.isConcealed(b),false);assert.equal(S.breakConcealment(b),false);
});

test('attack effects reveal without depending on damage, after allowing the caller to snapshot ambush eligibility',()=>{
 const b={hp:8,stealth:true,conditions:['Hidden',{name:'Stealthed'},'Empowered','Guarded']};
 const ambush=S.isConcealed(b),mods=S.attackEffects(b,{round:1});
 assert.equal(ambush,true);assert.equal(mods.bonus,2);assert.equal(S.isConcealed(b),false);assert.deepEqual(b.conditions,['Guarded']);assert.equal(b.hp,8);
 // Explicit postattack card grants remain possible and are consumed by the next attack.
 b.stealth=true;assert.equal(S.isConcealed(b),true);S.attackEffects(b,{round:1});assert.equal(S.isConcealed(b),false);
});

test('Vanish protection is independent, while defeated or missing Heroes are ineligible targets',()=>{
 const g=fixture(),b=g.lyra;b.conditions=['Hidden'];b.vanishUntargetable=true;
 S.breakConcealment(b);assert.equal(S.canEnemyTarget(g,'Lyra'),false);assert.equal(S.ignoresEngagement(b),false);
 b.vanishUntargetable=false;assert.equal(S.canEnemyTarget(g,'Lyra'),true);b.hp=0;assert.equal(S.canEnemyTarget(g,'Lyra'),false);
 assert.equal(S.canEnemyTarget(g,'Missing Hero'),false);assert.equal(S.isConcealed(null),false);
});

test('paid hazard movement while concealed retains its full surcharge and concealment',()=>{
 for(const concealed of [{conditions:['Hidden']},{conditions:['Stealthed']},{stealth:true}]){
  const g=fixture(),b=Object.assign(g.lyra,concealed);g.encounterHazards1070={flood:{scope:R.scope(g),receipt:'flood',source:'EN037',tokens:[{id:'flood:0',tileKey:'0,0',kind:'flood-exit'}]}};
  const out=E.moveHazard(g,'Lyra',{tileKey:'1,0'},{commandId:'concealed-move'});
  assert.equal(out.error,undefined);assert.equal(out.cost,2);assert.equal(b.actions,1);assert.equal(b.x,1);assert.equal(S.isConcealed(b),true);assert.equal(E.tax(g,'0,0','1,0').cost,0);
 }
 const g=fixture();g.lyra.conditions=['Hidden'];g.lyra.actions=1;g.encounterHazards1070={flood:{scope:R.scope(g),receipt:'flood',source:'EN037',tokens:[{id:'flood:0',tileKey:'0,0',kind:'flood-exit'}]}};
 const before=structuredClone(g),out=E.moveHazard(g,'Lyra',{tileKey:'1,0'});assert.match(out.error,/requires 2/);assert.deepEqual(g,before);
});
