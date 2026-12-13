'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/healing-summons-rules-33627.js');
const S=require('../public/status-rules-33627.js');

function card(id,uid=id){return {id,uid,cost:1,speed:'Action',name:R.CARDS[id]?.name||'Hero card'}}
function fixture({level=1}={}){
 return {round:3,phase:'Hero Phase',activeHero:'Seraphine',partyHeroes:['Seraphine','Aldric','Lyra'],
  tiles:{'0,0':{id:'L001',edges:{E:true},enemies:[]},'1,0':{id:'L003',edges:{W:true},enemies:[]}},
  campaign:{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'},heroFates:{}},
  levels:{Seraphine:level,Aldric:1,Lyra:1},hero:{x:0,y:0},hp:10,maxHp:12,conditions:[],
  seraphine:{x:0,y:0,hp:7,maxHp:11,actions:3,conditions:[]},lyra:{x:1,y:0,hp:5,maxHp:8,conditions:[]},
  seraphineHand:[card('H006-009','lay-a'),card('H006-009','lay-b'),card('H006-011','oath-a'),
   card('H006-011','oath-b'),card('H006-012','aura')],seraphineDeck:[card('H006-001','top')],seraphineDiscard:[]};
}
function play(g,id,uid,extra={}){return R.playCard(g,'Seraphine',{cardId:id,cardUid:uid,...extra})}
const names=cards=>cards.map(({uid})=>uid);

test('Seraphine support H006-009 pays the selected copy and recovers the eligible local Hero',()=>{
 const g=fixture();
 assert.match(play(g,'H006-009','lay-b',{targetHero:'Lyra'}).error,/eligible Hero in Seraphine’s Location/);
 assert.match(play(g,'H006-009','unknown',{targetHero:'Aldric'}).error,/actual Lay on Hands/);
 g.activeHero='Aldric';
 assert.match(play(g,'H006-009','lay-b',{targetHero:'Aldric'}).error,/owner’s turn/);
 g.activeHero='Seraphine';g.seraphine.attackOnlyActions=3;
 assert.match(play(g,'H006-009','lay-b',{targetHero:'Aldric'}).error,/general Action/);
 assert.equal(g.seraphineHand.length,5);assert.equal(g.hp,10);
 g.seraphine.attackOnlyActions=0;
 const heal=play(g,'H006-009','lay-b',{targetHero:'Aldric'});
 assert.deepEqual([heal.cost,heal.cardUid,heal.targetHero,heal.healed], [1,'lay-b','Aldric',2]);
 assert.deepEqual([g.hp,g.lyra.hp,g.seraphine.hp,g.seraphine.actions],[12,5,7,2]);
 assert.equal(S.has(g.seraphine,'Guarded'),true);
 assert.deepEqual(names(g.seraphineHand),['lay-a','oath-a','oath-b','aura']);
 assert.deepEqual(names(g.seraphineDiscard),['lay-b']);
 g.seraphine.conditions.push('Diseased');
 assert.equal(play(g,'H006-009','lay-a',{targetHero:'Seraphine'}).healed,1);
 assert.equal(g.seraphine.hp,8);
});

test('Seraphine support H006-009 respects the printed level changes to recovery after an allied heal',()=>{
 for(const [level,expectedHp,allyGuarded] of [[1,7,false],[2,7,true],[3,8,true],[4,8,false],[5,8,true]]){
  const g=fixture({level});g.seraphine.conditions=['Guarded'];
  const healed=play(g,'H006-009','lay-a',{targetHero:'Aldric'});
  assert.equal(healed.healed,2,`level ${level}`);
  assert.equal(g.seraphine.hp,expectedHp,`level ${level}`);
  assert.equal(S.has(g,'Guarded'),allyGuarded,`level ${level}`);
  assert.equal(g.seraphine.oathboundRound,3,`level ${level}`);
 }
});

test('Seraphine support H006-011 grants Guarded and then draws from her physical deck',()=>{
 const g=fixture();
 assert.match(play(g,'H006-011','oath-b',{targetHero:'Aldric'}).error,/no separate target/);
 const first=play(g,'H006-011','oath-b');
 assert.deepEqual([first.cost,first.cardUid,first.guarded,first.drawn],[1,'oath-b',true,1]);
 assert.deepEqual(names(g.seraphineHand),['lay-a','lay-b','oath-a','aura','top']);
 assert.deepEqual(names(g.seraphineDiscard),['oath-b']);
 const second=play(g,'H006-011','oath-a');
 assert.deepEqual([second.cardUid,second.guarded,second.drawn],['oath-a',true,1]);
 assert.equal(g.seraphine.conditions.filter(c=>S.name(c)==='Guarded').length,1);
 assert.equal(g.seraphineHand.at(-1).uid,'oath-b');
 assert.deepEqual(names(g.seraphineDiscard),['oath-a']);
 assert.equal(g.seraphine.actions,1);assert.equal(S.has(g,'Guarded'),false);
});

test('Seraphine support H006-012 earns Aura for the original local Heroes until the next Seraphine start',()=>{
 const g=fixture();
 g.conditions=['Inspired'];S.recordApplication(g,'Inspired',{source:'other-printed-Inspired',round:3});
 S.heroStart(g,'Seraphine',{token:'seraphine-3'});
 const result=play(g,'H006-012','aura');
 assert.deepEqual([result.cost,result.cardUid,result.inspired],[1,'aura',['Seraphine','Aldric']]);
 assert.equal(S.has(g.lyra,'Inspired'),false);
 assert.match(play(g,'H006-012','aura').error,/actual Aura of Courage/);
 g.hero.x=1;g.round=4;S.expireRound(g,3);S.heroStart(g,'Aldric',{token:'aldric-4'});
 assert.equal(S.has(g.seraphine,'Inspired'),true);
 assert.equal(g.statusDurations33628.Inspired.sources.some(source=>source.source==='H006-012'),true);
 S.heroStart(g,'Seraphine',{token:'seraphine-4'});
 assert.equal(S.has(g.seraphine,'Inspired'),false);
 assert.equal(S.has(g,'Inspired'),true);
 assert.equal(g.statusDurations33628.Inspired.sources.some(source=>source.source==='H006-012'),false);
 assert.deepEqual(names(g.seraphineDiscard),['aura']);
});


test('Seraphine support Aura reaches a Downed Hero and Lay on Hands revives them without granting Actions',()=>{
 const g=fixture();
 g.hp=0;g.actions=0;
 g.lyra.x=0;g.lyra.hp=0;
 g.campaign.heroFates={Aldric:{status:'Downed'},Lyra:{status:'Dead'}};
 S.heroStart(g,'Seraphine',{token:'seraphine-3'});
 assert.match(play(g,'H006-009','lay-b',{targetHero:'Lyra'}).error,/eligible Hero/);
 const aura=play(g,'H006-012','aura');
 assert.deepEqual(aura.inspired,['Seraphine','Aldric']);
 assert.equal(S.has(g,'Inspired'),true);
 assert.equal(S.has(g.lyra,'Inspired'),false);
 assert.equal(g.hp,0);assert.equal(g.campaign.heroFates.Aldric.status,'Downed');
 const healed=play(g,'H006-009','lay-b',{targetHero:'Aldric'});
 assert.deepEqual([healed.healed,healed.revived,g.hp,g.actions,g.campaign.heroFates.Aldric.status],[2,true,2,0,'Active']);
 assert.equal(g.campaign.heroFates.Lyra.status,'Dead');
 assert.equal(S.has(g,'Inspired'),true);
 assert.deepEqual(names(g.seraphineDiscard),['aura','lay-b']);
 assert.deepEqual(names(g.seraphineHand),['lay-a','oath-a','oath-b']);
 g.round=4;S.expireRound(g,3);S.heroStart(g,'Aldric',{token:'aldric-4'});
 assert.equal(S.has(g,'Inspired'),true);
 S.heroStart(g,'Seraphine',{token:'seraphine-4'});
 assert.equal(S.has(g,'Inspired'),false);
});

test('Seraphine support Lay on Hands still follows recovery restrictions for a Downed Hero',()=>{
 const g=fixture();g.hp=0;g.actions=0;g.noHealUntilTurnEnd=true;
 g.campaign.heroFates.Aldric={status:'Downed'};
 const result=play(g,'H006-009','lay-a',{targetHero:'Aldric'});
 assert.equal(result.healed,0);
 assert.equal(result.revived,undefined);
 assert.equal(g.hp,0);assert.equal(g.campaign.heroFates.Aldric.status,'Downed');
});
