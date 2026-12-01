'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/masterworks-recon-1061.js');
const P=require('../public/masterworks-downtime-rules-1061.js');
const Q=require('../public/quest-transition-rules-33626.js');

const clone=value=>JSON.parse(JSON.stringify(value));
const card=(id,extra={})=>({id,name:`Location ${id}`,edges:{W:true},terrain:'Forest',...extra});

function fixture(){
 const campaign={instanceId32537:'CAMPAIGN-RECON',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'CAMPAIGN-RECON',activeEvent:'WE001',currentQuest:'Q001',day:2,downtime:true,
  questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'},lastQuestOutcome:{quest:'Q001',day:1,outcome:'Completed'},
  history:[{event:'WE001',quest:'Q001',day:1,outcome:'Completed'}]};
 const g={campaign,partyHeroes:['Aldric','Lyra'],round:3,phase:'World Phase',gold:50,hp:9,actions:1,
  hero:{x:2,y:1},lyra:{x:2,y:1,hp:5,actions:1},pool:[card('L045')],tiles:{'2,1':card('L002')},
  questTransitionAuthority33626:{epoch:3}};
 const setup=clone(g);
 Object.assign(setup,{round:1,phase:'Hero Phase',hero:{x:0,y:0},lyra:{...setup.lyra,x:0,y:0},
  tiles:{'0,0':card('L000',{visited:true,edges:{E:true}})}});
 Object.assign(setup.campaign,{currentQuest:'Q002',downtime:false,genericQuest:{id:'Q002',flags:{gated:{L012:card('L012')}}}});
 setup.pool=[card('L005',{fixed:true}),card('L006',{privateTestField:'hidden'}),card('L009',{revealed:true}),
  card('L003',{edges:{W:false}}),card('L007',{gated:true}),card('L012'),card('L010'),card('L011')];
 const command={token:P.token(g),quest:'Q002'};
 const authority={setup,setupId:'prepared-from-canonical-queue',reorderable:true,
  canPlace:(next,tile)=>next.tiles['0,0'].edges.E&&tile.edges.W===true};
 const validated=(before=g,selected=setup)=>{
  const result=Q.validate(before,{game:selected},{quest:selected.campaign.currentQuest,fromQuest:before.campaign.currentQuest});
  assert.equal(result.error,undefined);
  return result.state.game;
 };
 return {g,command,authority,setup,validated};
}

test('inspect records one preparation and shows the acting Hero only the first two legal unrevealed tiles',()=>{
 const {g,command,authority}=fixture();
 const gold=g.gold,day=g.campaign.day,actions=g.actions,pool=clone(g.pool);
 const offer=R.inspect(g,'Lyra',command,authority);
 assert.deepEqual(offer.tiles.map(tile=>tile.id),['L006','L010']);
 assert.equal(offer.tiles[0].privateTestField,undefined);
 offer.tiles[0].name='Changed response';
 assert.equal(R.preview(g,'Lyra',command.token).tiles[0].name,'Location L006');
 assert.match(R.preview(g,'Aldric',command.token).error,/belongs/);
 assert.match(R.inspect(g,'Aldric',command,authority).error,/belongs/);
 assert.deepEqual(P.state(g).receipts,[{hero:'Lyra',activity:'DT01',details:{quest:'Q002'}}]);
 assert.match(P.validatePreparation(g,'Lyra','DT05',command.token),/already completed/);
 const publicView=R.redact(g);
 assert.equal(publicView.campaign[R.key],undefined);
 assert.equal(JSON.stringify(publicView).includes('prepared-from-canonical-queue'),false);
 assert.deepEqual(R.publicState(g),{quest:'Q002',confirmed:false});
 assert.deepEqual(g.pool,pool);
 assert.deepEqual([g.gold,g.campaign.day,g.actions],[gold,day,actions]);
});

test('tokens, legal preparation and two eligible tiles are checked before spending',()=>{
 const {g,command,authority,setup}=fixture();
 const original=clone(g);
 assert.match(R.inspect(g,'Lyra',{...command,token:'old'},authority).error,/current Downtime/);
 assert.match(R.inspect(g,'Ally',command,authority).error,/eligible surviving Hero/);
 assert.match(R.inspect(g,'Lyra',{...command,quest:'Q004'},authority).error,/legal reorderable setup/);
 assert.match(R.inspect(g,'Lyra',command,{...authority,reorderable:false}).error,/legal reorderable setup/);
 assert.match(R.inspect(g,'Lyra',command,{...authority,canPlace:(_game,tile)=>tile.id==='L010'}).error,/Two eligible/);
 const includingBoard={...setup,pool:[card('L000'),...setup.pool]};
 assert.match(R.inspect(g,'Lyra',command,{...authority,setup:includingBoard}).error,/legal reorderable setup/);
 const duplicatePool={...setup,pool:[...setup.pool,setup.pool[0]]};
 assert.match(R.inspect(g,'Lyra',command,{...authority,setup:duplicatePool}).error,/legal reorderable setup/);
 assert.deepEqual(g,original);
});

test('a marker without the production campaign capability cannot reserve a preview',()=>{
 const {g,command,authority}=fixture();
 delete g.campaign.masterworksDowntimeAuthority1061;
 const before=clone(g);
 assert.match(R.inspect(g,'Aldric',command,authority).error,/Masterworks Downtime campaign/);
 assert.deepEqual(g,before);
});

for(const order of ['keep','swap'])test(`${order} is persisted and applied once to the same selected setup without moving other tiles`,()=>{
 const {g,command,authority,validated,setup}=fixture();
 assert.ok(R.inspect(g,'Aldric',command,authority).tiles);
 assert.match(R.choose(g,'Lyra',{...command,order}).error,/belongs/);
 assert.match(R.choose(g,'Aldric',{...command,order:['L010','L006']}).error,/keep or swap/);
 assert.equal(R.choose(g,'Aldric',{...command,order}).duplicate,false);
 assert.equal(R.choose(g,'Aldric',{...command,order}).duplicate,true);
 assert.match(R.choose(g,'Aldric',{...command,order:order==='keep'?'swap':'keep'}).error,/already confirmed/);
 const restored=clone(g),candidate=validated(restored),before=clone(restored);
 assert.equal(R.preview(restored,'Aldric',command.token).order,order);
 assert.deepEqual(R.publicState(restored),{quest:'Q002',confirmed:true});
 const intended=setup.pool.map(tile=>tile.id);
 if(order==='swap')[intended[1],intended[6]]=[intended[6],intended[1]];
 const {day}=candidate.campaign,{actions,round,phase}=candidate;
 assert.deepEqual(R.consume(restored,candidate,authority),{consumed:true,quest:'Q002'});
 assert.deepEqual(candidate.pool.map(tile=>tile.id),intended);
 assert.deepEqual([candidate.campaign.day,candidate.actions,candidate.round,candidate.phase],[day,actions,round,phase]);
 assert.deepEqual(R.consume(restored,candidate,authority),{consumed:false});
 assert.deepEqual(candidate.pool.map(tile=>tile.id),intended);
 assert.deepEqual(restored,before);
 assert.equal(R.preview(candidate,'Aldric',command.token).tiles,undefined);
 assert.equal(R.redact(candidate).campaign[R.key],undefined);
});

test('changed setup, validated deck order, choices or eligibility do not apply the reservation',()=>{
 const {g,command,authority,validated}=fixture();
 R.inspect(g,'Lyra',command,authority);
 const unconfirmed=validated();
 assert.match(R.consume(g,unconfirmed,authority).error,/Confirm/);
 R.choose(g,'Lyra',{...command,order:'swap'});
 const otherOrder=validated(),otherChoices=validated(),otherQuest=validated(),otherGate=validated();
 [otherOrder.pool[5],otherOrder.pool[6]]=[otherOrder.pool[6],otherOrder.pool[5]];
 otherChoices.questSetupChoices33626={changed:true};
 otherQuest.campaign.currentQuest='Q003';
 otherGate.campaign.genericQuest.flags.gated.L011=card('L011');
 for(const [candidate,context] of [
  [otherOrder,authority],[otherChoices,authority],[otherQuest,authority],[otherGate,authority],
  [validated(),{...authority,setupId:'different'}],
  [validated(),{...authority,canPlace:(_game,tile)=>tile.id!=='L010'}],
 ]){
  const prior=clone(candidate);
  assert.match(R.consume(g,candidate,context).error,/changed/);
  assert.deepEqual(candidate,prior);
 }
 const stale=clone(g),next=validated(),same=clone(next);
 stale.questTransitionAuthority33626.epoch++;
 assert.deepEqual(R.consume(stale,next,authority),{consumed:false});
 assert.deepEqual(next,same);
 assert.match(R.preview(stale,'Lyra',command.token).error,/belongs/);
 const missingReceipt=clone(g);
 delete missingReceipt.campaign[P.preparationKey];
 assert.deepEqual(R.consume(missingReceipt,next,authority),{consumed:false});
});
