'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function game(victory){return {partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',phase:'Hero Phase',round:1,hp:14,actions:3,hero:{x:1,y:0},heroDeck:[],heroHand:[],heroDiscard:[],heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]}},heroKills3259:{Rowan:0,Aldric:0},inventory:{Rowan:[],Aldric:[]},equipped:{Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:0,reputation:0,xp:{},levels:{},tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:true},enemies:[]},'1,0':{id:'L017',name:'Fallen Watchtower',edges:{W:true,E:true},visited:true,revealResolved:true,enemies:[{id:'E001',type:'Raider',name:'Goblin Raider',hp:1,maxHp:4,armor:0,conditions:[]}]}},pool:[{id:'L006',name:'Goblin Lookout',edges:{W:true},enemies:[],visited:false,searchCount:0,searchLimit:1,reveal:'Abandoned Supplies — Gain 10 Gold.'}],searchDeck:[],encDeck:[],encDiscard:[],campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-LOCATION-33627',day:1,questStatus:{Q003:victory?'Completed':'Available'},q003:{watchtowerRevealed:true,spawned:true,beaconLit:!!victory,resolved:!!victory},afterQuestExplore32920:victory?{active:true,quest:'Q003'}:null,history:[],downtime:false}}}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function start(dir,p,preload){const proc=spawn(process.execPath,[...(preload?['--require',preload]:[]),'server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let out='';for(const s of [proc.stdout,proc.stderr])s.on('data',d=>{out=(out+d).slice(-6000)});for(let n=0;n<150;n++){if(proc.exitCode!==null)throw Error(out);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return proc}catch(_){}await new Promise(r=>setTimeout(r,40))}proc.kill();throw Error(out||'Isolated server did not start')}
async function stop(proc){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill('SIGTERM');await done}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<250;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type).join(','))},async rpc(type,op,extra={}){const id=extra.id||`${type}-${op}-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}}}

const cardData={
 SD003:{id:'SD003',name:'Abandoned Pack',elig:['Forest','Road','Plains'],text:'Draw 1 Loot card. Then discard 1 card from your hand or lose 5 Gold.'},
 SD008:{id:'SD008',name:'Hunter’s Cache',elig:['Forest','Hills','Cave'],text:'Recover 1 Health and draw 1 Loot card.'},
 SD009:{id:'SD009',uid:'physical-lost-weapon-bundle',name:'Lost Weapon Bundle',elig:['Road','Battlefield','Fortress'],
  text:'Draw 1 Equipment card. If it is Common or Uncommon, keep it or return it to the bottom for no Gold. If it is higher rarity, return it to the bottom and gain 25 Gold.'},
 SD018:{id:'SD018',name:'Hidden Alcove',elig:['Cave','Ruins','Crypt'],
  text:'Draw 1 Loot card. This Explore does not trigger any additional Encounter unless the card specifically says so.'},
 SD019:{id:'SD019',name:'Forgotten Armory',elig:['Fortress','Ruins','Mine'],
  text:'Draw 2 Equipment cards. Keep 1 Common or Uncommon card and place the other card(s) on the bottom of the deck. If neither qualifies, gain 30 Gold.'},
 SD021:{id:'SD021',name:'Old Ranger Signal',elig:['Forest','Outpost','Hills'],
  text:'Reveal 1 connected unrevealed Location. If it is a Goblin Structure, Goblin Camp, or Fortress, draw 1 Loot card.'},
 SD027:{id:'SD027',uid:'physical-forgotten-key',name:'Forgotten Key',elig:['Ruins','Fortress','Crypt'],
  text:'Keep this card. Discard it to ignore one Locked, Sealed, Gate, or Trap restriction that would otherwise require an Action or test.'},
 SD029:{id:'SD029',name:'Stolen Village Goods',elig:['Goblin Camp','Fortress','Mine'],
  text:'Gain 25 Gold and draw 1 Loot card. If Stonebrook is currently under a Quest attack, gain 10 additional Gold.'},
 SD030:{id:'SD030',name:'Rare Find',elig:['Any'],text:'Draw 1 Equipment card. You may keep it regardless of rarity.'},
 SD032:{id:'SD032',name:'Clear Vantage Point',elig:['Any Outdoor'],
  text:'Look at up to 2 unrevealed Locations connected to the current Location. Return them unrevealed.'},
 SD043:{id:'SD043',uid:'printed-prepared-position',name:'Prepared Position',elig:['Fortress','Ruins','Outpost'],
  text:'Until the end of the round, Heroes in this Location gain +1 Armor against the first attack that damages them.'},
 SD055:{id:'SD055',name:'Burning Embers',elig:['Goblin Camp','Fortress','Forge'],text:'The exploring Hero gains Burning.'},
 SD056:{id:'SD056',name:'Cursed Trinket',elig:['Ruins','Crypt','Shrine'],
  text:'The exploring Hero becomes Weakened until they Rest or an effect removes the Condition. Then draw 1 Loot card.'},
 SD058:{id:'SD058',name:'Cave-In',elig:['Cave','Mine'],
  text:'Place a Rubble marker on this Location. The next Hero to Move out of this Location must use 1 additional Move Action; then remove the marker.'},
 SD059:{id:'SD059',name:'Stinging Swarm',elig:['Forest','Marsh','Meadow'],
  text:'The exploring Hero suffers 1 damage and cannot recover Health until the end of their turn.'},
 SD079:{id:'SD079',name:'Old Ranger',elig:['Forest','Outpost','Hills'],
  text:'Look at up to 2 unrevealed connected Locations. You may reveal one of them without spending an Action.'},
 SD082:{id:'SD082',name:'Goblin Deserter',elig:['Forest','Road','Goblin Camp'],
  text:'Choose: gain 25 Gold for letting the deserter flee, or draw 1 Travel Encounter at -1 Severity and gain 1 Loot after resolving it.'},
 SD085:{id:'SD085',uid:'printed-treasure-seeker',name:'Treasure Seeker',elig:['Ruins','Cave','Mine'],
  text:'Draw 2 Exploration cards. Choose 1 to resolve and discard the other. Do not draw again for terrain mismatch.'},
 SD092:{id:'SD092',name:'Shamanic Markings',elig:['Ruins','Ritual Site','Goblin Camp'],
  text:'The next time a Hero would gain Burning, Poisoned, or Weakened this round, ignore that Condition.'},
};
const hand=[
 {id:'H001-001',uid:'same-first',name:'Strike'},
 {id:'H001-001',uid:'same-second',name:'Strike'}
];
const stock={id:'LT002',qty:2},sealed={id:'LT002',qty:1,sealed:true};
const loot=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});
const search=(actor,op,extra={})=>actor.rpc('EXPLORATION_COMMAND',op,extra);
async function room(t,id,{quest='Q003',event='WE001',location='L001',terrain='Forest',treasury=17,hp=4,conditions=[],
 deck=[stock,sealed,'LT033','LT123'],holding=[],cards=hand,ancientReveal=false,travel=[],equipmentDecks,locationTraits=[],
 startingActions=1,nextSearch=[],searchLimit=2,rowanAtGate=false,locationPool,locationShape,crystalCavern=false,weakSupports=false,siege=false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-pack-')),p=await port(),roomCode='PACK-CACHE';
 const file=path.join(dir,roomCode+'.json'),sockets=[];
 const g=game(false);
 Object.assign(g,{activeHero:'Aldric',hp,maxHp:12,conditions,hero:{x:0,y:0},gold:treasury,
  heroHand:cards,lootDeck:deck,searchDeck:[cardData[id],...nextSearch.map(id=>cardData[id])],inventory:{Aldric:holding,Rowan:[]}});
 g.encDeck=travel;
 if(equipmentDecks)g.equipmentDecks=equipmentDecks;
 const locationNames={L001:'Forest Path',L005:'Ancient Ruins',L006:'Goblin Lookout',L010:'Goblin Encampment',L012:'Cave Entrance',L020:'Goblin Fortress Gate',L036:"Hunter's Lodge",
  L018:'Abandoned Mine',L041:'Ranger Outpost',L023:'Prison Pens',L031:'Goblin Mines',L047:'Merchant Caravan',L052:"King's Road",L079:'Forgotten Crypt',L000:'Stonebrook'};
 g.tiles={'0,0':{id:location,name:locationNames[location],terrain,traits:locationTraits,edges:{N:true},revealed:true,visited:true,enemies:[],
  searchCount:0,searchLimit,...locationShape}};
 if(locationPool)g.pool=structuredClone(locationPool);
 if(location==='L006')Object.assign(g.tiles['0,0'],{type:'Goblin Structure',can:['Forest','Road','Goblin Camp','Ruins']});
 if(ancientReveal){
  g.tiles['1,0']={...g.tiles['0,0'],edges:{W:true},revealResolved:false,revealingHero33627:'Aldric',revealedRound33627:1};
  g.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',edges:{E:true},visited:true,revealed:true,enemies:[]};
 }
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
 if(id==='SD021'&&quest==='Q001')g.campaign.q001={captainSpawned:false,lookoutRevealed:false,resolved:false};
 if(quest==='Q002')Object.assign(g.campaign,{currentQuest:quest,questStatus:{[quest]:'Available'},
  q002:{caravanRevealed:true,manifestClaimed:false}});
 if(siege){
  g.campaign.genericQuest={id:'Q008',resolved:false,revealed:{},counters:{engines:1,wall:5},flags:{}};
  g.tiles['0,1']={id:'L006',name:'Goblin Lookout',terrain:'Forest',type:'Goblin Structure',
   traits:['Outdoor','Goblin Structure'],edges:{S:true},revealed:true,visited:true,revealResolved:true,enemies:[]};
 }
 g.heroRuntimeStates.Rowan.x=0;
 if(crystalCavern){
  g.tiles['0,0'].edges=weakSupports?{N:true,E:true,S:false,W:true}:{N:false,E:false,S:true,W:true};
  if(weakSupports)g.tiles['0,0'].rubble1058=1;
  g.tiles[weakSupports?'1,0':'-1,0']={id:'L026',name:'Crystal Cavern',terrain:'Cave',traits:['Underground','Cave'],
   edges:{N:true,E:true,S:true,W:true},revealed:true,visited:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1};
 }
 if(rowanAtGate){
  g.tiles['0,2']={id:'L020',name:'Goblin Fortress Gate',terrain:'Fortress',type:'Fortress',traits:['Outdoor','Fortress'],
   edges:{N:true,E:false,S:true,W:false},revealed:true,visited:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1};
  g.heroRuntimeStates.Rowan.y=2;
 }
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let proc=await start(dir,p);
 const join=async(hero,token)=>{
  const joined=await client(p,roomCode,hero);sockets.push(joined);
  const at=joined.send('JOIN',token?{rejoinToken3321:token}:{});
  await joined.wait(at,m=>m.type==='ADVENTURE_RESUME');
  const credential=await joined.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
  return {socket:joined,token:credential.data.token};
 };
 t.after(async()=>{for(const socket of sockets)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})});
 const owner=await join('Aldric'),peer=await join('Rowan');
 assert.equal((await owner.socket.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 for(let i=startingActions;i<3;i++)assert.equal((await owner.socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 return {owner,peer,file,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,join,
  async reset(){for(const socket of sockets)socket.close();await stop(proc);proc=await start(dir,p);},
  async draw(){return search(owner.socket,'SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[id]})}
 };
}
function ack(reply){
 assert.equal(reply.type,'EXPLORATION_COMMAND_ACK',reply.data.reason);
 return reply.data;
}
test('SD027 pays a real Ancient Ruins Search and keeps one exact physical Key through a room restart',async t=>{
 const fixture=await room(t,'SD027',{location:'L005',terrain:'Ruins',searchLimit:1});
 const {owner,peer}=fixture;
 assert.equal(ack(await fixture.draw()).result.pending.card.uid,'physical-forgotten-key');
 const foreign=await search(peer.socket,'SEARCH_RESOLVE',{});
 assert.equal(foreign.type,'EXPLORATION_COMMAND_REJECTED');
 const choice={id:'forgotten-key-paid-search'};
 fs.mkdirSync(fixture.file+'.tmp');
 try{
  const failed=await search(owner.socket,'SEARCH_RESOLVE',choice);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Search reward could not be saved/);
  assert.equal(fixture.read().campaign.keptForgottenKey1061,undefined);
  assert.equal(fixture.read().tiles['0,0'].searchCount,0);
 }finally{fs.rmdirSync(fixture.file+'.tmp');}
 assert.deepEqual(ack(await search(owner.socket,'SEARCH_RESOLVE',choice)).result.keptForgottenKey1061,
  {hero:'Aldric',card:cardData.SD027});
 function verify(game){
  assert.equal(game.actions,0);
  assert.equal(game.tiles['0,0'].searchCount,1);
  assert.deepEqual(game.campaign.keptForgottenKey1061,{hero:'Aldric',card:cardData.SD027});
  assert.equal(game.searchDeck.some(card=>card.id==='SD027'),false);
  assert.equal((game.partySearchDiscard1058||[]).some(card=>card.id==='SD027'),false);
  assert.equal(game.gold,17);
 }
 verify(fixture.read());
 assert.equal(ack(await search(owner.socket,'SEARCH_RESOLVE',choice)).duplicate,true);
 await fixture.reset();
 const reopened=await fixture.join('Aldric',owner.token);
 verify((await reopened.socket.canonical()).data.game);
});

test('SD027 cannot be drawn at Forest Path despite a client-supplied eligible ID',async t=>{
 const fixture=await room(t,'SD027',{startingActions:2});
 const result=ack(await fixture.draw()).result;
 assert.equal(result.noEligible,true);
 const after=(await fixture.owner.socket.canonical()).data.game;
 assert.equal(after.actions,2);
 assert.equal(after.tiles['0,0'].searchCount,0);
 assert.deepEqual(after.searchDeck,[cardData.SD027]);
 assert.equal(after.campaign.keptForgottenKey1061,undefined);
});


const treasureSites=[
 {id:'L002',name:'Dense Woods',terrain:'Forest',traits:['Outdoor','Forest'],can:['Forest','Meadow','River'],edges:{N:true,S:true}},
 {id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine'],can:['Cave','Mine','Hills','Goblin Mine'],edges:{N:true,S:true}},
 {id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],can:['Forest','Road','Meadow','Hills','River'],edges:{N:true,S:true}},
];
test('SD085 a paid Treasure Seeker Search draws exactly the next two physical Locations',async t=>{
 const r=await room(t,'SD085',{location:'L005',terrain:'Ruins',locationTraits:['Ruins'],locationPool:treasureSites,
  locationShape:{can:['Forest','Hills','Road','Ruins']}});
 const {socket:owner}=r.owner,{socket:peer}=r.peer;
 const drawn=ack(await r.draw());
 assert.equal(drawn.turn.actions.Aldric,0);
 const opened=ack(await search(owner,'SEARCH_RESOLVE',{treasureSeekerDirection1061:'N'}));
 const {token,cards}=opened.result.pending.treasureSeekerOffer1061;
 assert.deepEqual(cards.map(({id,placeable})=>[id,placeable]),[['L002',true],['L018',false]]);
 assert.deepEqual(r.read().pool.map(card=>card.id),['L002','L018','L001']);
 const choose={id:'treasure-seeker-physical-pair',treasureSeekerChoice1061:{token,id:'L002'}};
 assert.equal((await search(peer,'SEARCH_RESOLVE',choose)).type,'EXPLORATION_COMMAND_REJECTED');
 for(const id of ['L018','L001'])assert.equal((await search(owner,'SEARCH_RESOLVE',{
  ...choose,id:`treasure-seeker-reject-${id}`,treasureSeekerChoice1061:{token,id},
 })).type,'EXPLORATION_COMMAND_REJECTED');
 const reserved=r.read();
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await search(owner,'SEARCH_RESOLVE',choose)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.deepEqual(r.read(),reserved);
 const picked=ack(await search(owner,'SEARCH_RESOLVE',choose));
 assert.equal(picked.result.pending.tile.id,'L002');
 assert.equal(picked.turn.actions.Aldric,0);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',choose)).duplicate,true);
 assert.deepEqual(r.read().pool.map(card=>card.id),['L001']);
 assert.deepEqual(r.read().explorationDiscard3304,[treasureSites[1]]);
 const rejected=await search(owner,'EXPLORE_REPLACE',{tileId:'L001'});
 assert.match(rejected.data.reason,/chosen through Treasure Seeker/);
 await r.reset();
 const {socket:restored}=await r.join('Aldric',r.owner.token);
 const place={id:'treasure-seeker-placement',tileId:'L002',x:0,y:-1,edges:{N:true,E:false,S:true,W:false}};
 const settled=ack(await search(restored,'EXPLORE_PLACE',place));
 assert.equal(settled.result.treasureSeekerFinished1061,true);
 assert.equal(settled.turn.actions.Aldric,0);
 assert.equal(ack(await search(restored,'EXPLORE_PLACE',place)).duplicate,true);
 const game=r.read();
 assert.equal(game.tiles['0,-1'].id,'L002');
 assert.deepEqual(game.hero,{x:0,y:0});
 assert.equal(game.tiles['0,0'].searchCount,1);
 assert.deepEqual(game.pool,[treasureSites[2]]);
 assert.deepEqual(game.explorationDiscard3304,[treasureSites[1]]);
 assert.deepEqual(game.partySearchDiscard1058,[cardData.SD085]);
});


for(const scenario of [
 {label:'two incompatible Locations without inspecting the third',pool:[treasureSites[1],
  {...treasureSites[1],id:'L031',name:'Goblin Mines'},treasureSites[0]],reason:/Neither drawn Location fits/},
 {label:'one remaining Location',pool:[treasureSites[0]],reason:/requires two available Exploration cards/},
])test(`SD085 preserves Search and pool custody with ${scenario.label}`,async t=>{
 const r=await room(t,'SD085',{location:'L005',terrain:'Ruins',locationTraits:['Ruins'],locationPool:scenario.pool,
  locationShape:{can:['Forest','Hills','Road','Ruins']}});
 const {socket:owner}=r.owner,{socket:peer}=r.peer;
 assert.equal(ack(await r.draw()).turn.actions.Aldric,0);
 const before=r.read();
 const refused=await search(owner,'SEARCH_RESOLVE',{treasureSeekerDirection1061:'N'});
 assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(refused.data.reason,scenario.reason);
 assert.deepEqual(r.read(),before);
 const held=(await peer.canonical()).data;
 assert.equal(held.game.roomAuthority3300.actions.Aldric,0);
 assert.deepEqual(held.explorationAuthority3305.pendingByHero.Aldric.card,cardData.SD085);
 assert.deepEqual(held.game.pool,scenario.pool);
 assert.equal(held.game.tiles['0,0'].searchCount,0);
 const command={id:'cancel-unresolveable-treasure-seeker'};
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await search(owner,'SEARCH_CANCEL',command)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.deepEqual(r.read(),before);
 const returned=ack(await search(owner,'SEARCH_CANCEL',command));
 assert.equal(returned.turn.actions.Aldric,1);
 assert.equal(ack(await search(owner,'SEARCH_CANCEL',command)).duplicate,true);
 const saved=r.read();
 assert.equal(saved.tiles['0,0'].searchCount,0);
 assert.deepEqual(saved.pool,scenario.pool);
 assert.deepEqual(saved.explorationDiscard3304??[],[]);
 assert.deepEqual(saved.searchDeck,[cardData.SD085]);
 assert.deepEqual(saved.partySearchDiscard1058??[],[]);
});

test('SD009 paid King’s Road Search puts one high-rarity physical Equipment on the bottom for exactly 25 Gold',async t=>{
 const stock={Rare:['EQ005','EQ010'],'Legendary Artifact':['EQ012']};
 const fixture=await room(t,'SD009',{quest:'Q013',event:'WE005',location:'L052',terrain:'Road',equipmentDecks:stock,searchLimit:1});
 const {owner,peer}=fixture;
 const drawn=ack(await fixture.draw()).result.pending;
 assert.equal(drawn.card.uid,'physical-lost-weapon-bundle');
 assert.deepEqual(fixture.read().equipmentDecks,stock);
 const choice={id:'lost-weapon-rare-resolution'};
 const wrongOwner=await search(peer.socket,'SEARCH_RESOLVE',choice);
 assert.equal(wrongOwner.type,'EXPLORATION_COMMAND_REJECTED');
 fs.mkdirSync(fixture.file+'.tmp');
 try{
  const failed=await search(owner.socket,'SEARCH_RESOLVE',choice);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Search reward could not be saved/);
  assert.deepEqual(fixture.read().equipmentDecks,stock);
  assert.equal(fixture.read().gold,17);
 }finally{fs.rmdirSync(fixture.file+'.tmp');}
 const reward=ack(await search(owner.socket,'SEARCH_RESOLVE',choice)).result.forgottenArmoryReward1061;
 assert.equal(reward.kept,null);
 assert.equal(reward.gold,25);
 assert.equal(reward.drawn.length,1);
 assert.ok(stock.Rare.includes(reward.drawn[0]));
 assert.deepEqual(reward.returned,reward.drawn);
 const after=fixture.read();
 assert.equal(after.actions,0);
 assert.equal(after.tiles['0,0'].searchCount,1);
 assert.equal(after.gold,42);
 assert.deepEqual(after.inventory.Aldric,[]);
 assert.deepEqual(after.equipmentDecks,{...stock,Rare:[...stock.Rare.filter(id=>id!==reward.drawn[0]),reward.drawn[0]]});
 assert.deepEqual(after.partySearchDiscard1058,[cardData.SD009]);
 assert.equal(after.goldLedger1067.entries.filter(entry=>entry.cardId==='SD009').length,1);
 assert.equal(ack(await search(owner.socket,'SEARCH_RESOLVE',choice)).duplicate,true);
 assert.equal(fixture.read().gold,42);
 await fixture.reset();
 const rejoined=await fixture.join('Aldric',owner.token);
 const saved=(await rejoined.socket.canonical()).data.game;
 assert.equal(saved.gold,42);
 assert.deepEqual(saved.equipmentDecks,after.equipmentDecks);
 assert.deepEqual(saved.partySearchDiscard1058,[cardData.SD009]);
});

test('SD009 paid Fortress Search reserves one qualifying physical copy and honors the owner’s affirmative Keep after restart',async t=>{
 const fixture=await room(t,'SD009',{quest:'Q006',event:'WE002',location:'L020',terrain:'Fortress',equipmentDecks:{Common:['EQ001']},searchLimit:1});
 const {owner}=fixture;
 ack(await fixture.draw());
 const offered=ack(await search(owner.socket,'SEARCH_RESOLVE')).result.pending.forgottenArmoryOffer1061;
 assert.deepEqual(offered.cards,[{id:'EQ001',rarity:'Common',index:0}]);
 assert.deepEqual(fixture.read().equipmentDecks.Common,[]);
 assert.deepEqual(fixture.read().inventory.Aldric,[]);
 assert.equal(fixture.read().tiles['0,0'].searchCount,0);
 const invalid=await search(owner.socket,'SEARCH_RESOLVE',{forgottenArmoryChoice1061:{id:'EQ001',token:'other-token',action:'keep'}});
 assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');
 await fixture.reset();
 const rejoined=await fixture.join('Aldric',owner.token);
 const c={id:'lost-weapon-keep-common',forgottenArmoryChoice1061:{id:'EQ001',token:offered.token,action:'keep'}};
 const reward=ack(await search(rejoined.socket,'SEARCH_RESOLVE',c)).result.forgottenArmoryReward1061;
 assert.deepEqual(reward,{kept:'EQ001',gold:0,drawn:['EQ001'],returned:[]});
 const saved=fixture.read();
 assert.equal(saved.gold,17);
 assert.equal(saved.actions,0);
 assert.equal(saved.tiles['0,0'].searchCount,1);
 assert.deepEqual(saved.inventory.Aldric,[{key:'equipment:EQ001',kind:'equipment',id:'EQ001',qty:1}]);
 assert.deepEqual(saved.partySearchDiscard1058,[cardData.SD009]);
});
test('SD009 paid Road Search can keep one Uncommon Equipment without paying or gaining Gold',async t=>{
 const fixture=await room(t,'SD009',{quest:'Q013',event:'WE005',location:'L052',terrain:'Road',
  equipmentDecks:{Uncommon:['EQ004'],'Legendary Artifact':['EQ012']},searchLimit:1});
 const actor=fixture.owner.socket;
 assert.equal(ack(await fixture.draw()).turn.actions.Aldric,0);
 const {cards,token}=ack(await search(actor,'SEARCH_RESOLVE')).result.pending.forgottenArmoryOffer1061;
 assert.deepEqual(cards,[{id:'EQ004',rarity:'Uncommon',index:0}]);
 const choice={id:'lost-weapon-keep-uncommon',forgottenArmoryChoice1061:{id:'EQ004',token,action:'keep'}};
 const denied=await search(fixture.peer.socket,'SEARCH_RESOLVE',choice);
 assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
 const result=ack(await search(actor,'SEARCH_RESOLVE',choice)).result.forgottenArmoryReward1061;
 assert.deepEqual(result,{kept:'EQ004',gold:0,drawn:['EQ004'],returned:[]});
 const after=fixture.read();
 assert.equal(after.gold,17);
 assert.deepEqual(after.equipmentDecks,{Uncommon:[],'Legendary Artifact':['EQ012']});
 assert.deepEqual(after.inventory.Aldric,[{key:'equipment:EQ004',kind:'equipment',id:'EQ004',qty:1}]);
 assert.equal(ack(await search(actor,'SEARCH_RESOLVE',choice)).duplicate,true);
});

for(const [rarity,choices] of [['Common',['EQ001','EQ002']],['Uncommon',['EQ004','EQ015']]])test(
 `SD009 paid Road Search lets the real owner leave a ${rarity} draw at the bottom for zero Gold`,async t=>{
 const artifact=['EQ012'],equipmentDecks={[rarity]:choices,'Legendary Artifact':artifact};
 const fixture=await room(t,'SD009',{quest:'Q013',event:'WE005',location:'L052',terrain:'Road',equipmentDecks,searchLimit:1});
 const {owner,peer}=fixture;
 assert.equal(ack(await fixture.draw()).turn.actions.Aldric,0);
 const reserved=ack(await search(owner.socket,'SEARCH_RESOLVE')).result.pending;
 const {token,cards}=reserved.forgottenArmoryOffer1061,[card]=cards;
 assert.equal(cards.length,1);assert.equal(card.rarity,rarity);
 assert.equal(reserved.card.uid,'physical-lost-weapon-bundle');
 const remaining=equipmentDecks[rarity].filter((_,index)=>index!==card.index);
 const stillHeld=fixture.read();
 assert.deepEqual(stillHeld.equipmentDecks[rarity],remaining);
 assert.deepEqual(stillHeld.inventory.Aldric,[]);assert.equal(stillHeld.gold,17);
 const leave={id:'lost-weapon-leave-'+rarity,forgottenArmoryChoice1061:{id:card.id,token,action:'leave'}};
 assert.equal((await search(peer.socket,'SEARCH_RESOLVE',leave)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(owner.socket,'SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
 for(const [field,value] of [['token','stale-token'],['id','different-item'],['action','invalid']]){
  const denied=await search(owner.socket,'SEARCH_RESOLVE',{forgottenArmoryChoice1061:{...leave.forgottenArmoryChoice1061,[field]:value}});
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
 }
 await fixture.reset();
 const actor=(await fixture.join('Aldric',owner.token)).socket;
 const before=fixture.read();
 fs.mkdirSync(fixture.file+'.tmp');
 try{
  const failed=await search(actor,'SEARCH_RESOLVE',leave);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/Search reward could not be saved/);
  assert.deepEqual(fixture.read(),before);
  const live=(await actor.canonical()).data.game;
  assert.deepEqual(live.equipmentDecks[rarity],remaining);
  assert.equal(live.gold,17);assert.equal(live.tiles['0,0'].searchCount,0);
 }finally{fs.rmdirSync(fixture.file+'.tmp');}
 const reward=ack(await search(actor,'SEARCH_RESOLVE',leave)).result.forgottenArmoryReward1061;
 assert.deepEqual(reward,{kept:null,gold:0,drawn:[card.id],returned:[card.id],left:true});
 const after=fixture.read();
 assert.equal(after.actions,0);assert.equal(after.tiles['0,0'].searchCount,1);
 assert.equal(after.gold,17);assert.deepEqual(after.inventory.Aldric,[]);
 assert.deepEqual(after.equipmentDecks,{[rarity]:[...remaining,card.id],'Legendary Artifact':artifact});
 assert.deepEqual(after.partySearchDiscard1058,[cardData.SD009]);
 assert.equal(after.goldLedger1067.entries.filter(entry=>entry.cardId==='SD009').length,0);
 assert.equal(ack(await search(actor,'SEARCH_RESOLVE',leave)).duplicate,true);
 const duplicate=await search(actor,'SEARCH_RESOLVE',{forgottenArmoryChoice1061:leave.forgottenArmoryChoice1061});
 assert.equal(duplicate.type,'EXPLORATION_COMMAND_REJECTED');
 await fixture.reset();
 const reopened=await fixture.join('Aldric',owner.token),saved=(await reopened.socket.canonical()).data.game;
 assert.deepEqual(saved.equipmentDecks,after.equipmentDecks);assert.equal(saved.gold,17);
 assert.deepEqual(saved.partySearchDiscard1058,[cardData.SD009]);
 t.diagnostic(JSON.stringify({rarity,drawn:card.id,remaining,bottom:saved.equipmentDecks[rarity].at(-1),gold:0,
  exactPhysicalSearch:reserved.card.uid,ownerOnly:true,rollback:true,duplicateRejected:true,restarted:true}));
});

test('SD009 paid Fortress Search forfeits unavailable ordinary Equipment and preserves Artifact-only stock',async t=>{
 const stock={'Legendary Artifact':['EQ012']};
 const fixture=await room(t,'SD009',{quest:'Q006',event:'WE002',location:'L020',terrain:'Fortress',equipmentDecks:stock,searchLimit:1});
 const actor=fixture.owner.socket;
 assert.equal(ack(await fixture.draw()).turn.actions.Aldric,0);
 const result=ack(await search(actor,'SEARCH_RESOLVE')).result.forgottenArmoryReward1061;
 assert.deepEqual(result,{kept:null,gold:0,drawn:[],returned:[]});
 const after=fixture.read();
 assert.equal(after.gold,17);
 assert.equal(after.tiles['0,0'].searchCount,1);
 assert.deepEqual(after.equipmentDecks,stock);
 assert.deepEqual(after.inventory.Aldric,[]);
 assert.deepEqual(after.partySearchDiscard1058,[cardData.SD009]);
});

test('SD009 rejects a Forest draw asserted by the client before spending Search Actions',async t=>{
 const fixture=await room(t,'SD009',{location:'L001',terrain:'Forest',equipmentDecks:{Common:['EQ001']},searchLimit:1});
 const draw=ack(await fixture.draw());
 assert.equal(draw.result.noEligible,true);
 assert.equal(draw.turn.actions.Aldric,1);
 const after=fixture.read();
 assert.deepEqual(after.equipmentDecks,{Common:['EQ001']});
 assert.deepEqual(after.searchDeck,[cardData.SD009]);
 assert.equal(after.tiles['0,0'].searchCount,0);
});

for(const scenario of [
 {label:'Q006 cleared camp',quest:'Q006',event:'WE002',gold:25},
 {label:'Q008 before any Siege Engine',quest:'Q008',event:'WE003',gold:25},
 {label:'Q008 active Siege Engine',quest:'Q008',event:'WE003',siege:true,gold:35,rejoin:true},
 {label:'Q008 active siege and exhausted eligible Loot',quest:'Q008',event:'WE003',siege:true,gold:35,empty:true},
 {label:'Q006 cleared Fortress with a stocked Lockpick Set',quest:'Q006',event:'WE002',gold:25,
  location:'L020',terrain:'Fortress',traits:['Outdoor','Fortress'],stock:{id:'LT026',qty:1}},
 {label:'Q009 cleared Mine with stocked Tin Ore',quest:'Q009',event:'WE003',gold:25,
  location:'L018',terrain:'Mine',traits:['Underground','Mine'],stock:{id:'LT033',qty:1},unmatched:'LT026'},
])test(`SD029 paid Search settles ${scenario.label} exactly once`,async t=>{
 const offered=scenario.stock??stock;
 const excluded=[{id:offered.id,qty:1,sealed:true},scenario.unmatched??'LT033','LT123'];
 const deck=scenario.empty?excluded:[offered,...excluded];
 const remaining=scenario.empty||offered.qty===1?excluded:[{...offered,qty:offered.qty-1},...excluded];
 const travel=[{id:'EN030',name:'Quiet Road',fixedSeverity:2}];
 const location=scenario.location??'L010',locationTraits=scenario.traits??['Outdoor','Goblin Camp'];
 const r=await room(t,'SD029',{...scenario,location,locationTraits,
  locationShape:{type:scenario.terrain??'Goblin Camp'},deck,travel,searchLimit:1});
 const owner=r.owner.socket,draw=ack(await r.draw());
 assert.equal(draw.result.pending.card.id,'SD029');
 assert.equal(draw.turn.actions.Aldric,0);
 const command={id:'stolen-village-goods-settlement'};
 if(scenario.rejoin){
  fs.mkdirSync(r.file+'.tmp');
  try{assert.match((await search(owner,'SEARCH_RESOLVE',command)).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(r.file+'.tmp');}
  const unopened=r.read();
  assert.equal(unopened.gold,17);assert.equal(unopened.tiles['0,0'].searchCount,0);
  assert.deepEqual(unopened.lootDeck,deck);assert.deepEqual(unopened.inventory.Aldric,[]);
  assert.deepEqual(unopened.partySearchDiscard1058??[],[]);
 }
 const done=ack(await search(owner,'SEARCH_RESOLVE',command));
 assert.deepEqual(done.result.searchGoldReward,{cardId:'SD029',name:'Stolen Village Goods',gold:scenario.gold,
  loot:[scenario.empty?null:offered.id]});
 assert.equal(done.turn.actions.Aldric,0);
 assert.equal(done.exploration.pendingByHero.Aldric,undefined);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',command)).duplicate,true);
 const check=game=>{
  assert.equal(game.gold,17+scenario.gold);
  assert.equal(game.tiles['0,0'].searchCount,1);
  assert.deepEqual(game.inventory.Aldric,scenario.empty?[]:[loot(offered.id,1)]);
  assert.deepEqual(game.inventory.Rowan,[]);
  assert.deepEqual(game.lootDeck,remaining);
  assert.deepEqual(game.searchDeck,[]);assert.deepEqual(game.partySearchDiscard1058,[cardData.SD029]);
  assert.deepEqual(game.encDeck,travel);assert.deepEqual(game.encDiscard,[]);
  const ledger=game.goldLedger1067.entries.filter(entry=>entry.cardId==='SD029');
  assert.equal(ledger.length,1);
 };
 check(r.read());check((await r.peer.socket.canonical()).data.game);
 if(scenario.rejoin){
  await r.reset();
  const {socket:restored}=await r.join('Aldric',r.owner.token);
  check((await restored.canonical()).data.game);
 }
 t.diagnostic(JSON.stringify({quest:scenario.quest,location,engines:Number(!!scenario.siege),gold:scenario.gold,
  loot:done.result.searchGoldReward.loot,paidActions:1,physicalDiscard:true,restarted:!!scenario.rejoin}));
});
test('SD029 rejects an uncleared eligible camp and a cleared compatibility-only Goblin Lookout',async t=>{
 const cases=[
  {location:'L010',locationTraits:['Outdoor','Goblin Camp'],locationShape:{enemies:[{id:'E001',hp:1,maxHp:4}]}},
  {location:'L006',locationTraits:['Outdoor','Goblin Structure']},
 ];
 for(const site of cases){
  const r=await room(t,'SD029',{quest:'Q008',event:'WE003',...site});
  const refused=ack(await r.draw());
  assert.equal(refused.result.noEligible,true);
  assert.equal(refused.result.pending,undefined);
  assert.equal(refused.turn.actions.Aldric,1);
  const g=r.read();
  assert.equal(g.gold,17);assert.equal(g.tiles['0,0'].searchCount,0);
  assert.deepEqual(g.searchDeck,[cardData.SD029]);assert.deepEqual(g.inventory.Aldric,[]);
  assert.equal((await r.owner.socket.canonical()).data.game.roomAuthority3300.actions.Aldric,1);
 }
});
for(const choice of ['gold','encounter'])test(`SD082 room validates the current named choice and settles ${choice} exactly once`,async t=>{
 const travel=[{id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:2,a:'Recover 1 Health each',b:'One Hero may Rest'}];
 const r=await room(t,'SD082',{event:'WE002',deck:[stock],travel,locationTraits:['Outdoor']});
 const owner=r.owner.socket,peer=r.peer.socket;
 const first=ack(await r.draw()).result.pending;
 assert.equal(first.card.id,'SD082');assert.ok(first.goblinDeserterToken1061);
 assert.equal((await search(owner,'SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(owner,'SEARCH_RESOLVE',{goblinDeserterChoice1061:'cancel',
  goblinDeserterToken1061:first.goblinDeserterToken1061})).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(peer,'SEARCH_RESOLVE',{goblinDeserterChoice1061:choice,
  goblinDeserterToken1061:first.goblinDeserterToken1061})).type,'EXPLORATION_COMMAND_REJECTED');
 assert.deepEqual([r.read().gold,r.read().tiles['0,0'].searchCount,r.read().encDeck.length],[17,0,1]);
 assert.deepEqual(r.read().lootDeck,[stock]);
 assert.equal(ack(await search(owner,'SEARCH_CANCEL')).result.cancelled,true);
 const pending=ack(await r.draw()).result.pending;
 assert.notEqual(pending.goblinDeserterToken1061,first.goblinDeserterToken1061);
 const resolve=token=>search(owner,'SEARCH_RESOLVE',{goblinDeserterChoice1061:choice,goblinDeserterToken1061:token});
 assert.equal((await resolve(first.goblinDeserterToken1061)).type,'EXPLORATION_COMMAND_REJECTED');
 const result=ack(await resolve(pending.goblinDeserterToken1061)).result;
 assert.equal((await resolve(pending.goblinDeserterToken1061)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.deepEqual(r.read().lootDeck,[stock]);
 if(choice==='gold'){
  assert.deepEqual(result.goblinDeserter1061,{gold:25,encounter:false});
  assert.equal(r.read().gold,42);assert.equal(r.read().encDeck.length,1);
  assert.equal(r.read().goldLedger1067.entries.at(-1).cardId,'SD082');
 }else{
  assert.deepEqual(result.goblinDeserter1061,{gold:0,encounter:true});
  assert.equal(r.read().gold,17);assert.equal(r.read().encDeck.length,0);
  const encounter=result.pending;
  assert.equal(encounter.card.id,'EN030');assert.equal(encounter.severity,1);
  assert.equal(encounter.searchTravelGold1061.searchId,'SD082');
  const finish=serial=>search(owner,'ENCOUNTER_RESOLVE',{encounterSerial33621:serial,encounterChoices1070:{}});
  assert.equal((await finish(encounter.encounterSerial33621+1)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual(r.read().lootDeck,[stock]);
  ack(await finish(encounter.encounterSerial33621));
  assert.equal((await finish(encounter.encounterSerial33621)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual(r.read().lootDeck,[{id:'LT002',qty:1}]);
  assert.deepEqual(r.read().inventory.Aldric,[loot('LT002',1)]);
  assert.deepEqual(r.read().inventory.Rowan,[]);
  assert.equal(r.read().gold,17);
 }
 await r.reset();
 const rejoined=(await r.join('Aldric',r.owner.token)).socket;
 const saved=(await rejoined.canonical()).data.game;
 assert.equal(saved.gold,choice==='gold'?42:17);
 assert.deepEqual(saved.inventory.Aldric,choice==='gold'?[]:[loot('LT002',1)]);
 t.diagnostic(JSON.stringify({choice,searchCount:saved.tiles['0,0'].searchCount,gold:saved.gold,inventory:saved.inventory.Aldric}));
});
test('SD082 WE004 blocks the unnamed Travel choice, preserves the paid Search and allows the explicit 25 Gold',async t=>{
 const quiet=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN030');
 const r=await room(t,'SD082',{quest:'Q010',event:'WE004',deck:[stock],travel:[quiet],locationTraits:['Outdoor','Forest']});
 const first=ack(await r.draw());
 assert.equal(first.turn.actions.Aldric,0);assert.equal(first.result.pending.card.id,'SD082');
 const {goblinDeserterToken1061:token}=first.result.pending;
 const choose=(actor,choice,id)=>search(actor,'SEARCH_RESOLVE',{id,goblinDeserterChoice1061:choice,goblinDeserterToken1061:token});
 const expected=r.read();
 const refused=await choose(r.owner.socket,'encounter','suppressed-deserter');
 assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED',JSON.stringify(refused.data.result?.pending));
 assert.match(refused.data.reason,/Goblin King prevents a Travel Encounter/);
 assert.deepEqual(r.read(),expected);
 assert.equal((await choose(r.peer.socket,'gold','peer-deserter')).type,'EXPLORATION_COMMAND_REJECTED');
 await r.reset();
 const owner=(await r.join('Aldric',r.owner.token)).socket;
 const resumed=(await owner.canonical()).data;
 assert.equal(resumed.explorationAuthority3305.pendingByHero.Aldric.goblinDeserterToken1061,token);
 const beforeWrite=r.read();
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await choose(owner,'gold','gold-deserter')).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.deepEqual(r.read(),beforeWrite);
 const accepted=ack(await choose(owner,'gold','gold-deserter'));
 assert.deepEqual(accepted.result.goblinDeserter1061,{gold:25,encounter:false});
 assert.equal((await choose(owner,'gold','gold-deserter')).data.duplicate,true);
 const saved=r.read();
 assert.equal(saved.gold,42);assert.equal(saved.actions,0);assert.equal(saved.tiles['0,0'].searchCount,1);
 assert.deepEqual(saved.encDeck,[quiet]);assert.deepEqual(saved.encDiscard,[]);
 assert.deepEqual(saved.lootDeck,[stock]);assert.deepEqual(saved.inventory.Aldric,[]);
 assert.deepEqual(saved.searchDeck,[]);
 assert.deepEqual(saved.partySearchDiscard1058.map(card=>card.id),['SD082']);
});

test('SD003 holds the last paid Action through restart, then discards the exact second copy before the cabin Loot',async t=>{
 const r=await room(t,'SD003',{location:'L036'});
 assert.equal(ack(await r.draw()).turn.actions.Aldric,0);
 // A failed save keeps the unopened Pack, both physical copies, and all Hero cards.
 const start={id:'pack-start'};
 fs.mkdirSync(r.file+'.tmp');
 assert.match((await search(r.owner.socket,'SEARCH_RESOLVE',start)).data.reason,/could not be saved/);
 fs.rmdirSync(r.file+'.tmp');
 assert.deepEqual(r.read().lootDeck,[stock,sealed,'LT033','LT123']);
 const opened=ack(await search(r.owner.socket,'SEARCH_RESOLVE',start));
 const choice=opened.result.pending.packChoice1061;
 assert.equal(choice.loot.itemId,'LT002');
 assert.equal(opened.turn.pendingByHero.Aldric,true);
 assert.equal(r.read().gold,17);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.equal(r.read().tiles['0,0'].wellStockedCabinUsed,undefined);
 assert.deepEqual(r.read().inventory.Aldric,[loot('LT002',1)]);
 assert.deepEqual(r.read().heroHand,hand);
 assert.equal(ack(await search(r.owner.socket,'SEARCH_RESOLVE',start)).duplicate,true);
 const discard={token:choice.token,choice:'card',uid:'same-second'};
 assert.match((await search(r.peer.socket,'SEARCH_RESOLVE',{hero:'Aldric',packChoice1061:discard})).data.reason,/own Hero/);
 assert.match((await search(r.owner.socket,'SEARCH_CANCEL')).data.reason,/choose a hand card/i);
 assert.match((await search(r.owner.socket,'SEARCH_RESOLVE',{packChoice1061:{...discard,uid:'outside-hand'}})).data.reason,/current hand card/);
 assert.match((await search(r.owner.socket,'SEARCH_RESOLVE',{packChoice1061:{...discard,token:'stale'}})).data.reason,/current hand card/);
 await r.reset();
 const {socket:resumed}=await r.join('Aldric',r.owner.token);
 const {socket:observer}=await r.join('Rowan',r.peer.token);
 const pendingAt=resumed.send('REQUEST_EXPLORATION_STATE',{});
 const restored=await resumed.wait(pendingAt,m=>m.type==='EXPLORATION_STATE');
 assert.deepEqual(restored.data.pendingByHero.Aldric.packChoice1061,choice);
 const finish={id:'pack-finish',packChoice1061:discard};
 fs.mkdirSync(r.file+'.tmp');
 assert.match((await search(resumed,'SEARCH_RESOLVE',finish)).data.reason,/could not be saved/);
 fs.rmdirSync(r.file+'.tmp');
 assert.deepEqual(r.read().heroHand,hand);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 const after=ack(await search(resumed,'SEARCH_RESOLVE',finish));
 assert.deepEqual(after.result.packCacheReward1061,{payment:{kind:'card',uid:'same-second',name:'Strike'},cabinLoot:{itemId:'LT002'}});
 assert.equal(after.turn.actions.Aldric,0);
 assert.equal(after.turn.pendingByHero.Aldric,false);
 assert.equal(after.exploration.pendingByHero.Aldric,undefined);
 const board=(await observer.canonical()).data.game;
 assert.equal(board.tiles['0,0'].wellStockedCabinUsed,true);
 assert.equal(board.tiles['0,0'].searchCount,1);
 assert.deepEqual(board.inventory.Aldric,[loot('LT002',2)]);
 assert.deepEqual(board.inventory.Rowan,[]);
 assert.deepEqual(board.lootDeck,[sealed,'LT033','LT123']);
 assert.deepEqual(board.heroDiscard,[hand[1]]);
 assert.deepEqual(board.heroHand,[hand[0]]);
 assert.equal(board.gold,17);
 assert.equal(ack(await search(resumed,'SEARCH_RESOLVE',finish)).duplicate,true);
});

test('SD003 can lose held Gold even with cards in hand and when finite Loot is depleted',async t=>{
 const r=await room(t,'SD003',{treasury:3,deck:[sealed,'LT033','LT123']});
 ack(await r.draw());
 const opened=ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 assert.equal(opened.result.packCacheReward1061.loot.itemId,null);
 const token=opened.result.pending.packChoice1061.token;
 const done=ack(await search(r.owner.socket,'SEARCH_RESOLVE',{packChoice1061:{token,choice:'gold'}}));
 assert.deepEqual(done.result.packCacheReward1061.payment,{kind:'gold',amount:3});
 assert.deepEqual(r.read().heroHand,hand);
 assert.equal(r.read().gold,0);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.deepEqual(r.read().lootDeck,[sealed,'LT033','LT123']);
});

test('SD003 Q002 Caravan’s first Search gives LT123 instead of drawing Loot or opening the penalty choice',async t=>{
 const r=await room(t,'SD003',{quest:'Q002',location:'L047',terrain:'Road'});
 ack(await r.draw());
 const result=ack(await search(r.owner.socket,'SEARCH_RESOLVE')).result;
 assert.equal(result.q002ManifestAward1061,true);
 assert.equal(result.packCacheReward1061,undefined);
 assert.deepEqual(r.read().partyQuestItems,['LT123']);
 assert.deepEqual(r.read().lootDeck,[stock,sealed,'LT033']);
 assert.deepEqual(r.read().heroHand,hand);
 assert.equal(r.read().gold,17);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
});

for(const row of [
 {name:'injured',recovery:1,hp:4},
 {name:'Scorched is consumed by recovery',recovery:0,hp:4,conditions:['Scorched']},
 {name:'Diseased remains',recovery:0,hp:4,conditions:['Diseased'],remaining:['Diseased']},
 {name:'full Health and capped Loot',recovery:0,hp:12,holding:[loot('LT002',3)]},
])test('SD008 canonical last-Action recovery and physical Loot when '+row.name,async t=>{
 const r=await room(t,'SD008',row);
 ack(await r.draw());
 const done=ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 assert.equal(done.turn.actions.Aldric,0);
 assert.equal(done.result.packCacheReward1061.recovered,row.recovery);
 assert.equal(done.result.packCacheReward1061.loot.itemId,row.holding?null:'LT002');
 const observed=(await r.peer.socket.canonical()).data.game;
 assert.equal(observed.hp,row.hp+row.recovery);
 assert.deepEqual(observed.conditions,row.remaining||[]);
 assert.deepEqual(observed.inventory.Aldric,row.holding||[loot('LT002',1)]);
 assert.equal(observed.tiles['0,0'].searchCount,1);
 assert.deepEqual(observed.lootDeck,[row.holding?stock:{...stock,qty:1},sealed,'LT033','LT123']);
});

for(const stocked of [true,false])test(`SD030 paid Rare Find ${stocked?'keeps one stocked Legendary Equipment':'forfeits an exhausted ordinary reward'}`,async t=>{
 const equipmentDecks={Common:['EQ151'],Legendary:stocked?['EQ051']:[],
  'Legendary Artifact':['EQ012'],'Mythic Artifact':['EQ076']};
 const hold={key:'equipment:EQ151',kind:'equipment',id:'EQ151',qty:1};
 const r=await room(t,'SD030',{terrain:'Forest',location:'L001',rowanAtGate:true,holding:[hold],equipmentDecks,searchLimit:1,startingActions:2});
 const {socket:owner}=r.owner,{socket:peer}=r.peer;
 const before=r.read();
 const requested={tileKey:'0,2',eligibleCardIds:['SD030']};
 for(const illegal of [requested,{...requested,tileKey:'0,0',free:true},{...requested,tileKey:'0,0',consumeSearch:false}]){
  const refused=ack(await search(owner,'SEARCH_DRAW',illegal));
  assert.equal(refused.result.noEligible,true);
  assert.equal(refused.turn.actions.Aldric,2);
  assert.deepEqual(r.read().searchDeck,[cardData.SD030]);
 }
 const cancelDraw=ack(await r.draw());
 assert.equal(cancelDraw.turn.actions.Aldric,1);
 const cd=ack(await search(owner,'SEARCH_CANCEL',{id:'rare-find-cancel'}));
 assert.equal(cd.turn.actions.Aldric,2);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.deepEqual(r.read().equipmentDecks,before.equipmentDecks);
 assert.deepEqual(r.read().searchDeck,[cardData.SD030]);
 if(stocked){
  fs.mkdirSync(r.file+'.tmp');
  try{assert.match((await r.draw()).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(r.file+'.tmp')}
  assert.deepEqual(r.read().searchDeck,[cardData.SD030]);
 }
 const drawn=ack(await r.draw());
 assert.equal(drawn.turn.actions.Aldric,1);
 assert.deepEqual(drawn.result.pending.card,cardData.SD030);
 assert.equal((await search(peer,'SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 const waiting=r.read(),command={id:'rare-find-physical',itemId:'EQ012',recipient:'Rowan'};
 if(stocked){
  fs.mkdirSync(r.file+'.tmp');
  try{assert.match((await search(owner,'SEARCH_RESOLVE',command)).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(r.file+'.tmp')}
  assert.deepEqual(r.read(),waiting);
 }
 const settled=ack(await search(owner,'SEARCH_RESOLVE',command));
 assert.deepEqual(settled.result.rareFindEquipment1061,{itemId:stocked?'EQ051':null});
 assert.equal(settled.turn.actions.Aldric,1);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',command)).duplicate,true);
 assert.match((await r.draw()).data.reason,/Search limit/);
 const check=game=>{
  assert.deepEqual(game.inventory.Aldric,stocked?[hold,{key:'equipment:EQ051',kind:'equipment',id:'EQ051',qty:1}]:[hold]);
  assert.deepEqual(game.inventory.Rowan,[]);
  assert.deepEqual(game.equipped,before.equipped);
  assert.deepEqual(game.equipmentDecks,{...before.equipmentDecks,Legendary:[]});
  assert.equal(game.gold,before.gold);
  assert.deepEqual(game.lootDeck,before.lootDeck);
  assert.equal(game.tiles['0,0'].searchCount,1);
  assert.deepEqual(game.searchDeck,[]);
  assert.deepEqual(game.partySearchDiscard1058,[cardData.SD030]);
 };
 check(r.read());check((await peer.canonical()).data.game);
 if(stocked){
  await r.reset();
  const {socket:restored}=await r.join('Aldric',r.owner.token);
  check((await restored.canonical()).data.game);
 }
});

for(const [name,location,terrain,locationTraits] of [
 ['Ruins','L005','Ruins',['Outdoor','Ruins']],
 ['Fortress','L020','Fortress',['Outdoor','Fortress']],
 ['Outpost','L041','Forest',['Outdoor','Outpost']],
])test(`SD043 canonical ${name} Search spends 1 Action and persists a shared Location effect from one physical card`,async t=>{
 const S=require('../public/status-rules-33627.js');
 const r=await room(t,'SD043',{location,terrain,locationTraits,startingActions:3,searchLimit:1});
 const {socket:owner}=r.owner,{socket:peer}=r.peer;
 const before=r.read();
 if(name==='Ruins'){
  fs.mkdirSync(r.file+'.tmp');
  try{
   assert.match((await r.draw()).data.reason,/could not be saved/);
   assert.deepEqual(r.read(),before);
  }finally{fs.rmdirSync(r.file+'.tmp');}
 }
 const drawn=ack(await r.draw());
 assert.deepEqual(drawn.result.pending.card,cardData.SD043);
 assert.equal(drawn.turn.actions.Aldric,2);
 assert.equal(S.preparedPositionReceipt(r.read(),'0,0'),null);
 assert.equal((await search(peer,'SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 const drawnState=r.read(),id='sd043-resolve-owned';
 if(name==='Ruins'){
  fs.mkdirSync(r.file+'.tmp');
  try{
   assert.match((await search(owner,'SEARCH_RESOLVE',{id})).data.reason,/could not be saved/);
   assert.deepEqual(r.read(),drawnState);
  }finally{fs.rmdirSync(r.file+'.tmp');}
 }
 const settled=ack(await search(owner,'SEARCH_RESOLVE',{id}));
 assert.equal(settled.turn.actions.Aldric,2);
 assert.equal(settled.result.preparedPosition1061,true);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',{id})).duplicate,true);
 const game=r.read(),receipt=S.preparedPositionReceipt(game,'0,0');
 assert.deepEqual(receipt?.used,[]);
 assert.deepEqual(game.partySearchDiscard1058,[cardData.SD043]);
 assert.deepEqual(game.searchDeck,[]);
 assert.equal(game.tiles['0,0'].searchCount,1);
 assert.equal(S.preparedPositionArmor(game,'Rowan'),1);
 assert.equal(S.preparedPositionArmor(game,'Aldric'),1);
 if(name==='Ruins'){
  const closed=once(peer.ws,'close');peer.close();await closed;
  const {socket:rejoined}=await r.join('Rowan',r.peer.token);
  const saved=(await rejoined.canonical()).data.game;
  assert.deepEqual(S.preparedPositionReceipt(saved,'0,0'),receipt);
  assert.deepEqual(saved.partySearchDiscard1058,[cardData.SD043]);
 }
});

test('SD030 earns its physical Equipment through the authorized Forgotten Remains Reveal Search',async t=>{
 const equipmentDecks={Common:['EQ125'],'Legendary Artifact':['EQ012']};
 const r=await room(t,'SD030',{location:'L005',terrain:'Ruins',ancientReveal:true,equipmentDecks,searchLimit:1});
 const owner=r.owner.socket;
 const drawn=ack(await search(owner,'SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD030'],free:true,source:'Forgotten Remains'}));
 assert.equal(drawn.turn.actions.Aldric,1);
 assert.deepEqual(drawn.result.pending.card,cardData.SD030);
 const settled=ack(await search(owner,'SEARCH_RESOLVE'));
 assert.equal(settled.turn.actions.Aldric,1);
 assert.deepEqual(settled.result.rareFindEquipment1061,{itemId:'EQ125'});
 const saved=r.read();
 assert.deepEqual(saved.hero,{x:0,y:0});
 assert.equal(saved.tiles['1,0'].searchCount,1);
 assert.deepEqual(saved.equipmentDecks,{...equipmentDecks,Common:[]});
 assert.deepEqual(saved.inventory.Aldric,[{key:'equipment:EQ125',kind:'equipment',id:'EQ125',qty:1}]);
 assert.deepEqual(saved.partySearchDiscard1058,[cardData.SD030]);
});

test('SD043 canonically skips a plain Forest even when a client lists the Search card as eligible',async t=>{
 const r=await room(t,'SD043',{location:'L001',terrain:'Forest',locationTraits:['Outdoor'],startingActions:3});
 const result=ack(await r.draw());
 assert.equal(result.result.noEligible,true);
 assert.equal(result.turn.actions.Aldric,3);
 assert.deepEqual(r.read().searchDeck,[cardData.SD043]);
 assert.equal(r.read().tiles['0,0'].preparedPosition1061,undefined);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
});

test('SD092 paid Goblin Encampment Search prevents another Hero’s paid Burning Embers at Fortress Gate',async t=>{
 const r=await room(t,'SD092',{quest:'Q006',event:'WE002',location:'L010',terrain:'Forest',
  locationTraits:['Outdoor','Goblin Camp'],startingActions:3,nextSearch:['SD055'],searchLimit:1,rowanAtGate:true});
 const owner=r.owner.socket,peer=r.peer.socket;
 const beforeDraw=r.read();
 fs.mkdirSync(r.file+'.tmp');
 try{
  const denied=await r.draw();
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');assert.match(denied.data.reason,/could not be saved/);
  assert.deepEqual(r.read(),beforeDraw);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const marked=ack(await r.draw());
 assert.equal(marked.result.pending.card.id,'SD092');assert.equal(marked.turn.actions.Aldric,2);
 const before=r.read(),resolve={id:'shamanic-search-resolve'};
 fs.mkdirSync(r.file+'.tmp');
 try{
  assert.match((await search(owner,'SEARCH_RESOLVE',resolve)).data.reason,/could not be saved/);
  assert.deepEqual(r.read(),before);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const done=ack(await search(owner,'SEARCH_RESOLVE',resolve));
 assert.equal(done.result.shamanicMarkings1061,true);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',resolve)).duplicate,true);
 const receipt=r.read().shamanicMarkings1061;
 assert.equal(receipt.round,1);assert.deepEqual(r.read().partySearchDiscard1058,[cardData.SD092]);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const closed=once(peer.ws,'close');peer.close();await closed;
 const {socket:rowan}=await r.join('Rowan',r.peer.token);
 assert.deepEqual((await rowan.canonical()).data.game.shamanicMarkings1061,receipt);
 assert.equal((await rowan.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const burning=ack(await search(rowan,'SEARCH_DRAW',{tileKey:'0,2',eligibleCardIds:['SD055']}));
 assert.equal(burning.result.pending.card.id,'SD055');assert.equal(burning.turn.actions.Rowan,2);
 const beforeBurning=r.read(),burningResolve={id:'shamanic-burning-resolve'};
 fs.mkdirSync(r.file+'.tmp');
 try{
  const denied=await search(rowan,'SEARCH_RESOLVE',burningResolve);
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');assert.match(denied.data.reason,/could not be saved/);
  assert.deepEqual(r.read(),beforeBurning);
  assert.deepEqual((await owner.canonical()).data.game.shamanicMarkings1061,receipt);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const hazard=ack(await search(rowan,'SEARCH_RESOLVE',burningResolve));
 assert.deepEqual(hazard.result.conditionSearch1061,[]);
 const state=(await owner.canonical()).data.game;
 assert.deepEqual(state.conditions,[]);assert.deepEqual(state.heroRuntimeStates.Rowan.conditions,[]);
 assert.equal(state.shamanicMarkings1061,undefined);
 assert.deepEqual([state.tiles['0,0'].searchCount,state.tiles['0,2'].searchCount],[1,1]);
 assert.deepEqual(r.read().partySearchDiscard1058,[cardData.SD092,cardData.SD055]);
 assert.equal(r.read().shamanicMarkings1061,undefined);
});

const vantageLocationCards={
 L001:{id:'L001',name:'Forest Path',terrain:'Forest',type:'Trail',traits:['Outdoor','Forest'],edges:{N:1,E:1,S:1,W:0}},
 L009:{id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Pass',traits:['Outdoor','Rocky'],edges:{N:1,S:1}},
 L036:{id:'L036',name:"Hunter's Lodge",terrain:'Forest',type:'Structure',traits:['Outdoor','Structure'],edges:{N:1,E:1,S:1}},
 L043:{id:'L043',name:'Foggy Meadow',terrain:'Meadow',type:'Wilderness',traits:['Outdoor','Meadow'],edges:{N:1,E:1,S:1,W:1}},
 L049:{id:'L049',name:'Ancient Portal',terrain:'Ruins',type:'Ancient Structure',traits:['Outdoor','Ancient Structure'],edges:{N:1,E:1,S:1,W:1}},
};
const vantagePool=(...ids)=>ids.map(id=>vantageLocationCards[id]);
const woodlandVantage={location:'L003',terrain:'Forest',locationTraits:['Outdoor','Forest'],searchLimit:1,startingActions:3,
 locationShape:{name:'Woodland Clearing',type:'Wilderness',can:['Forest','Road','Meadow','Hills'],edges:{N:1,E:1,S:1,W:1}}};
function untouchedVantageState(game){
 return {pool:game.pool,explorationDiscard:game.explorationDiscard3304||[],loot:game.lootDeck,inventory:game.inventory,
  encDeck:game.encDeck,encDiscard:game.encDiscard,locations:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>[key,tile.id])),gold:game.gold};
}

test('SD032 previews exactly two connected Locations privately and returns the original stack after reconnect',async t=>{
 const r=await room(t,'SD032',{...woodlandVantage,locationPool:vantagePool('L049','L009','L001','L036')});
 const owner=r.owner.socket,peer=r.peer.socket;
 const initial=untouchedVantageState((await owner.canonical()).data.game);
 const drawn=ack(await r.draw());assert.equal(drawn.turn.actions.Aldric,2);
 assert.equal(drawn.result.pending.card.id,'SD032');
 assert.match((await search(owner,'SEARCH_RESOLVE',{vantagePointDone1061:'not-opened'})).data.reason,/current Clear Vantage Point/);
 const opened=ack(await search(owner,'SEARCH_RESOLVE',{id:'vantage-private-open'}));
 const preview=opened.result.vantagePointPreview1061;
 assert.deepEqual(preview.cards.map(card=>card.id),['L009','L001']);
 assert.deepEqual(preview.cards[0].open,['N','S']);
 const peerPacket=await peer.canonical();
 assert.equal(peerPacket.data.explorationAuthority3305.pendingByHero.Aldric.vantagePointToken1061,preview.token);
 assert.equal(JSON.stringify(peerPacket).includes('vantagePointPreview1061'),false);
 assert.equal(peer.messages.some(message=>message.data?.result?.vantagePointPreview1061),false);
 assert.equal((await search(peer,'SEARCH_RESOLVE',{vantagePointDone1061:preview.token})).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(owner,'SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.deepEqual(untouchedVantageState(r.read()),initial);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 const gone=once(owner.ws,'close');owner.close();await gone;
 const {socket:restored}=await r.join('Aldric',r.owner.token);
 const persisted=(await restored.canonical()).data;
 if(persisted.game.roomAuthority3300.turnHero!=='Aldric')assert.equal((await restored.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const resume=ack(await search(restored,'SEARCH_RESOLVE',{id:'vantage-private-resume'}));
 assert.deepEqual(resume.result.vantagePointPreview1061,preview);
 const token={id:'vantage-private-return',vantagePointDone1061:preview.token};
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await search(restored,'SEARCH_RESOLVE',token)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.deepEqual(untouchedVantageState(r.read()),initial);
 assert.equal(ack(await search(restored,'SEARCH_RESOLVE',token)).result.vantagePointReturned1061,true);
 assert.equal(ack(await search(restored,'SEARCH_RESOLVE',token)).duplicate,true);
 const settled=(await peer.canonical()).data.game;
 assert.deepEqual(untouchedVantageState(settled),initial);
 assert.equal(settled.actions,2);assert.equal(settled.tiles['0,0'].searchCount,1);
 assert.deepEqual(settled.partySearchDiscard1058,[cardData.SD032]);
});

for(const row of [
 {name:'one compatible Location',site:{...woodlandVantage,location:'L005',terrain:'Ruins',locationTraits:['Outdoor','Ruins'],
  locationShape:{type:'Ruins',can:['Forest','Hills','Road','Ruins'],edges:{N:1,E:1,S:0,W:1}}},pool:vantagePool('L043','L049'),ids:['L049']},
 {name:'zero connected Locations after the last Action',site:{...woodlandVantage,startingActions:1},pool:vantagePool('L049'),ids:[]},
])test(`SD032 ${row.name} leaves the unrevealed stack intact`,async t=>{
 const r=await room(t,'SD032',{...row.site,locationPool:row.pool});
 const initial=untouchedVantageState(r.read());
 assert.equal(ack(await r.draw()).turn.actions.Aldric,row.site.startingActions-1);
 const offer=ack(await search(r.owner.socket,'SEARCH_RESOLVE')).result.vantagePointPreview1061;
 assert.deepEqual(offer.cards.map(card=>card.id),row.ids);
 assert.equal(ack(await search(r.owner.socket,'SEARCH_RESOLVE',{vantagePointDone1061:offer.token})).result.vantagePointReturned1061,true);
 assert.deepEqual(untouchedVantageState(r.read()),initial);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
});

test('SD032 an indoor Mushroom Grove refuses payment for Clear Vantage Point',async t=>{
 const r=await room(t,'SD032',{quest:'Q009',event:'WE003',location:'L028',terrain:'Cave',locationTraits:['Underground','Fungal'],
  locationShape:{name:'Mushroom Grove'},startingActions:3,searchLimit:1});
 const result=ack(await r.draw());
 assert.equal(result.result.noEligible,true);assert.equal(result.turn.actions.Aldric,3);
 assert.deepEqual(r.read().searchDeck,[cardData.SD032]);
});

test('SD032 returns its preview untouched before the separately authored Well-Stocked Cabin reward',async t=>{
 const r=await room(t,'SD032',{location:'L036',terrain:'Forest',locationTraits:['Outdoor','Structure'],searchLimit:1,
  startingActions:3,locationShape:{type:'Structure',can:['Forest','Road','Meadow'],edges:{N:1,E:1,S:1,W:0}},
  locationPool:vantagePool('L001'),deck:[stock,sealed,'LT123']});
 const before=r.read();
 assert.equal(ack(await r.draw()).turn.actions.Aldric,2);
 const offer=ack(await search(r.owner.socket,'SEARCH_RESOLVE')).result.vantagePointPreview1061;
 assert.deepEqual(offer.cards.map(card=>card.id),['L001']);
 assert.deepEqual(untouchedVantageState(r.read()),untouchedVantageState(before));
 const done=ack(await search(r.owner.socket,'SEARCH_RESOLVE',{vantagePointDone1061:offer.token}));
 assert.equal(done.result.vantagePointReturned1061,true);
 assert.equal(done.result.journalCabinLoot.itemId,'LT002');
 assert.deepEqual(r.read().pool,before.pool);
 assert.equal(r.read().tiles['0,0'].wellStockedCabinUsed,true);
 assert.deepEqual(r.read().lootDeck,[{id:'LT002',qty:1},sealed,'LT123']);
 assert.deepEqual(r.read().inventory.Aldric,[loot('LT002',1)]);
});

test('SD032 direct preview reuses placement legality and neither rotates nor mutates its candidates',()=>{
 const rules=require('../public/party-resource-extras-v1058.js');
 const scout=require('../server/scout-kit-explore-1061.js');
 const game={campaign:{currentQuest:'Q003'},hero:{x:0,y:0},
  pool:vantagePool('L043','L049','L009','L001'),tiles:{'0,0':{id:'L005',name:'Ancient Ruins',terrain:'Ruins',
   traits:['Outdoor','Ruins'],can:['Forest','Hills','Road','Ruins'],edges:{N:1,E:1,S:0,W:1}}}};
 const preview=()=>rules.vantagePointOptions(game,tile=>scout.legalPlacements(game,'Aldric',tile).length>0);
 const original=structuredClone(game);
 assert.deepEqual(preview().map(card=>card.id),['L049','L009']);
 assert.deepEqual(game,original);
 game.tiles['0,-1']={...vantageLocationCards.L049,revealed:true};
 assert.deepEqual(preview().map(card=>card.id),['L009','L001']);
 game.tiles['-1,0']={...vantageLocationCards.L036,revealed:true};
 game.tiles['0,0'].edges.E={open:true,blocked:true};
 assert.deepEqual(preview(),[]);
});

for(const shared of [false,true])test(`SD058 ${shared?'Abandoned Mine shared Weak Supports':'Cave Entrance'} Search persists the Rubble and requires the exact paid departure before clearing it`,async t=>{
 const world=require('../public/enemy-world-v1074.js');
 const traits=shared?['Underground','Mine']:['Outdoor','Cave Entrance'],x=shared?1:-1,
  destination=`${x},0`,locationName=shared?'Abandoned Mine':'Cave Entrance';
 const r=await room(t,'SD058',{quest:'Q009',event:'WE003',location:shared?'L018':'L012',terrain:shared?'Mine':'Cave',
  locationTraits:shared?[...traits,'Difficult Terrain']:traits,weakSupports:shared,crystalCavern:true,startingActions:3,searchLimit:1});
 const owner=r.owner.socket,peer=r.peer.socket;
 assert.equal(ack(await r.draw()).turn.actions.Aldric,2);
 const resolve={id:'cave-in-search-resolve'};
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await search(owner,'SEARCH_RESOLVE',resolve)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.equal(r.read().tiles['0,0'].rubbleSearch,undefined);
 assert.equal(r.read().tiles['0,0'].rubble1058,shared?1:undefined);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',resolve)).result.caveInSearch1061,locationName);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',resolve)).duplicate,true);
 const staged=(await peer.canonical()).data.game;
 assert.equal(staged.tiles['0,0'].rubbleSearch,true);
 assert.equal(staged.tiles['0,0'].searchCount,1);
 assert.deepEqual(staged.partySearchDiscard1058,[cardData.SD058]);
 const cost=world.moveCost(staged,'Aldric',destination,{moveAction:true,caveInMove:true});
 assert.equal(cost.cost,1);
 assert.equal(cost.caveInDeparture.shared,shared?true:undefined);
 const payment={from:'0,0',to:destination,quote:cost.caveInDeparture,free:false};
 const pay=(socket,id,delta=-2)=>socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{id,delta,
  reason:'cave-in-move-payment',caveInMovePayment1061:payment});
 const move=(socket,id)=>socket.rpc('HERO_COMMAND','',{id,changes:[{hero:'Aldric',to:{x,y:0}}],
  enemyMoves1074:[{hero:'Aldric',fromKey:'0,0',toKey:destination,ordinaryPaid1061:true,forced:false,surcharge:1,
   entryHpDelta:0,caveInDeparture:cost.caveInDeparture}],sourceHash1074:require('../public/enemy-catalog-v1074.js').source.sha256});
 const view=game=>{const tile=game.tiles['0,0'];return {pos:game.hero,actions:game.actions,rubble:tile.rubbleSearch,
  weakSupports:tile.rubble1058,traits:tile.traits};};
 const read=async socket=>view((await socket.canonical()).data.game);
 const before={pos:{x:0,y:0},actions:2,rubble:true,weakSupports:shared?1:undefined,
  traits:shared?[...traits,'Difficult Terrain']:traits};
 assert.deepEqual(await read(owner),before);
 const bare=await owner.rpc('HERO_COMMAND','',{changes:[{hero:'Aldric',to:{x,y:0}}]});
 assert.match(bare.data.reason,/Cave-In needs its Move receipt/);
 assert.match((await move(owner,'cave-in-unpaid')).data.reason,/paid general Actions/);
 assert.equal((await pay(owner,'cave-in-underpaid',-1)).type,'TURN_COMMAND_REJECTED');
 if(shared)assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'ordinary-terrain-preparation'})).type,'TURN_COMMAND_REJECTED');
 assert.deepEqual(await read(owner),before);
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await pay(owner,'cave-in-paid-first')).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.deepEqual(await read(peer),before);
 assert.equal((await pay(owner,'cave-in-paid-first')).type,'TURN_COMMAND_ACK');
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await move(owner,'cave-in-paid-move')).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.deepEqual(await read(peer),before);
 assert.equal((await pay(owner,'cave-in-before-rejoin')).type,'TURN_COMMAND_ACK');
 const closed=once(owner.ws,'close');owner.close();await closed;
 const {socket:restored}=await r.join('Aldric',r.owner.token);
 assert.deepEqual(await read(restored),before);
 assert.equal((await restored.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await pay(restored,'cave-in-paid-retry')).type,'TURN_COMMAND_ACK');
 const settled=await move(restored,'cave-in-paid-move');
 assert.equal(settled.type,'HERO_COMMAND_ACK',settled.data.reason);
 assert.equal((await move(restored,'cave-in-paid-move')).data.duplicate,true);
 const after={pos:{x,y:0},actions:0,rubble:undefined,weakSupports:undefined,traits};
 assert.deepEqual(await read(peer),after);
 assert.deepEqual(view(r.read()),after);
});

test('SD058 printed Mine activates Rubble and a plain Forest refuses the same card',async t=>{
 const forest=await room(t,'SD058',{location:'L001',terrain:'Forest',startingActions:3,searchLimit:1});
 const refused=ack(await forest.draw());assert.equal(refused.result.noEligible,true);assert.equal(refused.turn.actions.Aldric,3);
 const mine=await room(t,'SD058',{quest:'Q009',event:'WE003',location:'L018',terrain:'Mine',locationTraits:['Underground','Mine'],
  startingActions:3,searchLimit:1});
 assert.equal(ack(await mine.draw()).turn.actions.Aldric,2);
 assert.equal(ack(await search(mine.owner.socket,'SEARCH_RESOLVE')).result.caveInSearch1061,'Abandoned Mine');
 assert.equal(mine.read().tiles['0,0'].rubbleSearch,true);
 assert.equal(mine.read().tiles['0,0'].rubble1058,undefined);
});

test('SD058 shared Rubble honors prior paid Weak Supports preparation during an authentic LT140 free Move',async t=>{
 const world=require('../public/enemy-world-v1074.js'),shortcut=require('../public/search-shortcut-rules-1061.js');
 const r=await room(t,'SD058',{quest:'Q009',event:'WE003',location:'L018',terrain:'Mine',
  locationTraits:['Underground','Mine','Difficult Terrain'],weakSupports:true,crystalCavern:true,
  holding:[loot('LT140',1)],startingActions:3,searchLimit:1});
 const owner=r.owner.socket,peer=r.peer.socket;
 const prep=await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'ordinary-terrain-preparation'});
 assert.equal(prep.type,'TURN_COMMAND_ACK',prep.data.reason);
 assert.equal(r.read().difficultPrepared,true);
 assert.equal(ack(await r.draw()).turn.actions.Aldric,1);
 ack(await search(owner,'SEARCH_RESOLVE'));
 const before=(await peer.canonical()).data.game;
 assert.equal(shortcut.pathfinderPlan(before,'Aldric','1,0').total,0);
 const move=world.moveCost(before,'Aldric','1,0',{free:true,moveAction:true,caveInMove:true});
 assert.equal(move.caveInDeparture.waiver,'prepared');
 const command={id:'cave-in-ring-departure',changes:[{hero:'Aldric',to:{x:1,y:0}}],
  enemyMoves1074:[{hero:'Aldric',fromKey:'0,0',toKey:'1,0',moveGrant1061:'LT140',heavySwingFree1061:true,
   forced:false,free:true,surcharge:0,entryHpDelta:0,caveInDeparture:move.caveInDeparture}],
  sourceHash1074:require('../public/enemy-catalog-v1074.js').source.sha256};
 const settled=await owner.rpc('HERO_COMMAND','',command);
 assert.equal(settled.type,'HERO_COMMAND_ACK',settled.data.reason);
 assert.equal((await owner.rpc('HERO_COMMAND','',command)).data.duplicate,true);
 const after=r.read();
 assert.deepEqual(after.hero,{x:1,y:0});
 assert.equal(after.actions,1);assert.equal(after.difficultPrepared,false);
 assert.equal(shortcut.movedVoluntarilyThisRound(after,'Aldric'),true);
 assert.deepEqual(after.tiles['0,0'].traits,['Underground','Mine']);
 assert.equal(after.tiles['0,0'].rubble1058,undefined);assert.equal(after.tiles['0,0'].rubbleSearch,undefined);
});

const rangerSignalLocations={
 L001:{name:'Forest Path',type:'Trail',traits:['Outdoor','Forest'],
  can:['Forest','Road','Meadow','Hills','River'],edges:{N:1,E:1,S:1,W:0},reveal:'Fresh Tracks — Choose 1 Enemy in a connected revealed Location.'},
 L006:{name:'Goblin Lookout',type:'Goblin Structure',traits:['Outdoor','Goblin Structure'],
  can:['Forest','Road','Goblin Camp','Ruins'],edges:{N:1,E:1,S:1,W:0},reveal:'Abandoned Supplies — Gain 10 Gold.'},
 L010:{name:'Goblin Encampment',type:'Goblin Camp',traits:['Outdoor','Goblin Camp'],
  can:['Forest','Road','Goblin Camp','Goblin Stronghold'],edges:{N:1,E:1,S:1,W:1},reveal:'Scattered Supplies — Draw 1 source-matched Loot.'},
 L003:{name:'Woodland Clearing',type:'Wilderness',traits:['Outdoor','Forest'],
  can:['Forest','Road','Meadow','Hills'],edges:{N:1,E:1,S:1,W:1},reveal:'Quiet Respite — Each Hero here may recover 1 Health.'},
};
for(const scenario of [
 {id:'L006',copy:true},
 {id:'L006',copy:false},
 {id:'L010',copy:true,quest:'Q006',event:'WE002'},
 {id:'L003',copy:true},
 {id:'L003',copy:true,origin:'L006',quest:'Q006',event:'WE002'},
 {id:'L001',copy:true,origin:'L036'},
 {id:null,copy:true},
])test(`SD021 room pays once from ${scenario.origin||'L001'} and settles ${scenario.id||'no legal Location'} with ${scenario.copy?'stock':'no physical Loot stock'}`,async t=>{
 const {id,copy,origin='L001',quest='Q001',event='WE001'}=scenario,eligible=['L006','L010'].includes(id),cabin=origin==='L036';
 const scout=require('../server/scout-kit-explore-1061.js');
 const candidate=id?{id,terrain:'Forest',...rangerSignalLocations[id],enemies:[],searchCount:0,searchLimit:1}:null;
 const deck=copy?[stock,sealed,'LT123']:[sealed,'LT123'];
 const originShape=cabin?{type:'Structure',traits:['Outdoor','Structure'],can:['Forest','Road','Meadow'],edges:{N:1,E:1,S:1,W:0}}:
  rangerSignalLocations[origin];
 const r=await room(t,'SD021',{quest,event,location:origin,terrain:'Forest',locationShape:originShape,
  locationPool:candidate?[candidate]:[],deck,searchLimit:1,startingActions:1});
 const owner=r.owner.socket,peer=r.peer.socket;
 const initial=r.read();
 const place=id&&scout.legalPlacements(initial,'Aldric',candidate,'E')[0];
 if(id)assert.ok(place,'the printed physical Location can attach east of Forest Path');
 fs.mkdirSync(r.file+'.tmp');
 try{assert.match((await r.draw()).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(r.file+'.tmp');}
 assert.deepEqual(r.read().searchDeck,[cardData.SD021]);
 assert.equal(ack(await r.draw()).turn.actions.Aldric,0);
 const direction={oldRangerSignalDirection1061:'E'};
 assert.equal((await search(peer,'SEARCH_RESOLVE',direction)).type,'EXPLORATION_COMMAND_REJECTED');
 const offer=ack(await search(owner,'SEARCH_RESOLVE',direction));
 if(id){
  assert.equal(offer.result.pending.tile.id,id);
  assert.equal(offer.result.pending.oldRangerSignalSearch1061.card.id,'SD021');
  assert.equal(r.read().tiles['0,0'].searchCount,0);
  assert.deepEqual(r.read().lootDeck,deck);
  const closed=once(owner.ws,'close');owner.close();await closed;
  const {socket:rejoined}=await r.join('Aldric',r.owner.token);
  assert.equal((await rejoined.canonical()).data.explorationAuthority3305.pendingByHero.Aldric.tile.id,id);
  const command={id:'old-ranger-signal-place',tileId:id,x:place.x,y:place.y,edges:place.edges};
  assert.equal((await search(rejoined,'EXPLORE_PLACE',{...command,x:2})).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(r.file+'.tmp');
  try{assert.match((await search(rejoined,'EXPLORE_PLACE',command)).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(r.file+'.tmp');}
  assert.equal(r.read().tiles['1,0'],undefined);
  assert.deepEqual(r.read().lootDeck,deck);
  const settled=ack(await search(rejoined,'EXPLORE_PLACE',command));
  assert.equal(settled.result.oldRangerSignalPlaced1061,true);
  assert.equal(settled.result.oldRangerSignalLoot1061?.itemId,eligible?(copy?'LT002':null):undefined);
  assert.equal(settled.result.journalCabinLoot?.itemId,cabin?'LT002':undefined);
  assert.equal(ack(await search(rejoined,'EXPLORE_PLACE',command)).duplicate,true);
  const destination=(await peer.canonical()).data.game.tiles['1,0'];
  assert.equal(destination.id,id);assert.equal(destination.revealResolved,false);
  if(id==='L006')assert.ok(destination.enemies.some(enemy=>[enemy.workbookId,enemy.enemyId,enemy.id].includes('E006')));
 }else assert.equal(offer.result.pending,undefined);
 const game=r.read();
 assert.deepEqual(game.hero,{x:0,y:0});assert.equal(game.actions,0);
 assert.equal(game.tiles['0,0'].searchCount,1);
 assert.deepEqual(game.lootDeck,eligible&&copy||cabin?[{id:'LT002',qty:1},sealed,'LT123']:deck);
 assert.deepEqual(game.inventory.Aldric,eligible&&copy||cabin?[loot('LT002',1)]:[]);
 if(cabin)assert.equal(game.tiles['0,0'].wellStockedCabinUsed,true);
 assert.deepEqual(game.inventory.Rowan,[]);
 assert.deepEqual(game.partySearchDiscard1058,[cardData.SD021]);
});

test('SD021 direct printed recipient types ignore connection permissions and the Goblin Stronghold label',()=>{
 const rules=require('../public/party-resource-extras-v1058.js');
 for(const type of ['Goblin Structure','Goblin Camp','Fortress'])
  assert.equal(rules.oldRangerSignalTarget({terrain:'Forest',type,traits:['Outdoor']}),true);
 assert.equal(rules.oldRangerSignalTarget({terrain:'Forest',type:'Goblin Stronghold',can:['Goblin Camp','Fortress']}),false);
 assert.equal(rules.oldRangerSignalEligible({terrain:'Cave',can:['Forest','Hills']}),false);
 for(const terrain of ['Forest','Outpost','Hills'])assert.equal(rules.oldRangerSignalEligible({terrain}),true);
});

for(const option of ['leave','reveal','empty'])test(`SD079 room privately offers the legal physical cards and completes ${option} on the last paid Action`,async t=>{
 const scout=require('../server/scout-kit-explore-1061.js'),world=require('../public/enemy-world-v1074.js');
 const woods={id:'L003',name:'Woodland Clearing',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest'],edges:{N:1,E:1,S:1,W:1},
  can:['Forest','Road','Meadow','Hills'],enemies:[],searchLimit:1};
 const pool=option==='empty'?vantagePool('L049'):[vantageLocationCards.L049,woods,...vantagePool('L043','L036','L009')];
 const r=await room(t,'SD079',{location:'L001',terrain:'Forest',locationTraits:['Outdoor','Forest'],
  locationShape:{type:'Trail',can:['Forest','Road','Meadow','Hills','River'],edges:{N:1,E:1,S:1,W:0}},
  locationPool:pool,searchLimit:1,startingActions:1});
 const owner=r.owner.socket,peer=r.peer.socket,initial=r.read();
 const probe=(socket,id)=>search(socket,'SEARCH_RESOLVE',{id});
 assert.equal(ack(await r.draw()).turn.actions.Aldric,0);
 const opened=ack(await probe(owner,'old-ranger-preview')).result.oldRangerPreview1061;
 assert.deepEqual(opened.cards.map(card=>card.id),option==='empty'?[]:['L003','L043']);
 assert.equal(JSON.stringify((await peer.canonical()).data).includes('oldRangerPreview1061'),false);
 assert.equal(peer.messages.some(message=>message.data?.result?.oldRangerPreview1061),false);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.deepEqual(r.read().pool,initial.pool);
 const choice=(socket,id,choose,token=opened.token)=>search(socket,'SEARCH_RESOLVE',{id,oldRangerChoice1061:{id:choose,token}});
 assert.equal((await choice(peer,'old-ranger-foreign','leave')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await choice(owner,'old-ranger-deep','L036')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await choice(owner,'old-ranger-stale','leave','stale')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(owner,'SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
 const gone=once(owner.ws,'close');owner.close();await gone;
 const {socket:rejoined}=await r.join('Aldric',r.owner.token);
 assert.deepEqual(ack(await probe(rejoined,'old-ranger-resume')).result.oldRangerPreview1061,opened);
 if(option==='reveal'){
  const chosen=ack(await choice(rejoined,'old-ranger-east','L043')).result.pending;
  assert.equal(chosen.tile.id,'L043');assert.equal(chosen.oldRangerSearch1061.card.id,'SD079');
  const retained=initial.pool.filter(candidate=>candidate.id!=='L043');
  assert.deepEqual(r.read().pool,retained);assert.equal(r.read().tiles['0,0'].searchCount,0);
  const placement=scout.legalPlacements(initial,'Aldric',chosen.tile,'E')[0];
  assert.ok(placement);
  const command={id:'old-ranger-place',tileId:'L043',x:placement.x,y:placement.y,edges:placement.edges};
  assert.equal((await search(rejoined,'EXPLORE_PLACE',{...command,x:2})).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(r.file+'.tmp');
  try{assert.match((await search(rejoined,'EXPLORE_PLACE',command)).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(r.file+'.tmp');}
  assert.equal(r.read().tiles['1,0'],undefined);assert.deepEqual(r.read().pool,retained);
  assert.equal(ack(await search(rejoined,'EXPLORE_PLACE',command)).result.oldRangerFinished1061,true);
  assert.equal(ack(await search(rejoined,'EXPLORE_PLACE',command)).duplicate,true);
  assert.deepEqual(r.read().pool,retained);
  const saved=(await peer.canonical()).data.game;
  assert.equal(saved.tiles['1,0'].id,'L043');assert.equal(saved.tiles['1,0'].revealResolved,true);
  assert.equal(!!saved.tiles['1,0'].visited,false);
  const armor=world.heroEffects(saved,'Aldric','buff').filter(effect=>effect.stackingKey==='locationReveal:L043');
  assert.deepEqual(armor.map(({stat,amount,duration})=>({stat,amount,duration})),[{stat:'armor',amount:1,duration:'startNextHeroActivation'}]);
  assert.equal(world.heroEffects(saved,'Rowan','buff').length,0);
 }else{
  assert.equal(ack(await choice(rejoined,'old-ranger-leave','leave')).result.oldRangerFinished1061,true);
  assert.equal(ack(await choice(rejoined,'old-ranger-leave','leave')).duplicate,true);
  assert.deepEqual(r.read().pool,initial.pool);
  assert.equal(r.read().tiles['1,0'],undefined);
 }
 const saved=r.read();
 assert.deepEqual(saved.hero,{x:0,y:0});assert.equal(saved.actions,0);
 assert.equal(saved.tiles['0,0'].searchCount,1);assert.deepEqual(saved.partySearchDiscard1058,[cardData.SD079]);
 assert.deepEqual(saved.lootDeck,initial.lootDeck);assert.deepEqual(saved.inventory,initial.inventory);
 assert.deepEqual(saved.encDeck,initial.encDeck);
});

test('SD079 inspection cannot offer protected stack cards or inspect a connected but ineligible Ruins source',()=>{
 const rules=require('../public/party-resource-extras-v1058.js');
 const pool=[{id:'sealed',sealed:true},{id:'fixed',fixed:true},{id:'scripted',scripted:true},...vantagePool('L001','L043','L036')];
 assert.deepEqual(rules.vantagePointOptions({pool},()=>true).map(card=>card.id),['L001','L043']);
 assert.equal(rules.oldRangerSignalEligible({terrain:'Ruins',traits:['Outdoor','Ruins']}),false);
});

for(const scenario of [
 {name:'plain Forest',location:'L001'},
 {name:'Goblin Lookout with only compatibility labels',quest:'Q001',location:'L006',locationTraits:['Outdoor','Goblin Structure']},
])test(`SD092 ${scenario.name} physically refuses the draw before payment`,async t=>{
 const r=await room(t,'SD092',{...scenario,terrain:'Forest',startingActions:3,searchLimit:1});
 const result=ack(await r.draw());
 assert.equal(result.result.noEligible,true);
 assert.equal(result.turn.actions.Aldric,3);
 assert.deepEqual(r.read().searchDeck,[cardData.SD092]);
 assert.equal(r.read().shamanicMarkings1061,undefined);
});

test('Both scoped Search cards reject ineligible terrain before paying the Action',async t=>{
 for(const id of ['SD003','SD008']){
  const r=await room(t,id,{location:'L000',terrain:'Settlement'});
  const noCard=ack(await r.draw());
  assert.equal(noCard.result.noEligible,true);
  assert.equal(noCard.turn.actions.Aldric,1);
  assert.equal(r.read().tiles['0,0'].searchCount,0);
 }
});

for(const scenario of [
 {name:'Cave with finite stocked Loot',quest:'Q009',event:'WE003',location:'L012',terrain:'Cave',rejoin:true},
 {name:'Ruins from the actual offsite Forgotten Remains Reveal',location:'L005',terrain:'Ruins',ancientReveal:true},
 {name:'Crypt when eligible physical Loot is exhausted',quest:'Q018',event:'WE006',location:'L079',terrain:'Crypt',
  deck:[sealed,'LT123'],empty:true},
 {name:'ineligible Forest',location:'L001',terrain:'Forest',ineligible:true},
])test('SD018 Hidden Alcove settles one physical Loot draw and no Encounter at '+scenario.name,async t=>{
 const travel=[{id:'EN030',name:'Quiet Road',type:'Travel'}];
 const r=await room(t,'SD018',{...scenario,travel});
 const encounterBefore=r.read().encDeck,target=scenario.ancientReveal?'1,0':'0,0',paid=await search(r.owner.socket,'SEARCH_DRAW',{
  tileKey:target,eligibleCardIds:['SD018'],...(scenario.ancientReveal?{free:true,source:'Forgotten Remains'}:{})
 });
 const drawn=ack(paid);
 if(scenario.ineligible){
  assert.equal(drawn.result.noEligible,true);assert.equal(drawn.turn.actions.Aldric,1);
  assert.deepEqual(r.read().lootDeck,[stock,sealed,'LT033','LT123']);
  assert.deepEqual(r.read().searchDeck,[cardData.SD018]);
  assert.deepEqual(r.read().encDeck,encounterBefore);assert.equal(r.read().tiles[target].searchCount,0);
  return;
 }
 assert.equal(drawn.result.pending.card.id,'SD018');
 assert.equal(drawn.turn.actions.Aldric,Number(!!scenario.ancientReveal));
 assert.equal(drawn.result.pending.hiddenAlcoveReveal1061,scenario.ancientReveal||undefined);
 const before=r.read(),command={id:'finish-hidden-alcove'};
 if(scenario.rejoin){
  assert.match((await search(r.peer.socket,'SEARCH_RESOLVE',{hero:'Aldric'})).data.reason,/own Hero/);
  fs.mkdirSync(r.file+'.tmp');
  try{
   const failed=await search(r.owner.socket,'SEARCH_RESOLVE',command);
   assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(r.read(),before);
   assert.deepEqual((await r.peer.socket.canonical()).data.game.inventory.Aldric,[]);
  }finally{fs.rmdirSync(r.file+'.tmp')}
 }
 const done=ack(await search(r.owner.socket,'SEARCH_RESOLVE',command));
 const item=done.result.packCacheReward1061?.loot?.itemId;
 if(scenario.empty)assert.equal(item,null);
 else assert.ok(['LT002','LT033'].includes(item),`Expected a stocked Loot card, received ${item}`);
 const remainingStock=scenario.empty?scenario.deck:
  item==='LT002'?[{...stock,qty:1},sealed,'LT033','LT123']:[stock,sealed,'LT123'];
 assert.equal(done.turn.actions.Aldric,Number(!!scenario.ancientReveal));
 assert.equal(done.exploration.pendingByHero.Aldric,undefined);
 assert.equal(ack(await search(r.owner.socket,'SEARCH_RESOLVE',command)).duplicate,true);
 const check=game=>{
  assert.equal(game.hp,4);assert.equal(game.gold,17);
  assert.deepEqual(game.hero,{x:0,y:0});
  assert.equal(game.tiles[target].searchCount,1);
  assert.deepEqual(game.inventory.Aldric,item?[loot(item,1)]:[]);
  assert.deepEqual(game.inventory.Rowan,[]);
  assert.deepEqual(game.lootDeck,remainingStock);
  assert.deepEqual(game.encDeck,encounterBefore);assert.deepEqual(game.encDiscard,[]);
  assert.ok(!game.activeEncounter320);
  assert.deepEqual(game.searchDeck,[]);assert.deepEqual(game.partySearchDiscard1058,[cardData.SD018]);
 };
 check(r.read());check((await r.peer.socket.canonical()).data.game);
 if(scenario.rejoin){
  await r.reset();
  const {socket:restored}=await r.join('Aldric',r.owner.token);
  check((await restored.canonical()).data.game);
 }
 t.diagnostic(JSON.stringify({quest:scenario.quest??'Q003',location:scenario.location,actions:[1,done.turn.actions.Aldric],
  item,searches:1,physicalDiscard:true,noTravel:true,
  ...(scenario.rejoin?{rollback:true,rejoined:true}:{})}));
});

test('SD019 paid last-Action Armory reserves both physical Equipment cards, rejects wrong choices and finishes after live rejoin',async t=>{
 const equipmentDecks={Common:['EQ001'],Uncommon:['EQ004'],'Legendary Artifact':['EQ012']};
 const r=await room(t,'SD019',{terrain:'Ruins',location:'L005',equipmentDecks});
 const draw=ack(await r.draw());
 assert.equal(draw.turn.actions.Aldric,0);
 const reserved={Common:[],Uncommon:[],'Legendary Artifact':['EQ012']};
 const openedId={id:'armory-draw'};
 const before=r.read();
 fs.mkdirSync(r.file+'.tmp');
 try{
  assert.match((await search(r.owner.socket,'SEARCH_RESOLVE',openedId)).data.reason,/could not be saved/);
  assert.deepEqual(r.read(),before);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const opened=ack(await search(r.owner.socket,'SEARCH_RESOLVE',openedId));
 assert.equal(opened.result.forgottenArmoryOffered1061,true);
 const {token,cards}=opened.result.pending.forgottenArmoryOffer1061;
 assert.deepEqual(cards.map(card=>card.id).sort(),['EQ001','EQ004']);
 assert.deepEqual(r.read().equipmentDecks,reserved);
 assert.deepEqual(r.read().inventory.Aldric,[]);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.equal(opened.turn.turnHero,'Aldric');
 assert.equal(opened.turn.pendingByHero.Aldric,true);
 assert.equal(ack(await search(r.owner.socket,'SEARCH_RESOLVE',openedId)).duplicate,true);
 const chosen={id:'EQ004',token};
 for(const attempt of [
  search(r.owner.socket,'SEARCH_CANCEL'),
  search(r.owner.socket,'SEARCH_RESOLVE',{forgottenArmoryChoice1061:{...chosen,token:'stale'}}),
  search(r.owner.socket,'SEARCH_RESOLVE',{forgottenArmoryChoice1061:{...chosen,id:'EQ012'}}),
 ])assert.equal((await attempt).type,'EXPLORATION_COMMAND_REJECTED');
 assert.match((await search(r.peer.socket,'SEARCH_RESOLVE',{hero:'Aldric',forgottenArmoryChoice1061:chosen})).data.reason,/own Hero/);
 const closed=once(r.owner.socket.ws,'close');
 r.owner.socket.close();await closed;
 const {socket:resumed}=await r.join('Aldric',r.owner.token);
 const at=resumed.send('REQUEST_EXPLORATION_STATE',{});
 const restore=await resumed.wait(at,reply=>reply.type==='EXPLORATION_STATE');
 assert.deepEqual(restore.data.pendingByHero.Aldric.forgottenArmoryOffer1061,{token,cards});
 const finish={id:'armory-choose',forgottenArmoryChoice1061:chosen};
 const held=r.read();
 fs.mkdirSync(r.file+'.tmp');
 try{
  assert.match((await search(resumed,'SEARCH_RESOLVE',finish)).data.reason,/could not be saved/);
  assert.deepEqual(r.read(),held);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const done=ack(await search(resumed,'SEARCH_RESOLVE',finish));
 assert.deepEqual(done.result.forgottenArmoryReward1061,{kept:'EQ004',gold:0,drawn:cards.map(card=>card.id),returned:['EQ001']});
 assert.deepEqual(r.read().equipmentDecks,{...reserved,Common:['EQ001']});
 assert.deepEqual(r.read().inventory.Aldric,[{kind:'equipment',key:'equipment:EQ004',id:'EQ004',qty:1}]);
 assert.deepEqual(r.read().inventory.Rowan,[]);
 assert.equal(r.read().gold,17);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.deepEqual(r.read().partySearchDiscard1058,[cardData.SD019]);
 assert.equal(done.exploration.pendingByHero.Aldric,undefined);
 assert.equal(ack(await search(resumed,'SEARCH_RESOLVE',finish)).duplicate,true);
});

for(const row of [
 {name:'keeps the sole qualifying Equipment at ancient ruins on its deferred Reveal',location:'L005',terrain:'Ruins',ancientReveal:true,
  equipmentDecks:{Common:['EQ001'],Rare:['EQ005'],'Mythic Artifact':['EQ076']},kept:'EQ001',returned:['EQ005'],gold:0},
 {name:'returns both nonqualifying Equipment to the bottom and grants 30 Gold in Goblin Mines',location:'L031',terrain:'Mine',
  equipmentDecks:{Rare:['EQ005','EQ010'],'Legendary Artifact':['EQ012']},kept:null,gold:30},
 {name:'rejects ineligible Forest before spending the last Action',location:'L001',terrain:'Forest',
  equipmentDecks:{Common:['EQ001'],Uncommon:['EQ004']},ineligible:true},
])test('SD019 '+row.name,async t=>{
 const r=await room(t,'SD019',row);
 const tileKey=row.ancientReveal?'1,0':'0,0';
 const drawn=ack(await search(r.owner.socket,'SEARCH_DRAW',{tileKey,eligibleCardIds:['SD019'],
  ...(row.ancientReveal?{free:true,source:'Forgotten Remains'}:{})}));
 if(row.ineligible){
  assert.equal(drawn.result.noEligible,true);
  assert.equal(drawn.turn.actions.Aldric,1);
  assert.deepEqual(r.read().equipmentDecks,row.equipmentDecks);
  return;
 }
 const done=ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 const reward=done.result.forgottenArmoryReward1061;
 assert.deepEqual(reward,{kept:row.kept,gold:row.gold,drawn:reward.drawn,returned:row.returned??reward.drawn});
 if(!row.kept){
  assert.deepEqual(reward.drawn.slice().sort(),['EQ005','EQ010']);
  assert.deepEqual(r.read().equipmentDecks.Rare,reward.drawn);
  assert.deepEqual(r.read().inventory.Aldric,[]);
 }else{
  assert.deepEqual(reward.drawn.slice().sort(),['EQ001','EQ005']);
  assert.deepEqual(r.read().equipmentDecks,{...row.equipmentDecks,Common:[]});
 }
 assert.equal(r.read().tiles[tileKey].searchCount,1);
 assert.equal(r.read().gold,17+row.gold);
 assert.equal(done.turn.actions.Aldric,Number(!!row.ancientReveal));
});

test('SD019 restores still-held physical Equipment when its owner explicitly leaves the room',async t=>{
 const equipmentDecks={Common:['EQ001'],Uncommon:['EQ004'],'Legendary Artifact':['EQ012']};
 const r=await room(t,'SD019',{terrain:'Ruins',location:'L005',equipmentDecks});
 ack(await r.draw());ack(await search(r.owner.socket,'SEARCH_RESOLVE'));
 assert.deepEqual(r.read().equipmentDecks,{...equipmentDecks,Common:[],Uncommon:[]});
 const at=r.owner.socket.send('LEAVE_GAME',{});
 await r.owner.socket.wait(at,reply=>reply.type==='LEFT_GAME');
 assert.deepEqual(r.read().equipmentDecks,equipmentDecks);
 assert.deepEqual(r.read().searchDeck,[cardData.SD019]);
 assert.deepEqual(r.read().inventory.Aldric,[]);
 assert.equal(r.read().tiles['0,0'].searchCount,0);
 assert.equal(JSON.parse(fs.readFileSync(r.file,'utf8')).state.explorationAuthority3305.pendingByHero.Aldric,undefined);
});

test('SD019 makes only two random draws, moves unkept copies below untouched stock and excludes mismatched rarities',()=>{
 const armory=require('../public/search-forgotten-armory-1061.js');
 const g={equipmentDecks:{Rare:['EQ005','EQ010','EQ009','EQ012'],'Legendary Artifact':['EQ020']},gold:17};
 const rolls=[1,0];
 const offer=armory.reserve(g,count=>{assert.equal(count,rolls.length+1);return rolls.shift();},'draw');
 assert.deepEqual(offer.cards.map(card=>card.id),['EQ010','EQ005']);
 assert.deepEqual(g.equipmentDecks.Rare,['EQ009','EQ012']);
 assert.deepEqual(armory.settle(g,'Aldric',offer),{kept:null,gold:30,drawn:['EQ010','EQ005'],returned:['EQ010','EQ005']});
 assert.deepEqual(g.equipmentDecks.Rare,['EQ009','EQ012','EQ010','EQ005']);
 assert.equal(g.gold,47);
});

test('SD059 living Forest searcher loses one Health, blocks a real Rest after reconnect, and clears at own turn end',async t=>{
 const r=await room(t,'SD059',{startingActions:3});
 const owner=r.owner.socket,peer=r.peer.socket,command={id:'swarm-own-turn'};
 assert.equal(ack(await r.draw()).turn.actions.Aldric,2);
 const done=ack(await search(owner,'SEARCH_RESOLVE',command));
 const swarm=done.result.stingingSwarm1061;
 assert.deepEqual(swarm,{hero:'Aldric',damage:1,locked:true},JSON.stringify({swarm,damage:r.read().hp,flag:r.read().noHealUntilTurnEnd}));
 assert.equal(r.read().hp,3);assert.equal(r.read().noHealUntilTurnEnd,true);
 assert.equal(r.read().heroRuntimeStates.Rowan.hp,9);assert.equal(r.read().heroRuntimeStates.Rowan.noHealUntilTurnEnd,undefined);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.deepEqual(r.read().partySearchDiscard1058,[cardData.SD059]);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',command)).duplicate,true);
 const disconnected=once(owner.ws,'close');
 owner.close();await disconnected;
 const {socket:restored}=await r.join('Aldric',r.owner.token);
 const saved=(await restored.canonical()).data.game;
 assert.equal(saved.noHealUntilTurnEnd,true);assert.equal(saved.hp,3);assert.equal(saved.round,1);
 assert.equal((await restored.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const rest=await restored.rpc('MECHANICS_COMMAND','REST');
 assert.equal(rest.type,'MECHANICS_COMMAND_ACK',rest.data.reason);assert.equal(rest.data.result.heal,0);
 assert.equal(r.read().hp,3);
 if(r.read().roomAuthority3300.turnHero==='Aldric'){
  const passed=await restored.rpc('TURN_COMMAND','PASS');
  assert.equal(passed.type,'TURN_COMMAND_ACK',passed.data.reason);
 }
 const after=(await peer.canonical()).data.game;
 assert.equal(after.round,1);assert.equal(after.noHealUntilTurnEnd,undefined);
 assert.equal(after.hp,3);assert.equal(after.heroRuntimeStates.Rowan.hp,9);
});

for(const row of [
 {name:'Marsh prevention saves the owner lock but keeps their Health',location:'L038',terrain:'Marsh',conditions:['Protected'],damage:0},
 {name:'Meadow last paid Action clears the lock after settling damage',location:'L043',terrain:'Meadow',last:true,damage:1},
 {name:'Road draw rejects the physically ineligible card',location:'L047',terrain:'Road',ineligible:true},
])test('SD059 '+row.name,async t=>{
 const r=await room(t,'SD059',{...row,startingActions:row.last?1:3});
 const owner=r.owner.socket,peer=r.peer.socket;
 const drawn=ack(await r.draw());
 if(row.ineligible){
  assert.equal(drawn.result.noEligible,true);
  assert.equal(drawn.turn.actions.Aldric,3);
  assert.equal(r.read().hp,4);assert.deepEqual(r.read().searchDeck,[cardData.SD059]);
  return;
 }
 assert.equal(drawn.turn.actions.Aldric,row.last?0:2);
 const baseline=r.read(),command={id:'swarm-saved'};
 fs.mkdirSync(r.file+'.tmp');
 try{
  assert.match((await search(owner,'SEARCH_RESOLVE',command)).data.reason,/could not be saved/);
  assert.deepEqual(r.read(),baseline);
 }finally{fs.rmdirSync(r.file+'.tmp');}
 const done=ack(await search(owner,'SEARCH_RESOLVE',command));
 assert.equal(done.result.stingingSwarm1061.damage,row.damage);
 const after=(await peer.canonical()).data.game;
 assert.equal(after.hp,4-row.damage);assert.deepEqual(after.conditions,[]);
 assert.equal(after.noHealUntilTurnEnd,row.last?undefined:true);
 assert.equal(after.roomAuthority3300.turnHero,row.last?null:'Aldric');
 assert.equal(after.tiles['0,0'].searchCount,1);
});

test('SD056 paid Ruins Search applies one source-specific Weakened and transfers one physical Loot before a saved Rest',async t=>{
 const deck=[stock,sealed,'LT123'],r=await room(t,'SD056',{location:'L005',terrain:'Ruins',startingActions:3,deck});
 const owner=r.owner.socket,peer=r.peer.socket;
 assert.equal(ack(await r.draw()).turn.actions.Aldric,2);
 const command={id:'cursed-trinket-ruins'};
 const resolved=ack(await search(owner,'SEARCH_RESOLVE',command));
 assert.deepEqual(resolved.result.conditionSearch1061,['Aldric'],JSON.stringify(resolved.result));
 assert.deepEqual(resolved.result.cursedTrinketLoot1061,{itemId:'LT002'});
 assert.deepEqual(r.read().conditions,['Weakened']);
 assert.deepEqual(r.read().heroRuntimeStates.Rowan.conditions,[]);
 const sources=r.read().statusDurations33628.Weakened.sources;
 assert.equal(sources[0].source,'SD056');
 assert.equal(sources[0].duration,'Until you Rest or an effect removes it.');
 assert.deepEqual(r.read().lootDeck,[{id:'LT002',qty:1},sealed,'LT123']);
 assert.deepEqual(r.read().inventory.Aldric,[loot('LT002',1)]);
 assert.equal(r.read().tiles['0,0'].searchCount,1);
 assert.deepEqual(r.read().partySearchDiscard1058,[cardData.SD056]);
 assert.equal(ack(await search(owner,'SEARCH_RESOLVE',command)).duplicate,true);
 const closed=once(owner.ws,'close');
 owner.close();await closed;
 const {socket:restored}=await r.join('Aldric',r.owner.token);
 const saved=(await restored.canonical()).data.game;
 assert.deepEqual(saved.conditions,['Weakened']);assert.deepEqual(saved.statusDurations33628.Weakened.sources,sources);
 assert.equal((await restored.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const beforeRest=r.read();
 const rest=await restored.rpc('MECHANICS_COMMAND','REST');
 assert.equal(rest.type,'MECHANICS_COMMAND_ACK',rest.data.reason);assert.equal(rest.data.result.heal,3);
 const observed=(await peer.canonical()).data.game;
 assert.equal(observed.hp,beforeRest.hp+3);assert.deepEqual(observed.conditions,[]);
 assert.equal(observed.statusDurations33628?.Weakened,undefined);
 assert.deepEqual(observed.inventory.Aldric,beforeRest.inventory.Aldric);
});

for(const row of [
 {name:'offsite Ancient Ruins free Search spends Ward and still draws the exact Loot',location:'L005',terrain:'Ruins',ancientReveal:true,
  ward:true,conditions:['Ward'],deck:[stock,sealed,'LT123']},
 {name:'shrine trait permits a paid Search with depleted stock and Rest at full Health',location:'L177',terrain:'Sacred',
  locationTraits:['Storm Coast','Shrine'],quest:'Q051',event:'WE017',hp:12,deck:[sealed,'LT123']},
 {name:'Crypt Loot draw rolls back with the owned condition before an exact retry',location:'L079',terrain:'Crypt',
  quest:'Q018',event:'WE006',deck:[stock,sealed,'LT123'],holding:[loot('LT007',1)],rollback:true},
 {name:'Forest refuses to draw before spending an Action',location:'L001',terrain:'Forest',ineligible:true},
])test('SD056 '+row.name,async t=>{
 const r=await room(t,'SD056',{...row,startingActions:3});
 const owner=r.owner.socket,tileKey=row.ancientReveal?'1,0':'0,0';
 const drawn=ack(await search(owner,'SEARCH_DRAW',{tileKey,eligibleCardIds:['SD056'],
  ...(row.ancientReveal?{free:true,source:'Forgotten Remains'}:{})}));
 if(row.ineligible){
  assert.equal(drawn.result.noEligible,true);assert.equal(drawn.turn.actions.Aldric,3);
  assert.deepEqual(r.read().searchDeck,[cardData.SD056]);return;
 }
 assert.equal(drawn.turn.actions.Aldric,row.ancientReveal?3:2);
 const pass={id:'cursed-trinket-resolution'};
 if(row.rollback){
  const before=r.read();
  fs.mkdirSync(r.file+'.tmp');
  try{
   assert.match((await search(owner,'SEARCH_RESOLVE',pass)).data.reason,/could not be saved/);
   assert.deepEqual((await r.peer.socket.canonical()).data.game.conditions,before.conditions);
   assert.deepEqual(r.read(),before);
  }finally{fs.rmdirSync(r.file+'.tmp');}
 }
 const acked=ack(await search(owner,'SEARCH_RESOLVE',pass));
 assert.deepEqual(acked.result.conditionSearch1061,row.ward?[]:['Aldric']);
 assert.equal(acked.result.cursedTrinketLoot1061.itemId,row.hp?null:'LT002');
 assert.deepEqual(r.read().conditions,row.ward?[]:['Weakened']);assert.equal(r.read().tiles[tileKey].searchCount,1);
 assert.equal(r.read().gold,17);
 if(row.rollback){
  const tonic=await owner.rpc('MECHANICS_COMMAND','RECOVERY_CONSUMABLE',{itemKey:'loot:LT007',targetHero:'Aldric'});
  assert.equal(tonic.type,'MECHANICS_COMMAND_ACK',tonic.data.reason);
  assert.equal(tonic.data.result.removedCondition,'Weakened');
  assert.equal(r.read().statusDurations33628?.Weakened,undefined);
  assert.deepEqual(r.read().inventory.Aldric,[loot('LT002',1)]);
 }
 if(row.hp){
  const rest=await owner.rpc('MECHANICS_COMMAND','REST');
  assert.equal(rest.type,'MECHANICS_COMMAND_ACK',rest.data.reason);assert.equal(rest.data.result.heal,0);
  assert.deepEqual(r.read().conditions,[]);
  assert.deepEqual(r.read().inventory.Aldric,[]);
 }
});
