'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function game(victory){return {partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',phase:'Hero Phase',round:1,hp:14,actions:3,hero:{x:1,y:0},heroDeck:[],heroHand:[],heroDiscard:[],heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]}},heroKills3259:{Rowan:0,Aldric:0},inventory:{Rowan:[],Aldric:[]},equipped:{Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:0,reputation:0,xp:{},levels:{},tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:true},enemies:[]},'1,0':{id:'L017',name:'Fallen Watchtower',edges:{W:true,E:true},visited:true,revealResolved:true,enemies:[{id:'E001',type:'Raider',name:'Goblin Raider',hp:1,maxHp:4,armor:0,conditions:[]}]}},pool:[{id:'L006',name:'Goblin Lookout',edges:{W:true},enemies:[],visited:false,searchCount:0,searchLimit:1,reveal:'Abandoned Supplies — Gain 10 Gold.'}],searchDeck:[],encDeck:[],encDiscard:[],campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-LOCATION-33627',day:1,questStatus:{Q003:victory?'Completed':'Available'},q003:{watchtowerRevealed:true,spawned:true,beaconLit:!!victory,resolved:!!victory},afterQuestExplore32920:victory?{active:true,quest:'Q003'}:null,history:[],downtime:false}}}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function start(dir,p,preload){const proc=spawn(process.execPath,[...(preload?['--require',preload]:[]),'server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let out='';for(const s of [proc.stdout,proc.stderr])s.on('data',d=>{out=(out+d).slice(-6000)});for(let n=0;n<150;n++){if(proc.exitCode!==null)throw Error(out);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return proc}catch(_){}await new Promise(r=>setTimeout(r,40))}proc.kill();throw Error(out||'Isolated server did not start')}
async function stop(proc){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill('SIGTERM');await done}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<250;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type).join(','))},async rpc(type,op,extra={}){const id=extra.id||`${type}-${op}-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}}}

const names={SD002:'Forgotten Coin Purse',SD003:'Abandoned Pack',SD008:'Hunter’s Cache',SD013:'Ancient Coin',SD045:'Quiet Discovery'};
const eligibility={SD002:['Any'],SD003:['Forest','Road','Plains'],SD008:['Forest','Hills','Cave'],SD013:['Ruins','Crypt','Shrine'],SD045:['Any']};
const card=(id,extra={})=>({id,name:names[id],elig:eligibility[id],...extra});
const ids=cards=>cards.map(c=>c.id);
const search=(actor,op,extra={})=>actor.rpc('EXPLORATION_COMMAND',op,extra);
function ack(reply){
 assert.equal(reply.type,'EXPLORATION_COMMAND_ACK',reply.data.reason);
 return reply.data;
}
async function room(t,{deck=['SD008','SD003','SD002','SD045'].map(id=>card(id)),discard=[],legacy}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-debris-')),p=await port(),code='OLD-BATTLEFIELD';
 const file=path.join(dir,code+'.json'),sockets=[];
 const g=game(false);
 Object.assign(g,{activeHero:'Aldric',hp:4,maxHp:12,hero:{x:0,y:0},gold:17,heroHand:[{id:'H001-001',uid:'in-hand'}],
  lootDeck:['LT002','LT034'],searchDeck:deck,partySearchDiscard1058:discard,inventory:{Aldric:[],Rowan:[]}});
 // Saved L039 existed before the runtime copied the workbook Keywords.
 g.tiles={'0,0':{id:'L039',name:'Old Battlefield',terrain:'Plains',traits:['Outdoor','Battlefield'],type:'Battlefield',
  edges:{N:true},revealed:true,visited:true,enemies:[],searchCount:0,searchLimit:3}};
 g.heroRuntimeStates.Rowan.x=0;
 const previous=legacy?{explorationAuthority3305:{version:'3.30.7',seq:2,pendingByHero:{Aldric:{
  kind:'search',hero:'Aldric',round:1,tileKey:'0,0',card:legacy,skipped:[card('SD008')],source:'Search',consumeSearch:true
 }}}}:{};
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true,...previous}}));
 let proc=await start(dir,p);
 const join=async(hero,token)=>{
  const socket=await client(p,code,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ADVENTURE_RESUME');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 t.after(async()=>{for(const socket of sockets)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})});
 const owner=await join('Aldric'),peer=await join('Rowan');
 assert.equal((await owner.socket.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 if(!legacy)assert.equal((await owner.socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 return {owner,peer,file,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,join,
  async restart(){for(const socket of sockets)socket.close();await stop(proc);proc=await start(dir,p);},
  draw(extra={}){return search(owner.socket,'SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD008'],...extra});}
 };
}
const pick=(socket,offer,index)=>search(socket,'SEARCH_RESOLVE',{scatteredDebrisPick1061:{token:offer.token,index}});
test('L039 holds the final Action, selects a reserved SD003, and settles both physical cards and one Search through rejoin',async t=>{
 const r=await room(t);
 fs.mkdirSync(r.file+'.tmp');
 assert.match((await r.draw()).data.reason,/Old Battlefield Search could not be saved/);
 fs.rmdirSync(r.file+'.tmp');
 const draw=ack(await r.draw()),offer=draw.result.pending.scatteredDebris1061;
 assert.deepEqual(ids(offer.cards),['SD003','SD002']);
 assert.deepEqual(ids(draw.result.pending.skipped),['SD008']);
 assert.equal(draw.turn.actions.Aldric,0);
 assert.equal(draw.turn.pendingByHero.Aldric,true);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.deepEqual(r.read().partySearchDiscard1058,[]);
 assert.deepEqual(r.read().lootDeck,['LT002','LT034']);
 assert.match((await pick(r.owner.socket,{token:'stale'},0)).data.reason,/current Old Battlefield Search/);
 assert.match((await pick(r.owner.socket,offer,2)).data.reason,/current Old Battlefield Search/);
 assert.match((await search(r.peer.socket,'SEARCH_RESOLVE',{hero:'Aldric',scatteredDebrisPick1061:{token:offer.token,index:0}})).data.reason,/own Hero/);
 await r.restart();
 const {socket:actor}=await r.join('Aldric',r.owner.token),{socket:observer}=await r.join('Rowan',r.peer.token);
 const request=actor.send('REQUEST_EXPLORATION_STATE',{});
 const restored=await actor.wait(request,m=>m.type==='EXPLORATION_STATE');
 assert.deepEqual(restored.data.pendingByHero.Aldric.scatteredDebris1061,offer);
 fs.mkdirSync(r.file+'.tmp');
 assert.match((await pick(actor,offer,0)).data.reason,/could not be saved/);
 fs.rmdirSync(r.file+'.tmp');
 const selected=ack(await pick(actor,offer,0));
 assert.equal(selected.result.pending.card.id,'SD003');
 assert.equal(selected.turn.actions.Aldric,0);
 assert.equal(selected.turn.pendingByHero.Aldric,true);
 assert.match((await pick(actor,offer,0)).data.reason,/already been made/);
 assert.equal(r.read().gold,17);
 const opened=ack(await search(actor,'SEARCH_RESOLVE'));
 assert.equal(opened.result.packCacheReward1061.loot.itemId,'LT002');
 const staged=opened.result.pending;
 assert.equal(staged.scatteredDebris1061.unchosen[0].id,'SD002');
 assert.equal(opened.turn.pendingByHero.Aldric,true);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 const finish={id:'L039-SD003-DONE',packChoice1061:{token:staged.packChoice1061.token,choice:'card',uid:'in-hand'}};
 const settled=ack(await search(actor,'SEARCH_RESOLVE',finish));
 assert.equal(settled.result.packCacheReward1061.payment.uid,'in-hand');
 assert.equal(settled.turn.actions.Aldric,0);
 assert.equal(settled.turn.pendingByHero.Aldric,false);
 assert.equal(settled.exploration.pendingByHero.Aldric,undefined);
 const peer=(await observer.canonical()).data.game;
 assert.equal(peer.gold,17);
 assert.equal(peer.tiles['0,0'].searchCount,1);
 assert.deepEqual(peer.lootDeck,['LT034']);
 assert.deepEqual(ids(peer.searchDeck).sort(),['SD008','SD045']);
 assert.deepEqual(ids(peer.partySearchDiscard1058),['SD002','SD003']);
 assert.equal(ack(await search(actor,'SEARCH_RESOLVE',finish)).duplicate,true);
});

test('L039 recycles the discard for the second eligible copy and restores a selected search when cancelled',async t=>{
 const r=await room(t,{deck:[card('SD008'),card('SD013')],discard:[card('SD002')]});
 const draw=ack(await r.draw()),offer=draw.result.pending.scatteredDebris1061;
 assert.deepEqual(ids(offer.cards),['SD013','SD002']);
 assert.deepEqual(ids(draw.result.pending.skipped),['SD008']);
 ack(await pick(r.owner.socket,offer,0));
 const outcome=ack(await search(r.owner.socket,'SEARCH_CANCEL'));
 assert.equal(outcome.turn.actions.Aldric,1);
 assert.equal(outcome.turn.pendingByHero.Aldric,false);
 assert.deepEqual(ids(r.read().searchDeck).sort(),['SD002','SD008','SD013']);
 assert.deepEqual(r.read().partySearchDiscard1058,[]);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.equal(r.read().gold,17);
});

test('L039 permits one legal copy without using fixed cards and pays only the selected Ruins reward',async t=>{
 const fixed=card('SD002',{fixed:true});
 const r=await room(t,{deck:[card('SD008'),fixed,card('SD013')]});
 const drawn=ack(await r.draw({free:true}));
 assert.equal(drawn.result.pending.card.id,'SD013');
 assert.deepEqual(drawn.result.pending.scatteredDebris1061,{unchosen:[]});
 assert.equal(drawn.turn.actions.Aldric,1);
 const finish=ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 assert.equal(finish.result.searchGoldReward.gold,35);
 assert.equal(finish.turn.actions.Aldric,1);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.equal(r.read().gold,52);
 assert.deepEqual(ids(r.read().searchDeck).sort(),['SD002','SD008']);
 assert.deepEqual(ids(r.read().partySearchDiscard1058),['SD013']);
});

test('L039 returns Quiet Discovery to the deck bottom and discards only the unchosen card',async t=>{
 const r=await room(t,{deck:[card('SD002'),card('SD045'),card('SD008')]});
 const offer=ack(await r.draw()).result.pending.scatteredDebris1061;
 ack(await pick(r.owner.socket,offer,1));
 ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 assert.deepEqual(ids(r.read().searchDeck),['SD008','SD045']);
 assert.deepEqual(ids(r.read().partySearchDiscard1058),['SD002']);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
});

test('L039 no-eligible Search spends no Action and a direct non-counting draw opens one card only',async t=>{
 const no=await room(t,{deck:[card('SD008'),card('SD002',{sealed:true})]});
 const empty=ack(await no.draw());
 assert.equal(empty.result.noEligible,true);
 assert.equal(empty.turn.actions.Aldric,1);
 assert.equal(no.read().tiles['0,0'].searchCount,0);
 const r=await room(t,{deck:[card('SD002'),card('SD003')]});
 const direct=ack(await r.draw({free:true,consumeSearch:false,eligibleCardIds:['SD002','SD003']}));
 assert.equal(direct.result.pending.card.id,'SD002');
 assert.equal(direct.result.pending.scatteredDebris1061,undefined);
 ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.equal(r.read().gold,32);
 assert.deepEqual(ids(r.read().searchDeck).sort(),['SD002','SD003']);
});

test('L039 resumes an older already-drawn Abandoned Pack without replacing its offer or charging again',async t=>{
 const r=await room(t,{deck:[card('SD002')],legacy:card('SD003')});
 const opened=ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 const staged=opened.result.pending;
 assert.equal(staged.scatteredDebris1061,undefined);
 assert.equal(opened.result.packCacheReward1061.loot.itemId,'LT002');
 const finished=ack(await search(r.owner.socket,'SEARCH_RESOLVE',{packChoice1061:{token:staged.packChoice1061.token,choice:'gold'}}));
 assert.equal(finished.result.packCacheReward1061.payment.amount,5);
 assert.equal(finished.turn.pendingByHero.Aldric,false);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.equal(r.read().gold,12);
 assert.deepEqual(ids(r.read().searchDeck).sort(),['SD002','SD003','SD008']);
});


test('L039 exhausts all physical Search copies without trying to shuffle an empty deck',()=>{
 const rules=require('../public/scattered-debris-1061.js'),shuffled=cards=>{assert.ok(cards.length>0);return cards;};
 const tile=rules.site({id:'L039'});
 const empty={searchDeck:[],partySearchDiscard1058:[]};
 assert.deepEqual(rules.reserve(empty,tile,shuffled,()=>true),{cards:[],skipped:[]});
 const board={searchDeck:[card('SD002'),card('SD003')]},state={};
 const drawn=rules.reserve(board,tile,shuffled,()=>true);
 rules.open(state,drawn.cards,'offer');
 assert.equal(rules.choose(state,{token:'offer',index:0}),true);
 assert.equal(rules.settle(board,state,{shuffle:shuffled}),true);
 assert.deepEqual(board.searchDeck,[]);
 assert.deepEqual(ids(board.partySearchDiscard1058),['SD003','SD002']);
});

test('L039 rejects and retains a legacy SD033 pending at the ineligible Old Battlefield',async t=>{
 const shortcut=require('../public/search-shortcut-rules-1061.js');
 const pending={id:'SD033',name:'Useful Shortcut',elig:['Road','Forest','Hills']};
 const r=await room(t,{deck:[card('SD002')],legacy:pending});
 const before=(await r.owner.socket.canonical()).data;
 assert.deepEqual(before.explorationAuthority3305.pendingByHero.Aldric.card,pending);
 const refused=await search(r.owner.socket,'SEARCH_RESOLVE');
 assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(refused.data.reason,/Resolve Useful Shortcut at its eligible Search Location/);
 const after=(await r.peer.socket.canonical()).data;
 assert.deepEqual(after.explorationAuthority3305.pendingByHero.Aldric,before.explorationAuthority3305.pendingByHero.Aldric);
 assert.equal(after.game.actions,before.game.actions);
 assert.equal(after.game.tiles['0,0'].searchCount,0);
 assert.equal(shortcut.available(after.game,'Aldric'),false);
 assert.equal(shortcut.available(r.read(),'Aldric'),false);
});
