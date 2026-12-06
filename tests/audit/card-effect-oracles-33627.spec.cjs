const {test,expect}=require('@playwright/test');
const catalog=require('../../audit/catalog.json')['Hero Deck Cards'];
const row=id=>catalog.find(card=>card['Card ID']===id);

async function open(page,{answers=[],confirm=false}={}){
 page.oracleErrors=[];page.oraclePrompts=[];
 page.on('pageerror',error=>page.oracleErrors.push(error.message));
 page.on('dialog',dialog=>{page.oraclePrompts.push(dialog.message());if(dialog.type()==='prompt')return dialog.accept(dialog.message().startsWith('Masterwork:')?'1':String(answers.length?answers.shift():'1'));return confirm?dialog.accept():dialog.dismiss()});
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascMechanics33621&&window.ascHeroCardParity33611&&window.ascHeroRuntime3362);
}
function prepare({hero,id,party=[hero]}){
 init('Q003',party);lobbyClose();g.activeHero=hero;g.round=2;g.phase='Hero Phase';
 const origin=g.tiles['0,0'];Object.assign(origin,{enemies:[],traits:[],special:'None.',reveal:'None.',ongoing:'None.',edges:{N:true,E:true,S:true,W:true},firstVisitTriggered:true,firstVisitUsed:true});
 delete origin.arcaneUntilRound;delete origin.arcaneSources32521;delete origin.consecratedUntilRound;g.arcaneWard3259=null;
 g.tiles['1,0']={...structuredClone(origin),id:'L001',name:'Oracle adjacent location',enemies:[]};
 g.heroAbilityRuntime3362={round:{},quest:{},turn:{},buffs:{},counters:{},flags:{}};
 for(const name of party){
  g.xp[name]=0;g.levels[name]=1;g.equipped[name]={Weapon:null,Armor:null,Shield:null,Offhand:null,Accessory:[]};
  const body=runtimeHeroState(name);Object.assign(body,{hp:4,actions:10,x:0,y:0,conditions:[],hand:[],discard:[],nextAttackBonus:0});
  body.deck=[1,2,3,4].map(number=>({...HERO_RUNTIME_CARDS[name][0],uid:name+'-draw-'+number,name:'Oracle draw '+number}));
 }
 const body=runtimeHeroState(hero),card={...HERO_RUNTIME_CARDS[hero].find(card=>card.id===id),uid:'oracle-played'};if(!card.id)throw Error('Missing production card '+id);body.hand=[card];
 render();return {cost:card.cost,card:{id:card.id,name:card.name,rules:card.rules},base:extraAttack(hero)};
}
async function fixture(page,config){const result=await page.evaluate(({config,prepare})=>(0,eval)('('+prepare+')')(config),{config,prepare:prepare.toString()});expect(result.cost,'Production card cost must match the independent printed reference').toBe(Number(row(config.id).Cost));return result}
async function attach(info,id,actual,extra={}){await info.attach('card-effect-oracle',{body:JSON.stringify({id,printed:row(id),actual,...extra}),contentType:'application/json'})}
test.afterEach(async({page},info)=>{
 const actual=await page.evaluate(()=>typeof g==='undefined'?null:{hero:controlledHero(),heroes:Object.fromEntries((g.partyHeroes||[]).map(hero=>{const body=runtimeHeroState(hero);return [hero,{hp:body?.hp,actions:body?.actions,hand:body?.hand?.map(card=>card.uid),discard:body?.discard?.map(card=>card.uid),conditions:body?.conditions}]})),enemies:Object.values(g.tiles||{}).flatMap(tile=>(tile.enemies||[]).map(enemy=>({name:enemy.name,hp:enemy.hp,conditions:enemy.conditions}))),log:g.adventureLog?.slice(-12)}).catch(error=>({readError:error.message}));
 await info.attach('card-effect-oracle-runtime',{body:JSON.stringify({actual,prompts:page.oraclePrompts,errors:page.oracleErrors}),contentType:'application/json'});
});

const drawCases=[
 {hero:'Kael',id:'H009-009',draw:2,discard:1,selfDamage:0},
 {hero:'Mira',id:'H010-014',draw:2,discard:1,selfDamage:0},
 {hero:'Malachar',id:'H011-019',draw:2,discard:1,selfDamage:0,overcharge:false},
 {hero:'Malachar',id:'H011-019',draw:3,discard:1,selfDamage:1,overcharge:true},
 {hero:'Garruk',id:'H012-012',draw:2,discard:1,selfDamage:1},
 {hero:'Veyra',id:'H013-012',draw:3,discard:1,selfDamage:1},
 {hero:'Veyra',id:'H013-016',draw:2,discard:1,selfDamage:0,afflicted:false},
 {hero:'Veyra',id:'H013-016',draw:2,discard:0,selfDamage:0,afflicted:true}
];
for(const spec of drawCases)test(`Card effect oracle ${spec.id}: ${row(spec.id).Name}${spec.overcharge!==undefined?' Overcharge '+spec.overcharge:spec.afflicted!==undefined?' afflicted '+spec.afflicted:''} exact card UIDs and Health`,async({page},info)=>{
 await open(page,{confirm:!!spec.overcharge});const setup=await fixture(page,spec);
 const actual=await page.evaluate(async spec=>{
  const body=runtimeHeroState(spec.hero);body.hand.unshift({...HERO_RUNTIME_CARDS[spec.hero][0],uid:'oracle-discard-choice',name:'Oracle discard choice'});
  if(spec.afflicted)g.tiles['0,0'].enemies=[{id:'E001',name:'Afflicted oracle Enemy',hp:100,max:100,attack:0,armor:0,conditions:['Weakened'],traits:[]}];
  const card=body.hand.find(card=>card.uid==='oracle-played');await playExtraCard(card);
  return {hand:body.hand.map(card=>card.uid),deck:body.deck.map(card=>card.uid),discard:body.discard.map(card=>card.uid),hp:body.hp,actions:body.actions};
 },spec);
 const expectedDrawn=Array.from({length:spec.draw},(_,index)=>`${spec.hero}-draw-${index+1}`);
 expect(actual.hand).toEqual(spec.discard?expectedDrawn:['oracle-discard-choice',...expectedDrawn]);
 expect(actual.deck).toEqual(Array.from({length:4-spec.draw},(_,index)=>`${spec.hero}-draw-${index+spec.draw+1}`));
 expect(actual.discard.sort()).toEqual((spec.discard?['oracle-discard-choice','oracle-played']:['oracle-played']).sort());
 expect(actual.hp).toBe(4-spec.selfDamage);expect(actual.actions).toBe(10-setup.cost);expect(page.oracleErrors).toEqual([]);await attach(info,spec.id,actual,{expected:{draw:spec.draw,discard:spec.discard,selfDamage:spec.selfDamage,cost:setup.cost}});
});

for(const {hero,id} of [{hero:'Kael',id:'H009-009'},{hero:'Mira',id:'H010-014'}]){
 test(`Card effect oracle ${id}: ${row(id).Name} offers both newly drawn cards for its mandatory discard`,async({page})=>{
  await open(page,{answers:['2']});
  const setup=await fixture(page,{hero,id});
  const actual=await page.evaluate(async hero=>{
   const body=runtimeHeroState(hero);
   body.deck=HERO_RUNTIME_CARDS[hero].slice(0,4).map((card,index)=>({...card,uid:`${hero}-draw-${index+1}`}));
   const drawnNames=body.deck.slice(0,2).map(card=>card.name);
   await playExtraCard(body.hand[0]);
   return {hand:body.hand.map(card=>card.uid),deck:body.deck.map(card=>card.uid),
    discard:body.discard.map(card=>card.uid),actions:body.actions,hp:body.hp,drawnNames};
  },hero);
  const {drawnNames,...zones}=actual;
  expect(page.oraclePrompts).toContain(`Choose a card to discard\n1. ${drawnNames[0]}\n2. ${drawnNames[1]}`);
  expect(zones).toEqual({hand:[`${hero}-draw-1`],deck:[`${hero}-draw-3`,`${hero}-draw-4`],
   discard:[`${hero}-draw-2`,'oracle-played'],actions:10-setup.cost,hp:4});
  expect(page.oracleErrors).toEqual([]);
 });
}

test('Card effect oracle H007-014: Ancient Wisdom draws two exact cards only for the chosen co-located ally',async({page},info)=>{
 await open(page,{answers:['2']});const setup=await fixture(page,{hero:'Thorne',id:'H007-014',party:['Thorne','Rowan','Asha']});
 const actual=await page.evaluate(async()=>{runtimeHeroState('Asha').x=1;await playExtraCard(runtimeHeroState('Thorne').hand[0]);return Object.fromEntries(['Thorne','Rowan','Asha'].map(hero=>{const b=runtimeHeroState(hero);return [hero,{hand:b.hand.map(card=>card.uid),deck:b.deck.map(card=>card.uid),discard:b.discard.map(card=>card.uid),actions:b.actions}]}))});
 expect(page.oraclePrompts.join('\n')).toContain('Rowan');expect(page.oraclePrompts.join('\n')).not.toContain('Asha');
 expect(actual.Rowan.hand).toEqual(['Rowan-draw-1','Rowan-draw-2']);expect(actual.Rowan.deck).toEqual(['Rowan-draw-3','Rowan-draw-4']);expect(actual.Asha.hand).toEqual([]);expect(actual.Thorne.hand).toEqual([]);expect(actual.Thorne.discard).toEqual(['oracle-played']);expect(actual.Thorne.actions).toBe(10-setup.cost);expect(actual.Rowan.actions).toBe(10);expect(page.oracleErrors).toEqual([]);await attach(info,'H007-014',actual);
});

for(const id of ['H008-012','H008-013'])test(`Card effect oracle ${id}: ${row(id).Name} affects each living co-located Hero and excludes the adjacent Hero`,async({page},info)=>{
 await open(page);const setup=await fixture(page,{hero:'Cassian',id,party:['Cassian','Rowan','Asha','Elara']});
 await page.evaluate(()=>{
  runtimeHeroState('Asha').x=1;runtimeHeroState('Elara').hp=0;
  render();
 });
 await page.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(setup.card.name)}).click();
 if(id==='H008-012'){
  const choice=page.getByRole('dialog',{name:'Rousing Verse: choose another Hero in Cassian’s Location',exact:true});
  await expect(choice.getByRole('button',{name:/Asha|Elara|Cassian/})).toHaveCount(0);
  await choice.getByRole('button',{name:/Rowan/}).click();
 }
 await expect.poll(()=>page.evaluate(()=>runtimeHeroState('Cassian').discard.map(card=>card.uid))).toEqual(['oracle-played']);
 const actual=await page.evaluate(()=>Object.fromEntries(['Cassian','Rowan','Asha','Elara'].map(hero=>{const b=runtimeHeroState(hero);
   return [hero,{hp:b.hp,hand:b.hand.map(card=>card.uid),discard:b.discard.map(card=>card.uid),actions:b.actions}]})));
 for(const hero of ['Cassian','Rowan']){expect(actual[hero].hp).toBe(id==='H008-012'?5:4);expect(actual[hero].hand).toEqual(id==='H008-013'?[hero+'-draw-1']:[])}
 expect(actual.Elara.hp).toBe(0);expect(actual.Elara.hand).toEqual([]);
 expect(actual.Asha.hp).toBe(4);expect(actual.Asha.hand).toEqual([]);expect(actual.Cassian.discard).toEqual(['oracle-played']);expect(actual.Cassian.actions).toBe(10-setup.cost);expect(actual.Rowan.actions).toBe(10);expect(page.oracleErrors).toEqual([]);await attach(info,id,actual);
});

test('EQ142 legacy Healing Verse gives Steadfast Prayer only to the first other Hero healed that Round',async({page},info)=>{
 await open(page);
 const id='H008-012',hero='Cassian',party=['Cassian','Rowan','Asha','Elara'];
 const setup=await fixture(page,{hero,id,party});
 await page.evaluate(()=>{
  ensureLootState();
  const stock=g.equipmentDecks.Common,index=stock.indexOf('EQ142');
  if(index<0)throw Error('Missing the stocked Pilgrim’s Holy Symbol.');
  stock.splice(index,1);
  addInventoryItem('Cassian','EQ142','equipment',1);
  equipInventoryItem('Cassian','equipment:EQ142');
  runtimeHeroState('Cassian').supportInnateRound=g.round;
  runtimeHeroState('Elara').x=1;
  render();
 });
 const view=()=>({
  round:g.round,equipped:g.equipped.Cassian.Accessory.filter(id=>id==='EQ142').length,
  heroes:g.partyHeroes.map(hero=>{
   const body=runtimeHeroState(hero),equipment=body.equipmentLoot33612;
   return {hero,hp:body.hp,protection:equipment?.steadfastPrayerRound??null,usage:equipment?.['eq142:round']??null};
  }),
  held:runtimeHeroState('Cassian').hand.map(card=>card.uid),
  discarded:runtimeHeroState('Cassian').discard.map(card=>card.uid),
  actions:heroActionCount('Cassian')
 });
 const before=await page.evaluate(view);
 expect(before).toEqual({round:2,equipped:1,heroes:party.map(hero=>({hero,hp:4,protection:null,usage:null})),held:['oracle-played'],discarded:[],actions:10});
 await page.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(setup.card.name)}).click();
 const expected={...before,heroes:[
  {hero:'Cassian',hp:5,protection:null,usage:2},
  {hero:'Rowan',hp:5,protection:2,usage:null},
  {hero:'Asha',hp:5,protection:null,usage:null},
  {hero:'Elara',hp:4,protection:null,usage:null}
 ],held:[],discarded:['oracle-played'],actions:10-setup.cost};
 await expect.poll(()=>page.evaluate(view)).toEqual(expected);
 expect(page.oraclePrompts).toEqual([]);expect(page.oracleErrors).toEqual([]);
 await info.attach('pilgrim-symbol-legacy-healing',{body:JSON.stringify({before,after:await page.evaluate(view)}),contentType:'application/json'});
});

test('EQ142 Asha owns the Ancestral Aid heal triggered by Cassian’s actual Inspiring Ballad',async({page},info)=>{
 await open(page);
 const id='H008-009',hero='Cassian';
 const setup=await fixture(page,{hero,id,party:[hero,'Asha']});
 await page.evaluate(()=>{
  ensureLootState();
  const stock=g.equipmentDecks.Common,index=stock.indexOf('EQ142');
  if(index<0)throw Error('Missing the stocked Pilgrim’s Holy Symbol.');
  stock.splice(index,1);
  addInventoryItem('Asha','EQ142','equipment',1);
  equipInventoryItem('Asha','equipment:EQ142');
  g.xp.Asha=HERO_LEVEL_XP[2];
  g.levels.Asha=heroLevel('Asha');
  runtimeHeroState('Cassian').supportInnateRound=g.round;
  render();
 });
 const view=()=>{
  const cassian=runtimeHeroState('Cassian'),asha=runtimeHeroState('Asha');
  return {round:g.round,ashaLevel:heroLevel('Asha'),equipped:g.equipped.Asha.Accessory.filter(id=>id==='EQ142').length,
   cassianHealth:cassian.hp,ashaHealth:asha.hp,protection:cassian.equipmentLoot33612?.steadfastPrayerRound??null,
   ashaUse:asha.equipmentLoot33612?.['eq142:round']??null,cassianUse:cassian.equipmentLoot33612?.['eq142:round']??null,
   inspired:heroHasCondition('Cassian','Inspired'),cardDiscard:cassian.discard.map(card=>card.uid),actions:heroActionCount('Cassian')};
 };
 const before=await page.evaluate(view);
 expect(before).toEqual({round:2,ashaLevel:3,equipped:1,cassianHealth:4,ashaHealth:4,protection:null,ashaUse:null,cassianUse:null,inspired:false,cardDiscard:[],actions:10});
 await page.locator('#runtimeHeroHand').getByRole('button',{name:new RegExp(setup.card.name)}).click();
 await expect.poll(async()=>{
  const {protection,ashaUse,...result}=await page.evaluate(view);
  return result;
 }).toEqual({round:2,ashaLevel:3,equipped:1,cassianHealth:5,ashaHealth:4,cassianUse:null,inspired:true,cardDiscard:['oracle-played'],actions:10-setup.cost});
 const after=await page.evaluate(view);
 await info.attach('pilgrim-symbol-status-heal-owner',{body:JSON.stringify({before,after}),contentType:'application/json'});
 expect(after).toMatchObject({protection:2,ashaUse:2});
});

test('Card effect oracle H008-011: Encore returns the selected ally Support UID and leaves its Attack discard untouched',async({page},info)=>{
 await open(page,{answers:['2','2']});const setup=await fixture(page,{hero:'Cassian',id:'H008-011',party:['Cassian','Rowan','Asha']});
 const actual=await page.evaluate(async()=>{
  const ally=runtimeHeroState('Rowan'),adjacent=runtimeHeroState('Asha');adjacent.x=1;
  const card=(id,uid)=>({...HERO_RUNTIME_CARDS.Rowan.find(card=>card.id===id),uid});
  ally.discard=[card('H005-011','ally-first-support'),card('H005-001','ally-attack'),card('H005-012','ally-second-support')];
  await playExtraCard(runtimeHeroState('Cassian').hand[0]);
  return {allyHand:ally.hand.map(card=>card.uid),allyDiscard:ally.discard.map(card=>card.uid),
   actorDiscard:runtimeHeroState('Cassian').discard.map(card=>card.uid),actions:runtimeHeroState('Cassian').actions};
 });
 expect(page.oraclePrompts.join('\n')).toContain('Rowan');expect(page.oraclePrompts.join('\n')).not.toContain('Asha');
 expect(page.oraclePrompts).toContain('Encore: choose Support card\n1. Beast Lore\n2. Eagle Eye');
 expect(actual).toEqual({allyHand:['ally-second-support'],allyDiscard:['ally-first-support','ally-attack'],actorDiscard:['oracle-played'],actions:10-setup.cost});expect(page.oracleErrors).toEqual([]);await attach(info,'H008-011',actual);
});

for(const spec of [{hero:'Asha',id:'H016-010',heal:2,condition:null},{hero:'Thorne',id:'H007-012',heal:1,condition:'Burning'}])test(`Card effect oracle ${spec.id}: ${row(spec.id).Name} changes only its selected eligible recipient`,async({page},info)=>{
 await open(page,{answers:['2']});const setup=await fixture(page,{...spec,party:[spec.hero,'Rowan','Cassian']});
 const actual=await page.evaluate(async spec=>{
  const ally=runtimeHeroState('Rowan'),adjacent=runtimeHeroState('Cassian');adjacent.x=1;
  if(spec.condition)ally.conditions=['Burning','Inspired'];
  const actor=runtimeHeroState(spec.hero);await playExtraCard(actor.hand[0]);
  return {self:actor.hp,ally:ally.hp,adjacent:adjacent.hp,conditions:ally.conditions,
   discard:actor.discard.map(card=>card.uid),actions:actor.actions};
 },spec);
 expect(page.oraclePrompts.join('\n')).toContain('Rowan');expect(page.oraclePrompts.join('\n')).not.toContain('Cassian');
 expect(actual).toEqual({self:4,ally:4+spec.heal,adjacent:4,conditions:spec.condition?['Inspired']:[],discard:['oracle-played'],actions:10-setup.cost});expect(page.oracleErrors).toEqual([]);await attach(info,spec.id,actual);
});

for(const spec of [{hero:'Asha',id:'H016-012',conditions:['Poisoned','Inspired'],expected:['Inspired']},{hero:'Garruk',id:'H012-016',conditions:['Rooted','Burning','Inspired'],expected:['Burning','Inspired']}])test(`Card effect oracle ${spec.id}: ${row(spec.id).Name} removes an eligible harmful Status and preserves other Statuses`,async({page},info)=>{
 await open(page);const setup=await fixture(page,spec);
 const actual=await page.evaluate(async spec=>{const body=runtimeHeroState(spec.hero);body.conditions=[...spec.conditions];await playExtraCard(body.hand[0]);return {conditions:body.conditions,hp:body.hp,actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)}},spec);
 expect(actual).toEqual({conditions:spec.expected,hp:4,actions:10-setup.cost,hand:[],discard:['oracle-played']});expect(page.oracleErrors).toEqual([]);await attach(info,spec.id,actual);
});

test('Card effect oracle H012-016: Break Free with no printed removable Status preserves card, Health and Actions',async({page},info)=>{
 await open(page);await fixture(page,{hero:'Garruk',id:'H012-016'});
 const actual=await page.evaluate(async()=>{const body=runtimeHeroState('Garruk');body.conditions=['Burning','Inspired'];await playExtraCard(body.hand[0]);return {conditions:body.conditions,hp:body.hp,actions:body.actions,hand:body.hand.map(card=>card.uid),discard:body.discard.map(card=>card.uid)}});
 expect(actual).toEqual({conditions:['Burning','Inspired'],hp:4,actions:10,hand:['oracle-played'],discard:[]});expect(page.oracleErrors).toEqual([]);await attach(info,'H012-016',actual);
});

const buffs=[
 {hero:'Kael',id:'H009-011',bonus:2},
 {hero:'Malachar',id:'H011-011',bonus:2},
 {hero:'Malachar',id:'H011-015',bonus:3,selfDamage:1},
 {hero:'Malachar',id:'H011-016',bonus:3,locked:true},
 {hero:'Garruk',id:'H012-017',bonus:2,locked:true,marked:true},
 {hero:'Veyra',id:'H013-018',bonus:1,locked:true,heal:1},
 {hero:'Lucien',id:'H015-015',bonus:1,locked:true,marked:true}
];
test('Card effect oracle H010-013: Tactical Upgrade chooses a named Hero and changes their real Basic Attack exactly once',async({page},info)=>{
 await open(page);
 const id='H010-013',setup=await fixture(page,{hero:'Mira',id,party:['Mira','Rowan','Asha']});
 const base=await page.evaluate(()=>{
  runtimeHeroState('Asha').x=1;
  const enemy=(id,name)=>({id,name,hp:100,max:100,armor:0,attack:0,move:0,range:0,conditions:[],traits:[]});
  g.tiles['0,0'].enemies=[enemy('E001','Chosen target'),enemy('E002','Other target')];
  g.activeHero='Rowan';const attack=activeAttackValue();g.activeHero='Mira';render();return attack;
 });
 const card=page.locator('#runtimeHeroHand').getByRole('button',{name:'Tactical Upgrade · 1',exact:true});
 const picker=page.getByRole('dialog',{name:'Tactical Upgrade',exact:true});
 const zones=()=>page.evaluate(()=>Object.fromEntries(['Mira','Rowan','Asha'].map(hero=>{
  const {actions,hand,discard,nextAttackBonus}=runtimeHeroState(hero);
  return [hero,{actions,hand:hand.map(card=>card.uid),discard:discard.map(card=>card.uid),nextAttackBonus}];
 })));
 const before=await zones();
 await card.click();
 await expect(picker.getByRole('button',{name:'Mira Gearwright',exact:true})).toBeVisible();
 await expect(picker.getByRole('button',{name:'Rowan Greenward',exact:true})).toBeVisible();
 await expect(picker.getByRole('button',{name:/^Asha\b/})).toHaveCount(0);
 await picker.getByRole('button',{name:'Cancel',exact:true}).click();
 expect(await zones()).toEqual(before);
 await card.click();
 await picker.getByRole('button',{name:'Rowan Greenward',exact:true}).click();
 await expect.poll(zones).toEqual({...before,Mira:{...before.Mira,actions:before.Mira.actions-setup.cost,
  hand:[],discard:['oracle-played']},Rowan:{...before.Rowan,nextAttackBonus:2}});
 await page.evaluate(()=>{g.activeHero='Rowan';render();});
 const hp=name=>page.evaluate(name=>g.tiles['0,0'].enemies.find(enemy=>enemy.name===name).hp,name);
 const damage=[];
 for(const [name,expected] of [['Other target',base+2],['Chosen target',base],['Chosen target',base]]){
  const opening=await hp(name);
  await page.locator('#attack').click();
  await page.getByRole('dialog',{name:'Choose attack target',exact:true}).getByRole('button',{name,exact:true}).click();
  await expect.poll(()=>hp(name)).toBe(opening-expected);
  damage.push(opening-await hp(name));
 }
 const after=await zones();
 expect(after.Rowan.nextAttackBonus).toBe(0);
 expect(after.Rowan.actions).toBe(before.Rowan.actions-3);
 expect(page.oraclePrompts).toEqual([]);expect(page.oracleErrors).toEqual([]);
 await attach(info,id,{base,damage,before,after});
});
for(const spec of buffs)test(`Card effect oracle ${spec.id}: ${row(spec.id).Name} changes the real Basic Attack consumer${spec.locked?' only against its chosen Enemy':''} exactly once`,async({page},info)=>{
 const answers=[...(spec.recipient?['2']:spec.locked?['1']:[]),'2','1','1'];await open(page,{answers});const setup=await fixture(page,{...spec,party:spec.recipient?[spec.hero,spec.recipient]:[spec.hero]});
 const actual=await page.evaluate(async spec=>{
  const enemy=(id,name)=>({id,name,hp:100,max:100,armor:0,attack:0,move:0,range:0,conditions:[],traits:[]});
  const first=enemy('E001','Chosen target'),other=enemy('E002','Other target');if(spec.heal)first.conditions=['Weakened'];g.tiles['0,0'].enemies=[first,other];
  const recipient=spec.recipient||spec.hero;g.activeHero=recipient;render();const base=activeAttackValue();g.activeHero=spec.hero;render();await playExtraCard(runtimeHeroState(spec.hero).hand[0]);g.activeHero=recipient;render();
  const damages=[];for(const target of [other,first,first]){const before=target.hp;await attack();damages.push(before-target.hp)}
  return {base,damages,actorActions:runtimeHeroState(spec.hero).actions,recipientActions:runtimeHeroState(recipient).actions,actorHp:runtimeHeroState(spec.hero).hp,marked:first.conditions.some(value=>(typeof value==='string'?value:value.name)==='Marked'),actorHand:runtimeHeroState(spec.hero).hand.map(card=>card.uid),actorDiscard:runtimeHeroState(spec.hero).discard.map(card=>card.uid)};
 },spec);
 expect(actual.damages).toEqual(spec.locked?[actual.base,actual.base+spec.bonus,actual.base]:[actual.base+spec.bonus,actual.base,actual.base]);
 expect(actual.actorActions).toBe(10-setup.cost-(spec.recipient?0:3));expect(actual.recipientActions).toBe(10-3-(spec.recipient?0:setup.cost));expect(actual.actorHp).toBe(4+(spec.heal||0)-(spec.selfDamage||0));if(spec.marked)expect(actual.marked).toBe(true);expect(actual.actorHand).toEqual([]);expect(actual.actorDiscard).toEqual(['oracle-played']);expect(page.oracleErrors).toEqual([]);await attach(info,spec.id,actual,{expectedBonus:spec.bonus,expectedCost:setup.cost,scope:'Printed buff application and three real Basic Attack consumers; full duration/range/multiplayer certification remains separate.'});
});
