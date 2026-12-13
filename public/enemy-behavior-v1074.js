// Pure Enemy decisions grounded in v10.59 Enemies columns E and P.
// Interpretations below make ambiguous prose deterministic; they are not new card text.
(function(root,factory){const catalog=typeof module==='object'&&module.exports?require('./enemy-catalog-v1074.js'):root.ascEnemyCatalog1074;const api=factory(catalog);if(typeof module==='object'&&module.exports)module.exports=api;else root.ascEnemyBehavior1074=api})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';
if(!C)throw Error('Enemy behavior requires the v10.59 catalog.');
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k),num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const directions={N:[0,-1,'S'],E:[1,0,'W'],S:[0,1,'N'],W:[-1,0,'E']};
const interpretations=Object.freeze({
 strongest:'Strongest means highest current Attack. An explicitly named Threat, Health or Armor priority uses that value instead.',
 isolated:'An isolated target has no other living, targetable Hero in its Location.',
 support:'Support/backline means an explicitly supplied support, healer, caster or ranged role, a spellcaster flag, or a positive Hero attack range.',
 wounded:'Wounded means below maximum Health; more wounded targets have the lower remaining-Health fraction.',
 weak:'Weak means lowest current Health, then lowest Armor.',
 objectives:'Use active, supplied objective records. Objective interaction records apply in their recorded Round. Unspecified objective types do not manufacture objectives.',
 guard:'Hold/guard means remain at the matching objective or named Location; an explicit one-connection chase permits that leash. With no matching anchor revealed, hold the current Location.',
 allies:'Stay near allies means prefer matching allies within one connection. Support units choose a safer legal nearby position; support prose alone does not permit leaving Engagement.',
 focus:'Retain an explicitly persistent focus while its target remains legal and reachable. Explicit Challenge overrides that focus; nearest-first instructions still re-evaluate nearest targets.',
 tieBreak:'After printed priorities: shortest connection distance, lowest current Health, highest Threat, supplied party order, then Hero ID.',
 movement:'Ordinary routes use reciprocal revealed connections, spend Movement on leaving terrain, stop on Engagement, and obey movement-preventing Conditions. Special movement needs supplied permissions.',
 ranged:'A valid target already in Range normally holds the shooter in place. Only explicit retreat/reposition text or supplied abilities permit repositioning. Reach remains melee.'
});
const table={};
function add(id,priorities,mode,extra={}){const row=C.get(id);if(!row)throw Error('Unknown Enemy strategy '+id);table[id]={id,profile:row.profile,priorities:priorities.split(' ').filter(Boolean),mode,printedBehavior:row.behaviorText,source:'Enemies!P'+row.source.row,...extra}}
add('E001','nearest','advance');
add('E002','nearest','ranged',{inRangeFirst:true,repositionEngaged:true});
add('E003','nearest','advance',{inRangeFirst:true,allies:'Goblin',protectAllies:true});
add('E004','isolated defended','skirmish',{allies:'Goblin'});
add('E005','nearest','support',{allies:'Goblin',woundedAllies:true});
add('E006','threateningAllies nearest','formation',{allies:'Goblin',protectAllies:true});
add('E007','nearest','support',{allies:'Beast',attackFallback:true});
add('E008','nearest','support',{allies:'Goblin',largestGroup:true,avoidMelee:true});
add('E009','nearest lowestHealth','advance',{neverRetreat:true});
add('E010','highestThreat','formation',{allies:'Goblin',focus:true,neverRetreat:true});
add('E011','backline lowestArmor','skirmish');
add('E012','nearestObjective','control',{objectives:['*'],allies:'*',avoidMelee:true});
add('E013','isolated lowestArmor','skirmish');
add('E014','clustered','ranged',{inRangeFirst:true,allies:'Goblin'});
add('E015','highestAttack','advance',{challengeNearby:true,focus:true});
add('E016','nearest','support',{allies:'Goblin',objectives:['*'],strategic:true,avoidMelee:true});
add('E017','unhexed','support',{allies:'Goblin'});
add('E018','threateningLeader nearest','guard',{leaderIds:['E010','E032'],leash:0});
add('E019','highestAttack','support',{allies:'Goblin',largestGroup:true});
add('E020','isolated lowestHealth','formation',{allies:'Beast',focus:true});
add('E021','lowestArmor','formation',{allies:'Beast'});
add('E022','unwebbed mobileBackline','advance',{attackPriorities:['webbed','nearest']});
add('E023','poisoned','control',{feature:'web',allies:'Spider'});
add('E024','nearest','advance',{straight:true});
add('E025','nearest highestHealth','advance',{focusOnTies:true});
add('E026','isolatedBackline backline isolated','skirmish');
add('E027','ownRestrained isolated unrestrained','advance');
add('E028','nearest highestHealth','advance',{neverRetreat:true});
add('E029','isolated wounded','formation',{allies:'Beast',focus:true});
add('E030','clustered','advance');
add('E031','clustered','ranged',{allies:'Beast'});
add('E032','attackingSelf highestAttack','guard',{allies:'Goblin',holdNames:['Throne Room'],leash:0});
add('E033','isolated lowestArmor','skirmish',{allyIds:['E033','E034','E035','E036','E037','E038']});
add('E034','lowestArmor','ranged',{inRangeFirst:true,escapeWhenPermitted:true});
add('E035','highestAttack','support',{allies:'Cult',allyIds:['E036','E037'],avoidMelee:true});
add('E036','carryingObjective backline isolated','skirmish');
add('E037','nearest guardedDefender','advance',{neverRetreat:true});
add('E038','nearest','guard',{objectives:['*'],leaderIds:['*'],leash:1,defensive:true});
add('E039','unengaged nearest isolatedUnderground','skirmish',{preferredTerrain:['underground','tunnel','cistern']});
add('E040','nearest','formation',{allies:'Undead',objectives:['*'],strategic:true});
add('E041','mobile objectiveApproach','ranged',{inRangeFirst:true});
add('E042','mostActions lowestArmor','skirmish',{avoidDefenders:true});
add('E043','nearest','support',{allies:'Undead',allyIds:['E044'],objectives:['*'],avoidMelee:true});
add('E044','highestAttack','guard',{objectives:['*'],leash:0});
add('E045','backline defended','skirmish',{avoidDefenders:true});
add('E046','highestAttack','support',{allies:'Cult|Veil',largestGroup:true,avoidMelee:true});
add('E047','marked isolated','skirmish',{retreat:true});
add('E048','highestAttack','guard',{objectives:['ritual'],holdNames:['Black Cathedral'],conditionalObjectives:['ritual'],allyIds:['E035','E046'],leash:0});
add('E049','objectiveInteraction','guard',{objectives:['crown','ward'],allies:'Guard',leash:0});
add('E050','objectiveInteraction','control',{objectives:['crown','ward'],neverRetreat:true});
add('E051','nearest','advance',{allyIds:['E051'],joinAllyOnEqualRoute:true});
add('E052','clustered nearStructure','advance',{strategic:true});
add('E053','objectiveInteraction','ranged',{objectives:['*']});
add('E054','nearest','support',{allies:'Construct',objectives:['*'],woundedAllies:true,avoidMelee:true});
add('E055','objectiveInteraction','guard',{objectives:['forge','relay','anchor'],leash:0});
add('E056','objectiveInteraction clustered','guard',{objectives:['anchor','relay'],holdIds:['L100'],leash:0});
add('E057','nearest objectiveInteraction','advance',{objectives:['route','*']});
add('E058','isolated backline','skirmish',{preferredTerrain:['dark','ancient','underground']});
add('E059','objectiveInteraction','guard',{objectives:['*'],allies:'Compact',leash:0});
add('E060','objectiveInteraction','guard',{objectives:['chain','relay'],holdNames:['Chain Relay'],allies:'Guard|Compact',leash:0});
add('E061','backline','skirmish',{keepMoving:true});
add('E062','nearest','guard',{objectives:['forge','worldforge'],holdNames:['Forge','Worldforge'],leash:1});
add('E063','nearest','support',{allies:'Guard|Guardian',objectives:['*'],avoidMelee:true});
add('E064','nearestObjective','formation',{allies:'Compact',objectives:['*']});
add('E065','objectiveInteraction','control',{objectives:['memory','resonance'],preferredTerrain:['ancestral','ancient']});
add('E066','objectiveInteraction clustered','guard',{objectives:['node'],holdIds:['L115'],leash:0});
add('E067','objectiveInteraction','guard',{objectives:['mountain ward','ward'],leash:0});
add('E068','objectiveInteraction','control',{objectives:['ward'],neverRetreat:true});
add('E069','vulnerable nearestObjective','objective',{objectives:['*']});
add('E070','isolated lowestHealth','skirmish');
add('E071','clustered','guard',{objectives:['*'],leash:1});
add('E072','protected','support',{allies:'Blight',avoidMelee:true});
add('E073','isolated','ranged',{retreat:true});
add('E074','objectiveInteraction','guard',{objectives:['root vein','vein'],holdNames:['Den'],leash:0});
add('E075','nearest','guard',{objectives:['*'],allyIds:['E076','E081'],leash:0});
add('E076','nearest','support',{feature:'blight',allies:'Guard|Blight',objectives:['*']});
add('E077','nearestObjective','guard',{objectives:['ward'],allies:'Spirit|Guard',leash:0});
add('E078','backline','skirmish');
add('E079','objectiveInteraction','guard',{objectives:['*'],leash:0});
add('E080','nearestObjective','guard',{objectives:['gate','root','shrine'],leash:0});
add('E081','objectiveInteraction','guard',{objectives:['binding','bind'],leash:0});
add('E082','clustered','guard',{objectives:['route','passage','chokepoint'],leash:0,strategic:true});
add('E083','backline protected','control');
add('E084','objectiveInteraction','guard',{objectives:['root'],holdNames:['Green Cathedral'],leash:0});
add('E085','backline','support',{allies:'*',largestGroup:true});
add('E086','objectiveInteraction','support',{objectives:['root'],allies:'*'});
add('E087','objectiveInteraction','control',{objectives:['root'],neverRetreat:true});
add('E088','nearest','objective',{objectives:['*']});
add('E089','isolated','skirmish');
add('E090','objectiveInteraction wounded','objective',{objectives:['*']});
add('E091','nearest','support',{allies:'*',avoidMelee:true});
add('E092','nearest','guard',{objectives:['chokepoint','route','passage'],leash:0,strategic:true});
add('E093','objectiveInteraction backline','ranged',{objectives:['*']});
add('E094','backline','skirmish');
add('E095','nearest','guard',{objectives:['structure'],leash:0});
add('E096','nearest','support',{objectives:['bell'],allies:'*',largestGroup:true});
add('E097','objectiveInteraction','guard',{objectives:['bell lock','lock'],holdNames:['Tower'],leash:0});
add('E098','objectiveInteraction','control',{objectives:['*']});
add('E099','nearest','support',{allies:'Guard',objectives:['ritual'],avoidMelee:true});
add('E100','objectiveInteraction','support',{objectives:['bell'],allies:'Choir|Cantor|Thrall'});
add('E101','exposed','ranged');
add('E102','nearest','guard',{objectives:['trench'],holdNames:['Trench'],leash:1});
add('E103','objectiveInteraction','guard',{objectives:['restraint','chain'],leash:0});
add('E104','nearest','support',{allies:'*',largestGroup:true});
add('E105','objectiveInteraction','guard',{objectives:['chain'],allies:'*',leash:0});
add('E106','objectiveInteraction','control',{objectives:['chain']});
add('E107','isolated nearestObjective','objective',{objectives:['*']});
add('E108','lowestHealth lowestArmor','skirmish');
add('E109','objectiveInteraction','objective',{objectives:['*']});
add('E110','backline','skirmish');
add('E111','nearest','guard',{objectives:['vault'],leash:0});
add('E112','nearest','ranged',{inRangeFirst:true});
add('E113','nearest','support',{allies:'Cult|Construct'});
add('E114','nearest','guard',{objectives:['tomb'],leash:0});
add('E115','objectiveInteraction','guard',{objectives:['tomb','seal'],leash:0});
add('E116','clustered','advance');
add('E117','nearest','guard',{objectives:['sunforge','palace'],holdNames:['Sunforge','Palace'],leash:0});
add('E118','nearest','support',{allies:'Guard',avoidMelee:true});
add('E119','highestAttack objectiveInteraction','guard',{objectives:['*'],leash:0});
add('E120','objectiveInteraction','guard',{objectives:['palace ward','ward'],leash:0});
add('E121','exposed','ranged');
add('E122','nearest','guard',{objectives:['final route','route'],leash:0});
add('E123','nearest','guard',{objectives:['gate'],holdNames:['Black Sun Gate'],leash:0});
add('E124','objectiveInteraction','guard',{objectives:['ward'],allies:'Guard|Defender',leash:0});
add('E125','objectiveInteraction','control',{objectives:['ward']});
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const x of Object.values(o))freeze(x);Object.freeze(o)}return o}
freeze(table);
if(C.rows.some(row=>!table[row.id]))throw Error('Missing printed Enemy behavior.');
const defaultStrategy=freeze({id:null,profile:'Unspecified',priorities:['nearest'],mode:'advance',printedBehavior:null,source:null});
function enemyId(enemy){return typeof enemy==='string'?enemy:enemy?.enemyId||enemy?.catalogId||enemy?.id}
function strategyFor(enemy){return table[enemyId(enemy)]||defaultStrategy}
function keyOf(unit){if(typeof unit==='string')return unit;if(typeof unit?.key==='string')return unit.key;if(typeof unit?.tileKey==='string')return unit.tileKey;if(Number.isFinite(Number(unit?.x))&&Number.isFinite(Number(unit?.y)))return Number(unit.x)+','+Number(unit.y);return null}
function coords(key){const a=String(key||'').split(',').map(Number);return a.length===2&&a.every(Number.isFinite)?a:null}
function liveTile(ctx,key){const t=ctx.tiles?.[key];return t&&t.revealed!==false&&t.unrevealed!==true&&t.faceDown!==true?t:null}
function text(value){return Array.isArray(value)?value.map(text).join(' '):value&&typeof value==='object'?Object.values(value).map(text).join(' '):String(value??'')}
function includes(value,needle){return text(value).toLowerCase().includes(String(needle).toLowerCase())}
function conditionName(c){const n=typeof c==='string'?c:c?.name||c?.id;return ({SE011:'Hidden',SE102:'Stealth',Stealthed:'Stealth',KnockedDown:'Knocked Down'})[n]||n}
function has(unit,name){return (unit?.conditions||[]).some(c=>conditionName(c)===name)}
function targetable(h){return !!h&&num(h.hp)>0&&h.targetable!==false&&!h.defeated&&!h.downed&&!h.vanishUntargetable&&!h.untargetable&&!h.stealth&&!has(h,'Hidden')&&!has(h,'Stealth')&&!has(h,'Downed')}
function legalHeroes(ctx){const all=(ctx.heroes||[]).filter(h=>targetable(h)&&liveTile(ctx,keyOf(h)));const visible=all.filter(h=>!has(h,'Invisible')&&!h.invisible);return visible.length&&!ctx.allowInvisibleTargets?visible:all}
function rangeOf(enemy){return Math.max(0,num(enemy?.range,C.get(enemyId(enemy))?.range||0))}
function attackKind(enemy,distance=0){const printed=String(enemy?.rangeText||C.get(enemyId(enemy))?.rangeText||'');if(/^Reach\b/i.test(printed))return 'reach';if(/^Melee\s*\/\s*Ranged/i.test(printed))return distance>0?'ranged':'melee';if(/^Ranged\b/i.test(printed))return 'ranged';return 'melee'}
function isRanged(enemy){return attackKind(enemy,1)==='ranged'}
function locationRangedRange(range,from,to,ignoresVisibility=false){
 return Math.max(0,range-Number(!ignoresVisibility&&(from?.id==='L012'||to?.id==='L012')));
}
function attackRange(ctx,enemy,from,to,distance,range=rangeOf(enemy)){
 if(attackKind(enemy,distance)!=='ranged')return range;
 return locationRangedRange(range,ctx.tiles?.[from],ctx.tiles?.[to],has(enemy,'True Sight')||enemy.ignoresVisibility===true);
}
function edge(ctx,from,to){
 const a=liveTile(ctx,from),b=liveTile(ctx,to);if(!a||!b)return null;
 if(Array.isArray(a.edges)){const entry=a.edges.find(e=>(typeof e==='string'?e:e?.key||e?.to)===to);if(!entry)return null;return typeof entry==='string'?{key:to}:entry}
 const p=coords(from),q=coords(to);if(!p||!q)return null;const d=Object.keys(directions).find(d=>q[0]-p[0]===directions[d][0]&&q[1]-p[1]===directions[d][1]);if(!d)return null;
 const value=(a.directions||a.edges||{})[d];if(!value)return null;return {key:to,blocked:value==='blocked'||a.blockedEdges?.includes?.(d)||a.blockedEdges?.[d]===true,fractured:a.fracturedEdges?.includes?.(d)||a.fracturedEdges?.[d]===true};
}
function adjacentKeys(ctx,key){const t=liveTile(ctx,key);if(!t)return [];const out=[];if(Array.isArray(t.edges))for(const e of t.edges){const k=typeof e==='string'?e:e?.key||e?.to;if(liveTile(ctx,k))out.push(k)}const p=coords(key);if(p)for(const [dx,dy]of Object.values(directions)){const k=(p[0]+dx)+','+(p[1]+dy);if(liveTile(ctx,k))out.push(k)}return [...new Set(out)].sort()}
function blockedConnection(ctx,from,to){const a=edge(ctx,from,to),b=edge(ctx,to,from);return !a||!b||!!a.blocked||!!b.blocked||!!a.fractured||!!b.fractured}
function neighbors(ctx,key,options={}){return adjacentKeys(ctx,key).filter(to=>!blockedConnection(ctx,key,to)||options.crossBlockedOnce||options.passBlockedConnections)}
function shortestPath(ctx,from,to,options={}){
 from=keyOf(from);to=keyOf(to);if(!liveTile(ctx,from)||!liveTile(ctx,to))return [];if(from===to)return [from];
 const maxBlocked=options.passBlockedConnections===true?Infinity:Math.max(0,num(options.passBlockedConnections,options.crossBlockedOnce?1:0)),queue=[{key:from,path:[from],blocked:0}],seen=new Set([from+'|0']);
 for(let i=0;i<queue.length;i++){const item=queue[i];for(const next of adjacentKeys(ctx,item.key)){const blocked=item.blocked+Number(blockedConnection(ctx,item.key,next));if(blocked>maxBlocked)continue;const token=next+'|'+(maxBlocked===Infinity?0:blocked);if(seen.has(token))continue;const path=[...item.path,next];if(next===to)return path;seen.add(token);queue.push({key:next,path,blocked})}}
 return [];
}
function distance(ctx,from,to,options={}){const path=shortestPath(ctx,from,to,options);return path.length?path.length-1:Infinity}
function aliveEnemy(e){return e&&num(e.hp)>0&&!e.defeated}
function self(ctx,e){return e===ctx.enemy||!!(ctx.enemy?.uid&&e?.uid===ctx.enemy.uid)}
function allies(ctx,s){return (ctx.enemies||[]).filter(e=>aliveEnemy(e)&&!self(ctx,e)&&liveTile(ctx,keyOf(e))).filter(e=>{if(s.allyIds?.includes(enemyId(e)))return true;if(!s.allies)return !!s.leaderIds?.includes(enemyId(e));if(s.allies==='*')return true;const row=C.get(enemyId(e));return s.allies.split('|').some(tag=>includes([e.name,e.type,e.traits,e.profile,row?.name,row?.type,row?.traits,row?.profile],tag))})}
function allObjectives(ctx){
 const rows=[];for(const [key,tile]of Object.entries(ctx.tiles||{})){if(!liveTile(ctx,key))continue;for(const raw of tile.objectives||[]){const o=typeof raw==='string'?{kind:raw}:raw;if(!o||o.active===false||o.destroyed||o.complete||o.completed||o.resolved||o.cleared||own(o,'remaining')&&num(o.remaining)<=0||own(o,'hp')&&num(o.hp)<=0)continue;rows.push({...o,key:typeof o.locationKey==='string'?o.locationKey:key})}}
 for(const o of ctx.objectives||[]){const key=keyOf(o)||o.locationKey;if(o&&liveTile(ctx,key)&&o.active!==false&&!o.destroyed&&!o.complete&&!o.resolved&&(!own(o,'remaining')||num(o.remaining)>0)&&(!own(o,'hp')||num(o.hp)>0))rows.push({...o,key})}
 return rows;
}
function matchesObjective(o,kinds){return !kinds?.length||kinds.includes('*')||kinds.some(k=>includes([o.kind,o.type,o.name,o.id,o.tags],k))}
function objectives(ctx,s){return allObjectives(ctx).filter(o=>matchesObjective(o,s.objectives||['*']))}
function interaction(ctx,h,s){
 const source=h.objectiveInteraction;if(!source)return false;const entries=Array.isArray(source)?source:[source];
 return entries.some(v=>{if(!v)return false;if(typeof v==='object'){if(v.active===false||own(v,'round')&&own(ctx,'round')&&num(v.round)!==num(ctx.round))return false;const kinds=s.objectives||['*'];if(matchesObjective({...v,kind:v.objectiveKind||v.kind},kinds))return true;const key=v.key||v.locationKey;return !!key&&objectives(ctx,s).some(o=>o.key===key)}if(v===true)return !s.objectives?.length||s.objectives.includes('*')||objectives(ctx,s).some(o=>o.key===keyOf(h));return matchesObjective({kind:String(v)},s.objectives||['*'])});
}
function backline(h){return !!h.support||!!h.spellcaster||num(h.range)>0||/support|healer|caster|ranged|ranger|mage|priest/i.test(text(h.role))}
function defender(h){return !!h.defender||/defender|tank|guardian/i.test(text(h.role))}
function protectedHero(h){return ['Guarded','Inspired','Shielded','Blessed','Protected','Empowered','Regenerating','Unstoppable'].some(c=>has(h,c))}
function itemCarrier(h){const carries=v=>Array.isArray(v)?v.length>0:v&&typeof v==='object'?Object.values(v).some(x=>x!==false&&x!==0&&x!==null):v===true||num(v)>0;return carries(h.evidence)||carries(h.questItems)}
function nearestObjectiveDistance(ctx,key,s){const o=objectives(ctx,s);return o.length?Math.min(...o.map(x=>distance(ctx,key,x.key))):Infinity}
function activeLeaders(ctx,s){return (ctx.enemies||[]).filter(e=>aliveEnemy(e)&&!self(ctx,e)&&(s.leaderIds?.includes(enemyId(e))||s.leaderIds?.includes('*')&&/leader|boss|commander/i.test(text([e.profile,e.difficulty,C.get(enemyId(e))?.profile,C.get(enemyId(e))?.difficulty]))))}
function guardAnchor(ctx,s){
 const start=keyOf(ctx.enemy),tileEntries=Object.entries(ctx.tiles||{}).filter(([k])=>liveTile(ctx,k));
 if(s.conditionalObjectives&&!allObjectives(ctx).some(o=>matchesObjective(o,s.conditionalObjectives)))return null;
 let keys=tileEntries.filter(([,t])=>s.holdIds?.includes(t.id)||s.holdNames?.some(n=>includes([t.name,t.id,t.traits],n))).map(([k])=>k);
 if(!keys.length&&s.objectives)keys=objectives(ctx,s).map(o=>o.key);
 if(s.leaderIds){const leaders=activeLeaders(ctx,s);if(leaders.length)keys=leaders.map(keyOf)}
 if(!keys.length&&s.strategic)keys=tileEntries.filter(([k,t])=>t.chokepoint||t.narrow||neighbors(ctx,k).length<=2).map(([k])=>k);
 const stored=ctx.enemy?.state?.guardKey||ctx.enemy?.guardKey;if(stored&&keys.includes(stored))return stored;
 if(keys.includes(start))return start;
 return [...new Set(keys)].sort((a,b)=>distance(ctx,start,a)-distance(ctx,start,b)||a.localeCompare(b))[0]||start;
}
function compare(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]??0,y=b[i]??0;if(x===y)continue;if(typeof x==='string'||typeof y==='string')return String(x).localeCompare(String(y));if(x<y)return -1;if(x>y)return 1}return 0}
function chooseTarget(ctx){
 const enemy=ctx.enemy||{},s=strategyFor(enemy),start=keyOf(enemy),heroes=legalHeroes(ctx);if(!liveTile(ctx,start)||!heroes.length)return null;
 const perms=movementPermissions(ctx),reachable=heroes.filter(h=>Number.isFinite(distance(ctx,start,keyOf(h),perms)));if(!reachable.length)return null;
 let pool=reachable;const range=rangeOf(enemy),dist=h=>distance(ctx,start,keyOf(h));
 if(s.challengeNearby){const nearby=pool.filter(h=>dist(h)<=1);if(nearby.length)pool=nearby;else {const focus=pool.find(h=>h.id===(enemy.state?.challengeTargetId||enemy.challengeTargetId||enemy.state?.behaviorTargetId||enemy.behaviorTargetId));if(focus)return focus}}
 else if(s.focus){const focus=pool.find(h=>h.id===(enemy.state?.behaviorTargetId||enemy.behaviorTargetId));if(focus)return focus}
 if(s.mode==='guard'){
  const anchor=guardAnchor(ctx,s);if(anchor){const guardTargets=pool.filter(h=>distance(ctx,anchor,keyOf(h))<=num(s.leash)+range);if(guardTargets.length)pool=guardTargets;else if(start===anchor)return null}
 }
 const inRange=pool.filter(h=>{const d=dist(h);return d<=attackRange(ctx,enemy,start,keyOf(h),d,range)});
 if(inRange.length&&s.inRangeFirst)pool=inRange;
 const ally=allies(ctx,s),leaders=activeLeaders(ctx,s),sameCount=h=>heroes.filter(x=>keyOf(x)===keyOf(h)).length;
 const state=enemy.state||{},rank=(h,p)=>{
  const k=keyOf(h),row=ctx.tiles?.[k]||{},hp=num(h.hp),armor=num(h.armor),attack=num(h.attack),count=sameCount(h),nearObjective=nearestObjectiveDistance(ctx,k,s),isBackline=backline(h),isolated=count===1;
  switch(p){
   case 'nearest':return dist(h);case 'lowestHealth':return hp;case 'highestHealth':return -hp;case 'highestAttack':return -attack;case 'highestThreat':return -num(h.threat);case 'lowestArmor':return armor;
   case 'isolated':return isolated?0:1;case 'clustered':return -count;case 'backline':return isBackline?0:1;case 'isolatedBackline':return isolated&&isBackline?0:1;
   case 'defended':return armor+Math.max(0,count-1)+(defender(h)?2:0);case 'guardedDefender':return has(h,'Guarded')||defender(h)?0:1;
   case 'wounded':return hp<num(h.maxHp,hp)?hp/Math.max(1,num(h.maxHp,hp)):2;case 'vulnerable':return has(h,'Vulnerable')||has(h,'Exposed')?0:1;
   case 'protected':return protectedHero(h)?0:1;case 'exposed':return has(h,'Exposed')||h.exposed?0:1;case 'poisoned':return has(h,'Poisoned')?0:1;
   case 'unhexed':return h.hexed||has(h,'Hex')||has(h,'Weakened')&&has(h,'Vulnerable')?1:0;
   case 'unwebbed':return h.webbed||has(h,'Rooted')||has(h,'Restrained')?1:0;case 'webbed':return h.webbed||has(h,'Rooted')||has(h,'Restrained')?0:1;
   case 'unrestrained':return has(h,'Restrained')?1:0;case 'ownRestrained':return h.id===(state.constrictTargetId||enemy.constrictTargetId)?0:1;
   case 'marked':return h.id===(state.markedTargetId||enemy.markedTargetId)||h.markedByEnemyUid===enemy.uid||has(h,'Marked')?0:1;
   case 'mostActions':return -num(h.actions);case 'mobile':return -num(h.move??h.movement??h.actions);case 'mobileBackline':return -(num(h.move??h.movement??h.actions)+(isBackline?1:0));
   case 'carryingObjective':return itemCarrier(h)?0:1;case 'objectiveInteraction':return interaction(ctx,h,s)?0:1;case 'nearestObjective':return nearObjective;
   case 'objectiveApproach':return h.approachingObjective?0:nearObjective;
   case 'nearStructure':return Math.min(nearestObjectiveDistance(ctx,k,{objectives:['structure','anchor','forge']}),row.chokepoint||row.narrow?0:Infinity);
   case 'unengaged':return h.engaged===true||(ctx.enemies||[]).some(e=>aliveEnemy(e)&&keyOf(e)===k)?1:0;
   case 'isolatedUnderground':return isolated&&/underground|tunnel|cistern/i.test(text([row.terrain,row.name,row.traits]))?0:1;
   case 'attackingSelf':return h.id===(state.lastAttackerId||enemy.lastAttackerId)||h.attackingEnemyUid===enemy.uid||h.lastAttackedEnemyUid===enemy.uid?0:1;
   case 'threateningAllies':return ally.some(e=>keyOf(e)===k||h.attackingEnemyUid&&h.attackingEnemyUid===e.uid)?0:1;
   case 'threateningLeader':return leaders.some(e=>keyOf(e)===k||h.attackingEnemyUid&&h.attackingEnemyUid===e.uid)?0:1;
   default:return 0;
  }
 };
 const priorities=ctx.intent==='basicAttack'&&s.attackPriorities?s.attackPriorities:s.priorities;
 const order=h=>own(h,'order')?num(h.order):heroes.indexOf(h);
 return [...pool].sort((a,b)=>compare([...priorities.map(p=>rank(a,p)),s.focusOnTies&&a.id===(state.behaviorTargetId||enemy.behaviorTargetId)?-1:0,dist(a),num(a.hp),-num(a.threat),order(a),String(a.id)],[...priorities.map(p=>rank(b,p)),s.focusOnTies&&b.id===(state.behaviorTargetId||enemy.behaviorTargetId)?-1:0,dist(b),num(b.hp),-num(b.threat),order(b),String(b.id)]))[0]||null;
}
function movementPermissions(ctx){const m=ctx.movement||{};return {...m,ignoreFirstTerrain:!!(m.ignoreFirstTerrain||m.ignoreFirstDifficult),passBlockedConnections:m.passBlockedConnections??(m.crossBlockedOnce?1:0),ignoreEngagement:!!m.ignoreEngagement,ignoreTerrain:!!m.ignoreTerrain}}
function q052SectionTarget(ctx,sections){
 const from=keyOf(ctx.enemy);
 if(!liveTile(ctx,from))return null;
 const inRange=to=>{const d=distance(ctx,from,to);return d<=attackRange(ctx,ctx.enemy,from,to,d)};
 if(legalHeroes(ctx).some(hero=>inRange(keyOf(hero))))return null;
 return sections.filter(section=>section.hp>0&&liveTile(ctx,section.key)&&Number.isFinite(distance(ctx,from,section.key)))
  .sort((a,b)=>distance(ctx,from,a.key)-distance(ctx,from,b.key)||a.id.localeCompare(b.id))[0]||null;
}
function engagedAt(ctx,key){if(legalHeroes(ctx).some(h=>keyOf(h)===key))return true;if(key===keyOf(ctx.enemy)&&ctx.enemy?.engaged===true)return true;const blockers=[...(ctx.blockers||[]),...(ctx.tiles?.[key]?.blockers||[])];return blockers.some(b=>(!keyOf(b)||keyOf(b)===key)&&b.blocksMovement!==false&&(!own(b,'hp')||num(b.hp)>0)&&!b.defeated)}
function difficult(tile){return tile?.difficult===true||tile?.difficultTerrain===true||includes(tile?.traits,'Difficult Terrain')}
function flooded(ctx,from,to){return !!edge(ctx,from,to)?.flooded||!!edge(ctx,to,from)?.flooded||[ctx.tiles?.[from],ctx.tiles?.[to]].some(t=>t?.flooded||t?.c56Flood||includes(t?.traits,'Flooded')||includes(t?.terrain,'Flooded'))}
function glaiveZoneOfControlCost(ctx,from){return Number(ctx.glaiveZoneOfControlLocations?.includes(from)===true)}
function movementPaths(ctx,budget,perms){
 const strategy=strategyFor(ctx.enemy),formationPeers=strategy.joinAllyOnEqualRoute?allies(ctx,strategy):[],joined=path=>formationPeers.filter(e=>path.includes(keyOf(e))).length;
 const start=keyOf(ctx.enemy),initial={key:start,path:[start],stepUses:[],cost:0,blocked:0,firstTerrainUsed:false,firstFloodUsed:false,specialUsed:false,joined:joined([start])},queue=[initial],best=new Map(),out=[];
 const maxBlocked=perms.passBlockedConnections===true?Infinity:Math.max(0,num(perms.passBlockedConnections,perms.crossBlockedOnce?1:0));
 const special=!!(perms.freeSpecialStep||perms.ignoreSpecialStepExtraCost),token=p=>[p.key,maxBlocked===Infinity?0:p.blocked,p.firstTerrainUsed,p.firstFloodUsed,p.specialUsed].join('|');
 best.set(token(initial),{cost:0,joined:initial.joined});
 while(queue.length){queue.sort((a,b)=>a.cost-b.cost||a.path.join(';').localeCompare(b.path.join(';')));const item=queue.shift();out.push(item);if(engagedAt(ctx,item.key)&&!perms.ignoreEngagement)continue;
  for(const to of adjacentKeys(ctx,item.key)){
   const crossing=blockedConnection(ctx,item.key,to),blocked=item.blocked+Number(crossing);if(blocked>maxBlocked||crossing&&special&&item.specialUsed)continue;
   const isDifficult=difficult(ctx.tiles[item.key]),isFlooded=flooded(ctx,item.key,to),raw=perms.connectionCost?.[item.key+'>'+to];
   // A Flood Marker does not create an Enemy Movement tax. An adapter may
   // supply a separately established cost: number = generic extra cost;
   // {extra, flood} distinguishes a source-defined Flood surcharge.
   const extra=Math.max(0,num(raw&&typeof raw==='object'?raw.extra:raw)),floodExtra=isFlooded?Math.max(0,num(raw&&typeof raw==='object'?raw.flood:0)):0;
   const terrainFirst=isDifficult&&!perms.ignoreTerrain&&perms.ignoreFirstTerrain&&!item.firstTerrainUsed,floodFirst=floodExtra>0&&!perms.ignoreFlood&&perms.ignoreFirstFlood&&!item.firstFloodUsed;
   const ignoredDifficult=isDifficult&&(perms.ignoreTerrain||terrainFirst),ignoredFlood=floodExtra>0&&(perms.ignoreFlood||floodFirst);
   const normalCost=1+(isDifficult&&!ignoredDifficult?1:0)+extra+(ignoredFlood?0:floodExtra)+glaiveZoneOfControlCost(ctx,item.key);
   const eligible=special&&!item.specialUsed&&(crossing||perms.specialStepTerrain==='Difficult'&&isDifficult||perms.specialStepTerrain==='Flooded'&&isFlooded);
   // Keep both routes when a terrain waiver is optional: spending it early
   // must not erase a legal route that needs the same use for a later wall.
   const uses=crossing&&special?[true]:eligible?[false,true]:[false];
   for(const useSpecial of uses){
    if(useSpecial&&!eligible)continue;const cost=useSpecial?(perms.freeSpecialStep?0:1):normalCost,total=item.cost+cost;if(total>budget)continue;
    const specialStep=useSpecial||crossing&&maxBlocked!==Infinity,step={fromKey:item.key,toKey:to,cost,ignoredDifficult:!!(ignoredDifficult||useSpecial&&isDifficult),ignoredFlood:!!(ignoredFlood||useSpecial&&floodExtra>0),specialStep:!!specialStep,crossedBlockedConnection:!!crossing};
    const path=[...item.path,to],joinCount=joined(path),next={key:to,path,stepUses:[...item.stepUses,step],cost:total,blocked,firstTerrainUsed:item.firstTerrainUsed||terrainFirst&&!useSpecial,firstFloodUsed:item.firstFloodUsed||floodFirst&&!useSpecial,specialUsed:item.specialUsed||specialStep,joined:joinCount},key=token(next),prior=best.get(key);if(prior&&(prior.cost<total||prior.cost===total&&prior.joined>=joinCount))continue;
    best.set(key,{cost:total,joined:joinCount});queue.push(next);
   }
  }
 }
 return out;
}
function supportAnchor(ctx,s){
 const start=keyOf(ctx.enemy),peers=allies(ctx,s),records=objectives(ctx,s),keys=[...new Set(peers.map(keyOf))];
 if(s.feature){const features=[];for(const [k,t]of Object.entries(ctx.tiles||{})){const pieces=(t.pieces||[]).filter(p=>p.active!==false);if(s.feature==='web'&&(t.webZone||t.webZones||t.web||pieces.some(p=>/^(web|web ?zone)$/i.test(p.kind)))||s.feature==='blight'&&(num(t.blightPatches33624||t.blightPatches)>0||t.blight||pieces.some(p=>/blight/i.test(p.kind))))features.push(k)}if(features.length)return features.sort((a,b)=>distance(ctx,start,a)-distance(ctx,start,b)||a.localeCompare(b))[0]}
 if(!keys.length&&s.objectives)keys.push(...records.map(o=>o.key));if(!keys.length)return null;
 return [...new Set(keys)].sort((a,b)=>{
  const group=k=>peers.filter(e=>keyOf(e)===k),damage=k=>Math.max(0,...group(k).map(e=>num(e.maxHp??e.max,e.hp)-num(e.hp)));
  return (s.woundedAllies?damage(b)-damage(a):0)||(s.protectAllies?Number(engagedAt(ctx,b))-Number(engagedAt(ctx,a)):0)||(s.largestGroup?group(b).length-group(a).length:0)||distance(ctx,start,a)-distance(ctx,start,b)||a.localeCompare(b);
 })[0];
}
function movePlan(ctx,target){
 const enemy=ctx.enemy||{},section=ctx.quest?.id==='Q052'&&target?.kind==='Breakwater Section';
 const s=section?defaultStrategy:strategyFor(enemy),start=keyOf(enemy),perms=movementPermissions(ctx),stay=reason=>({destinationKey:start,path:start?[start]:[],stepUses:[],movementCost:0,reason});
 if(!liveTile(ctx,start)||num(enemy.hp,1)<=0)return stay('No living Enemy at a revealed Location.');
 if(perms.canMove===false||['Rooted','Stunned','Frozen','Restrained','Knocked Down'].some(c=>has(enemy,c)))return stay('Movement is prevented.');
 let budget=Math.max(0,num(perms.budget,num(enemy.move,C.get(enemyId(enemy))?.move||0))-(own(perms,'budget')?0:Number(has(enemy,'Slowed'))));
 if(!budget&&!perms.freeSpecialStep)return stay('No Movement remains.');
 target=target&&targetable(target)?target:chooseTarget(ctx);const heroes=legalHeroes(ctx),range=rangeOf(enemy),targetKey=keyOf(target),targetDistance=target?distance(ctx,start,targetKey):Infinity;
 let mode=s.mode,anchor=mode==='guard'?guardAnchor(ctx,s):supportAnchor(ctx,s);
 if(mode==='guard'&&!anchor)mode=isRanged(enemy)?'ranged':'advance';
 if(mode==='ranged'&&s.repositionEngaged&&engagedAt(ctx,start))perms.ignoreEngagement=true;
 const reposition=(s.repositionEngaged||s.escapeWhenPermitted&&perms.ignoreEngagement)&&engagedAt(ctx,start);
 if(engagedAt(ctx,start)&&!perms.ignoreEngagement)return stay('Engagement prevents voluntary movement.');
 const rangeFrom=(from,d)=>attackRange(ctx,enemy,from,targetKey,d,range);
 if(mode!=='guard'&&mode!=='support'&&target&&targetDistance<=rangeFrom(start,targetDistance)&&!s.retreat&&!s.keepMoving&&!reposition)return stay('A legal target is already in Range.');
 if(!target&&!anchor)return stay('No legal target or allied objective.');
 const paths=movementPaths(ctx,budget,perms),peer=allies(ctx,s),danger=k=>heroes.filter(h=>keyOf(h)===k).length,nearHero=k=>heroes.length?Math.min(...heroes.map(h=>distance(ctx,k,keyOf(h)))):Infinity;
 let goal=targetKey;
 if(mode==='objective'){const obj=objectives(ctx,s).sort((a,b)=>distance(ctx,start,a.key)-distance(ctx,start,b.key)||a.key.localeCompare(b.key))[0];if(obj&&(!target||!interaction(ctx,target,s)&&distance(ctx,start,obj.key)<targetDistance))goal=obj.key}
 const previous=keyOf(enemy.state?.previousKey||enemy.previousKey),heading=enemy.state?.heading||enemy.heading;
 function turns(path){let total=0,last=Array.isArray(heading)?heading:null;const p=coords(previous),c=coords(start);if(!last&&p&&c)last=[c[0]-p[0],c[1]-p[1]];for(let i=1;i<path.length;i++){const a=coords(path[i-1]),b=coords(path[i]);if(!a||!b)continue;const d=[b[0]-a[0],b[1]-a[1]];if(last&&(last[0]!==d[0]||last[1]!==d[1]))total++;last=d}return total}
 function score(p){
  const k=p.key,dt=target?distance(ctx,k,targetKey):Infinity,goalDistance=goal?distance(ctx,k,goal):Infinity,da=anchor?distance(ctx,k,anchor):0,shotRange=rangeFrom(k,dt),canAttack=!!target&&dt<=shotRange,group=peer.filter(e=>keyOf(e)===k).length,t=ctx.tiles[k]||{},terrain=s.preferredTerrain?.some(v=>includes([t.name,t.terrain,t.traits],v))?0:1;
  let main;
  if(mode==='guard'){
   const leash=num(s.leash);if(distance(ctx,start,anchor)>leash)main=[da,canAttack?0:1];else main=[da>leash?1:0,canAttack?0:1,canAttack?dt:da,da];
  }else if(mode==='support'&&anchor)main=[danger(k)>0?1:0,Math.max(0,da-1),da,-group];
  else if(mode==='control'&&s.feature&&anchor)main=[Math.max(0,da-1),canAttack?0:1,Math.max(0,dt-shotRange),da];
  else if(mode==='ranged'||mode==='control'&&isRanged(enemy))main=[canAttack?0:1,canAttack?-dt:Math.max(0,dt-shotRange),danger(k),anchor?Math.max(0,da-1):0];
  else main=[Math.max(0,goalDistance-range),s.avoidDefenders?heroes.filter(h=>keyOf(h)===k&&defender(h)).length:0];
  return [...main,s.neverRetreat&&nearHero(k)>nearHero(start)?1:0,s.preferredTerrain?terrain:0,s.joinAllyOnEqualRoute?-p.joined:0,s.allies||s.allyIds?Math.min(999,anchor?da:peer.length?Math.min(...peer.map(e=>distance(ctx,k,keyOf(e)))):999):0,s.straight?turns(p.path):0,p.cost,p.path.join(';')];
 }
 let candidates=paths;
 if(s.neverRetreat)candidates=candidates.filter(p=>nearHero(p.key)<=nearHero(start));
 if(reposition)candidates=candidates.filter(p=>{const d=distance(ctx,p.key,targetKey);return p.key===start||target&&d>0&&d<=rangeFrom(p.key,d)&&!danger(p.key)});
 if(!candidates.length)return stay('No legal destination improves this behavior.');
 const best=candidates.sort((a,b)=>compare(score(a),score(b)))[0];
 if(best.key===start)return {...stay(mode==='guard'?'Hold the guarded Location.':'Current position satisfies the printed behavior.'),...(anchor?{anchorKey:anchor}:{})};
 return {destinationKey:best.key,path:best.path,stepUses:best.stepUses,movementCost:best.cost,reason:mode==='guard'?'Return to or intercept within the guarded area.':mode==='support'?'Reposition near the allies or objectives this Enemy supports.':mode==='ranged'?'Gain a legal firing position while maintaining distance.':'Advance using the printed target and formation priorities.',...(anchor?{anchorKey:anchor}:{}),...(perms.ignoreEngagement?{ignoreEngagement:true}:{}),...(perms.ignoreTerrain?{ignoreTerrain:true}:{}),...(best.blocked?{crossBlockedOnce:best.blocked===1,crossedBlockedConnections:best.blocked}:{}),...(best.firstTerrainUsed?{ignoredFirstDifficult:true}:{}),...(best.firstFloodUsed?{ignoredFirstFlood:true}:{}),...(best.specialUsed?{usedSpecialStep:true}:{})};
}
return Object.freeze({catalog:C,strategies:table,interpretations,strategyFor,enemyId,keyOf,conditionName,has,targetable,legalHeroes,rangeOf,attackKind,isRanged,locationRangedRange,attackRange,neighbors,shortestPath,distance,blockedConnection,allObjectives,guardAnchor,chooseTarget,q052SectionTarget,movePlan,movementPermissions,engagedAt,glaiveZoneOfControlCost});
});
