const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/status-rules-33627.js');
for(const status of ['Exhausted','Disarmed','Frightened','Panicked','Chilled','Frozen','Hasted'])test(status+' expires at the end of the next distinct activation, including an extra turn',()=>{
 const b={hp:10,maxHp:10,conditions:[status],statusActivation33627:{start:'current'}};
 R.recordApplication(b,status,{round:1});R.end(b,{token:'current'});assert.equal(R.has(b,status),true);
 R.start(b,{token:'extra',baseActions:3,round:1,random:()=>0.9});R.end(b,{token:'extra',round:1});assert.equal(R.has(b,status),false);assert.equal(b.statusDurations33628[status],undefined);
});
for(const status of ['Dazed','Quickened','Prepared','Berserk','Frenzied','Channeling'])test(status+' expires at the end of the affected current turn if unused',()=>{
 const b={hp:10,conditions:[{name:status}],statusActivation33627:{start:'current'}};R.recordApplication(b,status,{round:1});R.end(b,{token:'current',round:1});assert.equal(R.has(b,status),false);
});
for(const status of ['Suppressed','Wet','Shocked','Electrified','Linked','Braced','Overwatch'])test(status+' expires at round end for Heroes and Enemies without deleting a new-round application',()=>{
 const old={hp:10,conditions:[status]},enemy={hp:10,conditions:[status]},fresh={hp:10,conditions:[status]};R.recordApplication(old,status,{round:1});R.recordApplication(enemy,status,{round:1});R.recordApplication(fresh,status,{round:2});
 const g={partyHeroes:['Elara','Thorne'],heroRuntimeStates:{Elara:old,Thorne:fresh},tiles:{'0,0':{enemies:[enemy]}}};R.expireRound(g,1);assert.equal(R.has(old,status),false);assert.equal(R.has(enemy,status),false);assert.equal(R.has(fresh,status),true);
});
test('refreshing a next-turn duration during the next activation extends to the following activation',()=>{
 const b={hp:10,conditions:['Frozen'],statusActivation33627:{start:'first'}};R.recordApplication(b,'Frozen',{round:1});R.start(b,{token:'second'});R.recordApplication(b,'Frozen',{round:1});R.end(b,{token:'second'});assert.equal(R.has(b,'Frozen'),true);R.start(b,{token:'third'});R.end(b,{token:'third'});assert.equal(R.has(b,'Frozen'),false);
});
for(const [cardId,status] of [
 ['H005-003','Rooted'],['H008-001','Shaken'],['H008-003','Weakened'],
 ['H009-002','Stunned'],['H013-002','Weakened'],['H016-003','Rooted']
])test(cardId+' keeps its printed Condition through the next activation and expires it at the end',()=>{
 const enemy={hp:10,conditions:[status],statusActivation33627:{start:'previous',end:'previous'}};
 assert.equal(R.printedAttackStatus(cardId),status);
 assert.equal(R.recordPrintedAttackStatus(enemy,cardId,{round:2,wasPresent:false}),true);
 R.expireRound({tiles:{'0,0':{enemies:[enemy]}}},2);
 const saved=JSON.parse(JSON.stringify(enemy));
 R.start(saved,{token:'next',round:3});
 assert.equal(R.has(saved,status),true);
 R.end(saved,{token:'next',round:3});
 assert.equal(R.has(saved,status),false);
 assert.equal(saved.statusDurations33628[status],undefined);
});
test('a printed next-activation Condition leaves a separately granted persistent Condition intact',()=>{
 const enemy={hp:10,conditions:['Weakened']};
 R.recordApplication(enemy,'Weakened',{round:1});
 R.recordPrintedAttackStatus(enemy,'H013-002',{round:2,wasPresent:true});
 R.start(enemy,{token:'next',round:2});
 R.end(enemy,{token:'next',round:2});
 assert.equal(R.has(enemy,'Weakened'),true);
 assert.deepEqual(enemy.statusDurations33628.Weakened.sources.map(({duration})=>duration),['Until removed.']);
});
test('persistent statuses survive activation and round boundaries',()=>{
 const b={hp:10,maxHp:20,conditions:['Weakened','Vulnerable','Inspired','Rooted','Regenerating']};R.start(b,{token:'one',round:1});R.end(b,{token:'one',round:1});R.expireRound({partyHeroes:['Elara'],heroRuntimeStates:{Elara:b}},1);assert.deepEqual(b.conditions,['Weakened','Vulnerable','Inspired','Rooted','Regenerating']);
});
test('Hasted grants an actual fourth Action, while Exhausted or Shocked prevent the bonus',()=>{
 for(const conditions of [['Hasted'],['Hasted','Exhausted'],['Hasted','Shocked']]){const b={hp:10,conditions:[...conditions]},out=R.start(b,{token:'start',baseActions:3});assert.equal(out.actions,conditions.length===1?4:3);assert.equal(R.has(b,'Shocked'),false)}
});
test('Exhausted prevents gains without consuming Shocked; Shocked consumes only on a positive allowed gain',()=>{
 const b={conditions:['Exhausted','Shocked']};assert.equal(R.additionalActions(b,1),0);assert.equal(R.has(b,'Shocked'),true);R.remove(b,'Exhausted');assert.equal(R.additionalActions(b,0),0);assert.equal(R.has(b,'Shocked'),true);assert.equal(R.additionalActions(b,2),0);assert.equal(R.has(b,'Shocked'),false);assert.equal(R.additionalActions(b,2),2);
});
for(let face=1;face<=6;face++)test('Confused rolls exactly once at activation start: face '+face,()=>{
 let calls=0;const b={hp:10,conditions:['Confused']},opts={token:'first',baseActions:3,random:()=>{calls++;return (face-0.5)/6}};assert.equal(R.start(b,opts).actions,face<=2?2:3);assert.equal(calls,1);assert.equal(R.start(b,opts).duplicate,true);assert.equal(calls,1);R.end(b,{token:'first'});R.start(b,{...opts,token:'extra'});assert.equal(calls,2);
});

test('WE015 first newly gained beneficial Status uses one party roll and physical Heartseed prevents its loss',()=>{
 const H=require('../public/healing-summons-rules-33627.js');
 const base=()=>({hp:9,maxHp:12,conditions:['Guarded'],hero:{x:0,y:0},partyHeroes:['Aldric','Lyra'],
  lyra:{x:1,y:0,hp:7,maxHp:8,conditions:[]},round:2,phase:'Hero Phase',partyQuestItems:[],levels:{Aldric:1,Lyra:1},
  tiles:{'0,0':{id:'L153',terrain:'Grove',traits:[]},'1,0':{id:'L154',terrain:'Spirit',traits:[]}},
  campaign:{instanceId32537:'heartseed',activeEvent:'WE015',currentQuest:'Q045',c4Blight:6},adventureLog:[]});
 for(const [ward,roll,expectedLost] of [[false,0,true],[true,0,false],[false,0.5,false]]){
  const g=base(),prior=g.conditions;
  if(ward)g.partyQuestItems=[{id:'LT176',qty:1}];
  let dice=0;const random=()=>{dice++;return roll};
  assert.equal(H.grant(g,'Aldric','Guarded',{random}),false);
  assert.equal(dice,0);
  assert.equal(H.grant(g,'Aldric','Inspired',{random}),true);
  assert.equal(R.has(g,'Inspired'),!expectedLost);
  assert.equal(g.inspired,!expectedLost);
  assert.match(g.adventureLog[0],/Hollow Pressure/);
  assert.equal(g.hollowPressure1061.ward,ward);
  assert.equal(g.hollowPressure1061.lost,expectedLost);
  assert.equal(R.has(g,'Guarded'),true);
  const resumed=JSON.parse(JSON.stringify(g));
  H.grant(resumed,'Lyra','Guarded',{random});
  assert.equal(dice,1);
  assert.equal(R.has(resumed.lyra,'Guarded'),true);
  assert.deepEqual(resumed.partyQuestItems,g.partyQuestItems);
  const forged=JSON.parse(JSON.stringify(resumed));delete forged.hollowPressure1061;
  R.preserveHollowPressure(resumed,forged);
  assert.deepEqual(forged.hollowPressure1061,resumed.hollowPressure1061);
  resumed.round++;
  H.grant(resumed,'Lyra','Inspired',{random});
  assert.equal(dice,2);
  assert.equal(R.has(resumed.lyra,'Inspired'),!expectedLost);
  assert.ok(prior.includes('Guarded'));
 }
 const safe=base();safe.hero={x:2,y:0};safe.tiles['2,0']={id:'L152',terrain:'Ruins',traits:['Verdant Reach','Ruin']};
 H.grant(safe,'Aldric','Inspired',{random:()=>0});
 assert.equal(safe.hollowPressure1061,undefined);
 safe.campaign.c4Blight=8;
 H.grant(safe,'Lyra','Guarded',{random:()=>0});
 assert.equal(safe.hollowPressure1061,undefined);
});

test('Vine Lash grants persistent Rooted without overriding another source’s lifetime',()=>{
 const enemy={hp:10,conditions:['Rooted']};
 R.recordTemporaryApplication(enemy,'Rooted',{source:'H005-003',wasPresent:false,round:2,duration:'Until the end of its next activation.'});
 assert.equal(R.printedAttackStatus('H007-002'),'Rooted');
 assert.equal(R.printedAttackStatus('H007-005'),null);
 assert.equal(R.recordPrintedAttackStatus(enemy,'H007-002',{round:2,wasPresent:true}),true);
 const resumed=JSON.parse(JSON.stringify(enemy));
 R.start(resumed,{token:'next',round:3});
 assert.equal(R.has(resumed,'Rooted'),true);
 R.end(resumed,{token:'next',round:3});
 R.expireRound({tiles:{'0,0':{enemies:[resumed]}}},3);
 assert.equal(R.has(resumed,'Rooted'),true);
 assert.deepEqual(resumed.statusDurations33628.Rooted.sources.map(({source,duration})=>({source,duration})),[
  {source:'H007-002',duration:'Until removed.'},
 ]);
 assert.equal(R.remove(resumed,'Rooted'),true);
 assert.equal(R.has(resumed,'Rooted'),false);
});
