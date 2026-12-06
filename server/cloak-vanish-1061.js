'use strict';
const {isDeepStrictEqual}=require('node:util');
const Cloak=require('../public/cloak-vanish-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Move=require('../public/quick-strike-rules-1061.js');
const {attackWitness}=require('./dodge-roll-1061.js');
const proofField='cloakVanishProof1061';
const ability='EQ108.Vanish';

function plan(game,hero,request,immediateEnemy){
 const {before,after,from,copy}=request,S=World.S;
 if(!copy||Cloak.copyId(game,hero)!==copy||S.body(game,hero)?.hp!==before||World.key(S.position(game,hero))!==from||
   !Number.isInteger(after)||after<=0||after>=before)return null;
 const witness=attackWitness(game,request,hero,immediateEnemy);
 if(!witness)return null;
 const {trial,enemy,context,attacks}=witness;
 const target=context.heroes.find(row=>row.id===hero);
 if(attacks.some(attack=>World.A.afterDamage({...context,attack},target,before-after).effects.length))return null;
 const best=witness.attacks.reduce((max,attack)=>Math.max(max,Number(attack.attackBonus)||0),0);
 const limit=6+Number(witness.context.enemy.attack||0)+best+S.attackModifier(enemy)+Number(enemy.encounterFirstAttack1070||0)+
  Math.max(0,...witness.attacks.map(attack=>World.attackMods(trial,enemy,hero,{...attack,preview:true,isAttack:true}).attackBonus||0));
 if(before-after>limit)return null;
 S.body(trial,hero).hp=after;
 const offered=Cloak.begin(trial,hero,enemy,before,after);
 if(!offered)return null;
 const options=[{id:'stay',label:'Stay here',tileKey:null,choices:{}}];
 for(const move of Cloak.moves(trial,offered)){
  const entry=Move.entryOptions(trial,hero,move.tileKey);
  for(const fog of entry.fog?['Hidden','Armor']:[null])for(const wild of entry.wildGrowth?[false,true]:[false]){
   const suffix=[...(fog?[fog==='Hidden'?'Gain Hidden':'Gain 1 Armor']:[]),...(entry.wildGrowth?[wild?'Grant Regenerating':'Decline Wild Growth']:[])];
   const id=[move.tileKey,fog,...(entry.wildGrowth?[wild?'grow':'decline']:[])].filter(Boolean).join('|');
   options.push({id,label:[move.name,...suffix].join(' · '),tileKey:move.tileKey,choices:{...(fog?{fog}:{}),...(wild?{wildGrowth:true}:{})}});
  }
 }
 return {request:{...request},hero,offered,options};
}

function validate(job,before,next){
 const plays=[...(job?.cloakVanishPlays1061?.values()||[])],approved=Object.fromEntries(plays.map(({id,proof})=>[id,proof]));
 if(!isDeepStrictEqual(next[proofField]||{},approved))return 'Resolve only the equipped Heroes’ approved Cloak of Vanishing choices.';
 if(!plays.length)return isDeepStrictEqual(next[Cloak.field],before[Cloak.field])?null:'The Enemy job cannot add an unapproved Vanish use.';
 const expected=structuredClone(before),S=World.S;
 for(const {proof} of plays){
  const {hero,enemyId,before:hpBefore,after,copy,tileKey}=proof,unit=S.body(expected,hero),nextUnit=S.body(next,hero);
  const enemy=World.find(expected,enemyId,false)?.en;
  if(!unit||!nextUnit||!Number.isFinite(nextUnit.hp))return 'The Enemy job must retain the equipped Hero’s Health.';
  unit.hp=after;
  if(Cloak.begin(expected,hero,enemy,hpBefore,after)?.copy!==copy||
     nextUnit.hp>after||nextUnit.hp>0&&!S.has(nextUnit,'Hidden')||
     (Number(nextUnit?.hp)>0&&World.key(S.position(next,hero))!==(tileKey??proof.from)))
   return 'The Enemy job must retain the actual Vanish damage, concealment and approved destination.';
 }
 if(!isDeepStrictEqual(next[Cloak.field],expected[Cloak.field]))return 'The Enemy job must record each approved Vanish once per Encounter.';
 delete next[proofField];
 return null;
}

module.exports={proofField,ability,plan,validate};
