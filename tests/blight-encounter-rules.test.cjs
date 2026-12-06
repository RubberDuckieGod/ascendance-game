const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const rules=require('../public/blight-encounter-rules-33624.js');
const vm=require('node:vm'),status=require('../public/status-rules-33627.js'),survival=require('../public/too-angry-to-fall-1061.js');

const heroes=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
function fixture(){
 const g={round:1,partyHeroes:['Rowan','Aldric','Lyra','Seraphine'],hp:10,actions:3,hero:{x:0,y:0},heroHand:[{uid:'A1',id:'H001-001'}],heroDiscard:[],lyra:{hp:8,actions:3,x:1,y:0},lyraHand:[],lyraDiscard:[],seraphine:{hp:0,actions:3,x:0,y:0},seraphineHand:[],seraphineDiscard:[],heroRuntimeStates:{Rowan:{hp:9,actions:3,x:0,y:0,hand:[{uid:'R1',id:'H005-001',name:'First card'},{uid:'R2',id:'H005-002',name:'Chosen card'}],discard:[]}},inventory:{},lootDeck:['LT001','LT055','LT055','LT056'],campaign:{currentQuest:'Q037',day:1,activeEvent:'WE013',c4Blight:2,c34Quest:{id:'Q037',flags:{}}},tiles:{'0,0':{name:'Origin',terrain:'Forest',enemies:[]},'1,0':{name:'Other Location',terrain:'Road',enemies:[]}}};
 return g;
}
const pending=(severity,serial='EN-TEST')=>({card:{id:'EN061',name:'Blight Spores'},hero:'Rowan',origin:{x:0,y:0},severity,encounterSerial33621:serial});
const damageFor=g=>(h,n,unavoidable)=>{const st=rules.heroState(g,h),before=st.hp;st.hp=Math.max(0,st.hp-n);return before-st.hp;};
const herbs=g=>(g.inventory.Rowan||[]).filter(x=>x.id==='LT055').reduce((n,x)=>n+x.qty,0);
function unchanged(g,fn){const before=structuredClone(g),result=fn();assert.equal(result.ok,false);assert.ok(result.error);assert.deepEqual(g,before);return result;}

test('Node and browser share the canonical public module without a root duplicate',()=>{assert.equal(fs.existsSync(require('node:path').join(__dirname,'../blight-encounter-rules-33624.js')),false,'No duplicate root module');});
test('Severity 1–2 discards the selected UID, preserves other cards, and grants exactly one authored Herb',()=>{for(const severity of [1,2]){const g=fixture(),result=rules.apply(g,pending(severity),{discardUid:'R2'});assert.equal(result.ok,true);assert.deepEqual(g.heroRuntimeStates.Rowan.hand.map(c=>c.uid),['R1']);assert.deepEqual(g.heroRuntimeStates.Rowan.discard.map(c=>c.uid),['R2']);assert.equal(g.heroRuntimeStates.Rowan.hp,9);assert.equal(g.heroRuntimeStates.Rowan.actions,3);assert.equal(herbs(g),1);assert.equal(g.tiles['0,0'].blightPatches33624,undefined);}});
test('The authored low-band no-effect option preserves the hand and still grants the resolution reward',()=>{const g=fixture(),before=structuredClone(g.heroRuntimeStates.Rowan.hand);assert.equal(rules.apply(g,pending(2),{noEffect:true}).ok,true);assert.deepEqual(g.heroRuntimeStates.Rowan.hand,before);assert.equal(herbs(g),1);});
test('An empty low-band hand requires no fabricated discard or choice',()=>{const g=fixture();g.heroRuntimeStates.Rowan.hand=[];assert.equal(rules.apply(g,pending(2)).ok,true);assert.deepEqual(g.heroRuntimeStates.Rowan.discard,[]);assert.equal(herbs(g),1);});
test('Missing, stale, contradictory, and high-band discard choices refuse without mutation',()=>{const g=fixture();assert.equal(unchanged(g,()=>rules.apply(g,pending(2))).plan.requiresChoice,true);unchanged(g,()=>rules.apply(g,pending(2),{discardUid:'NOT-OWNED'}));unchanged(g,()=>rules.apply(g,pending(2),{discardUid:'R1',noEffect:true}));unchanged(g,()=>rules.apply(g,pending(3),{discardUid:'R1'},{damage:damageFor(g)}));unchanged(g,()=>rules.apply(g,pending(3),{noEffect:true},{damage:damageFor(g)}));});
test('Severity 3–4 damages only the active Hero through a supplied gameplay damage resolver',()=>{for(const severity of [3,4]){const g=fixture(),calls=[];const result=rules.apply(g,pending(severity),{},{damage:(h,n,u)=>{calls.push([h,n,u]);return damageFor(g)(h,n,u)}});assert.equal(result.ok,true);assert.deepEqual(calls,[['Rowan',1,false]]);assert.equal(g.heroRuntimeStates.Rowan.hp,8);assert.equal(g.hp,10);assert.equal(g.lyra.hp,8);assert.equal(herbs(g),1);assert.equal(result.patchPlaced,false);}});
test('Damage bands remain explicitly unsupported if no gameplay damage resolver is supplied',()=>{for(const severity of [3,4,5,6,7,9]){const g=fixture();unchanged(g,()=>rules.apply(g,pending(severity)));}});
test('Severity 5–6 affects each living party Hero at the encounter origin and places one persistent Patch',()=>{for(const severity of [5,6]){const g=fixture(),calls=[];assert.equal(rules.apply(g,pending(severity),{},{damage:(h,n,u)=>{calls.push([h,n,u]);return damageFor(g)(h,n,u)}}).ok,true);assert.deepEqual(calls,[['Rowan',1,false],['Aldric',1,false]]);assert.equal(g.heroRuntimeStates.Rowan.hp,8);assert.equal(g.hp,9);assert.equal(g.lyra.hp,8);assert.equal(g.seraphine.hp,0);assert.equal(g.tiles['0,0'].blightPatches33624,1);assert.equal(herbs(g),1);}});
test('Severity 7+ distinctly requests unavoidable damage from the real damage resolver',()=>{for(const severity of [7,8,12]){const g=fixture(),calls=[];rules.apply(g,pending(severity),{},{damage:(h,n,u)=>{calls.push([h,n,u]);return damageFor(g)(h,n,u)}});assert.deepEqual(calls,[['Rowan',1,true],['Aldric',1,true]]);assert.equal(g.tiles['0,0'].blightPatches33624,1);}});
test('An explicitly illegal Patch location skips the token while retaining damage and reward',()=>{const g=fixture();g.tiles['0,0'].blightPatchForbidden=true;const result=rules.apply(g,pending(5),{},{damage:damageFor(g)});assert.equal(result.ok,true);assert.equal(result.patchPlaced,false);assert.equal(g.heroRuntimeStates.Rowan.hp,8);assert.equal(herbs(g),1);});
test('Patch placement has no invented global or per-Location cap',()=>{const g=fixture();g.tiles['0,0'].blightPatches33624=2;rules.apply(g,pending(5),{},{damage:damageFor(g)});assert.equal(g.tiles['0,0'].blightPatches33624,3);});
test('First Spore Hazard at Blight 3–7 advances one band, not a numerical point within a band',()=>{for(const blight of [3,4,5,6,7]){const g=fixture();g.campaign.c4Blight=blight;const pre=rules.preview(g,pending(3));assert.equal(pre.plan.band,2);assert.equal(pre.plan.severity,5);assert.equal(pre.plan.scaled,true);rules.apply(g,pending(3),{},{damage:damageFor(g)});const next=rules.preview(g,pending(3,'SECOND'));assert.equal(next.plan.band,1);assert.equal(next.plan.scaled,false);}});
test('Low Blight and Rot Crisis do not silently invent an EN061 hazard modifier',()=>{for(const blight of [0,1,2,8]){const g=fixture();g.campaign.c4Blight=blight;const pre=rules.preview(g,pending(2),{noEffect:true});assert.equal(pre.plan.severity,2);assert.equal(pre.plan.scaled,false);}});
test('Fixed Severity is retained before the separately authored campaign band modifier',()=>{const g=fixture(),p=pending(2);p.origin.fixedSeverity=2;p.roll=6;const pre=rules.preview(g,p,{noEffect:true});assert.equal(pre.plan.rawSeverity,2);assert.equal(pre.plan.severity,2);});
test('The Bloomward Tonic Formula uses the held item and ignores exactly the first Q039 Hazard',()=>{const g=fixture();g.campaign.currentQuest='Q039';g.campaign.c34Quest={id:'Q039',flags:{}};g.partyQuestItems=['LT173'];const first=rules.apply(g,pending(7));assert.equal(first.ok,true);assert.equal(first.plan.cureIgnored,true);assert.equal(g.hp,10);assert.equal(g.heroRuntimeStates.Rowan.hp,9);assert.equal(herbs(g),1);assert.equal(g.tiles['0,0'].blightPatches33624,undefined);const next=rules.preview(g,pending(7,'SECOND'));assert.equal(next.plan.cureIgnored,false);assert.equal(next.plan.damage,1);});
test('A descriptive campaign effect string alone does not fabricate the saved First Cure flag',()=>{const g=fixture();g.campaign.currentQuest='Q039';g.campaign.effects=['First Cure Distilled'];assert.equal(rules.preview(g,pending(5)).plan.cureIgnored,false);});
test('A duplicate receipt refuses before effects while a later Quest may reuse an encounter serial',()=>{const g=fixture(),p=pending(2);assert.equal(rules.apply(g,p,{noEffect:true}).ok,true);unchanged(g,()=>rules.apply(g,p,{noEffect:true}));g.campaign.currentQuest='Q038';g.campaign.c34Quest={id:'Q038',flags:{}};assert.equal(rules.apply(g,p,{noEffect:true}).ok,true);assert.equal(herbs(g),2);});
test('A new attempt of the same Quest resets the first-Hazard scope and may reuse a serial',()=>{const g=fixture();g.campaign.c4Blight=3;assert.equal(rules.apply(g,pending(3),{},{damage:damageFor(g)}).plan.scaled,true);g.campaign.questAttempt=2;assert.equal(rules.apply(g,pending(3),{},{damage:damageFor(g)}).plan.scaled,true);assert.equal(herbs(g),2);});
test('Moonleaf stacks to its authored limit and reward overflow remains exactly one material',()=>{const g=fixture();g.inventory.Rowan=[{key:'loot:LT055',kind:'loot',id:'LT055',qty:10}];assert.equal(rules.apply(g,pending(2),{noEffect:true}).ok,true);assert.deepEqual(g.inventory.Rowan.map(x=>x.qty),[10,1]);assert.equal(herbs(g),11);});
test('Blight Spores moves one packed legacy Moonleaf copy and conserves unrelated Loot',()=>{
 const g=fixture();
 g.lootDeck=['LT001',{id:'LT055',qty:2},'LT056'];
 const original=structuredClone(g.lootDeck);
 const settled=rules.apply(g,pending(2),{noEffect:true});
 assert.equal(settled.herbId,'LT055');assert.equal(herbs(g),1);
 assert.deepEqual(g.lootDeck,['LT001',{id:'LT055',qty:1},'LT056']);
 assert.deepEqual(original,['LT001',{id:'LT055',qty:2},'LT056']);
});
test('An exhausted or reserved Moonleaf stock still resolves the hazard without creating a card',()=>{
 for(const reserved of [false,true]){
  const g=fixture();
  if(reserved)g.sealedLootDeck=true;
  else g.lootDeck=['LT001','LT056'];
  const prior=structuredClone(g.lootDeck),messages=[];
  const settled=rules.apply(g,pending(5),{},{damage:damageFor(g),log:message=>messages.push(message)});
  assert.equal(settled.ok,true);assert.equal(settled.herbId,null);assert.equal(settled.patchPlaced,true);
  assert.equal(g.heroRuntimeStates.Rowan.hp,8);assert.equal(herbs(g),0);assert.deepEqual(g.lootDeck,prior);
  assert.ok(messages.some(message=>message.includes('no stocked Moonleaf')));
  unchanged(g,()=>rules.apply(g,pending(5),{},{damage:damageFor(g)}));
 }
});

test('All 16 Hero storage layouts discard from the acting Hero hand',()=>{for(const h of heroes){const g=fixture();g.partyHeroes=[h];if(h==='Aldric'){g.heroHand=[{uid:'SELECTED'}];g.hp=9;}else if(h==='Lyra'){g.lyraHand=[{uid:'SELECTED'}];g.lyra.x=0;}else if(h==='Seraphine'){g.seraphineHand=[{uid:'SELECTED'}];g.seraphine.hp=9;}else g.heroRuntimeStates[h]={hp:9,actions:3,x:0,y:0,hand:[{uid:'SELECTED'}],discard:[]};const p=pending(2);p.hero=h;assert.equal(rules.apply(g,p,{discardUid:'SELECTED'}).ok,true,h);assert.equal(rules.hand(g,h).length,0,h);assert.equal(g.inventory[h][0].id,'LT055',h);}});
test('An outsider, a Downed actor, or a missing origin refuses without creating a receipt or inventory',()=>{for(const configure of [g=>{g.partyHeroes=['Aldric']},g=>{g.heroRuntimeStates.Rowan.hp=0},g=>{delete g.tiles['0,0']}]){const g=fixture();configure(g);unchanged(g,()=>rules.apply(g,pending(2),{noEffect:true}));}});
test('Patch healing suppresses the first 1 recovery per Location and Round under WE014',()=>{const g=fixture();g.campaign.activeEvent='WE014';g.tiles['0,0'].blightPatches33624=3;assert.equal(rules.reduceHealing(g,'Rowan',3),2);assert.equal(rules.reduceHealing(g,'Aldric',3),3);g.round=2;assert.equal(rules.reduceHealing(g,'Aldric',1),0);assert.equal(rules.reduceHealing(g,'Rowan',3),3);});
test('Missing Patches, zero recovery, and other World Events preserve normal healing without consuming a meter',()=>{const g=fixture();g.campaign.activeEvent='WE014';assert.equal(rules.reduceHealing(g,'Rowan',3),3);assert.equal(g.tiles['0,0'].blightHealingSuppressedRound33624,undefined);g.tiles['0,0'].blightPatches33624=1;assert.equal(rules.reduceHealing(g,'Rowan',0),0);assert.equal(g.tiles['0,0'].blightHealingSuppressedRound33624,undefined);g.campaign.activeEvent='WE013';assert.equal(rules.reduceHealing(g,'Rowan',3),3);assert.equal(g.tiles['0,0'].blightHealingSuppressedRound33624,undefined);});
test('Cleanse spends one general Action to remove one Patch and leaves other tokens in play',()=>{const g=fixture();g.tiles['0,0'].blightPatches33624=2;assert.equal(rules.cleanse(g,'Rowan').ok,true);assert.equal(g.heroRuntimeStates.Rowan.actions,2);assert.equal(g.tiles['0,0'].blightPatches33624,1);});
test('Cleanse refuses nonexistent Patches, living Enemies, insufficient Actions, and Downed Heroes without mutation',()=>{for(const configure of [g=>{},g=>{g.tiles['0,0'].blightPatches33624=1;g.tiles['0,0'].enemies=[{hp:1}]},g=>{g.tiles['0,0'].blightPatches33624=1;g.heroRuntimeStates.Rowan.actions=0},g=>{g.tiles['0,0'].blightPatches33624=1;g.heroRuntimeStates.Rowan.hp=0}]){const g=fixture();configure(g);unchanged(g,()=>rules.cleanse(g,'Rowan'));}});
test('Attack-only Actions and a Hero outside the participating party cannot cleanse',()=>{const g=fixture();g.tiles['0,0'].blightPatches33624=1;g.heroRuntimeStates.Rowan.attackOnlyActions=3;unchanged(g,()=>rules.cleanse(g,'Rowan'));g.heroRuntimeStates.Rowan.attackOnlyActions=0;g.partyHeroes=['Aldric'];unchanged(g,()=>rules.cleanse(g,'Rowan'));});

test('A pending bystander damage holds later targets, Patch, reward and Encounter receipt until the matching continuation',()=>{
 const g=fixture(),p=pending(6),events=[];
 const delayed=rules.apply(g,p,{},{damage:(h,n)=>{
  if(h==='Rowan')return {resume:approved=>{events.push(['owner',approved]);return approved?0:damageFor(g)(h,n)}};
  events.push(['next',h]);return damageFor(g)(h,n);
 }});
 assert.equal(delayed.pending,true);assert.deepEqual(events,[]);
 assert.equal(g.hp,10);assert.equal(herbs(g),0);assert.equal(g.tiles['0,0'].blightPatches33624,undefined);
 const settled=delayed.resume(true);
 assert.equal(settled.ok,true);assert.deepEqual(events,[['owner',true],['next','Aldric']]);
 assert.equal(herbs(g),1);assert.equal(g.hp,9);assert.equal(g.tiles['0,0'].blightPatches33624,1);
 assert.equal(delayed.resume(true).ok,false);assert.equal(herbs(g),1);assert.equal(g.hp,9);
});

test('Poisonous Spores shares the Bloomward use with EN061 through save and re-entry',()=>{
 const g=fixture();g.campaign.currentQuest='Q039';g.campaign.c34Quest={id:'Q039',flags:{}};
 g.campaign.c4FirstCureDistilled=true;
 assert.equal(rules.bloomwardAvailable(g),false);
 g.partyQuestItems=[{id:'LT173',qty:1}];
 assert.equal(rules.spendBloomward(g,'EN072'),false);
 assert.equal(rules.spendBloomward(g,'SD048'),true);
 const save=JSON.parse(JSON.stringify(g));
 assert.equal(rules.preview(save,pending(7)).plan.cureIgnored,false);
 assert.equal(rules.apply(save,pending(7),{},{damage:damageFor(save)}).patchPlaced,true);
 assert.deepEqual(save.partyQuestItems,[{id:'LT173',qty:1}]);
 save.campaign.questAttempt=1;
 assert.equal(rules.apply(save,pending(7)).plan.cureIgnored,true);
 assert.equal(rules.spendBloomward(save,'SD048'),false);
});


for(const [label,connected,bystander,accept] of [
 ['solo acceptance',false,false,true],['solo decline',false,false,false],
 ['room-owned acceptance',true,false,true],['room bystander approval',true,true,true],
])test(`EN061 browser continuation preserves the precise lethal damage and physical card through ${label}`,async()=>{
 const live=fixture(),source=fs.readFileSync(require.resolve('../public/blight-encounter-runtime-33624.js'),'utf8');
 live.partyHeroes=bystander?['Rowan','Garruk','Aldric']:['Garruk'];
 live.heroRuntimeStates.Garruk={hp:1,actions:2,x:0,y:0,conditions:[],discard:[],
  hand:[{id:'H012-014',uid:'garruk-blight-held',name:'Too Angry to Fall',speed:'Reaction',cost:1}]};
 const original=structuredClone(live),p=pending(bystander?6:4);
 if(!bystander)p.hero='Garruk';
 const events=[],confirmations=[];
 const scope={g:live,remote:()=>connected,clone:value=>JSON.parse(JSON.stringify(value)),rules:()=>rules,
  body:rules.body,ascTooAngryToFall1061:survival,ascStatusRules33627:status,log(){},
  damageHeroBy(hero,amount){
   const unit=rules.body(scope.g,hero),before=unit.hp;
   status.damage(unit,amount);
   status.afterHeroDamage(unit,()=>events.push({hero,before,after:unit.hp}));
  },
  ascGameChoice:{confirm(request){return new Promise(resolve=>confirmations.push({request,resolve}));}},
 };
 scope.window=scope;
 vm.createContext(scope);
 vm.runInContext(source.slice(source.indexOf('function chooseBlightSurvival('),source.indexOf('function requestBystander(')),scope);
 const staged=scope.stage(p,{});
 assert.equal(staged.bystander,bystander);
 assert.deepEqual(JSON.parse(JSON.stringify(staged.proof)),{cardUid:'garruk-blight-held',lossId:rules.token(live,p),before:1,damage:1});
 assert.deepEqual(live,original);
 assert.equal(scope.g,live);
 assert.deepEqual(events,bystander?[{hero:'Rowan',before:9,after:8}]:[]);
 const modal=scope.chooseBlightSurvival();
 assert.equal(confirmations[0].request.title,'Too Angry to Fall');
 assert.equal(confirmations[0].request.acceptLabel,'Play Too Angry to Fall (1 Action)');
 assert.equal(confirmations[0].request.declineLabel,'Decline Reaction');
 assert.deepEqual(live,original);
 confirmations[0].resolve(accept);
 const result=staged.resume({cardUid:await modal?staged.proof.cardUid:null});
 assert.equal(result.result.ok,true);
 assert.deepEqual(live,original);
 assert.equal(scope.g,live);
 const unit=rules.body(result.trial,'Garruk');
 assert.equal(unit.hp,accept?1:0);
 assert.equal(unit.actions,accept?1:2);
 assert.deepEqual(Array.from(unit.hand,card=>card.uid),accept?[]:['garruk-blight-held']);
 assert.deepEqual(Array.from(unit.discard,card=>card.uid),accept?['garruk-blight-held']:[]);
 assert.equal(result.trial.tooAngryToFall1061?.cardUid,accept?'garruk-blight-held':undefined);
 assert.equal(result.trial.tooAngryToFall1061?.lossId,accept?staged.proof.lossId:undefined);
 assert.equal(result.trial.inventory[p.hero].find(item=>item.id==='LT055').qty,1);
 assert.deepEqual(events,bystander?[{hero:'Rowan',before:9,after:8},{hero:'Garruk',before:1,after:1},{hero:'Aldric',before:10,after:9}]:
  [{hero:'Garruk',before:1,after:accept?1:0}]);
});


for(const variant of [
 {name:'the same owned Encounter after a canonical state echo',settles:true},
 {name:'the same bystander Encounter after a canonical state echo',bystander:true,settles:true},
 {name:'a newer Hero authority sequence',change:scope=>{scope.heroSeq++}},
 {name:'a different pending serial',change:scope=>{scope.pEnc.encounterSerial33621='NEW-EN061'}},
 {name:'a different Quest attempt',change:scope=>{scope.g.campaign.questAttempt++}},
 {name:'a new socket for the same room',change:scope=>{scope.mpSocket={}}},
])test(`EN061 hosted lethal continuation checks ${variant.name}`,async()=>{
 const serverRules=require('../server/blight-outcome-rules-33624.js');
 const live=fixture(),actor=variant.bystander?'Rowan':'Garruk';
 live.phase='Hero Phase';live.campaign.questAttempt=1;
 live.partyHeroes=variant.bystander?['Rowan','Garruk']:['Garruk'];
 live.heroRuntimeStates.Rowan.deck=[];
 live.heroRuntimeStates.Garruk={hp:1,actions:2,x:0,y:0,conditions:[],deck:[],discard:[],
  hand:[{id:'H012-014',uid:'garruk-room-card',name:'Too Angry to Fall',speed:'Reaction',cost:1}]};
 const p={...pending(variant.bystander?6:4),roomAuthority3305:true,roomHero3300:actor,source:'First Visit'};
 const sent=[];
 let showChoice;
 const offered=new Promise(resolve=>{showChoice=resolve});
 const scope={
  g:live,pEnc:p,heroSeq:22,mpMode:'remote',mpRoom:'blight-room',mpSocket:{},mpRole:actor,mpJoinReady:true,
  mpConnected:()=>true,controlledHero:()=>actor,log(){},render(){},resolveEnc(){},
  document:{querySelector:()=>null},
  crypto:{randomUUID:()=> 'blight-request'},setTimeout,clearTimeout,
  ascMechanics33621:{},ascBlightEncounterRules33624:rules,ascTooAngryToFall1061:survival,ascStatusRules33627:status,
  ascendance3305:()=>({exploreSeq:18}),ascendance3312:()=>({resourceSeq:20}),
  ascendance3303:()=>({heroSeq:scope.heroSeq}),
  damageHeroBy:(hero,amount)=>status.damage(rules.body(scope.g,hero),amount),
  mpHandleMessage(message){if(message.type==='STATE')scope.g=message.data.game},
  mpSend(type,data){assert.equal(type,'BLIGHT_GARRUK_CHOICE_REQUEST1061');showChoice(data)},
  ascGameChoice:{confirm(){return new Promise(resolve=>showChoice(resolve))}},
  async ascExplorationCommand33615(op,cmd){
   assert.equal(op,'ENCOUNTER_RESOLVE');sent.push(cmd);
   const plan=rules.preview(scope.g,scope.pEnc,cmd.blightChoice).plan;
   const authorizedBystander=variant.bystander?serverRules.canonicalTooAngry(scope.g,plan).receipt:undefined;
   assert.equal(cmd.blightGarrukApproval1061,variant.bystander?'blight-challenge':null);
   const result=serverRules.validate(scope.g,scope.pEnc,cmd.blightChoice,cmd.blightOutcome,{authorizedBystander});
   assert.equal(result.error,undefined);
   return {state:{game:result.trial}};
  }
 };
 scope.window=scope;
 vm.createContext(scope);
 vm.runInContext(fs.readFileSync(require.resolve('../public/blight-encounter-runtime-33624.js'),'utf8'),scope);
 const resolving=scope.ascBlightEncounter33624.resolve(),answer=await offered;
 assert.equal(rules.body(scope.g,'Garruk').hp,1);
 assert.equal(rules.body(scope.g,'Garruk').hand[0].uid,'garruk-room-card');
 assert.deepEqual(sent,[]);

 scope.g=structuredClone(live);
 scope.pEnc=structuredClone(p);
 variant.change?.(scope);
 if(variant.bystander){
  assert.equal(answer.proof.cardUid,'garruk-room-card');
  scope.mpHandleMessage({type:'BLIGHT_GARRUK_CHOICE_RESULT1061',room:scope.mpRoom,from:'SERVER',
   data:{id:answer.id,challenge:'blight-challenge',cardUid:'garruk-room-card'}});
 }else answer(true);
 const result=await resolving;
 assert.equal(scope.ascBlightEncounter33624.pending(),false);
 if(variant.settles){
  assert.equal(result.ok,true);
  assert.equal(sent.length,1);
  assert.equal(sent[0].baseHeroSeq,22);
  assert.equal(scope.pEnc,null);
  assert.equal(scope.g.tooAngryToFall1061.cardUid,'garruk-room-card');
  assert.equal(rules.body(scope.g,'Garruk').actions,1);
  assert.equal(rules.body(scope.g,'Garruk').discard[0].uid,'garruk-room-card');
  assert.equal(scope.g.inventory[actor][0].qty,1);
 }else{
  assert.match(result.error,/changed while Garruk answered/);
  assert.equal(scope.pEnc.card.id,'EN061');
  assert.equal(rules.body(scope.g,'Garruk').actions,2);
  assert.equal(rules.body(scope.g,'Garruk').hand[0].uid,'garruk-room-card');
  assert.deepEqual(sent,[]);
 }
});
