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
 return {card,body,g,choices,attacks,commands,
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
