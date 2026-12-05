'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/blight-encounter-rules-33624.js');
const {validate}=require('../server/blight-outcome-rules-33624.js');
const clone=v=>JSON.parse(JSON.stringify(v));
const defaults=()=>Object.fromEntries(['ringUsed','bannerUsed','crownAwarded','cartographerAwarded','saintUsed','compassUsed'].map(k=>[k,{}]));
function fixture(relic){
 const g={partyHeroes:['Aldric'],activeHero:'Aldric',hero:{x:0,y:0},hp:8,actions:3,conditions:[],round:1,heroDeck:[],heroHand:[],heroDiscard:[],inventory:{Aldric:[]},campaign:{currentQuest:'Q037',day:1,c4Blight:2},tiles:{'0,0':{name:'Audit',visited:true,enemies:[]}}};
 if(relic!==undefined)g.relicQuest3304=clone(relic);
 const p={card:{id:'EN061'},hero:'Aldric',origin:{x:0,y:0},severity:1,encounterSerial33621:1};
 const choice={noEffect:true},out=clone(g);
 assert.equal(R.apply(out,p,choice,{damage:()=>0}).ok,true);
 return {g,p,choice,out};
}
test('EN061 accepts lazily initialized empty relic view maps but does not persist them',()=>{
 const {g,p,choice,out}=fixture();
 out.relicQuest3304=defaults();
 const result=validate(g,p,choice,{game:out});
 assert.equal(result.error,undefined,result.error);
 assert.equal(Object.hasOwn(result.trial,'relicQuest3304'),false);
 assert.equal(Object.hasOwn(g,'relicQuest3304'),false);
 assert.equal(result.trial.inventory.Aldric[0].id,'LT055');
 assert.equal(result.trial.inventory.Aldric[0].qty,1);
});
test('EN061 retains canonical relic receipts with empty client view maps',()=>{
 const canonical={compassUsed:{Aldric:1}};
 const {g,p,choice,out}=fixture(canonical);
 out.relicQuest3304={...defaults(),...clone(canonical)};
 const result=validate(g,p,choice,{game:out});
 assert.equal(result.error,undefined,result.error);
 assert.deepEqual(result.trial.relicQuest3304,canonical);
 assert.deepEqual(g.relicQuest3304,canonical);
});
test('EN061 treats absent client empty maps as the canonical empty representation',()=>{
 const canonical=defaults(),{g,p,choice,out}=fixture(canonical);
 delete out.relicQuest3304;
 const result=validate(g,p,choice,{game:out});
 assert.equal(result.error,undefined,result.error);
 assert.deepEqual(result.trial.relicQuest3304,canonical);
});
test('EN061 rejects added, removed, changed, malformed and unknown relic state',()=>{
 for(const [canonical,client] of [
  [undefined,{ringUsed:{Aldric:true}}],
  [{compassUsed:{Aldric:1}},defaults()],
  [{compassUsed:{Aldric:1}},{...defaults(),compassUsed:{Aldric:2}}],
  [undefined,{ringUsed:[]}],
  [undefined,{unknown:{}}],
  [undefined,[]],
  [undefined,null]
 ]){
  const {g,p,choice,out}=fixture(canonical);
  out.relicQuest3304=client;
  const result=validate(g,p,choice,{game:out});
  assert.match(result.error||'',/outside its authored effect.*relicQuest3304/);
 }
});
