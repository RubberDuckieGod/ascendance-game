'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const vm=require('node:vm');
const finaleRules=require('../public/healing-summons-rules-33627.js');
const finaleWorld=require('../public/enemy-world-v1074.js');

const source=path.join(__dirname,'../public/hero-card-parity-33611.js');
const runtime=fs.readFileSync(source,'utf8');
const makeTile=(name,enemyCount=1)=>({name,revealed:true,enemies:Array.from({length:enemyCount},(_,i)=>({name:name+' enemy '+(i+1),hp:7}))});

function lungingStrikeGame({answers=[],online=false,beforeChoice,onEntry,empty=false,weapon='EQ133'}={}){
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const take=(from,to)=>{
  const start=html.indexOf(from),end=html.indexOf(to,start+from.length);
  assert.ok(start>=0&&end>start,`Missing Lunging Strike runtime section: ${from}`);
  return html.slice(start,end);
 };
 const card={id:'H015-002',name:'Lunging Strike',uid:'physical-lunging-strike',cost:1,speed:'Action',category:'Attack'};
 const body={x:0,y:0,hp:9,actions:3,conditions:[],hand:[card],discard:[]};
 const tile=(id,name,edges,count)=>({id,...makeTile(name,count),traits:[],edges});
 const g={phase:'Hero Phase',round:1,activeHero:'Lucien',partyHeroes:['Lucien'],campaign:{currentQuest:'Q003',instanceId32537:'lunge'},
  heroRuntimeStates:{Lucien:body},equipped:{Lucien:{Weapon:weapon}},tiles:{
   '0,0':tile('L000','Origin',{E:true,S:true,N:true},0),
   '1,0':tile('L003','East road',{W:true},empty?0:2),
   '0,1':tile('L002','South road',{N:true},empty?0:1),
   '0,-1':tile('L001','Empty north road',{S:true},0),
  }};
 for(const [key,t] of Object.entries(g.tiles))t.enemies.forEach((en,i)=>{en.roomEnemyId3301=key+'-enemy-'+i});
 const trace=[],menus=[],log=[];
 const unit=()=>context.g.heroRuntimeStates.Lucien;
 const key=(x,y)=>`${x},${y}`;
 let declared;
 const context=vm.createContext({
  AbortController,g,mpMode:online?'remote':'local',mpRoom:'LUNGING',mpSocket:{},mpJoinReady:true,
  ascEnemyWorld1074:finaleWorld,ascHealingSummonsRules33627:finaleRules,ascStatusRules33627:finaleWorld.S,
  ascRoomTurn33618:{canTakeNormalAction:()=>true},controlledHero:()=> 'Lucien',mpConnected:()=>online,
  busy:()=>false,heroDefeated:()=>unit().hp<=0,mpCanControl:()=>true,heroActionCount:()=>unit().actions,
  st:unit,locKey:()=>key(unit().x,unit().y),extraCardActionCost32611:(_h,c)=>c.cost,
  livingEnemies:t=>t.enemies.filter(en=>en.hp>0),effArmor:()=>0,log:message=>log.push(message),
  takeHandAttackSelection:()=>declared,render(){},mpScheduleState(){},heroDisplayName:hero=>hero,
  prompt:()=>assert.fail('Lunging Strike must not request a browser number.'),
  discardExtraCard:(_h,c)=>unit().discard.push(...unit().hand.splice(unit().hand.indexOf(c),1)),
  enterHeroLocation:(_h,x,y)=>{Object.assign(unit(),{x,y});trace.push(`move:${key(x,y)}`);onEntry?.(context.g.tiles[key(x,y)]);},
  atk:(_h,_c,{en,key:target})=>{assert.equal(key(unit().x,unit().y),target);trace.push(`attack:${en.name}`);en.hp-=2;},
  playAgainstHandTargets(h,c,targets,site){
   declared={targets,site};
   return context.lunge(h,c)&&context.finish(h,c,c.cost);
  },
  ascGameChoice:{async choose({title,options,signal}){
   assert.equal(signal.aborted,false);
   menus.push({title,labels:options.map(row=>row.label),unchanged:[unit().x,unit().y,unit().actions,unit().hand[0]?.uid]});
   beforeChoice?.(title,context);
   const label=answers.shift();
   if(label===null)return null;
   const selection=options.find(row=>row.label===label);
   assert.ok(selection,`Expected the printed choice ${label}`);
   return selection.id;
  }},
 });
 context.window=context;
 vm.runInContext([
  'let pendingHandAttack=null;',take('function rowanAreaActionCost1061(', 'function renderExtraHand('),
  take(' function handAttackAvailable(', ' function sameHandAttackTarget('),
  take(' async function chooseHandAttackTarget(', ' async function chooseCappedHandTargets('),
  take(' function recordHandMove(', ' function moveOne('),take(' function finish(h,c,cost)', ' function resolveAction('),
  'function lunge(h,c){const id=c.id;',take("     if(id==='H015-002'){", "     if(['H012-007','H012-009','H015-009'].includes(id))"),'}',
 ].join('\n'),context);
 return {card,unit,trace,menus,log,play:()=>context.chooseHandLungingStrike('Lucien',unit().hand[0])};
}

test('H015-002 physical departure quote charges one shared Rubble surcharge and excludes stale or illegal declarations',()=>{
 const hero='Lucien',card={id:'H015-002',uid:'lunge-shared-rubble',name:'Lunging Strike',cost:1,speed:'Action',category:'Attack'};
 const unit={x:0,y:0,hp:8,actions:2,hand:[card],discard:[],conditions:[]};
 const start={id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  revealed:true,rubbleSearch:true,rubble1058:true,rubbleIntroducedDifficultTerrain1058:true,edges:{E:true},enemies:[]};
 const first={hp:6,name:'First Raider',roomEnemyId3301:'first',enemyUid1074:'first-local'};
 const second={hp:6,name:'Second Raider',roomEnemyId3301:'second',enemyUid1074:'second-local'};
 const g={phase:'Hero Phase',round:1,activeHero:hero,partyHeroes:[hero,'Aldric'],roomAuthority3300:{turnHero:hero},
  campaign:{currentQuest:'Q009',instanceId32537:'lunge-shared-rubble'},heroRuntimeStates:{Lucien:unit},
  tiles:{'0,0':start,'1,0':{id:'L003',name:'Road',revealed:true,edges:{W:true},enemies:[first,second]}}};
 finaleWorld.state(g);
 const request={cardUid:card.uid,tileKey:'1,0',enemyId:'second'};
 const before=JSON.stringify(g),quote=claim=>finaleRules.lungingStrikeRubblePlan1061(g,hero,{...request,...claim});
 const accepted=quote();
 assert.equal(accepted.card,card);
 assert.deepEqual(accepted.move.caveInDeparture,{from:'0,0',to:'1,0',location:'L018',cost:1,shared:true});
 assert.equal(accepted.terrainCost,0);
 assert.equal(accepted.totalCost,2);
 assert.equal(JSON.stringify(g),before);
 assert.match(quote({cardUid:'stale-physical-copy'}).error,/actual Lunging Strike/);
 assert.match(quote({tileKey:'2,0'}).error,/open connected revealed Location/);
 assert.match(quote({enemyId:'second-local'}).error,/visible Enemy/);
 unit.attackOnlyActions=1;
 assert.match(quote().error,/2 general Actions/);
 delete unit.attackOnlyActions;
 unit.actions=1;
 assert.match(quote().error,/2 general Actions/);
 unit.difficultPrepared=true;
 assert.equal(quote().totalCost,1);
 assert.equal(quote().move.caveInDeparture.waiver,'prepared');
 unit.difficultPrepared=false;
 unit.actions=3;
 start.rubbleIntroducedDifficultTerrain1058=false;
 assert.equal(quote().totalCost,3);
 start.rubbleIntroducedDifficultTerrain1058=true;
 unit.conditions=['Rooted'];
 assert.match(quote().error,/cannot Move while Rooted/);
 unit.conditions=[];
 second.conditions=['Hidden'];
 assert.match(quote().error,/visible Enemy/);
 delete second.conditions;
 g.roomAuthority3300.turnHero='Aldric';
 assert.match(quote().error,/Lucien’s Hero turn/);
 g.roomAuthority3300.turnHero=hero;
 start.edges.E={open:false};
 assert.match(quote().error,/open connected revealed Location/);
});

test('H015-002 requires both named choices before applying Move and one Basic Attack',async()=>{
 const expected=[0,0,3,'physical-lunging-strike'];
 for(const answers of [[null],['East road',null]]){
  const p=lungingStrikeGame({answers});
  assert.equal(await p.play(),false);
  assert.deepEqual(p.trace,[]);
  assert.equal(p.unit().hand[0],p.card);
  assert.equal(p.unit().actions,3);
  assert.deepEqual(p.unit().discard,[]);
  for(const menu of p.menus)assert.deepEqual(menu.unchanged,expected);
 }
 const p=lungingStrikeGame({answers:['East road','East road enemy 2'],online:true,beforeChoice(title,context){
  if(title.endsWith('an Enemy'))context.g=structuredClone(context.g);
 }});
 assert.equal(await p.play(),true);
 assert.deepEqual(p.trace,['move:1,0','attack:East road enemy 2']);
 assert.deepEqual(p.menus.map(menu=>Array.from(menu.labels)),[['East road','South road'],['East road enemy 1','East road enemy 2']]);
 assert.equal(p.unit().actions,2);
 assert.deepEqual(p.unit().hand,[]);
 assert.equal(p.unit().discard[0].uid,p.card.uid);
});

test('H015-002 keeps the card with no legal Enemy and commits only the Move if entry removes its declared Enemy',async()=>{
 const empty=lungingStrikeGame({empty:true});
 assert.equal(await empty.play(),false);
 assert.equal(empty.unit().actions,3);
 assert.deepEqual(empty.trace,[]);
 assert.deepEqual(empty.menus,[]);
 assert.match(empty.log[0],/no legal connected Location with an Enemy/);
 const p=lungingStrikeGame({answers:['East road','East road enemy 2'],onEntry(t){t.enemies.pop()}});
 assert.equal(await p.play(),true);
 assert.deepEqual(p.trace,['move:1,0']);
 assert.equal(p.unit().actions,2);
 assert.equal(p.unit().discard[0],p.card);
});

function game({id,name,cost,hero='Mordren',tiles={},bones={},links={},answers=[]}){
 const card={id,name,cost,uid:id+'-physical-copy',speed:'Action',category:id==='H014-006'?'Attack':'Signature'};
 const body={x:0,y:0,actions:3,hand:[card],discard:[]};
 const g={phase:'Hero Phase',round:1,campaign:{currentQuest:'Q003'},tiles,asc329:{bone:bones,used:{}}};
 const prompts=[],attacks=[];
 const neighborKeys=key=>links[key]||[];
 const coords=key=>{const [x,y]=key.split(',').map(Number);return {x,y}};
 const context=vm.createContext({
  g,ascStatusDefinitions33628:{rows:[]},ascStatusRules33627:{name:v=>v},setTimeout:fn=>fn(),
  document:{readyState:'complete',documentElement:{dataset:{}},querySelector:()=>null},
  controlledHero:()=>hero,runtimeHeroState:()=>body,heroPos:()=>({x:body.x,y:body.y}),
  heroDefeated:()=>false,livingEnemies:t=>(t?.enemies||[]).filter(e=>e.hp>0),
  neighbors:(x,y)=>neighborKeys(x+','+y).map(coords),
  graphDistance:(ax,ay,bx,by)=>{
   const origin=ax+','+ay,target=bx+','+by,visited=new Set([origin]),queue=[[origin,0]];
   while(queue.length){
    const [key,distance]=queue.shift();
    if(key===target)return distance;
    for(const next of neighborKeys(key))if(!visited.has(next)){visited.add(next);queue.push([next,distance+1])}
   }
   return Infinity;
  },
  enterHeroLocation:(_hero,x,y)=>{body.x=x;body.y=y;return false},
  runtimeHeroAttackEnemy:(_hero,_card,target,bonus)=>{attacks.push({target:target.en.name,bonus});return false},
  playExtraCard:()=>{throw Error('The wrong card branch was used.')},
  prompt:text=>{prompts.push(text);return answers.shift()??null},
  confirm:()=>false,
  discardExtraCard:(_hero,played)=>{const index=body.hand.indexOf(played);assert.ok(index>=0);body.discard.push(...body.hand.splice(index,1))}
 });
 vm.runInContext(runtime,context,{filename:source});
 return {card,body,g,prompts,attacks,context,play:()=>context.playExtraCard(card)};
}

function finaleGame({tiles,links,answers=[],beforeChoice}){
 const card={id:'H015-020',name:'Perfect Finale',uid:'finale-physical-copy',cost:3,speed:'Action',category:'Signature'};
 const body={x:0,y:0,hp:9,actions:3,conditions:[],hand:[card],discard:[]};
 const g={phase:'Hero Phase',round:1,activeHero:'Lucien',partyHeroes:['Lucien'],heroRuntimeStates:{Lucien:body},
  campaign:{currentQuest:'Q003'},tiles};
 for(const [key,tile] of Object.entries(tiles)){
  tile.edges={};tile.visited=true;tile.traits=[];
  const [x,y]=key.split(',').map(Number);
  for(const next of links[key]||[]){
   const [nx,ny]=next.split(',').map(Number);
   const direction=nx>x?'E':nx<x?'W':ny>y?'S':'N';
   tile.edges[direction]=true;
  }
 }
 finaleWorld.state(g);
 const choices=[],attacks=[],commands=[];
 function element(){
  return {children:[],dataset:{},style:{},appendChild(child){child.parentElement=this;this.children.push(child);return child},
   replaceChildren(){this.children=[]},remove(){const children=this.parentElement.children;children.splice(children.indexOf(this),1)},
   querySelector(selector){return find(this,row=>row.id===selector.slice(1))}};
 }
 function find(node,accept){
  for(const child of node.children){if(accept(child))return child;const nested=find(child,accept);if(nested)return nested}
 }
 const layout=element(),attack=element();attack.id='attack';layout.appendChild(attack);
 const document={readyState:'complete',querySelectorAll:()=>[],createElement:element,getElementById:id=>layout.querySelector('#'+id)};
 const context=vm.createContext({
  g,document,AbortController,setInterval,clearInterval,ascHealingSummonsRules33627:finaleRules,
  ascMechanicsRules33621:{action(){throw Error('The wrong mechanics branch was used.')}},
  ascMechanics33621:{async command(op,args,h){
   const choice=JSON.parse(JSON.stringify(args));commands.push({op,choice,h});
   return context.ascMechanicsRules33621.action(g,h,op,choice);
  }},
  controlledHero:()=> 'Lucien',mpCanControl:()=>true,mpMode:'local',mpRoom:'',pLoc:null,pSearch:null,pEnc:null,
  setTimeout:fn=>fn(),render(){},mpScheduleState(){},mpHandleMessage(){},busy:()=>false,passHero32521(){},log(){},
  playExtraCard(){throw Error('The wrong card branch was used.')},
  ascGameChoice:{async choose({title,options,signal}){
   assert.equal(signal.aborted,false);
   choices.push(title);
   beforeChoice?.(body);
   const label=answers.shift();
   if(label==null)return null;
   const option=options.find(entry=>entry.label===label);
   assert.ok(option,`Expected a choice labeled ${label}`);
   return option.id;
  }},
  runtimeHeroAttackEnemy:(_hero,_card,{en},bonus)=>{attacks.push({target:en.name,bonus});return false}
 });
 context.window=context;
 const filename=path.join(__dirname,'../public/healing-summons-runtime-33627.js');
 vm.runInContext(fs.readFileSync(filename,'utf8'),context,{filename});
 return {card,body,g,choices,attacks,commands,render:()=>context.render(),
  controlAs:hero=>{context.controlledHero=()=>hero},
  play:(physical=card)=>context.playExtraCard(physical),
  control:predicate=>find(layout,predicate)};
}

const legion={id:'H014-006',name:'Bone Legion',cost:2};
const line={'0,0':['1,0'],'1,0':['0,0','2,0'],'2,0':['1,0']};

test('Bone Legion resolves each eligible Servant at a revealed own or reciprocal connected Location and excludes two-connection and closed-edge tiles',()=>{
 const tiles={'0,0':makeTile('Own'),'1,0':makeTile('Connected'),'2,0':makeTile('Two away'),'0,1':makeTile('Closed edge')};
 const bones={'0,0':1,'1,0':2,'2,0':1,'0,1':1};
 const p=game({...legion,tiles,bones,links:line});
 assert.equal(p.play(),true);
 assert.deepEqual(Object.values(tiles).map(t=>t.enemies[0].hp),[5,3,7,7]);
 assert.equal(p.body.actions,1);
 assert.deepEqual(p.body.discard,[p.card]);
 assert.deepEqual(p.g.asc329.bone,bones);
});

test('Bone Legion with only distant or face-down Servants leaves Health, held card and Actions intact',()=>{
 const tiles={'0,0':makeTile('Own',0),'1,0':{...makeTile('Face down'),faceDown:true},'2,0':makeTile('Two away')};
 const p=game({...legion,tiles,bones:{'1,0':1,'2,0':1},links:line});
 const before=JSON.stringify(p.g);
 assert.equal(p.play(),false);
 assert.equal(JSON.stringify(p.g),before);
 assert.equal(p.body.actions,3);
 assert.deepEqual(p.body.hand,[p.card]);
 assert.deepEqual(p.body.discard,[]);
});

test('Death Unbound retains its printed battlefield scope',()=>{
 const tiles={'0,0':makeTile('Own',0),'1,0':makeTile('Connected',0),'2,0':makeTile('Two away')};
 const p=game({id:'H014-020',name:'Death Unbound',cost:3,tiles,bones:{'2,0':1},links:line});
 assert.equal(p.play(),true);
 assert.equal(tiles['2,0'].enemies[0].hp,4);
 assert.deepEqual(p.body.discard,[p.card]);
 assert.equal(p.g.asc329.used['Q003:H014-020'],true);
});

for(const pathState of ['canceled','missing','blocked']){
 test('Perfect Finale '+pathState+' first movement preserves the physical card, Actions and Quest use',async()=>{
  const tiles={'0,0':makeTile('Origin',0),'1,0':makeTile('East'),'0,1':makeTile('South')};
  const links=pathState==='missing'?{}:{'0,0':['1,0','0,1'],'1,0':['0,0'],'0,1':['0,0']};
  const p=finaleGame({tiles,links,answers:[pathState==='blocked'?'East':null],
   beforeChoice:pathState==='blocked'?body=>body.conditions.push('Rooted'):undefined});
  const result=await p.play();
  if(pathState==='canceled')assert.equal(result.cancelled,true);
  else assert.match(result.error,/legal connected revealed Location|No eligible Perfect Finale Move/);
  assert.equal(p.choices.length,pathState==='missing'?0:1);
  assert.equal(p.commands.length,pathState==='blocked'?1:0);
  assert.deepEqual([p.body.x,p.body.y,p.body.actions],[0,0,3]);
  assert.deepEqual(p.body.hand,[p.card]);
  assert.deepEqual(p.body.discard,[]);
  assert.equal(p.g.asc329?.used?.['Q003:H015-020'],undefined);
  assert.equal(finaleRules.perfectFinaleReceipt(p.g,'Lucien'),null);
  assert.deepEqual(p.attacks,[]);
 });
}

test('Perfect Finale commits one paid use after first movement and permits stopping before the optional second move',async()=>{
 const tiles={'0,0':makeTile('Origin',0),'1,0':makeTile('East'),'2,0':makeTile('East again')};
 const p=finaleGame({tiles,links:line,answers:['East']});
 const paid=await p.play();
 assert.equal(paid.cost,3);
 assert.deepEqual([p.body.x,p.body.y,p.body.actions],[1,0,0]);
 assert.deepEqual(p.body.discard,[p.card]);
 const attack=p.control(button=>button.textContent==='Attack East enemy 1');
 assert.ok(attack);assert.equal(attack.disabled,false);attack.onclick();
 assert.deepEqual(p.attacks,[{target:'East enemy 1',bonus:3}]);
 assert.equal(finaleRules.perfectFinaleReceipt(p.g,'Lucien').steps,1);
 const finish=p.control(button=>button.id==='finishPerfectFinale1061');
 assert.ok(finish);assert.equal(finish.disabled,false);await finish.onclick();
 assert.equal(finaleRules.perfectFinaleReceipt(p.g,'Lucien'),null);
 assert.deepEqual([p.body.x,p.body.y,p.body.actions],[1,0,0]);
 assert.equal(p.g.asc329.used['Q003:H015-020'],true);
 p.body.actions=3;
 p.body.hand=[{...p.card,uid:'new-held-copy'}];
 assert.match((await p.play(p.body.hand[0])).error,/already been used this Quest/);
 assert.equal(p.body.actions,3);
 assert.equal(p.body.hand.length,1);
 assert.equal(p.body.discard.length,1);
 assert.equal(p.commands.length,2);
});

test('EQ011 Heavy Swing blocks the single-Action Lunging Strike before choosing its free Move',async()=>{
 const play=lungingStrikeGame({weapon:'EQ011'});
 const before=JSON.stringify(play.unit());
 assert.equal(await play.play(),false);
 assert.equal(JSON.stringify(play.unit()),before);
 assert.deepEqual(play.menus,[]);
 assert.deepEqual(play.trace,[]);
 assert.deepEqual(play.log,['Greatsword of the Vanguard — Heavy Swing prevents this free Move linked to the Attack.']);
});

test('EQ011 Heavy Swing checks the weapon and exact attack-linked Move',()=>{
 const g={heroRuntimeStates:{Lucien:{conditions:[]}},equipped:{Lucien:{Weapon:'EQ011'}}};
 const quote=source=>finaleWorld.S.vanguardFreeMoveError1061(g,'Lucien',source);
 assert.match(quote('H001-002'),/Heavy Swing/);
 assert.match(quote('H015-002'),/Heavy Swing/);
 assert.equal(quote('H001-005'),null);
 assert.equal(quote(),null);
 g.heroRuntimeStates.Lucien.conditions=['Disarmed'];
 assert.equal(quote('H015-002'),null);
 g.heroRuntimeStates.Lucien.conditions=[];
 g.equipped.Lucien.Weapon='EQ003';
 assert.equal(quote('H001-002'),null);
 assert.equal(quote('H015-002'),null);
});


test('Passing Strike automatically opens the current owner’s named Move once after the paid Attack',async()=>{
 const p=finaleGame({tiles:{'0,0':makeTile('Origin',0),'1,0':makeTile('East road',0)},
  links:{'0,0':['1,0'],'1,0':['0,0']},answers:['East road']});
 const played={id:'H015-006',uid:'passing-strike-already-paid',name:'Passing Strike',cost:1};
 p.body.actions=0;
 p.body.hand=[];
 p.body.discard=[played];
 p.g.equipped={Lucien:{Weapon:'EQ003'}};
 const offer=finaleRules.offerAttackMoveCard1061(p.g,'Lucien',played.id,played.uid,'paid-attack-1');
 assert.ok(offer);
 p.controlAs('Aldric');p.render();
 await new Promise(setImmediate);
 assert.deepEqual(p.choices,[]);
 assert.equal(finaleRules.passiveChoices(p.g,'Lucien')[0].id,offer.id);
 p.controlAs('Lucien');p.render();p.render();
 await new Promise(setImmediate);
 assert.deepEqual(p.choices,['Passing Strike: choose a connected revealed Location']);
 assert.deepEqual(p.commands,[{op:'RESOLVE_HEAL_PASSIVE',choice:{choiceId:offer.id,tileKey:'1,0',entryChoices:{Lucien:{}}},h:'Lucien'}]);
 assert.equal(p.body.x,1);
 assert.equal(p.body.actions,0);
 assert.deepEqual(p.body.discard,[played]);
});

test('H015-006 applies one printed Attack before Armor and H008-002 keeps a connected decoy out of range',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const section=(from,to)=>{
  const start=html.indexOf(from),end=html.indexOf(to,start+from.length);
  assert.ok(start>=0&&end>start,`Expected the runtime section ${from}`);
  return html.slice(start,end);
 };
 const stats=require('../public/hero-reference-33628.js'),gear=require('../public/enemy-hero-attack-v1074.js');
 const cards=require('../audit/catalog.json')['Hero Deck Cards'];
 const card=id=>{
  const row=cards.find(row=>row['Card ID']===id);
  return {id,name:row.Name,rules:row['Rules Text'],range:row['Target Range'],category:row.Category,traits:row.Traits};
 };
 const unit={x:0,y:0,hp:9,actions:3,conditions:[]},make=name=>({...finaleWorld.C.get('E001'),enemyId:'E001',name,hp:12,max:12,armor:1,conditions:[]});
 const target=make('Selected Raider'),other=make('Other local Raider'),decoy=make('Connected decoy');
 const tiles={'0,0':{id:'L001',edges:{E:true},enemies:[target,other]},'1,0':{id:'L003',edges:{W:true},enemies:[decoy]}};
 const g={tiles,round:2,phase:'Hero Phase',activeHero:'Lucien',partyHeroes:['Lucien','Cassian'],
  equipped:{Lucien:{Weapon:'EQ003'},Cassian:{Weapon:'EQ045'}},heroRuntimeStates:{Lucien:unit,Cassian:{...unit}}};
 const logs=[];
 const context=vm.createContext({g,HERO_RUNTIME_DATA:{Lucien:{baseAttack:stats.get('Lucien',1).attack}},
  key:(x,y)=>`${x},${y}`,graphDistance:(x,y,tx,ty)=>Math.abs(tx-x)+Math.abs(ty-y),
  livingEnemies:tile=>tile.enemies.filter(enemy=>enemy.hp>0),runtimeHeroState:h=>g.heroRuntimeStates[h],
  equipmentById:id=>gear.equipment[id],ensureLootState(){},heroHasCondition:(h,status)=>finaleWorld.S.has(g.heroRuntimeStates[h],status),
  effArmor:enemy=>finaleWorld.effectiveEnemyArmor(g,enemy),log:line=>logs.push(line),
  ascHealingSummonsRules33627:finaleRules,ascStatusRules33627:finaleWorld.S});
 context.window=context;
 vm.runInContext([
  section('function equippedDefinitions(', 'function equipmentArmor('),section('function extraBaseAttack(', 'function extraArmor('),
  section('function extraAttack(', 'function runtimeHeroMove('),section('function runtimeHeroAttackEnemy(', 'function heroesAt('),
  section('function caveCardRange(', 'function extraLocationTargets('),
  'function atk(h,c,q,bonus,ignore){return runtimeHeroAttackEnemy(h,c,q,bonus,ignore)}',
  'function resolvePassing(h,c,q){const id=c.id;let b=0,ignore=0;',
  section("     const fixed={'H011-001':2",'     if(ar.damage>0){'),'return ar;}',
 ].join('\n'),context);
 const attack=card('H015-006'),rapier=card('H008-002');
 assert.equal(context.extraAttack('Lucien'),5);
 assert.equal(context.resolvePassing('Lucien',attack,{en:target,t:tiles['0,0']}),false);
 assert.equal(target.hp,7);
 assert.deepEqual(logs,['Passing Strike: Lucien Attack 6 − Selected Raider Armor 1 = 5 damage.']);
 assert.equal(finaleRules.attackMoveCardDestinations1061(g,'Lucien',attack.id).length,0);
 assert.equal(context.equipmentAttack('Cassian'),2);
 assert.deepEqual(Array.from(context.extraLegalEnemyTargets('Cassian',rapier),({en})=>en.name),['Selected Raider','Other local Raider']);
 assert.equal(decoy.hp,12);
});
