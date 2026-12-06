const {test}=require('node:test');
const assert=require('node:assert/strict');
const H=require('../public/healing-summons-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const copy=value=>JSON.parse(JSON.stringify(value));

function game(){
 return {
  round:1,phase:'Hero Phase',partyHeroes:['Elara','Aldric'],hero:{x:1,y:0},hp:7,heroConditions:[],
  campaign:{instanceId32537:'rosary-fixture',currentQuest:'Q003',questAttempt:1},
  equipped:{Elara:{Accessory:['EQ105']},Aldric:{Accessory:[]}},inventory:{Elara:[],Aldric:[]},
  heroRuntimeStates:{Elara:{x:0,y:0,hp:5,maxHp:10,actions:3,conditions:[],hand:[],discard:[],statusActivation33627:{start:'turn-one'}}},
  tiles:{'0,0':{id:'L001',name:'Origin',edges:{E:true},enemies:[]},'1,0':{id:'L003',name:'Destination',edges:{W:true},enemies:[]}},
 };
}
function worn(game){return game.heroRuntimeStates.Elara}
function move(game,to){
 const [x,y]=to.split(',').map(Number),actor=worn(game),from=`${actor.x},${actor.y}`;
 actor.x=x;actor.y=y;
 assert.equal(W.heroMoved(game,'Elara',from),true);
}

test('Prayer of Shelter recovers 1 on actual entry once per wearer per Round across save and new activations',()=>{
 const g=game();g.tiles['1,0'].traits=['Consecrated'];
 move(g,'1,0');assert.equal(worn(g).hp,6);assert.equal(worn(g).prayerOfShelter1061.round,1);
 const saved=copy(g);
 move(saved,'0,0');worn(saved).statusActivation33627.start='extra-turn-one';
 move(saved,'1,0');assert.equal(worn(saved).hp,6);
 assert.equal(H.prayerOfShelter(saved,'Elara','0,0'),0);
 saved.round=2;move(saved,'0,0');move(saved,'1,0');assert.equal(worn(saved).hp,7);
 assert.equal(worn(saved).prayerOfShelter1061.round,2);
});

test('Prayer of Shelter checks the currently worn Accessory, revealed destination, recovery restrictions and Health cap',()=>{
 for(const mode of ['carried','status','unrevealed','noRecovery','full','dead']){
  const g=game(),actor=worn(g),tile=g.tiles['1,0'];tile.traits=['Consecrated'];
  if(mode==='carried'){g.equipped.Elara.Accessory=[];g.inventory.Elara=[{id:'EQ105',qty:1}]}
  if(mode==='status'){tile.traits=[];actor.conditions.push('Consecrated')}
  if(mode==='unrevealed')tile.revealed=false;
  if(mode==='noRecovery')actor.noHealUntilTurnEnd=true;
  if(mode==='full')actor.hp=actor.maxHp;
  if(mode==='dead')g.campaign.heroFates={Elara:{status:'Dead'}};
  const hp=actor.hp;move(g,'1,0');assert.equal(actor.hp,hp,mode);
 }
});

test('Prayer of Shelter follows a genuine forced entry and cannot exceed the per-Round use on the card movement hook',()=>{
 const g=game();g.tiles['1,0'].traits=['Consecrated'];
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Elara',toKey:'1,0',forced:true}),true);
 assert.equal(worn(g).hp,6);
 H.entryPassives(g,['Elara'],'1,0');assert.equal(worn(g).hp,6);
});

test('Wings of Mercy creates ground after moving and triggers exactly one recovery for its wearer',()=>{
 const g=game(),actor=worn(g);
 actor.hand=[{id:'H003-017',uid:'wings',name:'Wings of Mercy'}];
 const plan={cardId:'H003-017',cardUid:'wings',tileKey:'1,0',mode:'heal',healHero:'Aldric'};
 const result=H.playCard(g,'Elara',plan,{commandId:'wings-1'});
 assert.equal(result.error,undefined);assert.equal(actor.hp,6);assert.equal(g.hp,9);
 assert.equal(actor.actions,1);assert.equal(actor.discard[0].uid,'wings');
 assert.equal(g.tiles['1,0'].consecratedAuthority33627.cardId,'H003-017');
 assert.equal(H.expireOnHeroStart(g,'Elara',{token:'turn-two'}).expired,1);
 assert.equal(H.consecrated(g,'1,0'),false);
});

for(const [cardId,total] of [['H003-004',2],['H003-006',1]])test(`${cardId} only Consecrates on positive Attack damage and applies the printed source-specific Rosary recovery`,()=>{
 const g=game(),target={id:'E001',roomEnemyId3301:'raider',name:'Goblin Raider',hp:6,max:6,conditions:[]};
 g.tiles['0,0'].enemies.push(target);
 const attack={attackerId:'Elara',attackerKind:'hero',isAttack:true},options={consecrationCard33627:cardId};
 W.damageEnemy(g,target,0,attack,options);assert.equal(worn(g).hp,5);assert.equal(H.consecrated(g,'0,0'),false);
 W.damageEnemy(g,target,1,{...attack,isAttack:false},options);assert.equal(worn(g).hp,5);assert.equal(H.consecrated(g,'0,0'),false);
 const resolved=W.damageEnemy(g,target,1,attack,options);
 assert.equal(resolved.consecrated,true);assert.equal(worn(g).hp,5+total);
 assert.equal(g.tiles['0,0'].consecratedAuthority33627.cardId,cardId);
 W.damageEnemy(g,target,1,attack,options);assert.equal(worn(g).hp,5+total);
});

test('Prayer of Shelter retains legitimate legacy/round receipts and refuses unrelated raw snapshot marks or ground',()=>{
 const g=game(),untrusted=copy(g),actor=worn(untrusted);
 actor.prayerOfShelter1061={scope:JSON.stringify(['rosary-fixture','Q003',1,0]),round:1};
 untrusted.tiles['0,0'].consecratedAuthority33627={active:true,id:'forged',cardId:'H003-004'};
 untrusted.tiles['1,0'].consecratedUntilRound=10;
 H.preserveCanonical(g,untrusted);
 assert.equal(actor.prayerOfShelter1061,undefined);assert.equal(H.consecrated(untrusted,'0,0'),false);
 assert.equal(H.consecrated(untrusted,'1,0'),false);
 worn(g).equipmentLoot33612={'eq105:round':1};
 g.tiles['1,0'].consecratedUntilRound=2;
 H.preserveCanonical(g,untrusted);move(untrusted,'1,0');
 assert.equal(actor.hp,5);assert.equal(actor.prayerOfShelter1061.round,1);
 untrusted.round=2;move(untrusted,'0,0');move(untrusted,'1,0');assert.equal(actor.hp,6);
});
