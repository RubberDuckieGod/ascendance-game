const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
let server;
test.beforeAll(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-support1071-'));
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n))})});
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'../..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of [child.stdout,child.stderr])s.on('data',d=>log=(log+d).slice(-12000));const url='http://127.0.0.1:'+port+'/';
 await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch(_){return false}},{timeout:15000}).toBe(true);
 server={dir,url,close:async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}fs.rmSync(dir,{recursive:true,force:true})}};
});
test.afterAll(async()=>{await server?.close()});
async function open(page){page.on('dialog',d=>d.dismiss());await page.goto(server.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascBattlefieldSupportRuntime1071?.ready()&&window.ascEncounterEffectsRuntime1070?.ready()&&window.ascStatus33627?.ready());await page.evaluate(()=>{window.supportPackets=[];const before=mpHandleMessage;mpHandleMessage=function(m){supportPackets.push(m);return before.apply(this,arguments)}})}
function fixture(kind){
 const totemTrial=['totem','totemBounds','totemChoices','grandTotem'].includes(kind);
 const party=kind==='ashaSupport'?['Asha','Aldric','Rowan']:kind==='stand'?['Aldric','Mira']:
  totemTrial||kind==='inspector'||['ashaWalkSnare','eq141SpiritMark'].includes(kind)?['Asha','Aldric']:
  ['veyraTotem','veyraCurseDuration'].includes(kind)?['Veyra','Aldric']:
  kind==='deathsPatienceWard'?['Mordren','Vaelis']:kind==='deathsPatienceSnare'?['Mordren','Rowan']:['Mordren','Aldric'];
 init('Q003',party);
 const tile=g.tiles['0,0'];Object.assign(tile,{id:'L003',name:'Support origin',enemies:[],visited:true,enc:false,traits:['Outdoor'],special:'None.',ongoing:'None.',reveal:'None.',edges:{E:true}});
 g.tiles={'0,0':tile,'1,0':{...structuredClone(tile),id:'L004',name:'Support middle',edges:{W:true,E:true}},'2,0':{...structuredClone(tile),id:'L005',name:'Support end',edges:{W:true}}};
 g.round=3;g.phase='Hero Phase';g.activeHero=party[0];g.actions=3;g.hp=12;g.hero={x:0,y:0};g.asc329={bone:{},totem:{},used:{},turn:{},round:{}};g.heroCreatedPieces3294=[];g.heroCreatedPiecesMigrated3294=true;
 for(const h of party){if(h==='Aldric')continue;const s=runtimeHeroState(h);s.actions=3;s.hp=s.maxHp;s.x=0;s.y=0;s.conditions=[]}
 if(kind==='stand'){const all=[...g.heroHand,...g.heroDeck,...g.heroDiscard],c=all.find(c=>c.id==='H001-011');if(!c)throw Error('Missing Unyielding Stand');g.heroHand=[c];g.heroDeck=all.filter(x=>x.uid!==c.uid);g.heroDiscard=[];g.unyielding=false}
 if(totemTrial){
  const asha=runtimeHeroState('Asha'),all=[...asha.hand,...asha.deck,...asha.discard];
  const placements=all.filter(card=>card.id==='H016-009'),recall=all.find(card=>card.id==='H016-014');
  if(placements.length!==2||placements[0].uid===placements[1].uid||!recall)throw Error('Missing distinct physical Totem cards');
  asha.hand=kind==='grandTotem'?all:['totemBounds','totemChoices'].includes(kind)?[...placements,recall]:[placements[0],recall];
  asha.deck=all.filter(card=>!asha.hand.some(held=>held.uid===card.uid));asha.discard=[];
  if(kind==='totemBounds'||kind==='grandTotem'){
   // Start the audited turn after an earlier paid placement. Keep the second copy in hand.
   const placed=ascBattlefieldSupport1071.playTotem(g,'Asha',{cardUid:placements[0].uid});
   if(placed.error)throw Error(placed.error);
   asha.actions=3;
  }
  if(kind==='totemBounds'){
   g.tiles['2,0'].edges.E=true;
   g.tiles['3,0']={...structuredClone(tile),id:'L008',name:'Support far end',edges:{W:true}};
   asha.x=3;
  }
  if(kind==='totemChoices'){
   g.xp.Asha=900;refreshHeroLevels();
   for(let index=0;index<placements.length;index++){
    asha.x=index+1;
    const placed=ascBattlefieldSupport1071.playTotem(g,'Asha',{cardUid:placements[index].uid});
    if(placed.error)throw Error(placed.error);
   }
   asha.x=0;asha.actions=3;
  }
 }
 if(kind==='ashaSupport'){
  const asha=runtimeHeroState('Asha'),rowan=runtimeHeroState('Rowan'),all=[...asha.hand,...asha.deck,...asha.discard];
  const blessings=all.filter(card=>card.id==='H016-011'),pulse=all.find(card=>card.id==='H016-017');
  const prior=all.find(card=>card.id==='H016-009');
  if(blessings.length!==2||blessings[0].uid===blessings[1].uid||!pulse||!prior)throw Error('Missing physical Asha support cards');
  asha.hand=[blessings[1],pulse,prior];asha.deck=all.filter(card=>!asha.hand.some(held=>held.uid===card.uid));asha.discard=[];
  asha.x=2;
  const placed=ascBattlefieldSupport1071.playTotem(g,'Asha',{cardUid:prior.uid});
  if(placed.error)throw Error(placed.error);
  Object.assign(asha,{x:0,hp:5,actions:3});Object.assign(rowan,{x:2,hp:4});g.hp=7;
 }
 if(kind==='veyraCurseDuration'){
  const veyra=runtimeHeroState('Veyra'),cards=[...veyra.hand,...veyra.deck,...veyra.discard];
  const curses=cards.filter(card=>card.id==='H013-009');
  if(curses.length!==2||curses[0].uid===curses[1].uid)throw Error('Missing the two printed Curse of Frailty copies.');
  veyra.hand=curses;veyra.deck=cards.filter(card=>card.id!=='H013-009');veyra.discard=[];
  g.heroHand=[];g.heroDeck=[];g.heroDiscard=[];
  const foe=(name,conditions=[])=>({...encounterEnemy320('E003'),name,hp:18,max:18,attack:0,move:0,range:0,conditions});
  g.tiles['2,0'].edges.E=true;
  g.tiles['2,0'].enemies=[foe('Cursed Spearman'),foe('Hidden Spearman',['Hidden'])];
  g.tiles['3,0']={...structuredClone(tile),id:'L009',name:'Rocky Pass',edges:{W:true},enemies:[foe('Far Spearman')]};
  g.tiles['0,0'].edges.N={open:true,blocked:true};
  g.tiles['0,-1']={...structuredClone(tile),id:'L007',name:'Blocked Campsite',edges:{S:true},enemies:[foe('Blocked Spearman')]};
 }
 if(kind==='veyraTotem'){
  const veyra=runtimeHeroState('Veyra'),cards=[...veyra.hand,...veyra.deck,...veyra.discard];
  const curses=cards.filter(card=>card.id==='H013-009');
  if(curses.length!==2||curses[0].uid===curses[1].uid||g.equipped.Veyra?.Weapon!=='EQ123'||!g.equipped.Veyra.Accessory?.includes('EQ141'))
   throw Error('Veyra started without her physical Curse of Frailty pair, Hexwood Wand, or Carved Totem.');
  veyra.hand=curses;veyra.deck=cards.filter(card=>card.id!=='H013-009');veyra.discard=[];
  tile.enemies=['Marked Raider','Unmarked Raider'].map(name=>({...encounterEnemy320('E001'),name,hp:15,max:15,armor:1,conditions:[]}));
 }
 if(kind==='eq141SpiritMark'){
  const asha=runtimeHeroState('Asha'),cards=[...asha.hand,...asha.deck,...asha.discard];
  const snare=cards.filter(card=>card.id==='H016-018');
  if(snare.length!==1||g.equipped.Asha?.Weapon!=='EQ124'||!g.equipped.Asha.Accessory?.includes('EQ141'))
   throw Error('Asha started without the exact Spirit Snare, Oak Quarterstaff, or Carved Totem');
  asha.hand=snare;
  asha.deck=cards.filter(card=>card.uid!==snare[0].uid);
  asha.discard=[];
  g.tiles['1,0'].enemies=['Marked Raider','Unmarked Raider'].map(name=>({
   ...encounterEnemy320('E001'),name,hp:12,max:12,armor:1,conditions:[],
  }));
 }
 if(kind==='ashaWalkSnare'){
  const asha=runtimeHeroState('Asha'),all=[...asha.hand,...asha.deck,...asha.discard];
  const walks=all.filter(card=>card.id==='H016-013'),snare=all.find(card=>card.id==='H016-018');
  const placement=all.find(card=>card.id==='H016-009'),top=all.find(card=>card.id==='H016-010');
  if(walks.length!==2||walks[0].uid===walks[1].uid||!snare||!placement||!top)throw Error('Missing physical Spirit cards');
  asha.hand=[...walks,snare,placement];
  asha.deck=[top,...all.filter(card=>card.uid!==top.uid&&!asha.hand.some(held=>held.uid===card.uid))];
  asha.discard=[];asha.x=1;
  const placed=ascBattlefieldSupport1071.playTotem(g,'Asha',{cardUid:placement.uid});
  if(placed.error)throw Error(placed.error);
  Object.assign(asha,{x:0,actions:3});
  g.tiles['2,0'].edges.E=true;
  const foe=(name,conditions=[],move=0)=>({...encounterEnemy320('E003'),name,conditions,move,range:0,hp:12,max:12,attack:0});
  for(const [x,id,name,enemies] of [
   [3,'L008','One link from Asha',[foe('Closer Spearman')]],
   [4,'L009','Two links from Asha',[foe('Snared Spearman',[],2),foe('Hidden Spearman',['Hidden'])]],
   [5,'L010','Three links from Asha',[foe('Far Spearman')]],
  ])g.tiles[`${x},0`]={...structuredClone(tile),id,name,enemies,edges:{W:true,E:x<5}};
 }
 if(kind==='bone'){const m=runtimeHeroState('Mordren');m.x=2;g.hero.x=2;g.asc329.bone={'1,0':1};const e={id:'AUDIT-BONE-ENEMY',type:'audit',name:'Audit pursuer',hp:20,maxHp:20,max:20,armor:0,attack:20,move:2,range:0,conditions:[]};g.tiles['0,0'].enemies=[e]}
 if(kind==='raiseBoneServant'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const physical=cards.filter(card=>card.id==='H014-009');
  if(physical.length!==2||physical[0].uid===physical[1].uid)throw Error('Missing distinct Raise Bone Servant copies');
  mordren.hand=physical;mordren.deck=cards.filter(card=>card.id!=='H014-009');mordren.discard=[];
  g.xp.Mordren=200;refreshHeroLevels();mordren.x=1;
  if(!ascBattlefieldSupport1071.place(g,'0,0'))throw Error('Missing initial physical Servant');
  ascBattlefieldSupport1071.damage(g,ascBattlefieldSupport1071.pieces(g)[0].id,1);
 }
 if(kind==='deathsPatience'||kind==='deathsPatienceSpell'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const physical=cards.find(card=>card.id==='H014-016');if(!physical)throw Error('Missing Death’s Patience');
  const graveBolt=kind==='deathsPatienceSpell'?cards.find(card=>card.id==='H014-001'):null;
  if(kind==='deathsPatienceSpell'&&!graveBolt)throw Error('Missing Grave Bolt');
  mordren.hand=graveBolt?[physical,graveBolt]:[physical];
  mordren.deck=cards.filter(card=>!mordren.hand.some(held=>held.uid===card.uid));mordren.discard=[];
  g.xp.Mordren=200;refreshHeroLevels();g.equipped.Mordren.Weapon='EQ045';
  g.tiles['0,0'].id='L017'; // Broken High Ground lets the Hunting Bow reach the 3-connection control.
  g.tiles['2,0'].edges.E=true;
  const foe=id=>({...encounterEnemy320(id),hp:1,max:1,armor:20});
  g.tiles['2,0'].enemies=[foe('E001')];
  if(graveBolt)g.tiles['2,0'].enemies[0].armor=0;
  g.tiles['3,0']={...structuredClone(tile),id:'L008',name:'Beyond Death’s Patience',edges:{W:true},enemies:[foe('E003')]};
  if(!ascBattlefieldSupport1071.place(g,'1,0'))throw Error('Missing initial physical Servant');
  ascBattlefieldSupport1071.damage(g,ascBattlefieldSupport1071.pieces(g)[0].id,1);
 }
 if(kind==='deathsPatienceWard'||kind==='deathsPatienceSnare'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const card=cards.find(row=>row.id==='H014-016');if(!card)throw Error('Missing Death’s Patience');
  mordren.hand=[card];mordren.deck=cards.filter(row=>row.uid!==card.uid);mordren.discard=[];
  runtimeHeroState(party[1]).x=1;
  ascStatus33627.syncSolo();
  const result=ascMechanicsRules33621.action(g,'Mordren','PLAY_DEATHS_PATIENCE_1061',{cardUid:card.uid,turnHero:'Mordren'});
  if(result.error)throw Error(result.error);
  if(kind==='deathsPatienceWard'){
   const vaelis=runtimeHeroState('Vaelis'),deck=[...vaelis.hand,...vaelis.deck,...vaelis.discard],ward=deck.find(row=>row.id==='H004-019');
   if(!ward)throw Error('Missing Arcane Ward');
   vaelis.hand=[ward];vaelis.deck=deck.filter(row=>row.uid!==ward.uid);vaelis.discard=[];
   const result=ascArcaneWard1061.place(g,'Vaelis',{cardUid:ward.uid,tileKey:'2,0'},{turnHero:'Vaelis',commandId:'nested-patience-ward'});
   if(result.error)throw Error(result.error);
  }else if(!ascSnareRules33622.arm(g,'2,0','Rowan','nested-patience-snare').placed)throw Error('Missing Set Snare');
  g.tiles['2,0'].edges.E=true;
  const enemy={...encounterEnemy320('E013'),hp:1,max:1};
  g.tiles['3,0']={...structuredClone(tile),id:'L008',name:'Immediate entry road',edges:{W:true},enemies:[enemy]};
  const uid=ascEnemyWorld1074.uid(g,enemy);
  ascEnemyWorld1074.apply(g,{id:uid+':wolf-rider-sweep',type:'immediateActivation',sourceId:'EN023',targetUid:uid,sourceUid:uid,ability:'Wolf Rider Sweep'});
 }
 if(kind==='harvestEssence'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const physical=cards.find(card=>card.id==='H014-015');if(!physical)throw Error('Missing Harvest Essence');
  mordren.hand=[physical];mordren.deck=cards.filter(card=>card.uid!==physical.uid);mordren.discard=[];
  g.xp.Mordren=900;refreshHeroLevels();mordren.hp=4;
  g.tiles['2,0'].edges.E=true;
  g.tiles['3,0']={...structuredClone(tile),id:'L008',name:'Harvest remote site',edges:{W:true}};
  for(const key of ['0,0','3,0','3,0'])if(!ascBattlefieldSupport1071.place(g,key))throw Error('Missing a physical Harvest Essence Servant');
  ascBattlefieldSupport1071.damage(g,ascBattlefieldSupport1071.pieces(g)[1].id,1);
 }
 if(kind==='graspingDead'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const copies=cards.filter(card=>card.id==='H014-017');
  if(copies.length!==2||copies[0].uid===copies[1].uid)throw Error('Missing exact Grasping Dead copies');
  mordren.hand=copies;mordren.deck=cards.filter(card=>card.id!=='H014-017');mordren.discard=[];
  const enemy=(name,conditions=[],move=0)=>({...encounterEnemy320('E003'),name,conditions,move,range:0,hp:12,max:12});
  g.tiles['2,0'].enemies=[enemy('Graspable Spearman',[],2),enemy('Warded Spearman',['Ward']),enemy('Hidden Spearman',['Hidden'])];
  g.tiles['2,0'].edges.E=true;
  g.tiles['3,0']={...structuredClone(tile),id:'L008',name:'Three connections away',edges:{W:true},enemies:[enemy('Far Spearman')]};
 }
 if(kind==='graveRecall'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const physical=cards.find(card=>card.id==='H014-014');if(!physical)throw Error('Missing Grave Recall');
  mordren.hand=[physical];mordren.deck=cards.filter(card=>card.uid!==physical.uid);mordren.discard=[];
  g.levels.Mordren=4;
  g.tiles['2,0'].edges.E=true;
  g.tiles['3,0']={...structuredClone(tile),name:'Beyond Recall',edges:{W:true}};
  for(const key of ['2,0','2,0','3,0'])if(!ascBattlefieldSupport1071.place(g,key))throw Error('Missing a physical Servant');
  const [wounded]=ascBattlefieldSupport1071.pieces(g);
  ascBattlefieldSupport1071.damage(g,wounded.id,1);
 }
 if(kind==='servantAssault'){
  const mordren=runtimeHeroState('Mordren'),cards=[...mordren.hand,...mordren.deck,...mordren.discard];
  const physical=cards.find(card=>card.id==='H014-005');if(!physical)throw Error('Missing Servant Assault');
  mordren.hand=[physical];mordren.deck=cards.filter(card=>card.uid!==physical.uid);mordren.discard=[];mordren.conditions=['Hidden'];
  g.levels.Mordren=4;g.hero.x=2;
  for(const key of ['0,0','0,0','1,0'])if(!ascBattlefieldSupport1071.place(g,key))throw Error('Missing a physical Servant');
  ascBattlefieldSupport1071.damage(g,ascBattlefieldSupport1071.pieces(g)[0].id,1);
  const foe=(id,armor,conditions=[])=>({...encounterEnemy320(id),armor,hp:10,max:10,conditions});
  g.tiles['0,0'].enemies=[foe('E001',20,['Protected']),foe('E003',0),foe('E039',0,['Hidden'])];
  g.tiles['1,0'].enemies=[foe('E020',20,['Protected'])];
 }
 if(kind==='inspector'){
  g.asc329.totem={'0,0':2};
  ascEnemyWorld1074.apply(g,{type:'piece',kind:'Fire',sourceId:'E014',ability:'E014.FireBomb',key:'0,0',duration:'encounter'});
  ascEnemyWorld1074.apply(g,{type:'piece',kind:'Snare',sourceId:'E012',ability:'E012.SetSnare',key:'0,0',duration:'encounter',hidden:true});
 }
 lobbyClose();render();const save=serializableGameState();save.adventureStarted32723=true;save.game.adventureStarted32723=true;
 const ownerActions=kind==='deathsPatienceWard'||kind==='deathsPatienceSnare'?heroActionCount(party[0]):3;
 save.game.roomAuthority3300={version:'3.36.21',round:3,phase:'Hero Phase',turnHero:party[0],started:{[party[0]]:true,[party[1]]:false},actions:{[party[0]]:ownerActions,[party[1]]:0},startSeqByHero:{[party[0]]:1,[party[1]]:0},passed:{[party[0]]:false,[party[1]]:false},activationSeq:1,seq:4};
 if(kind==='ashaSupport')for(const field of ['started','passed','actions','startSeqByHero'])
  save.game.roomAuthority3300[field].Rowan=['started','passed'].includes(field)?false:0;
 if(kind==='grandTotem')Object.assign(save.game.roomAuthority3300,{turnHero:null,started:{Asha:false,Aldric:false},
  startSeqByHero:{Asha:0,Aldric:0},actions:{Asha:0,Aldric:0}});
 save.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{}};return {save,party};
}
async function setup(browser,kind,multi,observeOwner){
 const contexts=[],pages=[];
 for(let i=0;i<(multi?2:1);i++){
  const c=await browser.newContext();contexts.push(c);
  const page=await c.newPage();pages.push(page);
  if(i===0)observeOwner?.(page);
  await open(page);
 }
 const code='SUPPORT'+Date.now()+Math.floor(Math.random()*100000),{save,party}=await pages[0].evaluate(fixture,kind);
 const immediate=kind==='deathsPatienceWard'||kind==='deathsPatienceSnare';
 if(multi){
  fs.writeFileSync(path.join(server.dir,code+'.json'),JSON.stringify({room:code,state:save}));
  if(immediate)await pages[0].evaluate(()=>{
   const send=mpSend;
   const gate=window.patienceEntryStart={request:null};
   // The fixture starts with an immediate job already queued. Let both clients
   // receive the armed room state before running the browser's actual worker.
   mpSend=function(type,data){
    if(type==='ENEMY_ACTIVATION_REQUEST1074'){gate.request=data;return}
    return send.apply(this,arguments);
   };
   gate.run=()=>{mpSend=send;mpSend('ENEMY_ACTIVATION_REQUEST1074',gate.request)};
  });
  for(let i=0;i<2;i++){await pages[i].evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero:party[i]});await pages[i].waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1')}
  if(kind==='grandTotem'){
   await pages[0].waitForFunction(()=>ascRoomTurn33618.state()?.round===3);
   expect(await pages[0].evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
  }
  await pages[0].waitForFunction(h=>ascRoomTurn33618.state()?.turnHero===h,party[0]);
  if(immediate){
   for(const page of pages)await page.waitForFunction(()=>g.deathsPatience1061?.cardUid===runtimeHeroState('Mordren').discard.find(card=>card.id==='H014-016')?.uid&&
    ascMechanicsRules33621.activeDeathPatience(g,g.roomAuthority3300?.turnHero));
   await pages[0].waitForFunction(()=>!!window.patienceEntryStart.request);
   await pages[0].evaluate(()=>window.patienceEntryStart.run());
  }
 }else{await pages[0].evaluate(h=>{lobbySetMultiplayerControls('local','LOCALSUPPORT',h);g.activeHero=h;render()},party[0])}
 return {pages,party,code,close:()=>Promise.allSettled(contexts.map(c=>c.close()))};
}
async function finish(page,h){await page.evaluate(()=>ascRoomTurn33618.claim());await page.waitForFunction(h=>ascRoomTurn33618.state()?.turnHero===h,h);await page.evaluate(()=>ascRoomTurn33618.end())}
async function read(page){return page.evaluate(()=>({round:g.round,hp:g.hp,mordren:runtimeHeroState('Mordren')?.hp,bones:ascBattlefieldSupport1071.pieces(g).map(p=>({id:p.id,key:p.locationKey,hp:p.hp})),totems:ascBattlefieldSupport1071.totems(g).map(p=>({id:p.id,key:p.locationKey})),enemyAt:Object.entries(g.tiles).find(([_,t])=>(t.enemies||[]).some(e=>e.name==='Audit pursuer'))?.[0],log:g.adventureLog.slice(0,30)}))}
function viewAshaTotems(game=g){
 const asha=game.heroRuntimeStates.Asha,zone=cards=>cards.map(({id,uid})=>({id,uid}));
 return {actions:asha.actions,at:[asha.x,asha.y],hand:zone(asha.hand),discard:zone(asha.discard),
  pieces:game.heroCreatedPieces3294.filter(piece=>piece.type==='totem'&&piece.owner==='Asha')
   .map(({id,locationKey})=>({id,locationKey})),bySite:game.asc329.totem};
}
function viewGrandTotem(game=g){
 const asha=game.heroRuntimeStates.Asha,signature='H016-019';
 const grant=unit=>(unit.statusDurations33628?.Inspired?.sources||[])
  .filter(source=>source.source?.startsWith('grand-totem:'));
 const hasCard=cards=>cards.filter(card=>card.id===signature).map(card=>card.uid);
 return {round:game.round,actions:asha.actions,hand:hasCard(asha.hand),deck:hasCard(asha.deck),discard:hasCard(asha.discard),
  pieces:game.heroCreatedPieces3294.filter(piece=>piece.type==='totem'&&piece.owner==='Asha')
   .map(({id,locationKey})=>({id,locationKey})),bySite:game.asc329.totem,
  grants:{Asha:grant(asha),Aldric:grant(game)},
  inspired:{Asha:asha.conditions.includes('Inspired'),Aldric:game.conditions.includes('Inspired')}};
}
function viewAshaSupport(game=g){
 const asha=game.heroRuntimeStates.Asha,rowan=game.heroRuntimeStates.Rowan;
 const zone=cards=>cards.filter(card=>['H016-011','H016-017'].includes(card.id)).map(({id,uid})=>({id,uid}));
 const status=unit=>({hp:unit.hp,inspired:unit.conditions.includes('Inspired'),
  grant:unit.statusDurations33628?.Inspired?.sources?.find(source=>source.source?.startsWith('H016-011:'))||null});
 return {actions:asha.actions,hand:zone(asha.hand),discard:zone(asha.discard),totemSites:game.asc329.totem,
  heroes:{Asha:status(asha),Aldric:status(game),Rowan:status(rowan)}};
}
function viewAshaWalkSnare(game=g){
 const asha=game.heroRuntimeStates.Asha;
 return {actions:asha.actions,at:[asha.x,asha.y],hand:asha.hand.map(card=>card.uid),
  deck:asha.deck.map(card=>card.uid),discard:asha.discard.map(card=>card.uid),totemSites:game.asc329.totem,
  enemies:Object.entries(game.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>({key,name:enemy.name,hp:enemy.hp,
   conditions:enemy.conditions,rooted:enemy.statusDurations33628?.Rooted||null})))};
}
for(const multi of [false,true])for(const ward of [false,true])test(
 `${multi?'Two clients':'Solo'}: Death’s Patience marks the lethal ${ward?'Arcane Ward':'Set Snare'} entry Location`,async({browser},info)=>{
 const room=await setup(browser,ward?'deathsPatienceWard':'deathsPatienceSnare',multi),[actor]=room.pages;
 const view=page=>page.evaluate(()=>({
  round:g.round,pieces:ascBattlefieldSupport1071.pieces(g).map(({id,locationKey,hp})=>({id,locationKey,hp})),
  remaining:['2,0','3,0'].flatMap(key=>g.tiles[key].enemies.map(enemy=>enemy.hp)),
  pending:ascEnemyWorld1074.state(g).pending.some(effect=>effect.sourceId==='EN023'),
  active:ascMechanicsRules33621.activeDeathPatience(g),ward:ascArcaneWard1061.active(g)?.triggers??null,
  snare:!!g.tiles['2,0'].snare32526,discard:runtimeHeroState('Mordren').discard.map(card=>card.id),
 }));
 try{
  const expected={round:3,pieces:[{id:'HCP-BONE-1071-1',locationKey:'2,0',hp:2}],remaining:[],pending:false,
   active:false,ward:ward?1:null,snare:false,discard:['H014-016']};
  for(const page of room.pages)await expect.poll(()=>view(page),{timeout:12000}).toEqual(expected);
  const marker=actor.locator('#board .tile[data-key="2,0"]').getByRole('button',{name:ward?'Inspect 2 battlefield effects at Support end':'Inspect 1 battlefield effect at Support end'});
  await marker.click();
  const inspector=actor.getByRole('dialog',{name:'Battlefield · Support end'});
  await expect(inspector).toContainText('Bone Servant');
  const native=await view(actor);
  const receipt=multi?await actor.evaluate(()=>supportPackets.find(message=>message.type==='ENEMY_ACTIVATION_ACK1074')?.data):null;
  if(multi)expect(receipt).toMatchObject({token:expect.any(String),enemyId:expect.any(String)});
  await info.attach('deaths-patience-immediate-entry',{body:JSON.stringify({native,receipt}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])for(const spell of [false,true])test(
 `${multi?'Two clients':'Solo'}: Death’s Patience ${spell?'observes a last-Action Grave Bolt defeat':'places a Servant at the first defeat within two connections'}`,async({browser},info)=>{
 const room=await setup(browser,spell?'deathsPatienceSpell':'deathsPatience',multi),[actor,peer]=room.pages;
 const beforeErrors=[];actor.on('pageerror',error=>beforeErrors.push(error.message));
 const prompts=[];actor.removeAllListeners('dialog');
 actor.on('dialog',dialog=>{
  prompts.push(dialog.message());
  const selected=dialog.message().split('\n').find(line=>line.includes('Beyond Death’s Patience'))?.match(/^\d+/)?.[0];
  return selected&&dialog.type()==='prompt'?dialog.accept(selected):dialog.dismiss();
 });
 const readState=page=>page.evaluate(()=>{
  const hero=runtimeHeroState('Mordren'),turn=mpMode==='remote'?ascRoomTurn33618.state()?.turnHero:undefined;
  return {actions:hero.actions,hand:hero.hand.map(row=>row.uid),discard:hero.discard.map(row=>row.uid),
   active:ascMechanicsRules33621.activeDeathPatience(g,turn),foes:['2,0','3,0'].map(key=>g.tiles[key].enemies.map(enemy=>enemy.hp)),
   pieces:ascBattlefieldSupport1071.pieces(g).map(({id,locationKey,hp,armor})=>({id,locationKey,hp,armor}))};
 });
 const attack=actor.locator('#attack');
 try{
  const before=await readState(actor),[paid,bolt]=before.hand;
  expect(before).toMatchObject({actions:3,active:false,foes:[[1],[1]],pieces:[{locationKey:'1,0',hp:1,armor:0}]});
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:"Death's Patience · 1",exact:true}).click();
  const armed={...before,actions:2,hand:spell?[bolt]:[],discard:[paid],active:true};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(armed);
  await expect(attack).toBeEnabled();await attack.click();
  await expect.poll(()=>prompts.length).toBe(1);
  expect(prompts[0]).toContain('Beyond Death’s Patience');
  const distant={...armed,actions:1,foes:[[1],[]]};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(distant);
  if(spell)await actor.locator('#runtimeHeroHand').getByRole('button',{name:'Grave Bolt · 1',exact:true}).click();
  else{await expect(attack).toBeEnabled();await attack.click()}
  const after={...distant,actions:0,hand:[],discard:spell?[paid,bolt]:[paid],active:false,foes:[[],[]],pieces:[...distant.pieces,
   {id:'HCP-BONE-1071-2',locationKey:'2,0',hp:2,armor:0}]};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(after);
  const marker=actor.locator('#board .tile[data-key="2,0"]').getByRole('button',{name:'Inspect 1 battlefield effect at Support end'});
  await expect(marker).toBeVisible();
  if(peer){
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Mordren');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>readState(actor)).toEqual(after);
  await expect(marker).toBeVisible();
  expect(beforeErrors).toEqual([]);
  await info.attach('deaths-patience-paid-armed-outside-and-first-defeat',{body:JSON.stringify({before,armed,distant,after,prompts}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Raise Bone Servant pays one copy and marks only Mordren's site`,async({browser},info)=>{
 const room=await setup(browser,'raiseBoneServant',multi),[actor,peer]=room.pages;
 const viewGame=(game=g)=>{
  const hero=game.heroRuntimeStates.Mordren;
  return {actions:hero.actions,location:[hero.x,hero.y],hand:hero.hand.map(row=>row.uid),discard:hero.discard.map(row=>row.uid),
   sequence:game.boneServantSequence1071,bySite:game.asc329.bone,pieces:game.heroCreatedPieces3294.filter(piece=>piece.type==='bone')
    .map(({id,locationKey,hp,armor})=>({id,locationKey,hp,armor}))};
 };
 const readState=page=>page.evaluate(viewGame);
 const buttons=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Raise Bone Servant · 1',exact:true});
 const marker=page=>page.locator('#board .tile[data-key="1,0"]').getByRole('button',{name:'Inspect 1 battlefield effect at Support middle'});
 try{
  const before=await readState(actor),[keep,pay]=before.hand;
  expect(before).toMatchObject({actions:3,location:[1,0],hand:[expect.any(String),expect.any(String)],
   discard:[],pieces:[{locationKey:'0,0',hp:1,armor:0}],bySite:{'0,0':1}});
  expect(await actor.evaluate(()=>g.levels.Mordren)).toBe(2);
  await expect(buttons).toHaveCount(2);
  for(const page of room.pages)await expect(marker(page)).toHaveCount(0);
  await buttons.nth(1).click();
  const sequence=before.sequence+1,pieceId=`HCP-BONE-1071-${sequence}`;
  const after={...before,actions:2,hand:[keep],discard:[pay],sequence,bySite:{'0,0':1,'1,0':1},
   pieces:[...before.pieces,{id:pieceId,locationKey:'1,0',hp:2,armor:0}]};
  for(const page of room.pages){
   await expect.poll(()=>readState(page)).toEqual(after);
   await expect(marker(page)).toBeVisible();
  }
  await marker(actor).click();
  const inspector=actor.getByRole('dialog',{name:'Battlefield · Support middle'});
  await expect(inspector).toContainText('Bone Servant');
  await expect(inspector).toContainText('2/2');
  await inspector.getByRole('button',{name:'Close'}).click();
  await buttons.click();
  await expect.poll(()=>actor.evaluate(()=>g.adventureLog.some(row=>row.includes('Bone Servant maximum (2)')))).toBe(true);
  for(const page of room.pages)expect(await readState(page)).toEqual(after);
  if(peer){
   const receipt=await actor.evaluate(()=>supportPackets.find(message=>message.type==='MECHANICS_COMMAND_ACK'&&
    message.data?.result?.cardId==='H014-009')?.data.result);
   expect(receipt).toEqual({cardId:'H014-009',cost:1,pieceId,locationKey:'1,0'});
   expect(viewGame(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(after);
   actor.removeAllListeners('dialog');
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Mordren');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>readState(actor)).toEqual(after);
  await expect(marker(actor)).toBeVisible();
  await info.attach('raise-bone-servant-exact-card-and-site',{body:JSON.stringify({before,after}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Grave Recall moves exactly the chosen full-Health Servant`,async({browser},info)=>{
 const room=await setup(browser,'graveRecall',multi),[actor,peer]=room.pages;
 const viewGame=(game=g)=>{
  const hero=game.heroRuntimeStates.Mordren;
  return {actions:hero.actions,position:{x:hero.x,y:hero.y},hand:hero.hand.map(row=>row.uid),
   discard:hero.discard.map(row=>row.uid),bones:(game.heroCreatedPieces3294||[]).filter(piece=>piece.type==='bone')
    .map(({id,locationKey,hp})=>({id,locationKey,hp})),bySite:game.asc329.bone};
 };
 const readState=page=>page.evaluate(viewGame);
 const button=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Grave Recall · 1',exact:true});
 const prompts=[],picker=actor.getByRole('dialog',{name:'Grave Recall: choose a Bone Servant'});
 actor.removeAllListeners('dialog');
 actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 try{
  const before=await readState(actor),[wounded,chosen,distant]=before.bones,[knownCard]=before.hand;
  expect(before).toMatchObject({actions:3,position:{x:0,y:0},bones:[{locationKey:'2,0',hp:1},{locationKey:'2,0',hp:2},
   {locationKey:'3,0',hp:2}]});
  await button.click();
  await expect(picker.getByRole('button',{name:'Support end'}).filter({hasText:'1 / 2 Health'})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Support end'}).filter({hasText:'2 / 2 Health'})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Beyond Recall'})).toHaveCount(0);
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await readState(page)).toEqual(before);
  await button.click();
  await picker.getByRole('button',{name:'Support end'}).filter({hasText:'2 / 2 Health'}).click();
  const after={...before,actions:2,hand:[],discard:[knownCard],
   bones:[wounded,{...chosen,locationKey:'0,0'},distant],bySite:{'0,0':1,'2,0':1,'3,0':1}};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(after);
  expect(prompts).toEqual([]);
  if(peer){
   const receipt=await actor.evaluate(()=>supportPackets.find(message=>message.type==='MECHANICS_COMMAND_ACK'&&
    message.data?.result?.cardId==='H014-014')?.data.result);
   expect(receipt).toEqual({cardId:'H014-014',cost:1,pieceId:chosen.id,from:'2,0',to:'0,0'});
   expect(viewGame(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(after);
   actor.removeAllListeners('dialog');
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Mordren');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>readState(actor)).toEqual(after);
  await info.attach('grave-recall-exact-piece',{body:JSON.stringify({before,after,prompts}),contentType:'application/json'});
 }finally{await room.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Servant Assault chooses one Servant and applies direct damage through Armor`,async({browser},info)=>{
 const room=await setup(browser,'servantAssault',multi),[actor,peer]=room.pages;
 const readState=page=>page.evaluate(()=>{
  const hero=runtimeHeroState('Mordren');
  return {actions:hero.actions,concealed:ascStatusRules33627.isConcealed(hero),hand:hero.hand.map(row=>row.uid),
   discard:hero.discard.map(row=>row.uid),bones:ascBattlefieldSupport1071.pieces(g).map(({id,locationKey,hp})=>({id,locationKey,hp})),
   targets:['0,0','1,0'].flatMap(key=>g.tiles[key].enemies.map(enemy=>({key,id:enemyId322(enemy),hp:enemy.hp,
    hidden:ascStatusRules33627.isConcealed(enemy),protected:ascStatusRules33627.has(enemy,'Protected')}))),
  };
 });
 const button=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Servant Assault · 1',exact:true});
 const prompts=[],piecePicker=actor.getByRole('dialog',{name:'Servant Assault: choose a Bone Servant'}),
  enemyPicker=actor.getByRole('dialog',{name:'Servant Assault: choose an Enemy'});
 actor.removeAllListeners('dialog');
 actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 try{
  const before=await readState(actor),[,chosen]=before.bones,[knownCard]=before.hand;
  expect(before).toMatchObject({actions:3,concealed:true,bones:[{locationKey:'0,0',hp:1},{locationKey:'0,0',hp:2},
   {locationKey:'1,0',hp:2}],targets:[{id:'E001',hp:10,protected:true},{id:'E003',hp:10},
   {id:'E039',hp:10,hidden:true},{id:'E020',hp:10,protected:true}]});
  await button.click();
  await expect(piecePicker).toBeVisible();
  await piecePicker.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await readState(page)).toEqual(before);
  await button.click();
  await piecePicker.getByRole('button',{name:'Support origin'}).filter({hasText:'2 / 2 Health'}).click();
  await expect(enemyPicker.getByRole('button',{name:'Goblin Raider',exact:true})).toBeVisible();
  await expect(enemyPicker.getByRole('button',{name:/Sewer Stalker|Wolf/})).toHaveCount(0);
  for(const page of room.pages)expect(await readState(page)).toEqual(before);
  await enemyPicker.getByRole('button',{name:'Goblin Raider',exact:true}).click();
  const after={...before,actions:2,hand:[],discard:[knownCard],targets:[
   {...before.targets[0],hp:9,protected:false},...before.targets.slice(1),
  ]};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(after);
  expect(prompts).toEqual([]);
  if(peer){
   const receipt=await actor.evaluate(()=>supportPackets.find(message=>message.type==='MECHANICS_COMMAND_ACK'&&
    message.data?.result?.cardId==='H014-005')?.data.result);
   expect(receipt).toMatchObject({cardId:'H014-005',cost:1,pieceId:chosen.id,damage:1,hpBefore:10,hpAfter:9,killed:false});
   actor.removeAllListeners('dialog');
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Mordren');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>readState(actor)).toEqual(after);
  await info.attach('servant-assault-exact-piece-and-damage',{body:JSON.stringify({before,after,prompts}),contentType:'application/json'});
 }finally{await room.close()}
});

for(const multi of [false,true])test((multi?'Two clients':'Solo')+': Unyielding Stand gives exact allied Armor and does not double count',async({browser})=>{
 const r=await setup(browser,'stand',multi);try{const a=r.pages[0],before=await a.evaluate(()=>({aldric:aldricArmor(),mira:extraArmor('Mira'),miraParty:heroArmorValue('Mira'),actions:heroActionCount('Aldric')}));
 const result=await a.evaluate(()=>playHandCard(g.heroHand.find(c=>c.id==='H001-011')));expect(result?.error).toBeFalsy();
 for(const p of r.pages){
  await expect.poll(()=>p.evaluate(()=>({aldric:aldricArmor(),mira:extraArmor('Mira'),miraParty:heroArmorValue('Mira'),actions:heroActionCount('Aldric'),discard:g.heroDiscard.filter(c=>c.id==='H001-011').length,status:heroStatuses('Mira').some(s=>s.includes('Unyielding Stand'))}))).toEqual({aldric:before.aldric+2,mira:before.mira+1,miraParty:before.miraParty+1,actions:before.actions-2,discard:1,status:true});
  const marker=p.locator('#board .tile[data-key="0,0"]').getByRole('button',{name:'Inspect 1 battlefield effect at Support origin'});
  await marker.click();
  const inspector=p.getByRole('dialog',{name:'Battlefield · Support origin'});
  await expect(inspector.getByRole('heading',{name:'Unyielding Stand'})).toBeVisible();
  await expect(inspector).toContainText('Until the start of Aldric’s next turn');
  await expect(inspector).toContainText('Aldric and allied Heroes sharing his Location');
  await inspector.getByRole('button',{name:'Close'}).click();
 }
 if(multi){await finish(a,'Aldric');const b=r.pages[1];await b.evaluate(()=>ascRoomTurn33618.claim());await b.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Mira');await b.evaluate(()=>runtimeHeroMove(1,0));for(const p of r.pages)await expect.poll(()=>p.evaluate(()=>({x:runtimeHeroState('Mira').x,armor:extraArmor('Mira')}))).toEqual({x:1,armor:before.mira})}
 }finally{await r.close()}
});
for(const multi of [false,true])test((multi?'Two clients':'Solo')+': Spirit Totem remains at its placed Location when Asha moves',async({browser},info)=>{
 test.setTimeout(90000);
 const r=await setup(browser,'totem',multi);try{
 const a=r.pages[0],beforePlay=await a.evaluate(()=>supportPackets.length);
 const before=await a.evaluate(viewAshaTotems),[placeCard,recallCard]=before.hand;
 const placement=await a.evaluate(()=>playExtraCard(runtimeHeroState('Asha').hand.find(c=>c.id==='H016-009')));
 expect(placement).toMatchObject({cardId:'H016-009',cost:1,locationKey:'0,0',totemCount:1,recall:false});
 if(multi)await a.waitForFunction(start=>supportPackets.slice(start).some(m=>m.type==='MECHANICS_COMMAND_ACK'&&m.from==='SERVER'&&m.data?.result?.cardId==='H016-009'&&m.data.result.locationKey==='0,0'&&m.data.result.totemCount===1),beforePlay,{timeout:12000});
 const placed=(await read(a)).totems;
 expect(placed).toEqual([{id:expect.any(String),key:'0,0'}]);
 const [p]=placed;
 const afterPlacement={...before,actions:2,hand:[recallCard],discard:[placeCard],
  pieces:[{id:p.id,locationKey:'0,0'}],bySite:{'0,0':1}};
 for(const client of r.pages)await expect.poll(()=>client.evaluate(viewAshaTotems),{timeout:12000}).toEqual(afterPlacement);
 await a.evaluate(()=>runtimeHeroMove(1,0));
 for(const client of r.pages)await expect.poll(()=>client.evaluate(()=>({asha:runtimeHeroState('Asha').x,totems:ascBattlefieldSupport1071.totems(g).map(p=>({id:p.id,key:p.locationKey}))})),{timeout:12000}).toEqual({asha:1,totems:[p]});
 if(multi){
  const beforeRequest=await a.evaluate(()=>{const start=supportPackets.length;mpSend('REQUEST_STATE',{});return start});
  await a.waitForFunction(start=>supportPackets.slice(start).some(m=>m.type==='ROOM_STATE'&&m.from==='SERVER'),beforeRequest,{timeout:12000});
  expect((await read(a)).totems).toEqual([p]);
 }
 else{await a.evaluate(()=>{applySerializedGameState(serializableGameState());render()});expect((await read(a)).totems).toEqual([p])}
 const recall=await a.evaluate(()=>playExtraCard(runtimeHeroState('Asha').hand.find(c=>c.id==='H016-014')));
 expect(recall).toMatchObject({cardId:'H016-014',cost:1,locationKey:'1,0',totemCount:1,recall:true});
 const afterRecall={...before,actions:0,at:[1,0],hand:[],discard:[placeCard,recallCard],
  pieces:[{id:p.id,locationKey:'1,0'}],bySite:{'1,0':1}};
 for(const client of r.pages){
  await expect.poll(()=>client.evaluate(viewAshaTotems)).toEqual(afterRecall);
  await expect(client.locator('#board .tile[data-key="0,0"] [data-battlefield-location]')).toHaveCount(0);
  const marker=client.locator('#board .tile[data-key="1,0"]').getByRole('button',{name:'Inspect 1 battlefield effect at Support middle'});
  await marker.focus();await client.keyboard.press('Enter');
  const panel=client.getByRole('dialog',{name:'Battlefield · Support middle'});
  await expect(panel.locator('[data-battlefield-instance]')).toHaveAttribute('data-battlefield-instance','hero:'+p.id);
  await panel.getByRole('button',{name:'Close'}).click();
 }
 await info.attach('physical-totem-placement-and-recall',{body:JSON.stringify({before,placement,afterPlacement,recall,afterRecall}),contentType:'application/json'});
 }finally{await r.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Totem Recall moves exactly the named Spirit Totem`,async({browser})=>{
 const room=await setup(browser,'totemChoices',multi),[actor,peer]=room.pages;
 const readState=page=>page.evaluate(viewAshaTotems),prompts=[];
 actor.removeAllListeners('dialog');
 actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 try{
  const before=await readState(actor),[recall]=before.hand,[first,chosen]=before.pieces;
  expect(before.pieces.map(piece=>piece.locationKey)).toEqual(['1,0','2,0']);
  const button=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Totem Recall · 1',exact:true});
  const picker=actor.getByRole('dialog',{name:'Totem Recall: choose a Spirit Totem'});
  await button.click();
  await expect(picker.getByRole('button',{name:'Support middle',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Support end',exact:true})).toBeVisible();
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await readState(page)).toEqual(before);
  await button.click();
  await picker.getByRole('button',{name:'Support end',exact:true}).click();
  const after={...before,actions:2,hand:[],discard:[...before.discard,recall],
   pieces:[first,{...chosen,locationKey:'0,0'}],bySite:{'0,0':1,'1,0':1}};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(after);
  if(peer)expect(viewAshaTotems(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(after);
  expect(prompts).toEqual([]);
 }finally{await room.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: H016-009 preserves a fresh card at maximum and H016-014 rejects three links but recalls across two`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,'totemBounds',multi),[actor,peer]=room.pages;
 const hand=actor.locator('#runtimeHeroHand');
 const readState=page=>page.evaluate(viewAshaTotems);
 const capError='Asha is already at her Spirit Totem maximum.';
 const rangeError='There is no Spirit Totem within two connections to recall.';
 try{
  const before=await readState(actor),[fresh,recall]=before.hand,[placed]=before.discard,[totem]=before.pieces;
  expect(before).toEqual({actions:3,at:[3,0],hand:[{id:'H016-009',uid:expect.any(String)},{id:'H016-014',uid:expect.any(String)}],
   discard:[{id:'H016-009',uid:expect.any(String)}],pieces:[{id:expect.any(String),locationKey:'0,0'}],bySite:{'0,0':1}});
  expect(fresh.uid).not.toBe(placed.uid);
  expect(await actor.evaluate(()=>({level:g.levels.Asha,maximum:ascBattlefieldSupport1071.totemMax(g)}))).toEqual({level:1,maximum:1});
  await hand.getByRole('button',{name:'Place Spirit Totem · 1',exact:true}).click();
  await expect.poll(()=>actor.evaluate(message=>g.adventureLog.some(entry=>entry.includes(message)),capError)).toBe(true);
  for(const page of room.pages)expect(await readState(page)).toEqual(before);
  await hand.getByRole('button',{name:'Totem Recall · 1',exact:true}).click();
  await expect.poll(()=>actor.evaluate(message=>g.adventureLog.some(entry=>entry.includes(message)),rangeError)).toBe(true);
  const rejected=peer?await actor.evaluate(({cardUid,pieceId})=>ascMechanics33621.command('PLAY_TOTEM_1071',{cardUid,pieceId},'Asha'),
   {cardUid:recall.uid,pieceId:totem.id}):null;
  if(peer)expect(rejected).toMatchObject({error:'Choose an existing Spirit Totem within two connections.'});
  const disk=()=>viewAshaTotems(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game);
  for(const page of room.pages)expect(await readState(page)).toEqual(before);
  if(peer)expect(disk()).toEqual(before);
  await actor.evaluate(()=>runtimeHeroMove(2,0));
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual({...before,actions:2,at:[2,0]});
  await hand.getByRole('button',{name:'Totem Recall · 1',exact:true}).click();
  const after={...before,actions:1,at:[2,0],hand:[fresh],discard:[placed,recall],
   pieces:[{id:totem.id,locationKey:'2,0'}],bySite:{'2,0':1}};
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(after);
  if(peer){
   expect(disk()).toEqual(after);
   const replies=await actor.evaluate(()=>supportPackets.filter(message=>message.from==='SERVER'&&
    (message.type==='MECHANICS_COMMAND_REJECTED'||message.data?.result?.cardId==='H016-014'))
    .map(({type,data})=>({type,reason:data.reason,result:data.result})));
   expect(replies).toEqual(expect.arrayContaining([
    {type:'MECHANICS_COMMAND_REJECTED',reason:capError,result:undefined},
    {type:'MECHANICS_COMMAND_REJECTED',reason:rejected.error,result:undefined},
    {type:'MECHANICS_COMMAND_ACK',reason:undefined,result:{cardId:'H016-014',cost:1,locationKey:'2,0',totemCount:1,recall:true}},
   ]));
   actor.removeAllListeners('dialog');
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Asha');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>readState(actor)).toEqual(after);
  await info.attach('physical-totem-cap-and-two-link-range',{body:JSON.stringify({before,capError,rangeError,rejected,after}),contentType:'application/json'});
 }finally{await room.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: H016-019 adds one Grand Totem and expires Inspired on each recipient’s next turn`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,'grandTotem',multi),[actor,ally]=room.pages;
 const readState=page=>page.evaluate(viewGrandTotem);
 const check=async expected=>{
  for(const page of room.pages)await expect.poll(()=>readState(page)).toMatchObject(expected);
 };
 const claim=async(page,hero,round)=>{
  await page.waitForFunction(({hero,round})=>{
   const turn=ascRoomTurn33618.state();
   return turn?.round===round&&turn.phase==='Hero Phase'&&!turn.resolving&&(!turn.turnHero||turn.turnHero===hero);
  },{hero,round});
  expect(await page.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
  await page.waitForFunction(hero=>ascRoomTurn33618.state()?.turnHero===hero,hero);
 };
 const play=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Grand Totem · 2',exact:true});
 const cutoff='Asha is already at her Spirit Totem maximum.';
 try{
  const before=await readState(actor),[cardUid]=before.hand;
  expect(before).toMatchObject({round:3,actions:3,hand:[expect.any(String)],deck:[],discard:[],
   pieces:[{id:expect.any(String),locationKey:'0,0'}],bySite:{'0,0':1},
   grants:{Asha:[],Aldric:[]},inspired:{Asha:false,Aldric:false}});
  const printed=await actor.evaluate(()=>{
   const {id,cost,speed,rules}=runtimeHeroState('Asha').hand.find(card=>card.id==='H016-019');
   return {id,cost,speed,rules};
  });
  expect(printed).toEqual({id:'H016-019',cost:2,speed:'Action',
   rules:"Place a Spirit Totem in Asha's Location, even if this temporarily exceeds her maximum by 1. Heroes there gain Inspired until the end of their next turn."});
  await play.click();
  const grant={source:`grand-totem:${cardUid}`,round:3,duration:'Until the end of your next turn.'};
  await check({actions:1,hand:[],deck:[],discard:[cardUid],bySite:{'0,0':2},
   grants:{Asha:[{...grant,appliedToken:expect.any(String)}],Aldric:[grant]},inspired:{Asha:true,Aldric:true}});
  const placed=await readState(actor),pieces=placed.pieces;
  expect(pieces).toEqual([...before.pieces,{id:expect.any(String),locationKey:'0,0'}]);
  expect(pieces[0].id).not.toBe(pieces[1].id);
  if(ally){
   const receipt=await actor.evaluate(()=>supportPackets.find(message=>message.type==='MECHANICS_COMMAND_ACK'&&
    message.from==='SERVER'&&message.data?.result?.cardId==='H016-019')?.data.result);
   expect(receipt).toEqual({cardId:'H016-019',cost:2,locationKey:'0,0',totemCount:2,recall:false});
   ally.removeAllListeners('dialog');
   await open(ally);
   await ally.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
   await ally.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
   await check(placed);
   expect(await actor.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await claim(ally,'Aldric',3);
  }else{
   await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   await check(placed);
   await actor.evaluate(()=>{passHero32521();switchHero('Aldric')});
  }
  await check({round:3,pieces,grants:placed.grants,inspired:{Asha:true,Aldric:true}});
  const allyTurn=await readState(ally||actor);
  if(ally){
   expect(await ally.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await claim(actor,'Asha',4);
  }else{
   await actor.evaluate(()=>passHero32521());
   await actor.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase');
   await actor.evaluate(()=>switchHero('Asha'));
  }
  await check({round:4,actions:3,hand:[cardUid],discard:[],pieces,bySite:{'0,0':2},
   grants:{Asha:placed.grants.Asha,Aldric:[]},inspired:{Asha:true,Aldric:false}});
  const redrawn=await readState(actor);
  await play.click();
  await expect.poll(()=>actor.evaluate(message=>g.adventureLog.some(entry=>entry.includes(message)),cutoff)).toBe(true);
  await check(redrawn);
  if(ally)expect(await actor.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  else await actor.evaluate(()=>passHero32521());
  const expired={pieces,bySite:{'0,0':2},hand:[cardUid],discard:[],grants:{Asha:[],Aldric:[]},inspired:{Asha:false,Aldric:false}};
  await check(expired);
  if(ally){
   const disk=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
   expect(viewGrandTotem(disk)).toMatchObject(expired);
  }
  await info.attach('grand-totem-paid-duration-and-redraw',{body:JSON.stringify({printed,before,placed,allyTurn,redrawn,cutoff,expired:await readState(actor)}),contentType:'application/json'});
 }finally{await room.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: H016-011 inspires the selected local Hero and H016-017 heals only Asha and the Totem site`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,'ashaSupport',multi),[actor,ally]=room.pages;
 const readState=page=>page.evaluate(viewAshaSupport);
 const check=async expected=>{
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(expected);
 };
 const hand=actor.locator('#runtimeHeroHand'),blessingButton=hand.getByRole('button',{name:/^Ancestor.s Blessing · 1$/});
 const promptTitle='Ancestor’s Blessing: choose one Hero in Asha’s Location';
 const decision=actor.getByRole('dialog',{name:promptTitle,exact:true});
 const prompts=[];
 try{
  const before=await readState(actor),[blessing,pulse]=before.hand;
  expect(before).toEqual({actions:3,hand:[{id:'H016-011',uid:expect.any(String)},{id:'H016-017',uid:expect.any(String)}],discard:[],
   totemSites:{'2,0':1},heroes:{Asha:{hp:5,inspired:false,grant:null},Aldric:{hp:7,inspired:false,grant:null},Rowan:{hp:4,inspired:false,grant:null}}});
  await blessingButton.click();
  await expect(decision).toBeVisible();
  await expect(decision.getByRole('button',{name:/Asha/})).toBeVisible();
  await expect(decision.getByRole('button',{name:/Aldric/})).toBeVisible();
  await expect(decision.getByRole('button',{name:/Rowan/})).toHaveCount(0);
  if(ally)await expect(ally.getByRole('dialog',{name:promptTitle,exact:true})).toHaveCount(0);
  prompts.push(await decision.innerText());
  await decision.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(decision).toHaveCount(0);
  await check(before);
  const denied=ally?await actor.evaluate(card=>ascMechanics33621.command('PLAY_HEAL_SUMMON',
   {cardId:card.id,cardUid:card.uid,targetHero:'Rowan'},'Asha'),blessing):null;
  if(ally)expect(denied).toMatchObject({error:'Choose one living Hero in Asha’s Location.'});
  await check(before);
  await blessingButton.click();
  await expect(decision).toBeVisible();
  prompts.push(await decision.innerText());
  await decision.getByRole('button',{name:/Aldric/}).click();
  const inspired=structuredClone(before);
  inspired.actions=2;inspired.hand=[pulse];inspired.discard=[blessing];
  inspired.heroes.Aldric.inspired=true;
  await expect.poll(()=>actor.evaluate(()=>g.statusDurations33628?.Inspired?.sources?.[0])).toMatchObject({
   source:`H016-011:${blessing.uid}`,round:3,duration:'Until the end of your next turn.',
  });
  inspired.heroes.Aldric.grant=(await readState(actor)).heroes.Aldric.grant;
  await check(inspired);
  await hand.getByRole('button',{name:'Totemic Pulse · 1',exact:true}).click();
  const healed=structuredClone(inspired);
  healed.actions=1;healed.hand=[];healed.discard=[blessing,pulse];healed.heroes.Asha.hp=6;healed.heroes.Rowan.hp=5;
  await check(healed);
  if(ally){
   const replies=await actor.evaluate(()=>supportPackets.filter(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
    packet.from==='SERVER'&&['H016-011','H016-017'].includes(packet.data?.result?.cardId)).map(packet=>packet.data.result));
   expect(replies).toEqual([
    {cardId:blessing.id,cardUid:blessing.uid,cost:1,targetHero:'Aldric',inspired:true,enemyEntries1074:[]},
    {cardId:pulse.id,cardUid:pulse.uid,cost:1,healed:[{hero:'Asha',amount:1},{hero:'Rowan',amount:1}],enemyEntries1074:[]},
   ]);
   ally.removeAllListeners('dialog');await open(ally);
   await ally.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
   await ally.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
   await check(healed);
   expect(await actor.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await ally.waitForFunction(()=>!ascRoomTurn33618.state()?.turnHero);
   expect(await ally.evaluate(()=>ascRoomTurn33618.claim())).toBe(true);
   await ally.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Aldric');
  }else{
   await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
   await check(healed);
   await actor.evaluate(()=>{passHero32521();switchHero('Aldric')});
  }
  await check(healed);
  if(ally)expect(await ally.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
  else await actor.evaluate(()=>passHero32521());
  const expired=structuredClone(healed);expired.heroes.Aldric={hp:7,inspired:false,grant:null};
  await check(expired);
  if(ally)expect(viewAshaSupport(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(expired);
  await info.attach('asha-blessing-and-pulse-physical-receipts',{body:JSON.stringify({before,prompts,denied,inspired,healed,expired}),contentType:'application/json'});
 }finally{await room.close()}
});
for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: H016-013 walks to a Totem and H016-018 Roots an Enemy across two revealed links`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,'ashaWalkSnare',multi),[actor,ally]=room.pages;
 const readState=page=>page.evaluate(viewAshaWalkSnare);
 const check=async expected=>{
  for(const page of room.pages)await expect.poll(()=>readState(page)).toEqual(expected);
 };
 const hand=actor.locator('#runtimeHeroHand');
 const walk=hand.getByRole('button',{name:'Spirit Walk · 1',exact:true});
 const snare=hand.getByRole('button',{name:'Spirit Snare · 1',exact:true});
 const prompts=[];
 const walkChoice=actor.getByRole('dialog',{name:/^Spirit Walk: choose a connected revealed Location/});
 const snareChoice=actor.getByRole('dialog',{name:'Spirit Snare: choose an Enemy',exact:true});
 try{
  actor.removeAllListeners('dialog');actor.on('dialog',dialog=>{
   prompts.push(dialog.message());
   return dialog.dismiss();
  });
  const before=await readState(actor),[first,second,snareUid]=before.hand,[top,...deck]=before.deck;
  expect(before).toMatchObject({actions:3,at:[0,0],hand:[expect.stringMatching('H016-013'),
   expect.stringMatching('H016-013'),expect.stringMatching('H016-018')],totemSites:{'1,0':1}});
  expect(first).not.toBe(second);expect(top).toMatch(/^H016-010/);
  await walk.nth(1).click();
  await expect(walkChoice.getByRole('button',{name:'Support middle',exact:true})).toBeVisible();
  await expect(walkChoice.getByRole('button',{name:'Support end',exact:true})).toHaveCount(0);
  await walkChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  await check(before);
  await walk.nth(1).click();
  await walkChoice.getByRole('button',{name:'Support middle',exact:true}).click();
  const withTotem={...before,actions:2,at:[1,0],hand:[first,snareUid,top],deck,discard:[...before.discard,second]};
  await check(withTotem);
  await walk.click();
  await walkChoice.getByRole('button',{name:'Support end',exact:true}).click();
  const noTotem={...withTotem,actions:1,at:[2,0],hand:[snareUid,top],discard:[...withTotem.discard,first]};
  await check(noTotem);
  await snare.click();
  await expect(snareChoice.getByRole('button',{name:/^Closer Spearman at /})).toBeVisible();
  await expect(snareChoice.getByRole('button',{name:/^Snared Spearman at /})).toBeVisible();
  await expect(snareChoice.getByRole('button',{name:/^(Hidden|Far) Spearman at /})).toHaveCount(0);
  await snareChoice.getByRole('button',{name:'Cancel',exact:true}).click();
  const denied=ally?await actor.evaluate(cardUid=>ascMechanics33621.command('PLAY_HEAL_SUMMON',{
   cardId:'H016-018',cardUid,enemyId:g.tiles['5,0'].enemies[0].roomEnemyId3301,
  },'Asha'),snareUid):null;
  if(ally)expect(denied).toMatchObject({error:'Choose one visible Enemy within two legal connections.'});
  await check(noTotem);
  const selection='Snared Spearman';
  await snare.click();
  await snareChoice.getByRole('button',{name:/^Snared Spearman at /}).click();
  await expect.poll(()=>actor.evaluate(()=>g.tiles['4,0'].enemies[0].statusDurations33628?.Rooted?.sources)).toMatchObject([
   {source:'H016-018',round:3,duration:'Until the end of its next activation.'},
  ]);
  const rooted=(await readState(actor)).enemies.find(enemy=>enemy.name===selection).rooted;
  expect(prompts).toEqual([]);
  const paid={...noTotem,actions:0,hand:[top],discard:[...noTotem.discard,snareUid],
   enemies:noTotem.enemies.map(enemy=>enemy.name===selection?{...enemy,conditions:['Rooted'],rooted}:enemy)};
  await check(paid);
  if(ally){
   const receipts=await actor.evaluate(()=>supportPackets.filter(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
    packet.from==='SERVER'&&['H016-013','H016-018'].includes(packet.data?.result?.cardId)).map(packet=>packet.data.result));
   expect(receipts).toMatchObject([
    {cardId:'H016-013',cardUid:second,tileKey:'1,0',cost:1,drawn:1},
    {cardId:'H016-013',cardUid:first,tileKey:'2,0',cost:1,drawn:0},
    {cardId:'H016-018',cardUid:snareUid,locationKey:'4,0',distance:2,cost:1,applied:true},
   ]);
   expect(viewAshaWalkSnare(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(paid);
   ally.removeAllListeners('dialog');await open(ally);
   await ally.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
   await ally.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await check(paid);
  for(const page of room.pages)await page.evaluate(()=>{
   window.snareActivation=[];
   for(const stage of ['enemyStart','enemyEnd']){
    const apply=ascStatus33627[stage];
    ascStatus33627[stage]=function(enemy){
     if(enemy.name!=='Snared Spearman')return apply.apply(this,arguments);
     const view=()=>({rooted:ascStatusRules33627.has(enemy,'Rooted'),
      site:Object.entries(g.tiles).find(([,tile])=>tile.enemies.includes(enemy))?.[0]});
     const before=view(),result=apply.apply(this,arguments);
     snareActivation.push({stage,before,after:view()});
     return result;
    };
   }
  });
  if(ally){
   await ally.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Asha===true);
   await finish(ally,'Aldric');
  }
  else await actor.evaluate(()=>endTurn());
  for(const page of room.pages)await page.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase');
  const activation=(await Promise.all(room.pages.map(page=>page.evaluate(()=>snareActivation)))).flat();
  expect(activation).toEqual([
   {stage:'enemyStart',before:{rooted:true,site:'4,0'},after:{rooted:true,site:'4,0'}},
   {stage:'enemyEnd',before:{rooted:true,site:'4,0'},after:{rooted:false,site:'4,0'}},
  ]);
  for(const page of room.pages)expect((await readState(page)).enemies.find(enemy=>enemy.name==='Snared Spearman'))
   .toMatchObject({key:'4,0',rooted:null});
  await info.attach('spirit-walk-and-snare-physical-receipts',{body:JSON.stringify({before,prompts,withTotem,noTotem,denied,paid,activation}),contentType:'application/json'});
 }finally{await room.close()}
});
for(const multi of [false,true])test((multi?'Two clients':'Solo')+': Bone Servant intercepts movement, takes enemy damage and disappears for every player',async({browser})=>{
 test.setTimeout(60000);const r=await setup(browser,'bone',multi);try{const a=r.pages[0],before=await read(a);expect(before.bones[0].hp).toBe(2);expect(await a.evaluate(()=>enemyEngagedAt(1,0))).toBe(true);
 if(multi){await finish(a,'Mordren');await finish(r.pages[1],'Aldric')}else await a.evaluate(()=>endTurn());
 for(const p of r.pages){await expect.poll(async()=>{const s=await read(p);return {round:s.round,hp:s.hp,mordren:s.mordren,bones:s.bones,enemyAt:s.enemyAt}}).toEqual({round:4,hp:before.hp,mordren:before.mordren,bones:[],enemyAt:'1,0'});expect(await p.evaluate(()=>enemyEngagedAt(1,0))).toBe(false)}
 }finally{await r.close()}
});

for(const multi of [false,true])test((multi?'Two clients':'Solo')+': Battlefield inspector lists public instances from the map and Location details without taking Actions',async({browser})=>{
 const room=await setup(browser,'inspector',multi);
 try{
  const page=room.pages.at(-1),snapshot=()=>page.evaluate(()=>({current:g.activeHero,turn:ascRoomTurn33618.state()?.turnHero,round:g.round,actions:g.actions,ashaActions:runtimeHeroState('Asha').actions,ashaPosition:heroPos('Asha'),aldricPosition:heroPos('Aldric')}));
  const before=await snapshot(),mapBadge=page.locator('#board .tile[data-key="0,0"]').getByRole('button',{name:'Inspect 3 battlefield effects at Support origin'});
  await expect(mapBadge).toBeVisible();
  await expect(page.locator('#locPanel').getByRole('button',{name:'Inspect 3 battlefield effects at Support origin'})).toBeVisible();
  await mapBadge.focus();await page.keyboard.press('Enter');
  const details=page.getByRole('dialog',{name:'Battlefield · Support origin'});
  await expect(details.locator('[data-battlefield-instance]')).toHaveCount(3);
  await expect(details.getByRole('heading',{name:'Spirit Totem',exact:true})).toHaveCount(2);
  await expect(details.getByText('Goblin Firestarter · Fire Bomb')).toBeVisible();
  await expect(details.getByText(/2 Fire damage/)).toBeVisible();
  await expect(details.getByText(/Open Sightlines — ranged attacks/)).toBeVisible();
  await expect(details.getByRole('heading',{name:/Snare/})).toHaveCount(0);
  await page.keyboard.press('Escape');await expect(details).toBeHidden();
  await expect(mapBadge).toBeFocused();
  expect(await snapshot()).toEqual(before);
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#ascPhone1074').getByRole('button',{name:'Inspect 3 battlefield effects at Support origin'})).toBeVisible();
  await page.locator('#phoneLocationInfo1074').click();
  await page.locator('#phoneMoreBody1074').getByRole('button',{name:'Inspect 3 battlefield effects at Support origin'}).click();
  await expect(details).toBeVisible();
  const bounds=await details.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(390);
  await details.getByRole('button',{name:'Close'}).click();
  expect(await snapshot()).toEqual(before);
  if(!multi){
   await page.evaluate(()=>{
    const fire=g.enemyRules1074.pieces.find(piece=>piece.kind==='Fire');
    ascEnemyWorld1074.apply(g,{type:'removePiece',pieceId:fire.id});render();
   });
   await expect(page.locator('#phoneMoreBody1074').getByRole('button',{name:'Inspect 2 battlefield effects at Support origin'})).toBeVisible();
   expect(await snapshot()).toEqual(before);
  }
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Harvest Essence pays the chosen remote Servant, draws two and recovers one`,async({browser},info)=>{
 const room=await setup(browser,'harvestEssence',multi),[actor,peer]=room.pages;
 const viewGame=(game=g)=>{
  const hero=game.heroRuntimeStates.Mordren;
  return {actions:hero.actions,hp:hero.hp,hand:hero.hand.map(row=>row.uid),deck:hero.deck.map(row=>row.uid),
   discard:hero.discard.map(row=>row.uid),retired:game.boneRetired1071||[],
   bones:game.heroCreatedPieces3294.filter(piece=>piece.type==='bone').map(({id,locationKey,hp})=>({id,locationKey,hp}))};
 };
 const read=page=>page.evaluate(viewGame),prompts=[];
 const picker=actor.getByRole('dialog',{name:'Harvest Essence: choose a Bone Servant'});
 actor.removeAllListeners('dialog');
 actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 try{
  const before=await read(actor),[local,wounded,chosen]=before.bones,[card]=before.hand,[first,second,...rest]=before.deck;
  expect(before).toMatchObject({hp:4,actions:3,hand:[expect.stringContaining('H014-015')],discard:[],
   bones:[{locationKey:'0,0',hp:2},{locationKey:'3,0',hp:1},{locationKey:'3,0',hp:2}]});
  const button=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Harvest Essence · 1',exact:true});
  await button.click();
  const fullHealth=picker.getByRole('button',{name:'Harvest remote site'}).filter({hasText:'2 / 2 Health'});
  await expect(fullHealth).toBeVisible();
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await button.click();
  await fullHealth.click();
  const after={actions:2,hp:5,hand:[first,second],deck:rest,discard:[card],retired:[chosen.id],bones:[local,wounded]};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(after);
  expect(prompts).toEqual([]);
  if(peer){
   const reply=await actor.evaluate(()=>supportPackets.find(message=>
    message.type==='MECHANICS_COMMAND_ACK'&&message.data?.result?.cardId==='H014-015')?.data.result);
   expect(reply).toEqual({cardId:'H014-015',locationKey:'3,0',pieceId:chosen.id,cost:1,drawn:2,healed:1});
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
   expect(viewGame(saved)).toEqual(after);
   actor.removeAllListeners('dialog');
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Mordren');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>read(actor)).toEqual(after);
  await info.attach('harvest-essence-exact-sacrifice',{contentType:'application/json',body:JSON.stringify({before,after,prompts})});
 }finally{await room.close()}
});

for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: Grasping Dead pays exact copies and expires only after the rooted Enemy’s activation`,async({browser},info)=>{
 const room=await setup(browser,'graspingDead',multi),[actor,peer]=room.pages;
 const view=(game=g)=>{
  const hero=game.heroRuntimeStates.Mordren;
  const enemies=Object.entries(game.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>({
   key,name:enemy.name,hp:enemy.hp,conditions:enemy.conditions,rooted:enemy.statusDurations33628?.Rooted||null,
  })));
  return {actions:hero.actions,hand:hero.hand.map(row=>row.uid),discard:hero.discard.map(row=>row.uid),enemies};
 };
 const read=page=>page.evaluate(view),prompts=[];
 const buttons=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Grasping Dead · 1',exact:true});
 const picker=actor.getByRole('dialog',{name:'Grasping Dead: choose an Enemy'});
 actor.removeAllListeners('dialog');
 actor.on('dialog',dialog=>{prompts.push(dialog.message());return dialog.dismiss()});
 try{
  const before=await read(actor),[first,second]=before.hand;
  expect(before.actions).toBe(3);await expect(buttons).toHaveCount(2);
  await buttons.nth(1).click();
  const graspable=picker.getByRole('button',{name:'Graspable Spearman',exact:true});
  const warded=picker.getByRole('button',{name:'Warded Spearman',exact:true});
  await expect(graspable).toContainText('Support end');
  await expect(warded).toContainText('Support end');
  await expect(picker.getByRole('button',{name:/Hidden Spearman|Far Spearman/})).toHaveCount(0);
  await picker.getByRole('button',{name:'Cancel',exact:true}).click();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  await buttons.nth(1).click();
  await graspable.click();
  const rooted=before.enemies.map(enemy=>enemy.name==='Graspable Spearman'?{...enemy,conditions:['Rooted'],
   rooted:expect.objectContaining({sources:[expect.objectContaining({source:'H014-017',duration:'Until the end of its next activation.'})]})}:enemy);
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual({actions:2,hand:[first],discard:[second],enemies:rooted});
  await buttons.click();
  await warded.click();
  const paid={actions:1,hand:[],discard:[second,first],
   enemies:rooted.map(enemy=>enemy.name==='Warded Spearman'?{...enemy,conditions:[]}:enemy)};
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(paid);
  expect(prompts).toEqual([]);
  if(peer){
   const receipts=await actor.evaluate(()=>supportPackets.filter(message=>
    message.type==='MECHANICS_COMMAND_ACK'&&message.data?.result?.cardId==='H014-017').map(message=>message.data.result));
   expect(receipts).toMatchObject([{cost:1,locationKey:'2,0',distance:2,applied:true},
    {cost:1,locationKey:'2,0',distance:2,applied:false,protectionConsumed:'Ward'}]);
   const saved=JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game;
   expect(view(saved)).toEqual(paid);
   actor.removeAllListeners('dialog');
   await open(actor);
   await actor.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Mordren');if(!mpConnected())mpConnect()},room.code);
   await actor.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await expect.poll(()=>read(actor)).toEqual(paid);
  for(const page of room.pages)await page.evaluate(()=>{
   window.graspingActivation=[];
   for(const stage of ['enemyStart','enemyEnd']){
    const apply=ascStatus33627[stage];
    ascStatus33627[stage]=function(enemy){
     if(enemy.name!=='Graspable Spearman')return apply.apply(this,arguments);
     const position=()=>Object.entries(g.tiles).find(([,tile])=>tile.enemies.includes(enemy))?.[0];
     const before={rooted:ascStatusRules33627.has(enemy,'Rooted'),site:position()};
     const result=apply.apply(this,arguments);
     graspingActivation.push({stage,before,after:{rooted:ascStatusRules33627.has(enemy,'Rooted'),site:position()}});
     return result;
    };
   }
  });
  if(peer){await finish(actor,'Mordren');await finish(peer,'Aldric')}
  else await actor.evaluate(()=>endTurn());
  for(const page of room.pages)await page.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase');
  const observed=(await Promise.all(room.pages.map(page=>page.evaluate(()=>graspingActivation)))).flat();
  expect(observed).toEqual([
   {stage:'enemyStart',before:{rooted:true,site:'2,0'},after:{rooted:true,site:'2,0'}},
   {stage:'enemyEnd',before:{rooted:true,site:'2,0'},after:{rooted:false,site:'2,0'}},
  ]);
  for(const page of room.pages)expect((await read(page)).enemies.find(enemy=>enemy.name==='Graspable Spearman'))
   .toMatchObject({rooted:null,key:'2,0'});
  await info.attach('grasping-dead-exact-range-ward-and-expiry',{contentType:'application/json',
   body:JSON.stringify({before,paid,observed,prompts},null,2)});
 }finally{await room.close()}
});

test('Two clients: open Servant Assault target choices close when Mordren passes without consuming the card',async({browser})=>{
 const room=await setup(browser,'servantAssault',true),[actor,peer]=room.pages;
 const read=page=>page.evaluate(()=>{
  const hero=runtimeHeroState('Mordren');
  return {hand:hero.hand.map(card=>card.uid),discard:hero.discard.map(card=>card.uid),
   servants:ascBattlefieldSupport1071.pieces(g).map(piece=>piece.id),
   enemyHealth:g.tiles['0,0'].enemies.map(enemy=>enemy.hp)};
 });
 const picker=actor.getByRole('dialog',{name:'Servant Assault: choose a Bone Servant'});
 const attack=actor.getByRole('dialog',{name:'Servant Assault: choose an Enemy'});
 try{
  const before=await read(actor);
  await actor.locator('#runtimeHeroHand').getByRole('button',{name:'Servant Assault · 1',exact:true}).click();
  await picker.getByRole('button',{name:'Support origin'}).filter({hasText:'2 / 2 Health'}).click();
  await expect(attack).toBeVisible();
  await finish(actor,'Mordren');
  await peer.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Mordren);
  await expect(attack).toBeHidden();
  for(const page of room.pages)expect(await read(page)).toEqual(before);
  expect(await actor.evaluate(()=>supportPackets.filter(row=>row.data?.result?.cardId==='H014-005'))).toEqual([]);
 }finally{await room.close()}
});


for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ141 paid Spirit Snare marks the named Enemy for the next Oak Quarterstaff Attack`,async({browser},info)=>{
 test.setTimeout(90000);
 const outgoing=[];
 const observeOwner=multi?page=>page.on('websocket',socket=>{
  socket.on('framesent',frame=>{
   const payload=String(frame.payload);
   if(!payload.startsWith('{'))return;
   const packet=JSON.parse(payload);
   if(packet.type==='TURN_COMMAND'||packet.type==='COMBAT_COMMAND')outgoing.push(packet);
  });
 }):undefined;
 const room=await setup(browser,'eq141SpiritMark',multi,observeOwner),[actor,ally]=room.pages;
 const view=(game=g)=>{
  const asha=game.heroRuntimeStates.Asha;
  return {round:game.round,actions:asha.actions,weapon:game.equipped.Asha.Weapon,accessories:game.equipped.Asha.Accessory,
   hand:asha.hand.filter(card=>card.id==='H016-018').map(card=>card.uid),
   discard:asha.discard.filter(card=>card.id==='H016-018').map(card=>card.uid),
   mark:game.enemyRules1074?.receipts?.spiritMark1061?.Asha??null,
   enemies:Object.fromEntries(game.tiles['1,0'].enemies.map(enemy=>[enemy.name,{
    id:enemy.roomEnemyId3301||enemy.enemyUid1074||null,hp:enemy.hp,conditions:enemy.conditions||[],
   }]))};
 };
 const read=page=>page.evaluate(view);
 const check=async expected=>{
  for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);
 };
 const expectedDamage=(name,bonus)=>actor.evaluate(({name,bonus})=>{
  const game=structuredClone(g),enemy=game.tiles['1,0'].enemies.find(row=>row.name===name);
  const attack={isAttack:true,attackerId:'Asha',attackerKind:'hero',weaponAttack:true,melee:true,ranged:false,equipmentBasic1061:'EQ124'};
  const value=ascEnemyHeroAttack1074.resolve(game,'Asha',{key:'1,0'},{enemy}).attackValue;
  const withoutBonus=value-ascEnemyWorld1074.effectiveEnemyArmor(game,enemy,attack);
  return {withoutBonus,damage:Math.max(1,withoutBonus+bonus)};
 },{name,bonus});
 const snare=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Spirit Snare · 1',exact:true});
 const snareTarget=actor.getByRole('dialog',{name:'Spirit Snare: choose an Enemy',exact:true});
 const attackTargets=actor.getByRole('dialog',{name:'Choose attack target',exact:true});
 const errors=[];
 actor.on('pageerror',error=>errors.push(error.message));
 try{
  const marked='Marked Raider',unmarked='Unmarked Raider';
  // Materialize stable solo UIDs before the proof observes the same physical figures across load.
  await actor.evaluate(()=>ascEnemyWorld1074.all(g));
  const before=await read(actor),[cardUid]=before.hand;
  expect(before).toMatchObject({round:3,actions:3,weapon:'EQ124',accessories:expect.arrayContaining(['EQ141']),
   hand:[expect.stringMatching(/^H016-018/)],discard:[],mark:null,
   enemies:{[marked]:{hp:12,conditions:[]},[unmarked]:{hp:12,conditions:[]}}});
  await snare.click();
  await expect(snareTarget.getByRole('button',{name:/^Unmarked Raider at /})).toBeVisible();
  await snareTarget.getByRole('button',{name:/^Marked Raider at /}).click();
  const rooted=structuredClone(before);
  rooted.actions=2;rooted.hand=[];rooted.discard=[cardUid];rooted.enemies[marked].conditions=['Rooted'];
  rooted.mark={round:3,enemyId:rooted.enemies[marked].id,used:false};
  await check(rooted);
  const chooseAttack=async name=>{
   await actor.locator('#attack').click();
   await attackTargets.getByRole('button',{name,exact:true}).click();
  };
  const ordinary=await expectedDamage(unmarked,0);
  await chooseAttack(unmarked);
  const retained=structuredClone(rooted);
  retained.actions=1;retained.enemies[unmarked].hp-=ordinary.damage;
  await check(retained);
  if(ally){
   ally.removeAllListeners('dialog');await open(ally);
   await ally.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
   await ally.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await check(retained);
  const next=await expectedDamage(marked,1);
  expect(next.damage).toBe(Math.max(1,next.withoutBonus)+1);
  await chooseAttack(marked);
  const settled=structuredClone(retained);
  settled.actions=0;settled.enemies[marked].hp-=next.damage;settled.mark.used=true;
  await check(settled);
  let roomReceipts;
  if(ally){
   expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(settled);
   roomReceipts={
    paid:outgoing.filter(packet=>packet.type==='TURN_COMMAND'&&packet.data.reason==='equipment-basic-attack-payment').map(packet=>packet.data.delta),
    attacks:outgoing.filter(packet=>packet.type==='COMBAT_COMMAND').flatMap(packet=>packet.data.enemyEvents1074||[])
     .filter(event=>event.attack?.equipmentBasic1061==='EQ124'),
    snare:await actor.evaluate(()=>supportPackets.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
     packet.data?.result?.cardId==='H016-018')?.data.result),
   };
   expect(roomReceipts.paid).toEqual([-1,-1]);
   expect(roomReceipts.attacks).toHaveLength(2);
   expect(roomReceipts.attacks[0].enemyId).toBe(before.enemies[unmarked].id);
   expect(roomReceipts.attacks[0].attack.spiritMark1061).toBeUndefined();
   expect(roomReceipts.attacks[1]).toMatchObject({enemyId:before.enemies[marked].id,afterDamage:next.damage,
    attack:{spiritMark1061:{round:3,enemyId:before.enemies[marked].id,math:{minimum:1,withoutBonus:next.withoutBonus}}}});
   expect(roomReceipts.snare).toMatchObject({cardUid,cost:1,enemyId:before.enemies[marked].id,applied:true});
  }
  expect(errors).toEqual([]);
  await info.attach('eq141-spirit-mark-paid-basic',{body:JSON.stringify({mode:multi?'hosted':'solo',before,rooted,retained,settled,ordinary,next,roomReceipts,errors}),
   contentType:'application/json'});
 }finally{await room.close()}
});


for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: EQ141 Veyra Curse and paid Hexwood Attack combine three earned bonuses once`,async({browser},info)=>{
 test.setTimeout(90000);
 const outgoing=[];
 const observeOwner=multi?page=>page.on('websocket',socket=>socket.on('framesent',frame=>{
  const payload=String(frame.payload);if(payload.startsWith('{'))outgoing.push(JSON.parse(payload));
 })):undefined;
 const room=await setup(browser,'veyraTotem',multi,observeOwner),[actor,peer]=room.pages;
 const view=(game=g)=>{
  const veyra=game.heroRuntimeStates.Veyra,receipts=game.enemyRules1074?.receipts;
  return {actions:veyra.actions,weapon:game.equipped.Veyra.Weapon,accessories:game.equipped.Veyra.Accessory,
   oneCopiedCard:veyra.hand.filter(card=>card.id==='H013-009').map(card=>card.uid),
   discard:veyra.discard.filter(card=>card.id==='H013-009').map(card=>card.uid),
   spirit:receipts?.spiritMark1061?.Veyra??null,hex:receipts?.maleficHex1061??null,focus:receipts?.hexFocus1061?.Veyra?.round??null,
   enemies:Object.fromEntries(game.tiles['0,0'].enemies.map(enemy=>[enemy.name,{
    id:enemy.roomEnemyId3301||enemy.enemyUid1074||null,hp:enemy.hp,conditions:enemy.conditions||[],
   }]))};
 };
 const read=page=>page.evaluate(view);
 const check=async expected=>{for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);};
 const errors=[];
 actor.on('pageerror',error=>errors.push(error.message));
 const choose=actor.getByRole('dialog',{name:'Curse of Frailty: choose an Enemy',exact:true});
 const attacks=actor.getByRole('dialog',{name:'Choose attack target',exact:true});
 const card=actor.locator('#runtimeHeroHand').getByRole('button',{name:'Curse of Frailty · 1',exact:true});
 const basic=async name=>{await actor.locator('#attack').click();await attacks.getByRole('button',{name,exact:true}).click()};
 const marked='Marked Raider',other='Unmarked Raider';
 try{
  await actor.evaluate(()=>ascEnemyWorld1074.all(g));
  const before=await read(actor),[kept,played]=before.oneCopiedCard,enemyId=before.enemies[marked].id;
  expect(before).toMatchObject({actions:3,weapon:'EQ123',accessories:expect.arrayContaining(['EQ141']),
   oneCopiedCard:[expect.stringMatching(/^H013-009/),expect.stringMatching(/^H013-009/)],discard:[],spirit:null,hex:null,focus:null});
  expect(kept).not.toBe(played);
  await card.nth(1).click();
  await expect(choose.getByRole('button',{name:/^Unmarked Raider at /})).toBeVisible();
  await choose.getByRole('button',{name:/^Marked Raider at /}).click();
  const cast=structuredClone(before);
  cast.actions=2;cast.oneCopiedCard=[kept];cast.discard=[played];cast.enemies[marked].conditions=['Weakened'];
  cast.spirit={round:3,enemyId,used:false};cast.hex={round:3,enemyId,bonus:2,used:false};
  await check(cast);
  const ordinary=await actor.evaluate(name=>{
   const site=g.tiles['0,0'],target=site.enemies.find(enemy=>enemy.name===name);
   return {heroBase:ascHeroStats33628.get('Veyra',g.levels.Veyra).attack,weapon:equipmentAttack('Veyra'),
    location:site.id,locationBonus:locationRangedAttackModifier(site,site,'Veyra',true).mod,armor:effArmor(target)};
  },other);
  expect(ordinary).toEqual({heroBase:2,weapon:2,location:'L003',locationBonus:1,armor:1});
  const openingBasis=ordinary.heroBase+ordinary.weapon+ordinary.locationBonus-ordinary.armor;
  const markedDamage=openingBasis+1+2+1;
  await basic(other);
  const retained=structuredClone(cast);
  retained.actions=1;retained.enemies[other].hp-=openingBasis;
  await check(retained);
  if(peer){
   peer.removeAllListeners('dialog');await open(peer);
   await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
   await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await actor.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await check(retained);
  await basic(marked);
  const settled=structuredClone(retained);
  settled.actions=0;settled.enemies[marked].hp-=markedDamage;settled.spirit.used=true;settled.hex.used=true;settled.focus=3;
  await check(settled);
  let wire;
  if(peer){
   expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(settled);
   const receipts=outgoing.filter(row=>row.type==='COMBAT_COMMAND').flatMap(row=>row.data.enemyEvents1074||[]);
   const attack=receipts.find(row=>row.enemyId===enemyId&&row.attack?.spiritMark1061);
   const payment=outgoing.find(row=>row.type==='TURN_COMMAND'&&row.data.reason==='spirit-mark-attack-payment');
   expect(payment?.data.delta).toBe(-1);
   const plain=receipts.find(row=>row.enemyId===before.enemies[other].id&&row.attack?.weaponId==='EQ123');
   expect(plain).toMatchObject({incoming:openingBasis,afterDamage:openingBasis});
   expect(plain.attack.spiritMark1061).toBeUndefined();
   expect(plain.attack.hexFocus1061).toBeUndefined();
   expect(attack).toMatchObject({enemyId,incoming:openingBasis,afterDamage:markedDamage,attack:{weaponId:'EQ123',damageType:'Shadow',
    spiritMark1061:{round:3,enemyId,totemBonus:1,maleficBonus:2,math:{withoutBonus:openingBasis,minimum:1}},
    hexFocus1061:{round:3,withoutBonus:openingBasis+1+2,minimum:1}}});
   wire={payment:payment.data,plain,attack};
  }
  expect(errors).toEqual([]);
  await info.attach('veyra-carved-totem-paid-hexwood',{body:JSON.stringify({mode:multi?'hosted':'solo',before,cast,retained,settled,ordinary,openingBasis,markedDamage,wire,errors}),
   contentType:'application/json'});
 }finally{await room.close()}
});


for(const multi of [false,true])test(`${multi?'Two clients':'Solo'}: H013-009 Curse of Frailty pays one physical copy at two connections and expires at the target’s next activation`,async({browser},info)=>{
 test.setTimeout(90000);
 const room=await setup(browser,'veyraCurseDuration',multi),[owner,peer]=room.pages;
 const card=owner.locator('#runtimeHeroHand').getByRole('button',{name:'Curse of Frailty · 1',exact:true});
 const choose=owner.getByRole('dialog',{name:'Curse of Frailty: choose an Enemy',exact:true});
 const view=(game=g)=>{
  const veyra=game.heroRuntimeStates.Veyra;
  return {actions:veyra.actions,hand:veyra.hand.filter(card=>card.id==='H013-009').map(card=>card.uid),
   discard:veyra.discard.filter(card=>card.id==='H013-009').map(card=>card.uid),round:game.round,phase:game.phase,
   statuses:Object.values(game.tiles).flatMap(tile=>tile.enemies).map(enemy=>({name:enemy.name,conditions:enemy.conditions||[],
    curse:enemy.statusDurations33628?.Weakened?.sources?.map(({source,round,duration})=>({source,round,duration}))??null}))};
 };
 const read=page=>page.evaluate(view);
 const check=async expected=>{for(const page of room.pages)await expect.poll(()=>read(page)).toEqual(expected);};
 try{
  const before=await read(owner),[kept,played]=before.hand;
  expect(before.hand).toEqual([expect.stringMatching(/^H013-009/),expect.stringMatching(/^H013-009/)]);
  expect(kept).not.toBe(played);
  await card.nth(1).click();
  await expect(choose.getByRole('button',{name:/^Cursed Spearman at /})).toBeVisible();
  await expect(choose.getByRole('button',{name:/^(Hidden|Far|Blocked) Spearman at /})).toHaveCount(0);
  if(peer)await expect(peer.getByRole('dialog',{name:'Curse of Frailty: choose an Enemy',exact:true})).toHaveCount(0);
  await choose.getByRole('button',{name:'Cancel',exact:true}).click();
  await check(before);
  await card.nth(1).click();
  await choose.getByRole('button',{name:/^Cursed Spearman at /}).click();
  const paid=structuredClone(before);
  paid.actions--;paid.hand=[kept];paid.discard=[played];
  paid.statuses=paid.statuses.map(row=>row.name!=='Cursed Spearman'?row:{...row,conditions:['Weakened'],
   curse:[{source:'H013-009',round:3,duration:'Until the end of its next activation.'}]});
  await check(paid);
  let paidReceipt;
  if(peer){
   paidReceipt=await owner.evaluate(()=>supportPackets.find(packet=>packet.type==='MECHANICS_COMMAND_ACK'&&
    packet.data?.result?.cardId==='H013-009')?.data.result);
   expect(paidReceipt).toMatchObject({cardUid:played,cost:1,locationKey:'2,0',distance:2,applied:true});
   expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game)).toEqual(paid);
   peer.removeAllListeners('dialog');await open(peer);
   await peer.evaluate(code=>{lobbySetMultiplayerControls('remote',code,'Aldric');if(!mpConnected())mpConnect()},room.code);
   await peer.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
  }else await owner.evaluate(()=>{applySerializedGameState(serializableGameState());render()});
  await check(paid);
  for(const page of room.pages)await page.evaluate(()=>{
   window.veyraCurseActivation=[];
   for(const stage of ['enemyStart','enemyEnd']){
    const apply=ascStatus33627[stage];
    ascStatus33627[stage]=function(enemy){
     if(enemy.name!=='Cursed Spearman')return apply.apply(this,arguments);
     const has=()=>ascStatusRules33627.has(enemy,'Weakened'),before=has(),result=apply.apply(this,arguments);
     veyraCurseActivation.push({stage,before,after:has()});
     return result;
    };
   }
  });
  if(peer){
   expect(await owner.evaluate(()=>ascRoomTurn33618.end())).toBe(true);
   await peer.waitForFunction(()=>ascRoomTurn33618.state()?.passed?.Veyra===true);
   await finish(peer,'Aldric');
  }else await owner.evaluate(()=>endTurn());
  for(const page of room.pages)await page.waitForFunction(()=>g.round===4&&g.phase==='Hero Phase');
  const activation=(await Promise.all(room.pages.map(page=>page.evaluate(()=>veyraCurseActivation)))).flat();
  expect(activation).toEqual([{stage:'enemyStart',before:true,after:true},{stage:'enemyEnd',before:true,after:false}]);
  const after=await read(owner);
  expect(after.statuses.find(row=>row.name==='Cursed Spearman')).toMatchObject({conditions:[],curse:null});
  if(peer)expect(view(JSON.parse(fs.readFileSync(path.join(server.dir,room.code+'.json'),'utf8')).state.game).statuses
   .find(row=>row.name==='Cursed Spearman')).toMatchObject({conditions:[],curse:null});
  await info.attach('veyra-curse-owned-printed-duration',{body:JSON.stringify({mode:multi?'hosted':'solo',before,paid,paidReceipt,activation,after}),
   contentType:'application/json'});
 }finally{await room.close()}
});
