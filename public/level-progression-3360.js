/* Ascendance 3.36.0 — Level 13–16 runtime parity */
(()=>{
'use strict';
const V='3.36.0';
const AB={
 Aldric:{13:['Commander\'s Reach','After Aldric grants Guarded or prevents damage to an ally once/Round, that ally may draw 1 then discard 1.'],14:['Iron Dominion','Allies in Aldric\'s Location resist non-Boss forced movement; once/Round Aldric may suffer 1 to cancel it.'],15:['Aegis Eternal','Once/Quest when 2+ Heroes take damage from the same effect, reduce that damage by 2 for each.'],16:['Legendary Bastion','Once/Quest · 1 Action: until Aldric\'s next turn, all living Heroes gain +2 Armor, cannot be forcibly moved, and gain a retaliation window.']},
 Lyra:{13:['Shadow Web','Once/Round after Lyra leaves a Location containing an Enemy, one Enemy there gets -1 Attack through its next activation.'],14:['Deathmark','At the start of Lyra\'s turn, mark an Enemy in her or a connected Location; Lyra ignores 2 Armor against it that turn.'],15:['No Witnesses','Once/Quest after Lyra defeats an Enemy, move up to 2 connections and make a free Basic Attack.'],16:['Night Sovereign','Once/Quest: gain Stealth and make up to 3 free Basic Attacks against different legal targets, each +3 Attack.']},
 Elara:{13:['Mercy Unbound','Once/Round when Elara heals a Hero at half Health or less, that Hero draws 1 card.'],14:['Sunward Choir','Heroes in Elara\'s Location gain +1 Armor against Undead, Spirit, Blighted, or Shadow Enemies.'],15:['Miracle Weaver','Once/Quest when a Hero would be Defeated, set them to 2 Health and remove one harmful Status instead.'],16:['Saint of Dawn','Once/Quest · 1 Action: every living Hero heals 5, removes one harmful Status, and gains Inspired until end of next turn.']},
 Vaelis:{13:['Arcane Sovereignty','Once/Round, one Spell may treat an Arcane Location/tag prerequisite as satisfied.'],14:['Parallel Casting','Once/Round after Vaelis plays a Spell, he may play a different second Spell for 1 fewer Action, minimum 0.'],15:['Chronarch','Once/Quest after a Hero turn, return that Hero to the start-of-round Location and restore 1 Action; resolved effects remain.'],16:['Master of Reality','Once/Quest · 1 Action: through end of round, create a free echo of the first three non-Reaction Spells Vaelis resolves.']},
 Rowan:{13:['Trailblazer','First time each Round Rowan enters a Location adjacent to an unrevealed connection, his next Attack gains +1 Attack.'],14:['Marked for Death','Rowan\'s Quarry suffers -1 Armor against all Heroes while Rowan is in the same or connected Location.'],15:['Apex Hunter','Once/Quest when Rowan\'s Quarry activates, Rowan may move up to 2 connections toward it and make a free Basic Attack.'],16:['One Shot, One Legend','Once/Quest: one Attack against Rowan\'s Quarry gets +7 Attack and ignores all Armor/damage reduction except explicit immunity/floors.']},
 Seraphine:{13:['Banner of Oaths','At the start of Seraphine\'s turn, one ally in her Location may gain Guarded or remove Frightened/Marked.'],14:['Judgment Unbroken','Once/Round when an Enemy damages an ally in Seraphine\'s Location, her next Attack against it gains +2 Attack.'],15:['Sacred Dominion','Enemies in Seraphine\'s Location cannot gain Attack from non-Boss aura/commander effects.'],16:['Oath Incarnate','Once/Quest · 1 Action: Heroes in Seraphine\'s Location gain Guarded, Inspired, forced-move immunity, and cannot be reduced below 1 by one Enemy Attack until end of round.']},
 Thorne:{13:['Ancient Growth','Thorne-created Nature terrain may persist in 2 Locations; first Hero entry into each per Quest heals 1.'],14:['Living Terrain','Once/Round when an Enemy enters Thorne-created Nature terrain, Root it for that activation or deal 1 damage.'],15:['Primal Avatar','Once/Quest: Thorne gains +3 Attack, +2 Armor, and +1 Move until end of his next turn.'],16:['Worldroot Eternal','Once/Quest: place Worldroots in up to 3 revealed Locations; first Hero entry heals 2, Enemy entry takes 1 and is Rooted for the activation.']},
 Cassian:{13:['Resonant Verse','Once/Round when Cassian grants Inspired, that Hero may draw 1 then discard 1.'],14:['Heroic Crescendo','While 3+ Heroes are Inspired, every Inspired Hero gains another +1 Attack.'],15:['Legendary Performance','Once/Quest after another Hero finishes a turn, grant that Hero 1 additional Action.'],16:['Song That Remains','Once/Quest · 1 Action: all living Heroes gain Inspired, draw 2, and their first Hero card this round returns to hand after resolving.']},
 Kael:{13:['Flowing Storm','After a free Move, Kael\'s next Attack this Round gains +1 Attack, stacking to +3.'],14:['Empty Hand, Full Sky','Kael ignores 1 Armor on Basic Attacks while he has no harmful Status Effects.'],15:['Perfect Sequence','Once/Quest after Kael resolves three different Actions in one turn, repeat one of them for free.'],16:['Beyond Motion','Once/Quest: move through up to 5 revealed connected Locations and make one Basic Attack in each entered Location, each target once.']},
 Mira:{13:['Remote Array','Mira-created Constructs may activate from connected Locations when an effect normally requires Mira\'s Location.'],14:['Adaptive Blueprint','At Quest start choose offense, defense, or support; Constructs gain +1 Attack, +1 Armor, or +1 healing for the Quest.'],15:['Grand Construct','Once/Quest: create an 8 Health / 3 Armor / Move 1 Construct with Attack equal to Mira; it can activate once/Round.'],16:['Impossible Workshop','Once/Quest · 1 Action: refresh all Mira-created Constructs/Gadgets and immediately activate each once.']},
 Malachar:{13:['Elemental Dominion','Fire/Lightning effects ignore 1 Armor; Frost effects reduce target Move by 1 through next activation.'],14:['Chain Reaction','Once/Round when Malachar damages 2+ Enemies with one effect, deal 2 to one additional legal Enemy in same/connected Location.'],15:['Worldfire','Once/Quest: Malachar\'s next damaging Spell affects every Enemy in its target Location and gains +3 damage.'],16:['Stormborn Ascendant','Once/Quest · 1 Action: through end of turn, damaging Spells gain +2 damage and elemental sequencing restrictions are ignored.']},
 Garruk:{13:['Blood Momentum','Each Enemy Garruk defeats in his turn grants +1 Attack to his next Attack that turn, stacking to +3.'],14:['Earthshaker','Once/Round after Garruk deals 6+ damage with one Attack, every other Standard Enemy in his Location suffers 1.'],15:['Rage Beyond Death','Once/Quest when Garruk would be Defeated, remain at 1 and immediately make a free Basic Attack at +4.'],16:['Titan Unbound','Once/Quest · 1 Action: through end of Garruk\'s next turn gain +5 Attack, +2 Armor, forced-move immunity; each Basic Attack may hit one additional target in his Location.']},
 Veyra:{13:['Cursed Network','Once/Round when Veyra applies a harmful Status, copy it to another Enemy in that Location for the shorter legal duration.'],14:['Doom Script','Enemies with 2+ harmful Status Effects suffer -1 Armor.'],15:['Queen of Malisons','Once/Quest: choose up to 3 Enemies in one Location; each gains one legal harmful Status through its next activation.'],16:['Last Word','Once/Quest after a Boss/Elite activation, give it -2 Armor and -2 Attack through its next activation and deal 3 damage.']},
 Mordren:{13:['Bone Engine','The first Bone Servant created each Round may immediately Move or Attack once.'],14:['Death Economy','Once/Round when a non-Boss Enemy dies in a Bone Servant Location, recover 1 discarded card or create a Servant there, subject to cap.'],15:['Army Without End','Once/Quest: recreate up to 2 destroyed Bone Servants in Mordren\'s or connected Locations.'],16:['Grave Emperor','Once/Quest · 1 Action: through end of round Bone Servants gain +2 Attack/+1 Armor, may activate twice, and explode for 1 damage to Enemies in their Location when destroyed.']},
 Lucien:{13:['Duelist\'s Web','After Lucien attacks an isolated Enemy, designate a second isolated Enemy in a connected Location; his next Attack against it gains +1 Attack.'],14:['Perfect Riposte','Once/Round after an Enemy Attack deals 2 or less damage to Lucien through Armor/effects, make a free Basic Attack against it.'],15:['Storm of Blades','Once/Quest: make one Basic Attack against up to 3 different legal Enemies across current/connected Locations, moving legally as needed.'],16:['Untouchable Legend','Once/Quest: until end of Lucien\'s turn ignore Engagement, gain +4 Attack vs isolated targets, and may Move 1 free after every Attack.']},
 Asha:{13:['Spirit Road','Once/Round Asha may trigger one Spirit Totem from a connected Location.'],14:['Ancestor\'s Shelter','First time each Round a Hero at a Spirit Totem would gain a harmful Status, ignore it.'],15:['Conclave Eternal','Once/Quest: trigger all Spirit Totems, then relocate each to Asha\'s or a connected revealed Location.'],16:['Voice Beyond Veil','Once/Quest · 1 Action: through end of round, every Totem triggers at the start and end of each Hero turn; each trigger may use normal effect or grant Guarded to a Hero there.']}
};
// Activation metadata drives the visible Hero Ability panel.  The runtime still owns
// the actual trigger/activation; this table only describes timing and the correct
// ready/used state key so the UI never lies about availability.
const META={
 Aldric:{13:{kind:'trigger-round',roundKey:'commandReach'},14:{kind:'trigger-round',roundKey:'ironDominion'},15:{kind:'trigger-quest',usedKey:15},16:{kind:'active-quest',usedKey:16,cost:1}},
 Lyra:{13:{kind:'trigger-round',roundKey:'shadowWeb'},14:{kind:'active-round',roundKey:'deathmark'},15:{kind:'trigger-quest',usedKey:'noWitnesses'},16:{kind:'active-quest',usedKey:16,cost:0}},
 Elara:{13:{kind:'trigger-round',roundKey:'mercyUnbound'},14:{kind:'passive'},15:{kind:'trigger-quest',usedKey:'miracleWeaver'},16:{kind:'active-quest',usedKey:16,cost:1}},
 Vaelis:{13:{kind:'trigger-round',roundKey:'arcaneSov'},14:{kind:'trigger-round',roundKey:'parallelUsed'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:1}},
 Rowan:{13:{kind:'trigger-round',roundKey:'trailblazer'},14:{kind:'active-round',roundKey:'deathmark'},15:{kind:'trigger-quest',usedKey:'apexHunter'},16:{kind:'active-quest',usedKey:16,cost:0}},
 Seraphine:{13:{kind:'active-round',roundKey:'banner'},14:{kind:'trigger-round',roundKey:'judgment'},15:{kind:'passive'},16:{kind:'active-quest',usedKey:16,cost:1}},
 Thorne:{13:{kind:'passive'},14:{kind:'trigger-round',roundKey:'livingTerrain'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:0}},
 Cassian:{13:{kind:'trigger-round',roundKey:'resonantVerse'},14:{kind:'passive'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:1}},
 Kael:{13:{kind:'passive'},14:{kind:'passive'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:0}},
 Mira:{13:{kind:'passive'},14:{kind:'quest-choice'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:1}},
 Malachar:{13:{kind:'passive'},14:{kind:'trigger-round',roundKey:'chainReaction'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:1}},
 Garruk:{13:{kind:'passive'},14:{kind:'trigger-round',roundKey:'earthshaker'},15:{kind:'trigger-quest',usedKey:'rageBeyondDeath'},16:{kind:'active-quest',usedKey:16,cost:1}},
 Veyra:{13:{kind:'trigger-round',roundKey:'cursedNetwork'},14:{kind:'passive'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'trigger-quest',usedKey:'lastWord'}},
 Mordren:{13:{kind:'trigger-round',roundKey:'boneEngine'},14:{kind:'trigger-round',roundKey:'deathEconomy'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:1}},
 Lucien:{13:{kind:'passive'},14:{kind:'trigger-round',roundKey:'perfectRiposte'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:0}},
 Asha:{13:{kind:'active-round',roundKey:'spiritRoad'},14:{kind:'passive'},15:{kind:'active-quest',usedKey:15,cost:0},16:{kind:'active-quest',usedKey:16,cost:1}}
};
const HARM=globalThis.ascStatusDefinitions33628.rows.filter(row=>row.Type==='Harmful').map(row=>row.Name);
function lvl(h){try{return Number(heroLevel(h)||1)}catch(_){return 1}}
function logL(s){try{log('[LEVEL 13–16] '+s)}catch(_){console.log('[LEVEL 13–16]',s)}}
function qid(){return g?.campaign?.currentQuest||'NONE'}
function root(){if(!g)return{};g.campaign=g.campaign||{};let z=g.campaign.levelRuntime3360||(g.campaign.levelRuntime3360={});if(z.quest!==qid()){z.quest=qid();z.hero={};z.groupDamage={};z.round=0;z.roundStart={}}return z}
function hs(h){let r=root();return r.hero[h]||(r.hero[h]={used:{},round:{},buff:{},turnStart:null})}
function worldAuthority3360(){return typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpConnected==='function'&&mpConnected()}
function used(h,k){
 if(h==='Aldric'&&k===16&&window.ascAldricLegendaryBastion1061?.used(g))return true;
 if(h==='Rowan'&&k===16&&window.ascRowanOneShot1061?.used(g))return true;
 if(h==='Lucien'&&k===15&&window.ascLucienStorm1061?.used(g))
  return !window.ascLucienStorm1061.pending(g,h);
 if(h==='Kael'&&k===16&&window.ascKaelBeyondMotion1061?.used(g))
  return !window.ascKaelBeyondMotion1061.pending(g,h);
 if(h==='Kael'&&k===15&&window.ascKaelPerfectSequence1061?.used(g))return true;
 if(h==='Garruk'&&k===16&&window.ascGarrukTitan1061?.used(g))return true;
 if(h==='Garruk'&&k==='rageBeyondDeath'&&window.ascGarrukRageBeyondDeath1061?.used(g))return true;
 if(h==='Vaelis'&&k===16&&worldAuthority3360())return !!g.campaign?.runicMasterRealityUses1061?.[qid()];
 return !!hs(h).used[k];
}
function use(h,k){if(used(h,k))return false;hs(h).used[k]=true;sync();return true}
function sync(){try{mpScheduleState?.()}catch(_){}try{render?.()}catch(_){} }
function st(h){try{return searchHeroState(h)}catch(_){return null}}
function hp(h){return Number(st(h)?.hp||0)}
function setHp(h,v){let s=st(h);if(s)s.hp=Math.max(0,Math.min(heroMaxHp(h),Number(v)||0))}
function pos(h){return heroPos(h)}
function tileAtHero(h){let p=pos(h);return g?.tiles?.[key(p.x,p.y)]||null}
function same(a,b){let x=pos(a),y=pos(b);return x.x===y.x&&x.y===y.y}
function atTile(t){if(!t)return[];let k0=Object.entries(g.tiles||{}).find(([k,v])=>v===t)?.[0];if(!k0)return[];let [x,y]=k0.split(',').map(Number);return partyHeroes().filter(h=>!heroDefeated(h)).filter(h=>{let p=pos(h);return p.x===x&&p.y===y})}
function allEnemies(){let a=[];for(const [k,t] of Object.entries(g?.tiles||{})){let [x,y]=k.split(',').map(Number);for(const en of livingEnemies(t))a.push({en,t,x,y,d:0})}return a}
function legalEnemies(h,max=99){let p=pos(h);return allEnemies().map(q=>({...q,d:graphDistance(p.x,p.y,q.x,q.y)})).filter(q=>q.d<=max)}
function chooseEnemy(h,label,max=99,filter=null){let a=legalEnemies(h,max);if(filter)a=a.filter(filter);if(!a.length){logL(label+': no legal Enemy.');return null}if(a.length===1)return a[0];let raw=prompt(label+'\n'+a.map((q,i)=>`${i+1}. ${q.en.name} — ${q.t.name} (${q.en.hp} HP)`).join('\n'));if(raw===null)return null;return a[Number(raw)-1]||null}
function chooseHero(list,label,allowCancel=true){list=(list||[]).filter(Boolean);if(!list.length)return null;if(list.length===1)return list[0];let raw=prompt(label+'\n'+list.map((h,i)=>`${i+1}. ${heroDisplayName(h)}`).join('\n')+(allowCancel?'\n0. Cancel':''));let n=Number(raw);return n>=1&&n<=list.length?list[n-1]:null}
function harmful(h){return HARM.filter(x=>heroHasCondition(h,x))}
function removeHarm(h){let n=harmful(h)[0];if(n){removeHeroCondition(h,n);logL(`${heroDisplayName(h)} removes ${n}.`)}return n}
function enemyTags(en){return String([en?.name,en?.enemyType,en?.type,en?.traits,en?.family,en?.keywords].flat().join(' '))}
function enemyId(en){return String(en?.enemyId||en?.id||en?.cardId||'')}
function enemyBoss(en){return /Boss|Legendary/i.test(enemyTags(en))||['E097','E100','E105','E106','E115','E120','E123','E124','E125'].includes(enemyId(en))}
function enemyElite(en){return enemyBoss(en)||/Elite/i.test(enemyTags(en))}
function enemyArmor(en){try{return Number(effArmor(en)||0)}catch(_){return Number(en?.armor||0)}}
function credit(h,q,label){let hooked=false;try{if(typeof recordKill32521==='function'){recordKill32521(h,q.en,label);hooked=true}else if(typeof creditKill3259==='function')creditKill3259(h,q.en,label)}catch(_){}q.t.enemies=q.t.enemies.filter(x=>x!==q.en);try{q001AfterEnemyDefeat?.()}catch(_){};if(!hooked)onKill(h,q,label)}
function directAttack(h,q,label,bonus=0,ignore=0,{starterBonusesForBasic=false}={}){
 if(!q||q.en.hp<=0)return false;
 const world=window.ascEnemyWorld1074,banner=world?.bannerAttackBonus(g,h)||0;
 const weapon=g.equipped?.[h]?.Weapon,range=window.ascEnemyHeroAttack1074?.equipment[weapon]?.range;
 const melee=!!q.equipmentReach1061||q.t===tileAtHero(h)&&!/ranged|long range/i.test(range||'');
 const starterBonuses=starterBonusesForBasic&&world?world.starterAttackBonuses(g,h,q.en,{isAttack:true,melee}):[];
 const av=Number(heroAttackDisplay(h)||0)+Number(bonus||0)+banner+starterBonuses.length;
 const starterEvent=starterBonuses.length?(globalThis.crypto?.randomUUID?.()||`free-basic:${world.scope(g)}`):null;
 if(starterEvent){
  world.recordStarterAttackBonuses(g,h,starterBonuses,starterEvent);
  for(const id of starterBonuses)logL(world.starterAttackMessages[id]);
 }
 const arm=Math.max(0,enemyArmor(q.en)-Number(ignore||0));
 let dmg=Math.max(0,av-arm);
 const status=window.ascStatusRules33627,recognized=world?.C.byId[world.enemyId(q.en)];
 clearHiddenOnAttack(h);
 if(recognized&&status){
  const target=world.find(g,q.en),from=world.key(world.pos(g,h));
  dmg=status.damage(q.en,dmg,{attackerId:h,attackerKind:'hero',isAttack:true,weaponAttack:false,
   ranged:target?.key!==from,damageType:'Physical',equipmentRider1061:false,
   guidingLightBasis1061:{minimum:0,withoutBonus:av-arm},
   ...(starterEvent?{eventId:starterEvent}:{})});
 }else{
  q.en.hp=Math.max(0,q.en.hp-dmg);
  world?.recordBannerAttack(g,h);
 }
 if(banner&&!world.bannerAttackBonus(g,h))logL(`BANNER OF UNITY: ${heroDisplayName(h)}'s first Attack this round gains +1 Attack.`);
 logL(`${label}: ${heroDisplayName(h)} Attack ${av} − ${q.en.name} Armor ${arm} = ${dmg} damage.`);
 if(dmg>=6&&h==='Garruk'&&lvl(h)>=14&&hs(h).round.earthshaker!==g.round){
  hs(h).round.earthshaker=g.round;
  for(const enemy of livingEnemies(q.t).filter(enemy=>enemy!==q.en&&!enemyElite(enemy))){
   enemy.hp=Math.max(0,enemy.hp-1);logL(`Earthshaker: ${enemy.name} suffers 1 damage.`);
  }
 }
 if(q.en.hp<=0){credit(h,q,label);return true}
 return false;
}
function freeMove(h,max,label){if(globalThis.heroMayMoveFree33621?.(h)===false)return 0;let moved=0;for(let i=0;i<max;i++){let p=pos(h),ns=neighbors(p.x,p.y);if(!ns.length)break;let raw=prompt(`${label}: choose free Move ${i+1} of up to ${max}\n`+ns.map((n,j)=>`${j+1}. ${g.tiles[key(n.x,n.y)]?.name||'Location'}`).join('\n')+(i?'\n0. Stop':''));if(raw===null||Number(raw)===0)break;let n=ns[Number(raw)-1];if(!n)break;enterHeroLocation(h,n.x,n.y,label,{freeMoveAction:true});moved++}return moved}
function discardOne(h){let hand=h==='Aldric'?g.heroHand:h==='Lyra'?g.lyraHand:h==='Seraphine'?g.seraphineHand:runtimeHeroState(h)?.hand,disc=h==='Aldric'?g.heroDiscard:h==='Lyra'?g.lyraDiscard:h==='Seraphine'?g.seraphineDiscard:runtimeHeroState(h)?.discard;if(!hand?.length)return false;let i=hand.length===1?0:Math.max(0,(Number(prompt('Choose a card to discard:\n'+hand.map((c,j)=>`${j+1}. ${c.name}`).join('\n')))||1)-1);disc.push(hand.splice(i,1)[0]);return true}
function drawDiscard(h){drawCardsForHero(h,1);discardOne(h)}
function spend(h,n=1){if(heroActionCount(h)<n){logL(`${heroDisplayName(h)} needs ${n} Action${n===1?'':'s'}.`);return false}spendHeroActions(h,n);return true}
function totemKeys(){return Object.entries(g?.asc329?.totem||{}).filter(([k,n])=>Number(n)>0).map(([k])=>k)}
function boneKeys(){return Object.entries(g?.asc329?.bone||{}).filter(([k,n])=>Number(n)>0).map(([k])=>k)}
function triggerTotem(k,label='Spirit Totem'){let t=g.tiles?.[k];if(!t)return;let heroes=atTile(t);let h=chooseHero(heroes,label+': choose Hero for benefit',true);if(h){if(confirm(`${label}: OK = recover 1 Health; Cancel = gain Guarded.`))healHeroBy(h,1,label);else addHeroCondition(h,'Guarded')}}
function markNature(k,type='Nature'){let r=root();r.nature=r.nature||{};r.nature[k]=type;sync()}
function isNatureTile(t){let k0=Object.entries(g.tiles||{}).find(([k,v])=>v===t)?.[0];return !!(k0&&root().nature?.[k0])}
function onceRound(h,k){let x=hs(h);if(x.round[k]===g.round)return false;x.round[k]=g.round;return true}

function levelChoiceCurrent(hero,hosted){
 const game=g,round=g.round,phase=g.phase,room=hosted?mpRoom:null,turn=window.ascRoomTurn33618?.state();
 const turnHero=turn?.turnHero,activation=turn?.activationSeq;
 return ()=>{
  const current=window.ascRoomTurn33618?.state();
  return g===game&&g.round===round&&g.phase===phase&&controlledHero()===hero&&mpCanControl(hero)&&
   (!hosted||mpRoom===room&&mpJoinReady&&current?.turnHero===turnHero&&current?.activationSeq===activation);
 };
}

let perfectSequenceChoicePending=false;
async function perfectSequenceChoice1061(h){
 const rules=window.ascKaelPerfectSequence1061,W=window.ascEnemyWorld1074,picker=window.ascGameChoice;
 const mode=mpMode,hosted=mode==='remote'&&!!mpRoom;
 if(!rules||!W||!picker||perfectSequenceChoicePending||g?.phase!=='Hero Phase'||controlledHero()!==h||!mpCanControl(h))return;
 const sameTurn=levelChoiceCurrent(h,hosted),scope=W.scope(g);
 const recorded=()=>[...new Set([
  ...(hosted?window.ascRoomTurn33618?.state()?.kaelSequenceActions1061||[]:[]),...rules.types(g),
 ])];
 const repeatable=types=>types.filter(type=>type!=='Attack'||!W.wargHunterAttackBlocked(g,h));
 const current=()=>{
  const turn=hosted?window.ascRoomTurn33618?.state():null;
  const owner=hosted?turn?.turnHero:g.activeHero;
  return sameTurn()&&mpMode===mode&&W.scope(g)===scope&&owner===h&&
   (!hosted||mpConnected()&&!turn.resolving&&!turn.passed?.[h])&&
   !heroDefeated(h)&&!busy()&&!g.passedHeroes32521?.[h]&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&!used(h,15);
 };
 if(!current())return;
 const types=recorded();
 if(types.length<3)return logL('Perfect Sequence requires three different Actions this turn.');
 const controller=new AbortController(),{signal}=controller;
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 function stillAvailable(type){
  if(signal.aborted||!current())return false;
  const types=recorded();
  return types.length>=3&&repeatable(types).includes(type);
 }
 perfectSequenceChoicePending=true;
 try{
  const type=await picker.choose({title:'Perfect Sequence',message:'Repeat one of this turn’s Actions for free.',
   options:repeatable(types).map(id=>({id,label:`Repeat ${id}`})),cancelLabel:'Keep Ability',signal});
  if(!type||!stillAvailable(type))return;
  if(type==='Attack'){
   const weapon=g.equipped?.[h]?.Weapon,physical=g.equippedInstances1061?.[h]?.Weapon?.instanceId;
   if(['EQ054','EQ114','EQ134'].includes(weapon))return await perfectSequenceAttack1061(h,signal);
   const attackTargets=()=>legalEnemies(h,equipmentRange?.(h)||1);
   const targets=attackTargets();
   if(!targets.length)return logL('Perfect Sequence — free Basic Attack: no legal Enemy.');
   const index=targets.length===1?'0':await picker.choose({title:'Perfect Sequence — choose a Basic Attack target',
    options:targets.map((row,i)=>({id:String(i),label:row.en.name,description:`${row.t.name} · ${row.en.hp} Health`})),
    cancelLabel:'Keep Ability',signal});
   if(index===null||!stillAvailable(type)||weapon!==g.equipped?.[h]?.Weapon||
      physical!==g.equippedInstances1061?.[h]?.Weapon?.instanceId)return;
   const picked=targets[index],target=picked&&attackTargets().find(row=>row.en===picked.en&&row.t===picked.t);
   if(!target||!use(h,15))return;
   directAttack(h,target,'Perfect Sequence');
  }else if(type==='Move'){
   if(window.heroMayMoveFree33621?.(h)===false)return;
   const {x,y}=pos(h),destinations=neighbors(x,y);
   if(!destinations.length)return;
   const id=await picker.choose({title:'Perfect Sequence — choose a connected Location',
    options:destinations.map(row=>({id:key(row.x,row.y),label:g.tiles[key(row.x,row.y)]?.name||'Location'})),
    cancelLabel:'Keep Ability',signal});
   if(!id||!stillAvailable(type)||pos(h).x!==x||pos(h).y!==y||window.heroMayMoveFree33621?.(h)===false)return;
   const destination=neighbors(x,y).find(row=>key(row.x,row.y)===id);
   if(!destination||!use(h,15))return;
   enterHeroLocation(h,destination.x,destination.y,'Perfect Sequence',{freeMoveAction:true});
  }else{
   if(!use(h,15))return;
   if(type==='Draw')drawCardsForHero(h,1);
   else{
    const unit=st(h);unit.actions=Math.min(3,unit.actions+1);
    logL(`Perfect Sequence: ${type} gets one temporary free Action to resolve manually.`);
   }
  }
  sync();
 }finally{clearInterval(monitor);perfectSequenceChoicePending=false}
}

async function perfectSequenceAttack1061(h,signal){
 const rules=window.ascKaelPerfectSequence1061,remote=mpMode==='remote'&&!!mpRoom;
 const turn=remote?window.ascRoomTurn33618?.state():null;
 if(controlledHero()!==h||!mpCanControl(h))return logL('Start Kael’s own Hero turn.');
 if(remote&&(!mpConnected()||!turn||turn.resolving))return logL('Reconnect before using Perfect Sequence.');
 const offer=rules.offer(g,h,{turnHero:remote?turn.turnHero:g.activeHero,passed:turn?.passed?.[h],room:!!remote,
  actions:remote?turn.kaelSequenceActions1061||[]:undefined,
  pending:busy()||turn?.pendingByHero?.[h]||window.ascFirstVisit1061?.blocking(g,h)||window.ascPartyResourceExtras1058?.pending(g)});
 if(offer.error)return logL(offer.error);
 const targets=offer.targets,current=levelChoiceCurrent(h,remote);
 const selection=targets.length===1?0:await window.ascGameChoice.choose({title:'Perfect Sequence — choose a Basic Attack target',
  options:targets.map((row,id)=>({id,label:row.en.name,description:row.t.name})),cancelLabel:'Keep Ability',signal});
 const target=selection===null?null:targets[selection];
 if(!target||signal?.aborted||!current())return;
 const request={targetId:String(target.en.roomEnemyId3301||target.uid),copy:offer.copy};
 if(remote)return window.ascMechanics33621?.command(rules.op,request,h);
 const result=window.ascEnemyRuntime1074?.localPerfectSequence1061(request);
 if(result?.error)logL(result.error);
 return result;
}

async function beyondMotion1061(){
 const rules=window.ascKaelBeyondMotion1061,h='Kael',connected=mpMode==='remote'&&!!mpRoom;
 const turn=connected?window.ascRoomTurn33618?.state():null;
 if(!rules||controlledHero()!==h||!mpCanControl(h))return;
 if(connected&&(!turn||turn.resolving||mpSocket?.readyState!==1))return logL('Reconnect before using Beyond Motion.');
 const offer=rules.options(g,h,{turnHero:turn?.turnHero??g.activeHero,passed:turn?.passed?.[h],
  pendingEffect:busy()||window.ascFirstVisit1061?.blocking(g,h)||window.ascPartyResourceExtras1058?.pending(g)});
 if(offer.error)return logL(offer.error);
 const current=levelChoiceCurrent(h,connected);
 let request;
 if(offer.entry){
  const choices=offer.targets.map((target,id)=>({id,label:target.name,description:`${target.hp} Health`}));
  const input=choices.length?await window.ascGameChoice.choose({title:'Beyond Motion — choose a Basic Attack target',
   options:[...choices,{id:'skip',label:'Skip this Attack'}]}):'skip';
  if(input===null||!current())return;
  if(input==='skip')request={choice:'skip'};
  else{
   const target=offer.targets[input];
   if(!target)return logL('Choose a listed Enemy or skip.');
   request={choice:'strike',targetId:target.id,weapon:offer.weapon};
  }
 }else{
  if(!offer.moves.length&&!offer.continuing)return logL('Beyond Motion needs a legal connected Move.');
  const options=offer.moves.map((move,id)=>({id,label:move.name,description:move.cost?`${move.cost} additional Actions`:''}));
  if(offer.continuing)options.push({id:'finish',label:'Finish Beyond Motion'});
  const input=await window.ascGameChoice.choose({title:`Beyond Motion — Move ${offer.steps+1} of 5`,options});
  if(input===null||!current())return;
  if(input==='finish'&&offer.continuing)request={choice:'finish'};
  else{
   const move=offer.moves[input];
   if(!move)return logL('Choose a listed Location.');
   const tile=g.tiles[move.key],entry={};
   if(tile.id==='L043'&&tile.hiddenMovementByHero33627?.[h]!==g.round){
    entry.fog=await window.ascGameChoice.choose({title:'Foggy Meadow — Hidden Movement',
     options:[{id:'Hidden',label:'Gain Hidden'},{id:'Armor',label:'Gain +1 Armor'}]});
    if(!entry.fog||!current())return;
   }
   if(window.ascStatusRules33627.body(g,'Thorne')?.hp>0&&
      move.key===window.ascEnemyWorld1074.key(window.ascStatusRules33627.position(g,'Thorne'))&&
      g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==g.round)
    entry.wildGrowth=await window.ascGameChoice.confirm({title:'Wild Growth',acceptLabel:'Give Kael Regenerating',declineLabel:'Decline Wild Growth'});
   if(!current())return;
   request={choice:'move',tileKey:move.key,entryChoices:{[h]:entry}};
  }
 }
 const result=await window.ascEnemyRuntime1074?.kaelBeyondMotion1061(request);
 if(result?.error)logL(result.error);
 return result;
}
let localNoWitnessesChoice=null;
function localNoWitnessesPending(game,hero){
 return !!(localNoWitnessesChoice&&localNoWitnessesChoice.game===game&&(!hero||hero===localNoWitnessesChoice.hero));
}
function waitForLocalNoWitnesses(game){
 if(localNoWitnessesPending(game))return localNoWitnessesChoice.done;
}
function localNoWitnessesMoves(hero){
 const status=window.ascStatusRules33627,runtime=window.ascEnemyRuntime1074;
 if(status?.movementError(status.body(g,hero))||window.heroMayMoveFree33621?.(hero)===false)return [];
 const {x,y}=pos(hero);
 return neighbors(x,y).flatMap(point=>{
  const id=key(point.x,point.y),tile=g.tiles[id];
  if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return [];
  const quote=runtime?.localFreeMoveQuote1061?runtime.localFreeMoveQuote1061(g,hero,id):{cost:0};
  return quote?[{...point,id,tile,cost:quote.cost}]:[];
 });
}
function localNoWitnessesEntryPending(hero,tileKey){
 return !!(pLoc||pSearch||pEnc||window.ascFirstVisitRuntime1061?.holdsEntry?.(g,hero,tileKey));
}
async function moveForLocalNoWitnesses(hero,current,signal){
 for(let step=1;step<=2;step++){
  const moves=localNoWitnessesMoves(hero);
  if(!moves.length)return true;
  const {x,y}=pos(hero);
  const selection=await window.ascGameChoice.choose({title:`No Witnesses — Move ${step} of up to 2`,
   cancelLabel:'Stop Moving',signal,options:moves.map(({id,tile,cost})=>({id,label:`Move to ${tile.name}`,
    description:cost?`${cost} additional Action${cost===1?'':'s'}`:''}))});
  if(!current()||pos(hero).x!==x||pos(hero).y!==y)return false;
  if(selection===null)return true;
  const picked=moves.find(move=>move.id===selection);
  const move=picked&&localNoWitnessesMoves(hero).find(row=>row.id===picked.id&&row.tile===picked.tile);
  if(!move)return false;
  enterHeroLocation(hero,move.x,move.y,'No Witnesses',{freeMoveAction:true});
  if(!current())return false;
  if(pos(hero).x===x&&pos(hero).y===y)return true;
  sync();
  while(current()&&localNoWitnessesEntryPending(hero,move.id))await new Promise(resolve=>setTimeout(resolve,40));
  if(!current())return false;
 }
 return true;
}
function afterLocalKill(hero,enemy){
 if(hero!=='Lyra'||!(Number(enemy?.hp)<=0)||enemy._killOwner32521!==hero||lvl(hero)<15||
    (mpMode==='remote'&&mpRoom)||localNoWitnessesPending(g)||!window.ascGameChoice||!mpCanControl(hero)||
    !isPartyHero(hero)||heroDefeated(hero)||g.campaign?.downtime||g.campaign?.campaignEnded||used(hero,'noWitnesses'))return false;
 const status=window.ascStatusRules33627,world=window.ascEnemyWorld1074;
 const canAct=()=>!heroDefeated(hero)&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
  !status?.actionError(status.body(g,hero),{duringTurn:g.phase==='Hero Phase'&&g.activeHero===hero});
 if(!canAct())return false;
 const game=g,quest=qid(),scope=world?.scope(g),round=g.round,phase=g.phase,active=g.activeHero;
 const mode=mpMode,room=mpRoom,owner=controlledHero(),activation=status?.activationToken(g,hero);
 const passed=!!g.passedHeroes32521?.[hero];
 const current=()=>g===game&&qid()===quest&&world?.scope(g)===scope&&g.round===round&&g.phase===phase&&
  g.activeHero===active&&status?.activationToken(g,hero)===activation&&mpMode===mode&&mpRoom===room&&
  controlledHero()===owner&&mpCanControl(hero)&&!!g.passedHeroes32521?.[hero]===passed&&canAct();
 const controller=new AbortController(),pending={game,hero};
 localNoWitnessesChoice=pending;
 const watch=setInterval(()=>{if(!current())controller.abort()},100);
 pending.done=(async()=>{
  if(status?.wearWeapon(game,hero,'EQ033')){
   await Promise.resolve();
   const skewer=window.ascDragonLanceSkewerRuntime1061;
   while(current()&&skewer?.busy(hero)){
    skewer.render();
    await new Promise(resolve=>setTimeout(resolve,40));
   }
   if(!current())return;
  }
  const accepted=await window.ascGameChoice.confirm({title:'No Witnesses',
   message:'Move up to two connections and make a free Basic Attack.',
   acceptLabel:'Take No Witnesses',declineLabel:'Decline No Witnesses',signal:controller.signal});
  if(!accepted||!current()||!use(hero,'noWitnesses'))return;
  if(!await moveForLocalNoWitnesses(hero,current,controller.signal)||!current())return;
  const options=enemiesInWeaponRange(hero);
  if(!options.length)return;
  const {x,y}=pos(hero);
  const id=options.length===1?'0':await window.ascGameChoice.choose({title:'No Witnesses — choose target',
   cancelLabel:'Skip Attack',signal:controller.signal,
   options:options.map((target,index)=>({id:String(index),label:target.en.name,
    description:`${target.t.name} · ${target.en.hp} Health · ${effArmor(target.en)} Armor`}))});
  if(id===null||!current()||pos(hero).x!==x||pos(hero).y!==y)return;
  const picked=options[Number(id)];
  const target=picked&&enemiesInWeaponRange(hero).find(row=>row.en===picked.en&&row.t===picked.t);
  if(target)directAttack(hero,target,'No Witnesses',0,0,{starterBonusesForBasic:true});
 })().catch(error=>logL(`No Witnesses: ${error.message}`)).finally(()=>{
  clearInterval(watch);
  if(localNoWitnessesChoice===pending)localNoWitnessesChoice=null;
  if(g===game)sync();
 });
 return true;
}
function onKill(h,q,label){
 let x=hs(h);
 if(h==='Garruk'&&lvl(h)>=13){x.buff.bloodMomentum=Math.min(3,Number(x.buff.bloodMomentum||0)+1);logL(`Blood Momentum: Garruk's next Attack gains +${x.buff.bloodMomentum}.`)}
 if(h==='Mordren'&&lvl(h)>=14&&!enemyBoss(q.en)&&onceRound(h,'deathEconomy')){let k=Object.entries(g.tiles||{}).find(([k,t])=>t===q.t)?.[0],bones=g.asc329?.bone||{};if(k&&Number(bones[k]||0)>0){if(confirm('Death Economy: OK = recover 1 discarded card; Cancel = create a Bone Servant here (subject to cap).')){let s=runtimeHeroState('Mordren');if(s?.discard?.length){let c=s.discard.pop();s.hand.push(c);logL(`Death Economy: Mordren recovers ${c.name}.`)}}else{bones[k]=(bones[k]||0)+1;logL('Death Economy: a Bone Servant is created.')}}}
}

let choosingNoWitnesses=false;
async function chooseRoomNoWitnesses(){
 const rules=window.ascLyraNoWitnesses1061,hero='Lyra',turn=window.ascRoomTurn33618?.state();
 if(!rules||!worldAuthority3360()||controlledHero()!==hero||choosingNoWitnesses||window.ascDragonLanceSkewerRuntime1061?.busy(hero))return;
 const state=rules.pending(g,hero),plan=rules.options(g,hero,{turnHero:turn?.turnHero,
  pendingEffect:turn?.resolving||window.ascFirstVisit1061?.blocking(g,hero)||window.ascPartyResourceExtras1058?.pending(g)});
 if(plan.error)return logL(plan.error);
 const rows=[
  ...plan.moves.map(row=>({choice:'move',tileKey:row.key,label:'Move to '+row.name+(row.cost?' · '+row.cost+' Action':''),terrain:row.terrain})),
  ...plan.targets.map(row=>({choice:'attack',targetId:row.id,label:'Basic Attack '+row.name+' · '+row.location})),
 ];
 if(plan.canDecline)rows.push({choice:'decline',label:'Decline No Witnesses'});
 else if(!plan.targets.length)rows.push({choice:'finish',label:'Finish No Witnesses'});
 const current=levelChoiceCurrent(hero,true);
 choosingNoWitnesses=true;
 try{
  const selection=await window.ascGameChoice.choose({title:'No Witnesses — Move or make a free Basic Attack',
   options:rows.map((row,id)=>({id,label:row.label}))});
  const picked=selection===null?null:rows[selection];
  if(!picked||!current()||rules.pending(g,hero)?.eventId!==state.eventId)return;
  const {choice,tileKey,targetId,terrain}=picked;
  const request={choice,tileKey,targetId,eventId:state.eventId};
  if(choice==='move'&&terrain==='L043'){
   const fog=await window.ascGameChoice.choose({title:'Foggy Meadow — Hidden Movement',
    options:[{id:'Hidden',label:'Gain Hidden'},{id:'Armor',label:'Gain +1 Armor'}]});
   if(!fog||!current()||rules.pending(g,hero)?.eventId!==state.eventId)return;
   request.entryChoices={[hero]:{fog}};
  }
  const result=await window.ascMechanics33621?.command(rules.op,request,hero);
  if(result?.error)return logL(result.error);
  if(result?.entryReceipt){
   await window.ascHealingSummons33627?.resolvePassives(hero);
   await window.ascHealingSummons33627?.processEntry(result.entryReceipt);
  }
  return result;
 }finally{
  choosingNoWitnesses=false;
  if(window.ascHeroAbilities3360?.render)window.ascHeroAbilities3360.render();
  else renderPanel();
 }
}
async function nightSovereign(){
 const rules=window.ascNightSovereign1061,h='Lyra';
 const room=mpMode==='remote'&&!!mpRoom;
 const turn=room?window.ascRoomTurn33618?.state():null;
 if(!rules||controlledHero()!==h||!mpCanControl(h))return;
 if(room&&(!turn||turn.resolving||mpSocket?.readyState!==1))return logL('Reconnect to the room before using Night Sovereign.');
 const context={room,turnHero:turn?.turnHero??g.activeHero,passed:turn?.passed?.[h],
  pending:busy()||window.ascFirstVisit1061?.blocking(g,h)||window.ascPartyResourceExtras1058?.pending(g)};
 const offer=rules.options(g,h,context);
 if(offer.error)return logL(offer.error);
 const targets=[...offer.targets],targetIds=[],current=levelChoiceCurrent(h,room);
 while(targets.length&&targetIds.length<offer.maxTargets){
  const options=targets.map((target,id)=>({id,label:target.name,description:`${target.location} · ${target.hp} Health`}));
  options.push({id:'finish',label:'Finish and activate'});
  const selected=await window.ascGameChoice.choose({title:`Night Sovereign — target ${targetIds.length+1} of up to ${offer.maxTargets}`,options});
  if(selected===null||!current())return;
  if(selected==='finish')break;
  targetIds.push(targets.splice(selected,1)[0].id);
 }
 if(!offer.targets.length&&!await window.ascGameChoice.confirm({title:'Night Sovereign',acceptLabel:'Activate for Stealth',declineLabel:'Cancel'}))return;
 if(!current())return;
 const request={weapon:offer.weapon,targetIds};
 if(room){
  await window.ascMechanics33621?.command('NIGHT_SOVEREIGN_1061',request,h);
  return;
 }
 const result=rules.resolve(g,h,request,{...context,log:logL,credit:enemy=>creditKill3259(h,enemy,'Night Sovereign')});
 if(result.error)return logL(result.error);
 for(const check of [window.checkQ001Objective,window.checkQ002Objective,window.checkQ003Objective,window.checkGenericQuestObjective])
  if(result.enemyDamage.some(hit=>hit.removed))check?.();
 sync();
}
async function stormBlades1061(){
 const rules=window.ascLucienStorm1061,h='Lucien';
 if(!rules||controlledHero()!==h||!mpCanControl(h))return;
 const connected=typeof mpMode!=='undefined'&&mpMode==='remote'&&!!mpRoom;
 const turn=connected?window.ascRoomTurn33618?.state():null;
 if(connected&&(!turn||turn.resolving||mpSocket?.readyState!==1))return logL('Reconnect before using Storm of Blades.');
 const offer=rules.options(g,h,{turnHero:turn?.turnHero??g.activeHero,passed:turn?.passed?.[h],prompts:busy()});
 if(offer.error)return logL(offer.error);
 if(!offer.targets.length&&!offer.continuing)return logL('Storm of Blades: no legal Enemy is available.');
 const current=levelChoiceCurrent(h,connected);
 const options=offer.targets.map((target,id)=>({id,label:target.name,description:`${target.location} · ${target.hp} Health`}));
 const finishAutomatically=!options.length&&window.ascEnemyWorld1074?.wargHunterAttackBlocked(g,h);
 if(offer.continuing)options.push({id:'finish',label:'Finish Storm of Blades'});
 const selected=finishAutomatically?'finish':await window.ascGameChoice.choose({title:'Storm of Blades — choose an Enemy',options});
 if(selected===null||!current())return;
 const choice=selected==='finish'&&offer.continuing?'finish':'strike';
 const target=offer.targets[selected];
 if(choice==='strike'&&!target)return logL('Choose an eligible Enemy for Storm of Blades.');
 const request={choice,targetId:target?.id,weapon:offer.weapon};
 if(connected)return window.ascMechanics33621?.command('LUCIEN_STORM_1061',request,h);
 const result=window.ascEnemyRuntime1074?.localLucienStorm1061(request);
 if(result?.error)logL(result.error);
 return result;
}
let rowanShotChoicePending=false;
async function rowanShotChoice1061(){
 const h='Rowan',rules=window.ascRowanOneShot1061,picker=window.ascGameChoice;
 const mode=mpMode,hosted=mode==='remote'&&!!mpRoom;
 const openingTurn=hosted?window.ascRoomTurn33618?.state():null;
 if(!rules||!picker||rowanShotChoicePending||controlledHero()!==h||!mpCanControl(h))return;
 if(hosted&&(!mpConnected()||!mpJoinReady||!openingTurn||openingTurn.resolving))
  return logL('Reconnect before using One Shot, One Legend.');
 const options=()=>{
  const turn=hosted?window.ascRoomTurn33618?.state():null;
  return rules.options(g,h,{turnHero:hosted?turn?.turnHero??null:g.activeHero,passed:turn?.passed?.[h],
   pending:busy()||turn?.resolving||turn?.pendingByHero?.[h]});
 };
 const offer=options();
 if(offer.error)return logL(offer.error);
 const sameTurn=levelChoiceCurrent(h,hosted),scope=rules.scope(g);
 const current=()=>{
  if(!sameTurn()||mpMode!==mode||hosted&&!mpConnected()||rules.scope(g)!==scope)return false;
  const live=options();
  return !live.error&&live.enemyId===offer.enemyId&&live.weapon.id===offer.weapon.id&&
   live.weapon.instanceId===offer.weapon.instanceId;
 };
 const controller=new AbortController();
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 rowanShotChoicePending=true;
 try{
  const accepted=await picker.confirm({title:'One Shot, One Legend',
   message:'This once-per-Quest Attack gains +7 Attack and ignores Armor and damage reduction. Immunity and Health floors still apply.',
   acceptLabel:`Attack ${offer.name}`,declineLabel:'Keep Ability',signal:controller.signal});
  if(!accepted||controller.signal.aborted||!current())return;
  if(hosted)return await window.ascMechanics33621.command('ROWAN_ONE_SHOT_1061',{enemyId:offer.enemyId,weapon:offer.weapon},h);
  const result=window.ascEnemyRuntime1074?.localRowanOneShot1061(offer);
  if(result?.error)logL(result.error);
  return result;
 }finally{clearInterval(monitor);rowanShotChoicePending=false}
}
function useAbility(h,L){
 if(lvl(h)<L)return;let x=hs(h),q;
 if(L===13||L===14){if(h==='Rowan'&&L===14){if(x.round.deathmark===g.round){logL('Deathmark already chosen this Round.');return}q=chooseEnemy(h,'Deathmark — choose Quarry',1);if(!q)return;x.round.deathmark=g.round;x.buff.quarry=q.en;addCond(q.en,'Marked');logL(`Deathmark: ${q.en.name} is Rowan's Quarry this turn.`);sync();return}if(h==='Asha'&&L===13){if(x.round.spiritRoad===g.round)return;q=totemKeys().filter(k=>{let [tx,ty]=k.split(',').map(Number),p=pos(h);return graphDistance(p.x,p.y,tx,ty)<=1});if(!q.length)return logL('Spirit Road: no Totem in Asha\'s or a connected Location.');x.round.spiritRoad=g.round;triggerTotem(q[0],'Spirit Road');sync();return}if(h==='Seraphine'&&L===13){if(x.round.banner===g.round)return;let allies=partyHeroes().filter(a=>a!==h&&!heroDefeated(a)&&same(a,h)),a=chooseHero(allies,'Banner of Oaths — choose ally');if(!a)return;x.round.banner=g.round;if(heroHasCondition(a,'Frightened'))removeHeroCondition(a,'Frightened');else if(heroHasCondition(a,'Marked'))removeHeroCondition(a,'Marked');else addHeroCondition(a,'Guarded');logL('Banner of Oaths resolves.');sync();return}logL(`${AB[h][L][0]} is a passive/triggered ability and is active automatically.`);return}
 if(used(h,L))return logL(`${AB[h][L][0]} was already used this Quest.`);
 switch(h){
  case'Aldric': {
   if(L===15)return logL('Aegis Eternal triggers when the same effect damages 2 or more Heroes; the game will prompt at that moment.');
   const rules=window.ascAldricLegendaryBastion1061;
   if(!rules||controlledHero()!==h||!mpCanControl(h))return;
   if(typeof mpMode!=='undefined'&&mpMode==='remote'&&mpRoom)
    return window.ascMechanics33621?.command(rules.op,{},h);
   const pending=busy()||window.ascFirstVisit1061?.blocking(g,h)||window.ascPartyResourceExtras1058?.pending(g);
   const result=rules.start(g,h,{turnHero:g.activeHero,pending,log:logL});
   if(result.error)return logL(result.error);
   sync();return result;
  }
  case'Lyra': if(L===15)return worldAuthority3360()?chooseRoomNoWitnesses():logL('No Witnesses triggers automatically after Lyra defeats an Enemy.');return nightSovereign();
  case'Elara': if(L===15){return logL('Miracle Weaver triggers automatically when a Hero would be Defeated.')}else{if(!spend(h,1))return;use(h,L);for(const a of partyHeroes().filter(a=>!heroDefeated(a))){healHeroBy(a,5,'Saint of Dawn');removeHarm(a);addHeroCondition(a,'Inspired')}logL('Saint of Dawn resolves.')}break;
  case'Vaelis': if(L===16&&worldAuthority3360())return window.ascMechanics33621.command('RUNIC_MASTER_REALITY_1061',{},h);if(L===15){let a=chooseHero(partyHeroes().filter(a=>!heroDefeated(a)),'Chronarch — choose Hero');if(!a)return;use(h,L);let p=x.turnStart?.[a]||root().roundStart?.[a];if(p)enterHeroLocation(a,p.x,p.y,'Chronarch');let s=st(a);if(s)s.actions=Math.min(3,Number(s.actions||0)+1);logL(`Chronarch: ${heroDisplayName(a)} returns to the recorded turn-start Location and restores 1 Action.`)}else{if(!spend(h,1))return;use(h,L);x.buff.masterRealityRound=g.round;x.buff.masterRealityCopies=0;logL('Master of Reality: first three non-Reaction Spells this round generate free echo cards.')}break;
  case'Rowan': return L===15?
   logL('Apex Hunter triggers automatically when Rowan’s Quarry activates.'):rowanShotChoice1061();
  case'Seraphine': if(L===15){return logL('Sacred Dominion is a passive ability and is active automatically.')}else{if(!spend(h,1))return;use(h,L);x.buff.oathRound=g.round;for(const a of partyHeroes().filter(a=>!heroDefeated(a)&&same(a,h))){addHeroCondition(a,'Guarded');addHeroCondition(a,'Inspired')}logL('Oath Incarnate is active through end of round.')}break;
  case'Thorne': if(L===15){use(h,L);x.buff.avatarUntilRound=g.round+1;logL('Primal Avatar: +3 Attack, +2 Armor, +1 Move through end of Thorne\'s next turn.')}else{use(h,L);let p=pos(h),ks=[key(p.x,p.y),...neighbors(p.x,p.y).map(n=>key(n.x,n.y))].filter(k=>g.tiles[k]);for(let i=0;i<3&&ks.length;i++){let raw=prompt('Worldroot Eternal: choose Location '+(i+1)+' of up to 3\n'+ks.map((k,j)=>`${j+1}. ${g.tiles[k].name}`).join('\n')+(i?'\n0. Done':''));if(Number(raw)===0||raw===null)break;let k=ks.splice(Number(raw)-1,1)[0];if(k)markNature(k,'Worldroot')}logL('Worldroot Eternal markers placed.')}break;
  case'Cassian': if(L===15){let a=chooseHero(partyHeroes().filter(a=>a!==h&&!heroDefeated(a)),'Legendary Performance — choose Hero');if(!a)return;use(h,L);let s=st(a);s.actions=Math.min(3,Number(s.actions||0)+1);logL(`${heroDisplayName(a)} gains 1 additional Action.`)}else{if(!spend(h,1))return;use(h,L);x.buff.songRound=g.round;for(const a of partyHeroes().filter(a=>!heroDefeated(a))){addHeroCondition(a,'Inspired');drawCardsForHero(a,2);hs(a).buff.songReturnRound=g.round;hs(a).buff.songReturned=false}logL('Song That Remains: all living Heroes Inspired, draw 2, and their first Hero card this round returns to hand.')}break;
  case'Kael': return L===15?perfectSequenceChoice1061(h):beyondMotion1061();
  case'Mira': if(L===15){use(h,L);let k=key(pos(h).x,pos(h).y);root().constructs=root().constructs||[];root().constructs.push({id:'GrandConstruct-'+Date.now(),owner:h,k,hp:8,maxHp:8,armor:3,move:1,attack:heroAttackDisplay(h),lastRound:0});logL(`Grand Construct created at ${g.tiles[k]?.name||k}: 8 HP, 3 Armor, Attack ${heroAttackDisplay(h)}.`)}else{if(!spend(h,1))return;use(h,L);for(const c of root().constructs||[])c.lastRound=0;logL('Impossible Workshop: all Mira Constructs/Gadgets refreshed. Use their Activate controls immediately.')}break;
  case'Malachar': if(L===15){use(h,L);x.buff.worldfire=true;logL('Worldfire armed: next damaging Spell gains +3 and splashes every Enemy in its target Location.')}else{if(!spend(h,1))return;use(h,L);x.buff.stormbornRound=g.round;logL('Stormborn Ascendant: damaging Spells gain +2 through end of this turn.')}break;
  case'Garruk': {
   if(L===15)return logL('Rage Beyond Death triggers automatically when Garruk would be Defeated.');
   if(typeof mpMode!=='undefined'&&mpMode==='remote'&&mpRoom)
    return window.ascMechanics33621?.command('TITAN_UNBOUND_START_1061',{},h);
   const result=window.ascGarrukTitan1061?.start(g,h,{turnHero:controlledHero(),pending:busy(),log:logL});
   if(result?.error)return logL(result.error);
   sync();return result;
  }
  case'Veyra': if(L===15){let all=allEnemies();if(!all.length)return;let locs=[...new Set(all.map(q=>q.t))],t=locs.length===1?locs[0]:locs[Math.max(0,(Number(prompt('Queen of Malisons — choose Location\n'+locs.map((t,i)=>`${i+1}. ${t.name}`).join('\n')))||1)-1)];if(!t)return;use(h,L);let list=livingEnemies(t).slice(0,3),status=prompt('Choose harmful Status: Weakened, Marked, Rooted, Stunned, Burning, Poisoned','Weakened')||'Weakened';for(const en of list)addCond(en,status);logL(`Queen of Malisons: ${list.length} Enemies gain ${status}.`)}else{return logL('Last Word triggers automatically after a Boss/Elite activation.')}break;
  case'Mordren': if(L===15){use(h,L);g.asc329=g.asc329||{bone:{},totem:{},used:{},turn:{},round:{}};let p=pos(h),ks=[key(p.x,p.y),...neighbors(p.x,p.y).map(n=>key(n.x,n.y))].filter(k=>g.tiles[k]);for(let i=0;i<2;i++){let k=ks[i%ks.length];g.asc329.bone[k]=(g.asc329.bone[k]||0)+1}logL('Army Without End: up to 2 Bone Servants recreated in Mordren\'s/connected Locations.')}else{if(!spend(h,1))return;use(h,L);x.buff.graveEmperorRound=g.round;logL('Grave Emperor active: Bone Servants gain +2 Attack/+1 Armor and may activate twice this round.')}break;
  case'Lucien': if(L===15)return stormBlades1061();else{use(h,L);x.buff.untouchableRound=g.round;logL('Untouchable Legend active until end of Lucien\'s turn: ignore Engagement, +4 Attack vs isolated targets, free Move after Attacks.')}break;
  case'Asha': if(L===15){use(h,L);for(const k of totemKeys())triggerTotem(k,'Conclave Eternal');let p=pos(h),allowed=[key(p.x,p.y),...neighbors(p.x,p.y).map(n=>key(n.x,n.y))].filter(k=>g.tiles[k]);g.asc329=g.asc329||{bone:{},totem:{},used:{},turn:{},round:{}};let counts={};for(const old of totemKeys()){let n=g.asc329.totem[old]||0;delete g.asc329.totem[old];for(let i=0;i<n;i++){let raw=prompt('Conclave Eternal — relocate Totem\n'+allowed.map((k,j)=>`${j+1}. ${g.tiles[k].name}`).join('\n'));let k=allowed[Number(raw)-1]||allowed[0];counts[k]=(counts[k]||0)+1}}Object.assign(g.asc329.totem,counts);logL('Conclave Eternal resolves.')}else{if(!spend(h,1))return;use(h,L);x.buff.voiceRound=g.round;logL('Voice Beyond Veil active through end of round. Totems trigger at Hero-turn boundaries.')}break;
 }
 sync();
}

const enemyArmorHooks=new WeakSet(),activeEnemyArmorReads=new Set();
function installEnemyArmorHook(){
 if(typeof window.effArmor!=='function'||enemyArmorHooks.has(window.effArmor))return;
 const base=window.effArmor;
 window.effArmor=function(en){
  // A later module can wrap or replace the Armor reader before a retry.
  if(activeEnemyArmorReads.has(en))return base.apply(this,arguments);
  activeEnemyArmorReads.add(en);
  try{
   let armor=base.apply(this,arguments);
   if(en?.lastWord3360UntilRound>=g.round)armor-=2;
   if(lvl('Veyra')>=14){
    const harmful=(en?.conditions||[]).filter(status=>HARM.includes(typeof status==='string'?status:status.name));
    if(harmful.length>=2)armor-=1;
   }
   const quarry=hs('Rowan').buff.quarry;
   if(lvl('Rowan')>=14&&quarry===en&&isPartyHero('Rowan')&&!heroDefeated('Rowan')){
    const hero=pos('Rowan'),enemy=findE?.(en);
    if(enemy&&graphDistance(hero.x,hero.y,enemy.x,enemy.y)<=1)armor-=1;
   }
   return Math.max(0,armor);
  }finally{
   activeEnemyArmorReads.delete(en);
  }
 };
 enemyArmorHooks.add(window.effArmor);
}
const heroAttackHooks=new WeakSet(),activeHeroAttacks=new Set();
function installPassives(){
 if(typeof window.heroArmorValue==='function'&&!String(window.heroArmorValue).includes('LV3360_ARMOR')){let base=window.heroArmorValue;window.heroArmorValue=function(h){/* LV3360_ARMOR */let v=base.apply(this,arguments),x=hs(h);if(h==='Thorne'&&lvl(h)>=15&&x.buff.avatarUntilRound>=g.round)v+=2;if(h==='Garruk'&&(window.ascGarrukTitan1061?.receipt(g)?window.ascGarrukTitan1061.active(g):lvl(h)>=16&&x.buff.titanUntilRound>=g.round))v+=2;if(h==='Aldric'&&lvl('Aldric')>=16&&hs('Aldric').buff.bastion&&hs('Aldric').buff.bastionUntilRound>=g.round)v+=2;if(h==='Elara'&&false){}if(lvl('Elara')>=14&&isPartyHero('Elara')&&!heroDefeated('Elara')&&same(h,'Elara')){let attacker=root().currentEnemy3360;if(attacker&&/Undead|Spirit|Blighted|Shadow/i.test(enemyTags(attacker)))v+=1}return v}}
 if(typeof window.activeAttackValue==='function'&&!String(window.activeAttackValue).includes('LV3360_ATTACK')){let base=window.activeAttackValue;window.activeAttackValue=function(){/* LV3360_ATTACK */let h=controlledHero(),v=base.apply(this,arguments),x=hs(h);if(h==='Thorne'&&lvl(h)>=15&&x.buff.avatarUntilRound>=g.round)v+=3;if(h==='Garruk'&&(window.ascGarrukTitan1061?.receipt(g)?window.ascGarrukTitan1061.active(g):lvl(h)>=16&&x.buff.titanUntilRound>=g.round))v+=5;if(h==='Garruk'&&lvl(h)>=13&&x.buff.bloodMomentum)v+=Number(x.buff.bloodMomentum||0);if(h==='Kael'&&lvl(h)>=13&&x.buff.flowingStorm)v+=Number(x.buff.flowingStorm||0);if(h==='Rowan'&&lvl(h)>=13&&x.buff.trailblazer)v+=Number(x.buff.trailblazer||0);if(lvl('Cassian')>=14&&partyHeroes().filter(a=>heroHasCondition(a,'Inspired')).length>=3&&heroHasCondition(h,'Inspired'))v+=1;return v}}
 if(typeof window.enterHeroLocation==='function'&&!String(window.enterHeroLocation).includes('LV3360_ENTER')){let base=window.enterHeroLocation;window.enterHeroLocation=function(h,x,y,label){/* LV3360_ENTER */let p0=pos(h),from=g.tiles?.[key(p0.x,p0.y)],enBefore=from?livingEnemies(from).slice():[];let r=base.apply(this,arguments),to=g.tiles?.[key(x,y)],s=hs(h);if(h==='Lyra'&&lvl(h)>=13&&enBefore.length&&onceRound(h,'shadowWeb')){let en=enBefore[0];if(en.hp>0){en.shadowWeb3360Round=g.round;en.shadowWeb3360=-1;logL(`Shadow Web: ${en.name} suffers -1 Attack through its next activation.`)}}if(h==='Rowan'&&lvl(h)>=13&&to&&onceRound(h,'trailblazer')){let unrevealed=Object.values(to.edges||{}).some(Boolean)&&neighbors(x,y).length<4;if(unrevealed){s.buff.trailblazer=1;logL('Trailblazer: Rowan\'s next Attack this Round gains +1 Attack.')}}if(h==='Thorne'&&lvl(h)>=13&&to&&isNatureTile(to)){let k=key(x,y);root().natureHealed=root().natureHealed||{};let hk=h+':'+k;if(!root().natureHealed[hk]){root().natureHealed[hk]=true;healHeroBy(h,1,'Ancient Growth')}}if(h==='Kael'&&lvl(h)>=13&&/free|flow|step|beyond|sequence/i.test(String(label))){s.buff.flowingStorm=Math.min(3,Number(s.buff.flowingStorm||0)+1)}if(h==='Asha'&&lvl('Asha')>=14&&g.asc329?.totem?.[key(x,y)]&&onceRound('Asha','totemEntry'))triggerTotem(key(x,y),'Spirit Totem Entry');return r}}
 if(typeof window.addHeroCondition==='function'&&!String(window.addHeroCondition).includes('LV3360_COND')){let base=window.addHeroCondition;window.addHeroCondition=function(h,n){/* LV3360_COND */if(lvl('Asha')>=14&&HARM.includes(String(n))&&g.asc329?.totem?.[key(pos(h).x,pos(h).y)]&&onceRound('Asha','ancestorShelter')){logL(`Ancestor's Shelter: ${n} is ignored for ${heroDisplayName(h)}.`);return false}let before=heroHasCondition(h,n),r=base.apply(this,arguments);if(!before&&n==='Inspired'&&lvl('Cassian')>=13&&isPartyHero('Cassian')&&!heroDefeated('Cassian')&&same(h,'Cassian')&&onceRound('Cassian','resonantVerse')&&confirm(`Resonant Verse: ${heroDisplayName(h)} may draw 1 then discard 1. Resolve?`))drawDiscard(h);return r}}
 if(typeof window.healHeroBy==='function'&&!String(window.healHeroBy).includes('LV3360_HEAL')){let base=window.healHeroBy;window.healHeroBy=function(h,n,label){/* LV3360_HEAL */let before=hp(h),r=base.apply(this,arguments),gain=Math.max(0,hp(h)-before);if(gain>0&&lvl('Elara')>=13&&isPartyHero('Elara')&&!heroDefeated('Elara')&&same(h,'Elara')&&hp(h)<=heroMaxHp(h)/2&&onceRound('Elara','mercyUnbound')){drawCardsForHero(h,1);logL(`Mercy Unbound: ${heroDisplayName(h)} draws 1 card.`)}return r}}
 if(typeof window.damageHeroBy==='function'&&!String(window.damageHeroBy).includes('LV3360_DAMAGE')){let base=window.damageHeroBy;window.damageHeroBy=function(h,n,label='Effect'){/* LV3360_DAMAGE */n=Number(n)||0;let before=hp(h),att=root().currentEnemy3360;if(lvl('Elara')>=15&&isPartyHero('Elara')&&!used('Elara','miracleWeaver')&&before>0&&before-n<=0&&confirm(`Miracle Weaver: prevent ${heroDisplayName(h)} from being Defeated?`)){use('Elara','miracleWeaver');n=Math.max(0,before-2);let r=base.call(this,h,n,label);setHp(h,2);removeHarm(h);logL(`Miracle Weaver: ${heroDisplayName(h)} remains at 2 Health.`);return r}if(h==='Garruk'&&lvl(h)>=15&&!used(h,'rageBeyondDeath')&&!window.ascGarrukRageBeyondDeath1061?.managed(g)&&before>0&&before-n<=0){use(h,'rageBeyondDeath');n=Math.max(0,before-1);let r=base.call(this,h,n,label);setHp(h,1);let q=chooseEnemy(h,'Rage Beyond Death — choose Enemy for free Basic Attack',1);if(q)directAttack(h,q,'Rage Beyond Death',4,0);return r}if(lvl('Seraphine')>=16&&hs('Seraphine').buff.oathRound===g.round&&same(h,'Seraphine')&&/ENEMY ATTACK/i.test(String(label))&&before>0&&before-n<1)n=Math.max(0,before-1);let r=base.call(this,h,n,label);const finish=()=>{if(h==='Lucien'&&lvl(h)>=14&&att&&n<=2&&!(window.ascPerfectRiposte1061?.active(g)&&window.ascEnemyWorld1074?.C.byId[window.ascEnemyWorld1074.enemyId(att)])&&onceRound(h,'perfectRiposte')){let q=findE(att);if(q)directAttack(h,q,'Perfect Riposte')}if(h!=='Seraphine'&&lvl('Seraphine')>=14&&isPartyHero('Seraphine')&&!heroDefeated('Seraphine')&&same(h,'Seraphine')&&att&&n>0&&onceRound('Seraphine','judgment')){hs('Seraphine').buff.judgmentTarget=att;hs('Seraphine').buff.judgmentBonus=2;logL(`Judgment Unbroken: Seraphine's next Attack against ${att.name} gains +2.`)}};const status=window.ascStatusRules33627;if(status)status.afterHeroDamage(status.body(g,h),finish);else finish();return r}}
 if(typeof window.enemyAttackValue322==='function'&&!String(window.enemyAttackValue322).includes('LV3360_ENATK')){let base=window.enemyAttackValue322;window.enemyAttackValue322=function(en,p,target){/* LV3360_ENATK */root().currentEnemy3360=en;let v=base.apply(this,arguments);if(en?.shadowWeb3360Round===g.round)v=Math.max(0,v-1);if(en?.lastWord3360UntilRound>=g.round)v=Math.max(0,v-2);if(lvl('Seraphine')>=15&&isPartyHero('Seraphine')&&!heroDefeated('Seraphine')){let ep=findE?.(en),sp=pos('Seraphine');if(ep&&ep.x===sp.x&&ep.y===sp.y&&!enemyBoss(en))v=Math.min(v,Number(effAttack(en)||v))}return v}}
 if(typeof window.enemyEndActivation322==='function'&&!String(window.enemyEndActivation322).includes('LV3360_ENEND')){let base=window.enemyEndActivation322;window.enemyEndActivation322=function(en,p,target){/* LV3360_ENEND */let r=base.apply(this,arguments);if(lvl('Veyra')>=16&&isPartyHero('Veyra')&&!heroDefeated('Veyra')&&enemyElite(en)&&!used('Veyra','lastWord')&&confirm(`Last Word: punish ${en.name} after its activation?`)){use('Veyra','lastWord');en.hp=Math.max(0,en.hp-3);en.lastWord3360UntilRound=g.round+1;en.lastWordArmor3360=2;logL(`Last Word: ${en.name} suffers 3 damage, -2 Attack and -2 Armor through its next activation.`)}root().currentEnemy3360=null;return r}}
 installEnemyArmorHook();
 if(typeof window.runtimeHeroAttackEnemy==='function'&&!heroAttackHooks.has(window.runtimeHeroAttackEnemy)){
  const base=window.runtimeHeroAttackEnemy;
  window.runtimeHeroAttackEnemy=function(h,c,q,bonus=0,ignore=0){
   if(activeHeroAttacks.has(q))return base.call(this,h,c,q,bonus,ignore);
   activeHeroAttacks.add(q);
   try{
    const x=hs(h),before=q?.en?.hp||0;
    if(lvl('Cassian')>=14&&partyHeroes().filter(hero=>heroHasCondition(hero,'Inspired')).length>=3&&heroHasCondition(h,'Inspired'))bonus+=1;
    if(h==='Rowan'&&x.buff.trailblazer){bonus+=x.buff.trailblazer;x.buff.trailblazer=0}
    if(h==='Seraphine'&&x.buff.judgmentTarget===q.en){
     bonus+=Number(x.buff.judgmentBonus||0);x.buff.judgmentTarget=null;x.buff.judgmentBonus=0;
    }
    if(h==='Kael'&&lvl(h)>=14&&!harmful(h).length&&/Basic/i.test(String(c?.name||'')))ignore+=1;
    if(h==='Malachar'){
     if(lvl(h)>=13&&/Fire|Lightning/i.test(String([c?.traits,c?.keywords].join(' '))))ignore+=1;
     if(lvl(h)>=16&&x.buff.stormbornRound===g.round)bonus+=2;
     if(lvl(h)>=15&&x.buff.worldfire&&/Spell/i.test(String(c?.traits||'')))bonus+=3;
    }
    if(h==='Lucien'&&lvl(h)>=16&&x.buff.untouchableRound===g.round&&q?.t&&livingEnemies(q.t).length===1)bonus+=4;
    if(h==='Lucien'&&lvl(h)>=13&&x.buff.webTarget===q.en){bonus+=1;x.buff.webTarget=null}
    if(h==='Garruk'&&lvl(h)>=13&&x.buff.bloodMomentum){bonus+=x.buff.bloodMomentum;x.buff.bloodMomentum=0}
    const result=base.call(this,h,c,q,bonus,ignore),dealt=Math.max(0,before-(q?.en?.hp||0));
    if(h==='Malachar'&&lvl(h)>=13&&/Frost/i.test(String([c?.traits,c?.keywords,c?.name].join(' ')))&&dealt>0)q.en.movePenalty3360=1;
    if(h==='Malachar'&&lvl(h)>=14&&dealt>0){
     const hits=x.round.effectHits??={},attackKey=(c?.uid||c?.id||c?.name||'attack')+':'+g.round;
     hits[attackKey]=(hits[attackKey]||0)+1;
     if(hits[attackKey]===2&&onceRound(h,'chainReaction')){
      const other=allEnemies().find(target=>target.en!==q.en&&(target.t===q.t||graphDistance(q.x??0,q.y??0,target.x,target.y)<=1));
      if(other){
       other.en.hp=Math.max(0,other.en.hp-2);
       logL('Chain Reaction: '+other.en.name+' suffers 2 damage.');
      }
     }
    }
    if(h==='Malachar'&&lvl(h)>=15&&x.buff.worldfire&&/Spell/i.test(String(c?.traits||''))){
     x.buff.worldfire=false;
     for(const other of livingEnemies(q.t).filter(enemy=>enemy!==q.en)){
      other.hp=Math.max(0,other.hp-Math.max(0,heroAttackDisplay(h)+3-enemyArmor(other)));
      logL('Worldfire: '+other.name+' is struck by the copied Location effect.');
     }
    }
    if(h==='Lucien'&&lvl(h)>=13&&q?.t&&livingEnemies(q.t).length===1){
     const position=pos(h),other=allEnemies().find(target=>target.t!==q.t&&graphDistance(position.x,position.y,target.x,target.y)<=1&&livingEnemies(target.t).length===1);
     if(other)x.buff.webTarget=other.en;
    }
    if(h==='Lucien'&&lvl(h)>=16&&x.buff.untouchableRound===g.round)freeMove(h,1,'Untouchable Legend');
    return result;
   }finally{
    activeHeroAttacks.delete(q);
   }
  };
  heroAttackHooks.add(window.runtimeHeroAttackEnemy);
 }
 if(typeof window.attack==='function'&&!String(window.attack).includes('LV3360_BASIC')){
  const base=window.attack;
  window.attack=function(){/* LV3360_BASIC */
   const game=g,h=controlledHero(),x=hs(h),before=heroActionCount(h);
   const blood=Number(x.buff.bloodMomentum||0),flow=Number(x.buff.flowingStorm||0),trail=Number(x.buff.trailblazer||0);
   const finish=result=>{
    if(g!==game||heroActionCount(h)>=before)return result;
    if(h==='Garruk'&&blood)x.buff.bloodMomentum=0;
    if(h==='Kael'&&flow)x.buff.flowingStorm=0;
    if(h==='Rowan'&&trail)x.buff.trailblazer=0;
    if(h==='Garruk'&&lvl(h)>=16&&!window.ascGarrukTitan1061?.receipt(g)&&x.buff.titanUntilRound>=g.round){
     const q=chooseEnemy(h,"Titan Unbound — choose an additional target in Garruk's Location",0);
     if(q)directAttack(h,q,'Titan Unbound additional target');
    }
    if(h==='Lucien'&&lvl(h)>=16&&x.buff.untouchableRound===g.round)freeMove(h,1,'Untouchable Legend');
    return result;
   };
   const result=base.apply(this,arguments);
   return result?.then?result.then(value=>value===false?value:finish(value)):finish(result);
  };
 }
 if(typeof window.recordKill32521==='function'&&!String(window.recordKill32521).includes('LV3360_KILL')){let base=window.recordKill32521;window.recordKill32521=function(h,en,label){/* LV3360_KILL */let q=findE?.(en),r=base.apply(this,arguments);if(q)onKill(h,q,label);return r}}
 if(typeof window.enemyStartActivation322==='function'&&!String(window.enemyStartActivation322).includes('LV3360_ENSTART')){let base=window.enemyStartActivation322;window.enemyStartActivation322=function(en,p){/* LV3360_ENSTART */if(lvl('Rowan')>=15&&hs('Rowan').buff.quarry===en&&!used('Rowan','apexHunter')&&confirm(`Apex Hunter: ${en.name} is activating. Move Rowan up to 2 connections toward it and make a free Basic Attack?`)){use('Rowan','apexHunter');freeMove('Rowan',2,'Apex Hunter');let q=findE?.(en);if(q)directAttack('Rowan',q,'Apex Hunter')}return base.apply(this,arguments)}}
 if(typeof window.addCond==='function'&&!String(window.addCond).includes('LV3360_ENCOND')){let base=window.addCond;window.addCond=function(en,n){/* LV3360_ENCOND */let had=hasCond(en,n),r=base.apply(this,arguments);if(!had&&HARM.includes(String(n))&&lvl('Veyra')>=13&&isPartyHero('Veyra')&&!heroDefeated('Veyra')&&onceRound('Veyra','cursedNetwork')){let q=findE?.(en);if(q){let z=livingEnemies(q.t).find(e=>e!==en&&!hasCond(e,n));if(z){addCond(z,n);logL(`Cursed Network: ${z.name} also gains ${n}.`)}}}return r}}
 if(typeof window.playExtraCard==='function'&&!String(window.playExtraCard).includes('LV3360_CARD')){let base=window.playExtraCard;window.playExtraCard=function(c){/* LV3360_CARD */let h=controlledHero(),x=hs(h),beforeA=heroActionCount(h),isSpell=h==='Vaelis'&&!c?._free3360&&/Spell/i.test(String(c?.traits||''));const wasHeld=h==='Vaelis'&&runtimeHeroState(h)?.hand?.some(card=>card.uid===c?.uid);let oldCost=c?.cost,parallel=false;const authoritativeParallel=globalThis.ascEnemyRuntime1074?.runicVaelisParallel1061?.(h,c);if(authoritativeParallel===undefined&&isSpell&&lvl(h)>=14&&x.round.firstSpellRound===g.round&&x.round.firstSpellName!==c.name&&x.round.parallelUsed!==g.round){c.cost=Math.max(0,Number(c.cost||0)-1);parallel=true}let r;try{r=base.apply(this,arguments)}finally{if(c)c.cost=oldCost}const spent=heroActionCount(h)<beforeA,resolved=spent||wasHeld&&!runtimeHeroState(h)?.hand?.some(card=>card.uid===c?.uid);if(resolved){x.round.actionTypes=x.round.actionTypes||[];let arr=Array.isArray(x.round.actionTypes)?x.round.actionTypes:[...x.round.actionTypes];if(!arr.includes(c.category||'Card'))arr.push(c.category||'Card');x.round.actionTypes=arr;if(isSpell){if(x.round.firstSpellRound!==g.round){x.round.firstSpellRound=g.round;x.round.firstSpellName=c.name}else if(parallel){x.round.parallelUsed=g.round;logL('Parallel Casting: second different Spell cost 1 fewer Action.')}if(lvl(h)>=13&&x.round.arcaneSov!==g.round){x.round.arcaneSov=g.round;logL('Arcane Sovereignty: Arcane prerequisite may be treated as satisfied for this Spell.')}if(!worldAuthority3360()&&lvl(h)>=16&&x.buff.masterRealityRound===g.round&&Number(x.buff.masterRealityCopies||0)<3&&c.speed!=='Reaction'){x.buff.masterRealityCopies=(x.buff.masterRealityCopies||0)+1;let s=runtimeHeroState(h);if(s){let echo={...c,uid:(c.uid||c.id)+'-echo3360-'+x.buff.masterRealityCopies,name:'Echo: '+c.name,cost:0,_free3360:true};s.hand.push(echo);logL(`Master of Reality: a free echo of ${c.name} is added to Vaelis's hand.`)}}}if(x.buff.songReturnRound===g.round&&!x.buff.songReturned){x.buff.songReturned=true;let hand=runtimeHeroState(h)?.hand,disc=runtimeHeroState(h)?.discard,idx=disc?.findIndex(z=>(z.uid||z.id)===(c.uid||c.id));if(idx>=0){let z=disc.splice(idx,1)[0];hand.push(z);logL(`Song That Remains: ${c.name} returns to ${heroDisplayName(h)}'s hand.`)}}if(c?._free3360){let s=runtimeHeroState(h);if(spent&&!worldAuthority3360())s.actions=beforeA;let di=s.discard.findIndex(z=>z.uid===c.uid);if(di>=0)s.discard.splice(di,1);logL(`Master of Reality echo resolves for 0 Actions.`)}}return r}}
}

function installActionTracking(){
 for(const name of ['attack','explore','search','runtimeHeroMove']){
  const old=window[name];if(typeof old!=='function'||String(old).includes('LV3360_TRACK'))continue;
  window[name]=function(){/* LV3360_TRACK */
   const game=g,h=controlledHero(),before=heroActionCount(h),origin=pos(h);
   const localKael=h==='Kael'&&!worldAuthority3360();
   if(localKael&&name==='search')return old.apply(this,arguments);
   const token=localKael?window.ascStatusRules33627?.activationToken(game,h):null;
   const record=()=>{
    if(g!==game||token&&window.ascStatusRules33627.activationToken(g,h)!==token)return;
    const destination=pos(h);
    if(heroActionCount(h)>=before&&origin.x===destination.x&&origin.y===destination.y)return;
    const x=hs(h),type=name==='runtimeHeroMove'?'Move':name[0].toUpperCase()+name.slice(1);
    if(token){
     if(x.perfectSequenceTurn1061&&x.perfectSequenceTurn1061!==token)x.round.actionTypes=[];
     x.perfectSequenceTurn1061=token;
    }
    const types=Array.isArray(x.round.actionTypes)?x.round.actionTypes:[];
    if(!types.includes(type))types.push(type);
    x.round.actionTypes=types;
   };
   const result=old.apply(this,arguments);
   if(result?.then&&(localKael||name==='attack'))return result.then(value=>{
    if(value!==false||name!=='attack')record();
    return value;
   });
   record();return result;
  };
 }
}
function abilityMeta(h,L){return META?.[h]?.[L]||{kind:'passive'}}
function abilityState(h,L){
 let m=abilityMeta(h,L),x=hs(h),status='PASSIVE',ready=false,usedNow=false;
 if(h==='Lyra'&&L===15&&worldAuthority3360()){
  const rules=window.ascLyraNoWitnesses1061;
  if(rules?.pending(g,h))return {...m,status:'READY',ready:true,used:false,type:'ACTIVATED',actionLabel:'Resolve No Witnesses'};
  if(rules?.used(g))return {...m,status:'USED THIS QUEST',ready:false,used:true,type:'TRIGGERED'};
 }
 if(m.kind==='passive')return{...m,status,ready:false,used:false,type:'PASSIVE'};
 if(m.kind==='quest-choice')return{...m,status:x.buff?.blueprint?'PASSIVE':'READY',ready:!x.buff?.blueprint,used:!!x.buff?.blueprint,type:'QUEST CHOICE'};
 if(m.kind.endsWith('-round')){usedNow=x.round?.[m.roundKey]===g.round||h==='Lucien'&&L===14&&window.ascPerfectRiposte1061?.used(g);status=usedNow?'USED THIS ROUND':'READY';ready=!usedNow;return{...m,status,ready,used:usedNow,type:m.kind.startsWith('active')?'ACTIVATED':'TRIGGERED'}}
 if(m.kind.endsWith('-quest')){usedNow=h==='Lyra'&&L===16?window.ascNightSovereign1061?.used(g)??false:used(h,m.usedKey??L);status=usedNow?'USED THIS QUEST':'READY';ready=!usedNow;return{...m,status,ready,used:usedNow,type:m.kind.startsWith('active')?'ACTIVATED':'TRIGGERED'}}
 return{...m,status:'PASSIVE',ready:false,used:false,type:'PASSIVE'}
}
function statusStyle(st){
 if(st.status==='PASSIVE')return'background:#263b2a;color:#bfe6b8;border-color:#4f7b56';
 if(st.status==='READY')return'background:#3a2d0f;color:#ffd976;border-color:#a47b2a';
 if(st.status==='USED THIS ROUND')return'background:#263546;color:#a9c9eb;border-color:#466787';
 return'background:#3b2525;color:#e8b0a8;border-color:#7a4747';
}
function renderPanel(){
 let old=document.getElementById('levelAbilities3360');
 if(!g||!document.getElementById('partyPanel')){old?.remove();return}
 let h=controlledHero();
 if(!AB[h]||lvl(h)<13){old?.remove();return}
 if(!old){old=document.createElement('div');old.id='levelAbilities3360';old.className='panel';old.style.cssText='margin-top:10px;border:1px solid #9a7838;background:linear-gradient(180deg,rgba(35,25,12,.96),rgba(15,12,8,.96));';document.getElementById('partyPanel').after(old)}
 let rows=[];
 for(let L=13;L<=16;L++){
  if(lvl(h)<L)continue;
  let [nm,tx]=AB[h][L],stt=abilityState(h,L),clickable=stt.type==='ACTIVATED',disabled=clickable&&!stt.ready;
  let timing=stt.type==='PASSIVE'?'Always active':stt.type==='TRIGGERED'?'Triggers automatically; prompts when a choice is required':stt.type==='QUEST CHOICE'?'Chosen at Quest start':(Number(stt.cost||0)>0?`${stt.cost} Action${Number(stt.cost||0)===1?'':'s'} to activate`:'Activate when legal');
  let control=clickable?`<button data-lv3360="${L}" ${disabled?'disabled':''}>${disabled?stt.status:(Number(stt.cost||0)>0?`Activate · ${stt.cost} Action${Number(stt.cost||0)===1?'':'s'}`:stt.actionLabel||'Activate Ability')}</button>`:`<span class="muted" style="font-size:11px">${timing}</span>`;
  rows.push(`<div class="lvAbilityRow3360" data-lv-row="${L}" style="padding:8px 0;border-bottom:1px solid rgba(180,140,70,.25)"><div style="display:flex;gap:7px;align-items:center;justify-content:space-between;flex-wrap:wrap"><b>Lv ${L} — ${nm}</b><span data-lv-state="${L}" style="font-size:10px;font-weight:800;letter-spacing:.04em;padding:3px 7px;border:1px solid;border-radius:999px;${statusStyle(stt)}">${stt.status}</span></div><div class="muted" style="margin:4px 0 6px">${tx}</div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="font-size:10px;letter-spacing:.05em;color:#d7bd7a;font-weight:700">${stt.type}</span>${control}</div></div>`)
 }
 old.innerHTML=`<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="color:#f0cf79">HERO ABILITIES</b><div class="muted">${heroDisplayName(h)} · Level ${lvl(h)}</div></div><div style="font-size:10px;color:#b8a67d;text-align:right">PASSIVE · READY<br/>ROUND / QUEST tracking</div></div>${rows.join('')}<div style="margin-top:6px;font-size:11px;color:#b8a67d">Triggered abilities resolve automatically or prompt when a choice is required. Activated abilities use the button above. · v${V}</div>`;
 old.querySelectorAll('[data-lv3360]').forEach(b=>b.onclick=()=>{useAbility(h,Number(b.dataset.lv3360));try{renderPanel()}catch(_){}})
}

function renderPieces(){document.querySelectorAll('.lvPiece3360').forEach(e=>e.remove());for(const c of root().constructs||[]){let t=g.tiles?.[c.k];if(!t)continue;let el=[...document.querySelectorAll('.tile')].find(e=>e.dataset?.id===t.id||e.querySelector('.tname')?.textContent?.startsWith(t.name));if(el){let d=document.createElement('div');d.className='lvPiece3360';d.style.cssText='margin-top:3px;text-align:center;color:#f0cf79;font-weight:700';d.textContent=`⚙ Grand Construct ${c.hp}/${c.maxHp}`;el.appendChild(d)}}for(const [k,type] of Object.entries(root().nature||{})){let t=g.tiles?.[k];if(!t)continue;let el=[...document.querySelectorAll('.tile')].find(e=>e.dataset?.id===t.id||e.querySelector('.tname')?.textContent?.startsWith(t.name));if(el){let d=document.createElement('div');d.className='lvPiece3360';d.style.cssText='margin-top:3px;text-align:center;color:#9bd18b;font-weight:700';d.textContent=type==='Worldroot'?'🌳 Worldroot':'🌿 Nature';el.appendChild(d)}}}
function roundStart(){let r=root();if(r.round===g.round)return;
 const realityRound=r.hero?.Vaelis?.buff?.masterRealityRound;
 if(!worldAuthority3360()&&realityRound&&realityRound!==g.round){
  const vaelis=runtimeHeroState('Vaelis');
  if(vaelis)for(const zone of ['hand','deck','discard'])vaelis[zone]=(vaelis[zone]||[]).filter(card=>!card._free3360||!/-echo3360-[1-3]$/.test(card.uid||''));
 }
 r.round=g.round;r.roundStart={};for(const h of partyHeroes()){r.roundStart[h]={...pos(h)};let x=hs(h);x.round={};x.turnStart=x.turnStart||{};x.turnStart[h]={...pos(h)};if(h==='Mira'&&lvl(h)>=14&&!x.buff.blueprint){let ch=prompt('Adaptive Blueprint — choose offense, defense, or support for this Quest.','offense')||'offense';x.buff.blueprint=/def/i.test(ch)?'defense':/sup/i.test(ch)?'support':'offense';logL('Adaptive Blueprint: '+x.buff.blueprint+'.')}if(h==='Seraphine'&&lvl(h)>=13){setTimeout(()=>{if(isPartyHero(h)&&!heroDefeated(h)&&g?.phase==='Hero Phase'&&hs(h).round.banner!==g.round){}},0)}if(h==='Asha'&&lvl(h)>=16&&x.buff.voiceRound===g.round)for(const k of totemKeys())triggerTotem(k,'Voice Beyond Veil — round start')}
}
function installRender(){if(typeof window.render==='function'&&!String(window.render).includes('LV3360_RENDER')){let base=window.render;window.render=function(){/* LV3360_RENDER */let r=base.apply(this,arguments);try{roundStart();renderPanel();renderPieces()}catch(e){console.warn('3360 level render',e)}return r}}}
function install(){installPassives();installActionTracking();installRender();window.ascLevel3360={version:V,abilities:AB,meta:META,use:useAbility,afterLocalKill,localNoWitnessesPending,waitForLocalNoWitnesses,state:()=>root(),level:lvl,status:abilityState,renderPanel,reconnectEnemyArmor:installEnemyArmorHook};window.ASCENDANCE_LEVEL_RUNTIME_VERSION=V;try{roundStart();renderPanel()}catch(_){} }
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,40));else setTimeout(install,40);setTimeout(install,900);setTimeout(install,2200);
})();
