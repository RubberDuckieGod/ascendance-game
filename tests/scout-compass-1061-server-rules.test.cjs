'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const WebSocket=require('ws');
const world=require('../public/enemy-world-v1074.js');
const compass=require('../public/scout-compass-1061.js');
const scoutPatrol=require('../public/scout-patrol-1061.js');
const encounterDeck=require('../public/encounter-deck-rules-33624.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');
const phasePathfinder=require('../server/scout-compass-phase-1061.js');

const owner='Aldric',other='Lyra',room='PATHFINDER-ROOM';
function fixture(){
 const edges={N:1,E:1,S:1,W:1};
 const tile=(id,name,visited,enc)=>({id,name,visited,enc,encounterLevel:1,terrain:'Forest',edges,revealResolved:true,enemies:[]});
 return {partyHeroes:[owner,other],activeHero:owner,round:2,phase:'Hero Phase',hero:{x:0,y:0},hp:14,actions:3,
  lyra:{x:0,y:0,hp:8,actions:3},heroDeck:[],heroHand:[],heroDiscard:[],lyraDeck:[],lyraHand:[],lyraDiscard:[],
  xp:{Aldric:0,Lyra:0},levels:{Aldric:1,Lyra:1},equipped:{Aldric:{Accessory:['EQ100']},Lyra:{Accessory:[]}},
  gold:20,inventory:{Aldric:[{id:'EQ100',key:'equipment:EQ100',kind:'equipment',qty:1}],Lyra:[]},partyQuestItems:[],
  lootDeck:[],lootDiscard:[],equipmentDecks:{},pool:[],searchDeck:[],encDiscard:[],
  encDeck:[{id:'EN009',name:'Abandoned Goblin Camp',type:'Discovery',a:'Gain 10 Gold',b:'Gain 10 Gold',c:'Gain 10 Gold',d:'Gain 10 Gold'},
   {id:'EN030',name:'Quiet Road',type:'Respite',a:'Recover 1 Health each'},
   {id:'EN028',name:'Hidden Trail',type:'Discovery',a:'No effect'}],
  tiles:{'0,0':tile('L000','Stonebrook',true,false),'1,0':tile('L001','Forest Path',false,true),
   '2,0':tile('L003','Woodland Clearing',true,false),'3,0':tile('L004','Open Plains',true,false)},
  campaign:{instanceId32537:'authentic-pathfinder',currentQuest:'Q003',activeEvent:'WE001',day:1,history:[],questAttempt:1,questStatus:{Q003:'Available'}}};
}

async function openPort(){
 const server=net.createServer().listen(0,'127.0.0.1');await once(server,'listening');
 const port=server.address().port;await new Promise(resolve=>server.close(resolve));return port;
}
async function launch(port,dir){
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [child.stdout,child.stderr])stream.on('data',part=>{output=(output+part).slice(-4000)});
 for(let attempt=0;attempt<150;attempt++){
  if(child.exitCode!==null)throw Error(output);
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return child}catch{}
  await new Promise(resolve=>setTimeout(resolve,35));
 }
 child.kill();throw Error(output||'The room server did not start.');
}
async function stop(child){
 if(child&&child.exitCode===null&&child.signalCode===null){const closed=once(child,'exit');child.kill();await closed;}
}

async function connect(port,hero,token){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),inbox=[];
 ws.on('message',message=>inbox.push(JSON.parse(String(message))));await once(ws,'open');
 function send(type,data){const from=inbox.length;ws.send(JSON.stringify({type,room,from:hero,data}));return from;}
 async function wait(from,match){
  for(let attempt=0;attempt<250;attempt++){
   const packet=inbox.slice(from).find(match);if(packet)return packet;
   await new Promise(resolve=>setTimeout(resolve,10));
  }
  throw Error('No expected packet: '+JSON.stringify(inbox.slice(from).map(packet=>[packet.type,packet.data?.reason])));
 }
 let sequence=0;
 const at=send('JOIN',token?{rejoinToken3321:token}:{});
 await wait(at,packet=>packet.type==='ROOM_STATE');
 const credential=await wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
 return {ws,token:credential.data.token,send,wait,
  async command(type,op,params={}){
   const id=`${hero}-pathfinder-${Date.now()}-${++sequence}`,index=send(type,{hero,round:2,op,...params,id});
   return wait(index,packet=>packet.data?.id===id&&/_(ACK|REJECTED)$/.test(packet.type));
  },
  async exploration(){return (await wait(send('REQUEST_EXPLORATION_STATE',{}),packet=>packet.type==='EXPLORATION_STATE')).data;},
  async state(){return wait(send('REQUEST_STATE',{}),packet=>packet.type==='ROOM_STATE');}
 };
}
const pathfinder=(client,offerId,choice,extra={})=>client.command('EXPLORATION_COMMAND',compass.op,{offerId,choice,...extra});
const turn=(client,op,params)=>client.command('TURN_COMMAND',op,params);
const move=(client,from,to)=>client.command('HERO_COMMAND',null,{
 sourceHash1074:world.C.source.sha256,changes:[{hero:owner,to:{x:to,y:0}}],
 enemyMoves1074:[{hero:owner,fromKey:`${from},0`,toKey:`${to},0`,forced:false,entryHpDelta:0,surcharge:0,ordinaryPaid1061:true}]
});
function ack(packet,branch){assert.equal(packet.type,branch+'_ACK',packet.data?.reason);return packet.data;}
function reject(packet,branch){assert.equal(packet.type,branch+'_REJECTED');return packet.data.reason;}

test('Scout’s Compass follows real room movement and First Visit, only shows the owner the actual next card, and preserves a zero-Action choice across restart',{timeout:22000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq100-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 fs.writeFileSync(file,JSON.stringify({state:{game:fixture(),adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 host=await launch(port,dir);
 const a=await connect(port,owner),b=await connect(port,other);clients.push(a,b);
 ack(await turn(a,'CLAIM_TURN'),'TURN_COMMAND');
 reject(await pathfinder(a,'2:Aldric:1','peek'),'EXPLORATION_COMMAND');
 ack(await move(a,0,1),'HERO_COMMAND');
 ack(await turn(a,'ADJUST_ACTIONS',{delta:-1}),'TURN_COMMAND');
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 const drawn=ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'}
 }),'EXPLORATION_COMMAND').result.pending;
 assert.equal(drawn.card.id,'EN009');
 assert.equal(read().tiles['1,0'].visited,false);
 reject(await pathfinder(a,'2:Aldric:1','peek'),'EXPLORATION_COMMAND');
 ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:drawn.encounterSerial33621,firstVisitTileKey:'1,0',spawnedEnemies:[]
 }),'EXPLORATION_COMMAND');
 assert.equal(read().tiles['1,0'].visited,true);
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 reject(await pathfinder(a,'2:Aldric:1','peek'),'EXPLORATION_COMMAND');
 ack(await a.command('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L001',action:'decline'}),'MECHANICS_COMMAND');
 const first=(await a.exploration()).pathfinder1061.Aldric;
 assert.equal(first.stage,'offer');
 assert.equal(first[compass.privateKey],undefined);
 ack(await pathfinder(a,first.id,'skip'),'EXPLORATION_COMMAND');

 ack(await move(a,1,2),'HERO_COMMAND');
 ack(await turn(a,'ADJUST_ACTIONS',{delta:-2}),'TURN_COMMAND');
 const offer=(await a.exploration()).pathfinder1061.Aldric;
 assert.notEqual(offer.id,first.id);
 assert.equal(ack(await pathfinder(a,offer.id,'peek'),'EXPLORATION_COMMAND').turn.actions.Aldric,0);
 const [ownView,peerView]=await Promise.all([a.exploration(),b.exploration()]);
 assert.equal(ownView.pathfinder1061.Aldric[compass.privateKey].id,'EN030');
 assert.equal(peerView.pathfinder1061.Aldric[compass.privateKey],undefined);
 assert.equal((await b.state()).data.game[compass.field],undefined);
 reject(await pathfinder(b,offer.id,'bottom',{hero:owner}),'EXPLORATION_COMMAND');
 reject(await pathfinder(b,offer.id,'bottom'),'EXPLORATION_COMMAND');
 assert.match(reject(await turn(a,'PASS'),'TURN_COMMAND'),/Scout’s Compass/);
 reject(await a.command('EXPLORATION_COMMAND','EXPLORE_REORDER_ENCOUNTER',{encounterIds:['EN028','EN030']}),'EXPLORATION_COMMAND');
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN030','EN028']);

 clients.forEach(client=>client.ws.terminate());await stop(host);host=await launch(port,dir);
 const returning=await connect(port,owner,a.token);clients.push(returning);
 assert.equal((await returning.exploration()).pathfinder1061.Aldric[compass.privateKey].id,'EN030');
 const closed=once(returning.ws,'close');returning.ws.terminate();await closed;
 const recovered=await connect(port,owner);clients.push(recovered);
 assert.notEqual(recovered.token,returning.token);
 assert.equal((await recovered.exploration()).pathfinder1061.Aldric[compass.privateKey].id,'EN030');
 const settled=ack(await pathfinder(recovered,offer.id,'bottom'),'EXPLORATION_COMMAND');
 assert.equal(settled.turn.actions.Aldric,0);
 assert.deepEqual(settled.exploration.encDeck.map(card=>card.id),['EN028','EN030']);
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN028','EN030']);
 assert.equal(read()[compass.field].heroes.Aldric.stage,'used');
 reject(await pathfinder(recovered,offer.id,'bottom'),'EXPLORATION_COMMAND');
});

test('A committed EN003 choice retains the Encounter Deck ahead of the connected Scout’s Compass entry',{timeout:16000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq100-en003-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 const game=fixture();
 game.encDeck[0]={id:'EN003',name:'Scout Patrol',type:'Combat',a:'1 E004',fixedSeverity:1};
 Object.assign(game.tiles['1,0'],{enc:false,visited:true});
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 host=await launch(port,dir);
 const a=await connect(port,owner),b=await connect(port,other);clients.push(a,b);
 ack(await turn(a,'CLAIM_TURN'),'TURN_COMMAND');
 const pending=ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source:'Travel',origin:{x:0,y:0,hero:owner}
 }),'EXPLORATION_COMMAND').result.pending;
 assert.equal(pending.card.id,'EN003');
 ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621
 }),'EXPLORATION_COMMAND');
 const trial=read(),[enemy]=trial.tiles['0,0'].enemies;
 assert.equal(enemy.enemyId,'E004');
 const hp=enemy.hp,beforeState=structuredClone(enemy.enemyState1074||{});
 const attack={eventId:'pathfinder-scout-defeat',attackerId:owner,isAttack:true,ranged:false,melee:true,damageType:'Physical'};
 const dealt=world.damageEnemy(trial,enemy,hp,attack);
 assert.equal(enemy.hp,0);
 ack(await turn(a,'ADJUST_ACTIONS',{delta:-1,combatPending33621:true}),'TURN_COMMAND');
 ack(await a.command('COMBAT_COMMAND',null,{sourceHash1074:world.C.source.sha256,
  changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-hp,remove:true}],
  enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,incoming:hp,attack,beforeState,afterDamage:dealt.damage}]
 }),'COMBAT_COMMAND');
 const patrol=scoutPatrol.offer(read(),owner);
 assert.equal(patrol.top,'Quiet Road');
 const arrival=ack(await move(a,0,1),'HERO_COMMAND');
 assert.equal(arrival.heroState.heroes.Aldric.x,1);
 ack(await turn(a,'ADJUST_ACTIONS',{delta:-1}),'TURN_COMMAND');
 const entry=read()[compass.field].heroes.Aldric;
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 reject(await pathfinder(a,entry.id,'peek'),'EXPLORATION_COMMAND');
 const scoutChoice={receipt:patrol.id,expected:patrol.expected,choice:'bottom'};
 reject(await b.command('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',scoutChoice),'EXPLORATION_COMMAND');
 ack(await a.command('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',scoutChoice),'EXPLORATION_COMMAND');
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN028','EN030']);
 assert.equal((await a.exploration()).pathfinder1061.Aldric.id,entry.id);
 ack(await pathfinder(a,entry.id,'peek'),'EXPLORATION_COMMAND');
 assert.equal((await a.exploration()).pathfinder1061.Aldric[compass.privateKey].id,'EN028');
 ack(await pathfinder(a,entry.id,'leave'),'EXPLORATION_COMMAND');
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN028','EN030']);
});

test('EN084 settles once in an authenticated room during paid Legendary Bastion without moving either Hero',{timeout:16000},async t=>{
 const bastion=require('../public/aldric-legendary-bastion-1061.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-b93-bastion-undertow-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 const game=fixture();
 game.xp.Aldric=13500;
 game.levels.Aldric=16;
 Object.assign(game.campaign,{activeEvent:'WE019',currentQuest:'Q056',questStatus:{Q056:'Available'},c5Doomtide:6});
 Object.assign(game.tiles['0,0'],{id:'L181',name:'Ghost Anchorage',terrain:'Sea',revealed:true,edges:{E:1}});
 Object.assign(game.tiles['1,0'],{id:'L180',name:'Sea Caves',terrain:'Cave',revealed:true,edges:{W:1}});
 const undertow=encounterDeck.catalog(game).find(card=>card.id==='EN084');
 game.encDeck=[{...undertow,fixedSeverity:1}];
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 host=await launch(port,dir);
 const a=await connect(port,owner),b=await connect(port,other);clients.push(a,b);
 const before=ack(await turn(a,'CLAIM_TURN'),'TURN_COMMAND').turn.actions.Aldric;
 reject(await b.command('MECHANICS_COMMAND',bastion.op),'MECHANICS_COMMAND');
 const paid=ack(await a.command('MECHANICS_COMMAND',bastion.op),'MECHANICS_COMMAND');
 const activated=read();
 assert.equal(paid.result.cost,1);
 assert.equal(activated.actions,before-1);
 assert.equal(bastion.active(activated,other),true);
 const pending=ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source:'Travel',origin:{x:0,y:0,hero:owner}
 }),'EXPLORATION_COMMAND').result.pending;
 assert.equal(pending.card.id,'EN084');
 assert.equal(pending.severity,1);
 const resolve=client=>client.command('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621
 });
 ack(await resolve(a),'EXPLORATION_COMMAND');
 reject(await resolve(a),'EXPLORATION_COMMAND');
 const settled=read();
 assert.deepEqual([settled.hero.x,settled.lyra.x],[0,0]);
 assert.deepEqual([settled.hp,settled.lyra.hp],[game.hp,game.lyra.hp]);
 assert.deepEqual([settled.actions,settled.lyra.actions],[activated.actions,activated.lyra.actions]);
 assert.equal(settled.undertow1070,null);
 assert.equal(settled.tiles['1,0'].visited,false);
 assert.deepEqual(settled.encDiscard.map(card=>card.id),['EN084']);
});

test('EQ005 EN084 pauses for First Visit, saves the exact forced-move casualty, and lets only the rejoined wearer redirect',{timeout:22000},async t=>{
 const sword=require('../public/knights-longsword-1061.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq005-en084-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 const game=fixture();
 Object.assign(game.campaign,{activeEvent:'WE019',currentQuest:'Q056',questStatus:{Q056:'Available'},c5Doomtide:2});
 game.equipped.Aldric={};game.inventory.Aldric=[];
 game.equipped.Lyra={Weapon:'EQ005'};game.inventory.Lyra=[{id:'EQ005',key:'equipment:EQ005',kind:'equipment',qty:1}];
 Object.assign(game.tiles['0,0'],{id:'L181',name:'Ghost Anchorage',terrain:'Sea',revealed:true,edges:{E:1}});
 Object.assign(game.tiles['1,0'],{id:'L180',name:'Sea Caves',terrain:'Cave',revealed:true,edges:{W:1}});
 delete game.tiles['2,0'];delete game.tiles['3,0'];
 const cards=encounterDeck.catalog(game);
 game.encDeck=['EN084','EN080'].map((id,index)=>({...cards.find(card=>card.id===id),fixedSeverity:index?1:7}));
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const view=g=>({positions:[g.hero.x,g.lyra.x],hp:[g.hp,g.lyra.hp],actions:[g.actions,g.lyra.actions],
  discarded:g.encDiscard.map(card=>card.id),uses:sword.uses(g),choices:(g.enemyRules1074?.pending||[]).filter(sword.isDamageChoice)});
 host=await launch(port,dir);
 const actor=await connect(port,owner),wearer=await connect(port,other);clients.push(actor,wearer);
 ack(await turn(wearer,'CLAIM_TURN'),'TURN_COMMAND');
 assert.ok(ack(await turn(wearer,'PASS'),'TURN_COMMAND').turn.actions.Lyra>0);
 ack(await turn(actor,'CLAIM_TURN'),'TURN_COMMAND');
 const draw=async(source,x)=>ack(await actor.command('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source,origin:{x,y:0,hero:owner,...(source==='First Visit'?{firstVisitTileKey:'1,0'}:{})}
 }),'EXPLORATION_COMMAND').result.pending;
 const pending=await draw('Travel',0),serial=pending.encounterSerial33621;
 assert.equal(pending.severity,7);
 const resolve=(row,choices={})=>actor.command('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:row.encounterSerial33621,encounterChoices1070:choices
 });
 ack(await resolve(pending),'EXPLORATION_COMMAND');
 assert.deepEqual(view(read()).positions,[1,0]);
 assert.deepEqual(view(read()).choices,[]);
 assert.deepEqual(read().undertow1070.entry,{hero:'Aldric',tileKey:'1,0'});
 const first=await draw('First Visit',1);
 assert.equal(first.card.id,'EN080');
 ack(await resolve(first),'EXPLORATION_COMMAND');
 const params={id:'undertow-severity7-final-choice',hero:owner,round:2,op:'UNDERTOW_CONTINUE_1070',encounterSerial33621:serial,
  encounterChoices1070:{'undertow-damage':'Aldric','undertow-hold-the-line':'redirect'}};
 const resume=client=>client.wait(client.send('EXPLORATION_COMMAND',params),packet=>packet.data?.id===params.id&&/_(ACK|REJECTED)$/.test(packet.type));
 assert.match(reject(await resume(actor),'EXPLORATION_COMMAND'),/Finish the current First Visit/);
 ack(await actor.command('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L180',action:'decline'}),'MECHANICS_COMMAND');
 const before=view(read());
 assert.deepEqual(before.positions,[1,0]);assert.deepEqual(before.hp,[14,8]);
 assert.deepEqual(before.discarded,['EN080']);
 reject(await resume(wearer),'EXPLORATION_COMMAND');
 fs.mkdirSync(file+'.tmp');
 try{assert.match(reject(await resume(actor),'EXPLORATION_COMMAND'),/Undertow could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(view((await actor.state()).data.game),before);
 ack(await resume(actor),'EXPLORATION_COMMAND');
 const queued=view(read()),choice=queued.choices[0];
 assert.deepEqual(queued,{...before,positions:[1,1],discarded:['EN080','EN084'],choices:[choice]});
 assert.equal(choice.targetId,'Lyra');
 assert.equal(choice.holdTheLineDamage1061.targetId,'Aldric');
 assert.deepEqual([choice.holdTheLineReceipt1061.hero,choice.holdTheLineReceipt1061.tile,choice.holdTheLineReceipt1061.cost],['Lyra','1,0',1]);
 assert.match(choice.holdTheLineReceipt1061.encounter,/ENC1070-/);
 assert.match(reject(await resume(actor),'EXPLORATION_COMMAND'),/pending Enemy activation or choice/);
 assert.deepEqual(view(read()),queued);
 const request=(client,id)=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{
  id,sourceUid:choice.sourceUid,targetId:'Lyra',sourceHash1074:world.C.source.sha256,ability:sword.ability
 }),packet=>packet.data?.id===id);
 assert.equal((await request(actor,'undertow-unauthorized')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await request(wearer,'undertow-original')).type,'ENEMY_CHOICE_OFFER1074');
 clients.forEach(client=>client.ws.terminate());await stop(host);host=await launch(port,dir);
 const returning=await connect(port,other,wearer.token);clients.push(returning);
 assert.deepEqual(view((await returning.state()).data.game),queued);
 const id='undertow-rejoined';
 assert.equal((await request(returning,id)).type,'ENEMY_CHOICE_OFFER1074');
 const respond=type=>returning.wait(returning.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'}),packet=>packet.data?.id===id&&packet.type===type);
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await respond('ENEMY_CHOICE_REJECTED1074')).data.reason,/Hold the Line could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(view((await returning.state()).data.game),queued);
 await respond('ENEMY_CHOICE_RESPONSE_ACK1074');
 assert.equal((await respond('ENEMY_CHOICE_RESPONSE_ACK1074')).data.duplicate,true);
 assert.deepEqual(view(read()),{...queued,hp:[14,7],actions:[before.actions[0],before.actions[1]-1],choices:[],uses:[choice.holdTheLineReceipt1061]});
});

test('EN084 completes its two real forced links and the intermediate First Visit before Pathfinder settles at the last Location',{timeout:16000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq100-undertow-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 const game=fixture();
 Object.assign(game.campaign,{activeEvent:'WE019',currentQuest:'Q056',questStatus:{Q056:'Available'},c5Doomtide:6});
 const tile=(id,name,edges,visited,terrain='Sea')=>({id,name,terrain,revealed:true,visited,enc:false,enemies:[],edges});
 game.tiles={
  '0,0':tile('L181','Ghost Anchorage',{E:1},true),
  '1,0':tile('L180','Sea Caves',{W:1,E:1},false,'Cave'),
  '2,0':tile('L185','Undertow Channel',{W:1},true)
 };
 game.tiles['1,0'].enc=true;
 const cards=encounterDeck.catalog(game);
 game.encDeck=['EN084','EN080','EN078','EN079'].map(id=>cards.find(card=>card.id===id));
 game.encDeck[0].fixedSeverity=game.encDeck[1].fixedSeverity=1;
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 host=await launch(port,dir);
 const a=await connect(port,owner),b=await connect(port,other);clients.push(a,b);
 const before=ack(await turn(a,'CLAIM_TURN'),'TURN_COMMAND').turn.actions.Aldric;
 const pending=ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source:'Travel',origin:{x:0,y:0,hero:owner}
 }),'EXPLORATION_COMMAND').result.pending;
 assert.equal(pending.card.id,'EN084');
 const serial=pending.encounterSerial33621;
 ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:serial}),'EXPLORATION_COMMAND');
 const first=read();
 assert.equal(first.hero.x,1);
 assert.deepEqual(first.undertow1070.entry,{hero:owner,tileKey:'1,0'});
 assert.ok(first.healingEntries33627.Aldric);
 assert.deepEqual(first.encDiscard,[]);
 const earlyId=first[compass.field].heroes.Aldric.id;
 reject(await pathfinder(a,earlyId,'peek'),'EXPLORATION_COMMAND');
 const firstVisitEncounter=ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'}
 }),'EXPLORATION_COMMAND').result.pending;
 assert.equal(firstVisitEncounter.card.id,'EN080');
 ack(await a.command('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:firstVisitEncounter.encounterSerial33621,firstVisitTileKey:'1,0'
 }),'EXPLORATION_COMMAND');
 const continueUndertow=(client)=>client.command('EXPLORATION_COMMAND','UNDERTOW_CONTINUE_1070',{
  encounterSerial33621:serial,encounterChoices1070:{'undertow-move-Aldric-1':'2,0'}
 });
 assert.match(reject(await continueUndertow(a),'EXPLORATION_COMMAND'),/Finish the current First Visit/);
 ack(await a.command('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L180',action:'decline'}),'MECHANICS_COMMAND');
 assert.equal(read().tiles['1,0'].visited,true);
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 reject(await pathfinder(a,earlyId,'peek'),'EXPLORATION_COMMAND');
 reject(await continueUndertow(b),'EXPLORATION_COMMAND');
 const continued=ack(await continueUndertow(a),'EXPLORATION_COMMAND');
 assert.equal(continued.turn.actions.Aldric,before);
 assert.equal(read().hero.x,2);
 assert.deepEqual(read().encDiscard.map(card=>card.id),['EN080','EN084']);
 const final=(await a.exploration()).pathfinder1061.Aldric;
 assert.equal(final.to,'2,0');assert.notEqual(final.id,earlyId);
 ack(await pathfinder(a,final.id,'peek'),'EXPLORATION_COMMAND');
 assert.equal((await a.exploration()).pathfinder1061.Aldric[compass.privateKey].id,'EN078');
 const settled=ack(await pathfinder(a,final.id,'bottom'),'EXPLORATION_COMMAND');
 assert.equal(settled.turn.actions.Aldric,before);
 assert.deepEqual((await b.exploration()).encDeck.map(card=>card.id),['EN079','EN078']);
});

test('The typed Q035 Portal Stabilizer enters a distant revealed portal before Pathfinder and pays only its printed item',{timeout:16000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq100-portal-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 const game=fixture();
 Object.assign(game.campaign,{activeEvent:'WE012',currentQuest:'Q035',questStatus:{Q035:'Available'}});
 game.tiles={
  '0,0':{id:'L116',name:'Heartshaft',revealed:true,visited:true,enemies:[],edges:{E:1}},
  '4,0':{id:'L119',name:'Heartstone Gallery',revealed:true,visited:false,enemies:[],edges:{W:1}},
  '6,0':{id:'L049',name:'Undiscovered Portal',revealed:false,visited:false,enemies:[],edges:{}}
 };
 game.partyQuestItems=[firstVisit.portalStabilizer];
 game.encDeck=['EN046','EN047'].map(id=>encounterDeck.catalog(game).find(card=>card.id===id));
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(world.openRevealedConnection(game,'0,0','4,0'),false);
 host=await launch(port,dir);
 const a=await connect(port,owner),b=await connect(port,other);clients.push(a,b);
 const before=ack(await turn(a,'CLAIM_TURN'),'TURN_COMMAND').turn.actions.Aldric;
 const portal=(client,destination)=>client.command('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{
  feature:'L049',action:'portal-stabilizer',destination
 });
 reject(await portal(a,'6,0'),'MECHANICS_COMMAND');
 assert.deepEqual(read().partyQuestItems,[firstVisit.portalStabilizer]);
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 const moved=ack(await portal(a,'4,0'),'MECHANICS_COMMAND');
 assert.deepEqual(moved.result.fvMove,{hero:owner,from:'0,0',to:'4,0'});
 assert.equal(moved.turn.actions.Aldric,before);
 assert.deepEqual(read().partyQuestItems,[]);
 assert.equal(read().tiles['0,0'].gatewayActivated1063,true);
 assert.equal(read().healingEntries33627.Aldric.tileKey,'4,0');
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 ack(await a.command('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'4,0'}),'EXPLORATION_COMMAND');
 assert.equal(read().healingEntries33627.Aldric,undefined);
 assert.equal(read().tiles['4,0'].visited,true);
 assert.equal((await a.exploration()).pathfinder1061.Aldric,undefined);
 ack(await a.command('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L119',action:'decline'}),'MECHANICS_COMMAND');
 const offer=(await a.exploration()).pathfinder1061.Aldric;
 assert.equal(offer.to,'4,0');
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN046','EN047']);
 ack(await pathfinder(a,offer.id,'peek'),'EXPLORATION_COMMAND');
 assert.equal((await a.exploration()).pathfinder1061.Aldric[compass.privateKey].id,'EN046');
 const settled=ack(await pathfinder(a,offer.id,'bottom'),'EXPLORATION_COMMAND');
 assert.equal(settled.turn.actions.Aldric,before);
 assert.deepEqual((await b.exploration()).encDeck.map(card=>card.id),['EN047','EN046']);
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN047','EN046']);
});

function reelInFixture(){
 const game=fixture(),enemyId='room-chain-warden-pathfinder',printed=world.C.get('E060');
 Object.assign(game.campaign,{currentQuest:'Q030',activeEvent:'WE010',questStatus:{Q030:'Available'},c34Quest:{id:'Q030',flags:{}}});
 game.lyra.x=1;
 game.equipped.Aldric.Accessory=[];game.equipped.Lyra.Accessory=['EQ100'];
 game.inventory.Lyra=game.inventory.Aldric;game.inventory.Aldric=[];
 const warden={...printed,id:'E060',workbookId:'E060',enemyId:'E060',roomEnemyId3301:enemyId,
  enemyUid1074:enemyId,hp:printed.hp,max:printed.hp,conditions:[],enemyState1074:{}};
 Object.assign(game.tiles['2,0'],{id:'L109',name:'Chain Relay',enc:true,visited:false,enemies:[warden]});
 const stock=encounterDeck.catalog(game);
 game.encDeck=['EN046','EN047','EN048'].map(id=>stock.find(card=>card.id===id));
 const activation=`${world.phaseToken(game)}:${world.uid(game,warden)}:1`;
 return {game,enemyId,activation};
}

test('Reel In must match the canonical Warden, selected adjacent wearer, activation and an unused Pathfinder round',()=>{
 const {game,enemyId,activation}=reelInFixture(),entry={activation,from:'1,0',to:'2,0'};
 assert.deepEqual(phasePathfinder.witness(game,enemyId,'Lyra',entry),{
  activation,serial:1,sourceUid:enemyId,hero:'Lyra',round:2,from:'1,0',to:'2,0'});
 assert.equal(phasePathfinder.witness(game,enemyId,'Lyra',{...entry,to:'3,0'}),null);
 assert.equal(phasePathfinder.witness(game,enemyId,'Lyra',{...entry,activation:activation+'0'}),null);
 const immovable=structuredClone(game);immovable.lyra.conditions=['Immovable'];
 assert.equal(phasePathfinder.witness(immovable,enemyId,'Lyra',entry),null);
 const moved=structuredClone(game);
 moved.lyra.x=0;compass.record(moved,'Lyra','1,0','0,0');
 const offer=compass.ready(moved,'Lyra');
 compass.resolve(moved,'Lyra',{offerId:offer.id,choice:'peek'});
 compass.resolve(moved,'Lyra',{offerId:offer.id,choice:'leave'});
 moved.lyra.x=1;
 assert.equal(phasePathfinder.witness(moved,enemyId,'Lyra',entry),null);
});

test('Enemy-phase Reel In keeps the room paused for the owning wearer and commits the exact post-entry Pathfinder order',{timeout:18000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-eq100-reel-')),file=path.join(dir,room+'.json'),port=await openPort();
 const clients=[];let host;
 t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true});});
 const {game,enemyId,activation}=reelInFixture();
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 host=await launch(port,dir);
 const resolver=await connect(port,owner),wearer=await connect(port,other);clients.push(resolver,wearer);
 ack(await turn(resolver,'CLAIM_TURN'),'TURN_COMMAND');
 ack(await turn(resolver,'PASS'),'TURN_COMMAND');
 ack(await turn(wearer,'CLAIM_TURN'),'TURN_COMMAND');
 ack(await turn(wearer,'PASS'),'TURN_COMMAND');
 const job=(await resolver.wait(0,m=>m.type==='ROUND_RESOLVE')).data;
 const request=(id,entry)=>resolver.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,
  sourceHash1074:world.C.source.sha256,sourceUid:enemyId,targetId:other,phasePathfinder1061:entry});
 const invalid=request('reel-invalid',{stage:'offer',activation,from:'1,0',to:'3,0'});
 assert.equal((await resolver.wait(invalid,m=>m.data?.id==='reel-invalid')).data.optionId,'decline');
 const initial=request('reel-look',{stage:'offer',activation,from:'1,0',to:'2,0'});
 const prompt=(await wearer.wait(0,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id==='reel-look')).data;
 assert.match(prompt.prompt,/Reel In/);assert.doesNotMatch(prompt.prompt,/Falling Scree/);
 const forge=resolver.send('ENEMY_CHOICE_RESPONSE1074',{id:'reel-look',optionId:'look'});
 assert.equal((await resolver.wait(forge,m=>m.data?.id==='reel-look')).type,'ENEMY_CHOICE_REJECTED1074');
 wearer.send('ENEMY_CHOICE_RESPONSE1074',{id:'reel-look',optionId:'look'});
 assert.equal((await resolver.wait(initial,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id==='reel-look')).data.optionId,'look');

 const base=(await resolver.state()).data,state=structuredClone(base),worker=state.game;
 worker.phase='Enemy Phase';
 const warden=world.find(worker,enemyId).en;
 world.activationStart(worker,warden);
 assert.deepEqual([worker.lyra.x,worker.lyra.y],[2,0]);
 assert.equal(worker.tiles['2,0'].visited,false);
 const sendResult=next=>resolver.wait(resolver.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state:next}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const missed=await sendResult(state);
 assert.equal(missed.type,'ROUND_RESOLVE_REJECTED');assert.match(missed.data.reason,/Finish the Scout’s Compass choice/);

 const order=request('reel-order',{stage:'order',lookId:'reel-look'});
 const orderOffer=(await wearer.wait(0,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id==='reel-order')).data;
 assert.match(orderOffer.prompt,/Falling Scree \(EN046\)/);
 const closed=once(wearer.ws,'close');wearer.ws.terminate();await closed;
 const rejoined=await connect(port,other,wearer.token);clients.push(rejoined);
 const resumed=(await rejoined.wait(0,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id==='reel-order')).data;
 assert.equal(resumed.prompt,orderOffer.prompt);
 rejoined.send('ENEMY_CHOICE_RESPONSE1074',{id:'reel-order',optionId:'bottom'});
 const approved=(await resolver.wait(order,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id==='reel-order')).data;
 assert.doesNotMatch(JSON.stringify(approved),/Falling Scree|EN046/);
 const receipt=approved.phasePathfinder1061;
 assert.equal(compass.finishReelIn(worker,receipt),true);
 assert.equal(compass.finishReelIn(worker,receipt),false);
 worker[compass.phaseField]={[receipt.id]:receipt};
 assert.deepEqual(worker.encDeck.map(card=>card.id),['EN047','EN048','EN046']);
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN046','EN047','EN048']);
 world.activationEnd(worker,warden);
 worker.round++;worker.phase='Hero Phase';
 const forgedDeck=structuredClone(state);forgedDeck.game.encDeck.reverse();
 assert.match((await sendResult(forgedDeck)).data.reason,/approved Encounter Deck order/);
 const forgedActivation=structuredClone(state);world.find(forgedActivation.game,enemyId).en.enemyState1074.activationSerial=0;
 assert.match((await sendResult(forgedActivation)).data.reason,/complete the Warden activation/);
 const committed=await sendResult(state);
 assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
 assert.deepEqual(read().encDeck.map(card=>card.id),['EN047','EN048','EN046']);
 assert.equal(read().tiles['2,0'].visited,false);
 assert.equal(read().lyra.x,2);
 assert.equal(read()[compass.phaseField],undefined);
});
