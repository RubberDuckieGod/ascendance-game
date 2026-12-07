const {test,expect}=require('@playwright/test');
const {finishTwinBlades}=require('./legacy-hand-choices.cjs');

async function launch(page){
 page.on('dialog',dialog=>dialog.type()==='prompt'?
  dialog.accept(dialog.message().includes('Scorching Ray: Attack 2')?'2':'1'):dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEquipmentLootParity33612&&window.ascHeroRuntime3362&&window.ascEnemyRuntime1074?.ready());
}

async function auditCards(page,scenario){
 return page.evaluate(async({hero,cardIds,foes,remove,equippedWeapon,extraParty=[]})=>{
  init('Q003',[hero,...extraParty]);lobbySetMultiplayerControls('local','LOCALSTARTER',hero);lobbyClose();
  g.round=2;g.phase='Hero Phase';g.activeHero=hero;
  g.levels[hero]=1;g.xp[hero]=0;
  const body=runtimeHeroState(hero),opening=structuredClone(g.equipped[hero]);
  const cards=cardIds.map((id,index)=>{
   const printed=HERO_RUNTIME_CARDS[hero].find(card=>card.id===id);
   if(!printed)throw Error(`Expected ${hero}'s printed ${id}.`);
   return {...printed,uid:`starter-card-${index+1}`};
  });
  Object.assign(body,{x:0,y:0,actions:3,conditions:[],hand:cards,deck:[],discard:[]});
  const origin=g.tiles['0,0'];
  g.tiles=Object.fromEntries([0,1,2].map(x=>[`${x},0`,{...structuredClone(origin),id:'L004',name:`Starter path ${x}`,
   traits:[],special:'None.',ongoing:'None.',enc:false,visited:true,revealResolved:true,enemies:[],edges:{W:x>0,E:x<2}}]));
  if(extraParty.includes('Aldric'))g.hero.x=2;
  for(const [index,x] of foes.entries()){
   const target=encounterEnemy320('E025');
   Object.assign(target,{name:`Starter target ${index+1}`,hp:30,max:30,armor:0,conditions:[]});
   g.tiles[`${x},0`].enemies.push(target);
  }
  if(equippedWeapon)g.equipped[hero].Weapon=equippedWeapon;
  if(remove?.includes('EQ136'))g.equipped[hero].Armor=null;
  g.equipped[hero].Accessory=g.equipped[hero].Accessory.filter(id=>!remove?.includes(id));
  const states=[];
  render();
  for(const card of [...cards]){
   const held=body.hand.find(entry=>entry.uid===card.uid);
   if(!held)throw Error(`The physical copy ${card.id} ${card.uid} is no longer in ${hero}'s hand.`);
   await playExtraCard(held);
   states.push({actions:body.actions,x:body.x,hp:foes.map((x,index)=>g.tiles[`${x},0`].enemies.find(target=>target.name===`Starter target ${index+1}`)?.hp),
    discard:body.discard.map(entry=>entry.uid),bonuses:Object.keys(g.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]||{}).sort(),
    turn:ascStatusRules33627.activationToken(g,hero),moveStamp:g.enemyRules1074?.receipts?.duelistTempoMoves1061?.[hero],
    owner:g.roomAuthority3300?.turnHero??g.activeHero,innateBonus:body.nextAttackBonus||0});
  }
  return {opening,states};
 },scenario);
}

test('EQ133 and EQ143 apply once each to Lucien’s first local Attack after a real Move',async({page})=>{
 await launch(page);
 const scenario={hero:'Lucien',cardIds:['H015-011','H015-001','H015-001'],foes:[1]};
 const result=await auditCards(page,scenario);
 const control=await auditCards(page,{...scenario,remove:['EQ143']});
 expect(result.opening).toMatchObject({Weapon:'EQ133',Accessory:['EQ143']});
 expect(result.states[0],JSON.stringify(result.states)).toMatchObject({owner:'Lucien',moveStamp:result.states[0].turn});
 expect(result.states.map(({actions,x,discard,bonuses})=>({actions,x,discard,bonuses}))).toEqual([
  {actions:2,x:1,discard:['starter-card-1'],bonuses:[]},
  {actions:1,x:1,discard:['starter-card-1','starter-card-2'],bonuses:['EQ133','EQ143']},
  {actions:0,x:1,discard:['starter-card-1','starter-card-2','starter-card-3'],bonuses:['EQ133','EQ143']},
 ]);
 expect(result.states[1].hp[0]).toBe(control.states[1].hp[0]-1);
 expect(result.states[2].hp[0]).toBe(control.states[2].hp[0]-1);
 expect(control.states[1].bonuses).toEqual(['EQ133']);
});

test('EQ136 and EQ139 independently boost Malachar’s first eligible paid cards',async({page})=>{
 await launch(page);
 const scenario={hero:'Malachar',cardIds:['H011-008','H011-001'],foes:[0,1]};
 const equipped=await auditCards(page,scenario);
 const control=await auditCards(page,{...scenario,remove:['EQ136','EQ139']});
 expect(equipped.opening).toMatchObject({Armor:'EQ136',Accessory:['EQ139','EQ140']});
 expect(equipped.states.map(({actions,discard,bonuses})=>({actions,discard,bonuses}))).toEqual([
  {actions:1,discard:['starter-card-1'],bonuses:['EQ139']},
  {actions:0,discard:['starter-card-1','starter-card-2'],bonuses:['EQ136','EQ139']},
 ]);
 expect(equipped.states[0].hp[0]).toBe(control.states[0].hp[0]-1);
 const damage=(result,index)=>result.states[0].hp[index]-result.states[1].hp[index];
 expect(damage(equipped,0)+damage(equipped,1)).toBe(damage(control,0)+damage(control,1)+1);
});

for(const [id,name] of [['H011-003','Scorching Ray'],['H011-007','Arc Lightning']]){
 test(`EQ136 and EQ139 keep their bonus through each qualifying hit of ${name} only`,async({page})=>{
  await launch(page);
  const scenario={hero:'Malachar',cardIds:[id,'H011-001'],foes:[1,1]};
  const equipped=await auditCards(page,scenario);
  const control=await auditCards(page,{...scenario,remove:['EQ136','EQ139']});
  expect(equipped.opening).toMatchObject({Armor:'EQ136',Accessory:['EQ139','EQ140']});
  expect(equipped.states.map(({actions,discard,bonuses})=>({actions,discard,bonuses}))).toEqual([
   {actions:1,discard:['starter-card-1'],bonuses:['EQ136','EQ139']},
   {actions:0,discard:['starter-card-1','starter-card-2'],bonuses:['EQ136','EQ139']},
  ]);
  for(const index of [0,1]){
   expect(equipped.states[0].hp[index]).toBe(control.states[0].hp[index]-2);
   expect(equipped.states[1].hp[index]).toBe(control.states[1].hp[index]-2);
  }
 });
}

test('EQ139 boosts Mordren’s first Arcane card and preserves the second physical copy’s ordinary Attack',async({page})=>{
 await launch(page);
 const scenario={hero:'Mordren',cardIds:['H014-001','H014-001'],foes:[1]};
 const equipped=await auditCards(page,scenario);
 const control=await auditCards(page,{...scenario,remove:['EQ139']});
 expect(equipped.opening.Accessory).toContain('EQ139');
 expect(equipped.states[0].hp[0]).toBe(control.states[0].hp[0]-1);
 expect(equipped.states[1]).toMatchObject({actions:1,discard:['starter-card-1','starter-card-2'],bonuses:['EQ139']});
 expect(equipped.states[1].hp[0]).toBe(control.states[1].hp[0]-1);
});

test('EQ133 and EQ143 independently add one to the paid Precision Lunge after Fancy Footwork',async({page})=>{
 await launch(page);
 const scenario={hero:'Lucien',cardIds:['H015-011','H015-007'],foes:[1]};
 const both=await auditCards(page,scenario);
 const foil=await auditCards(page,{...scenario,remove:['EQ143']});
 const token=await auditCards(page,{...scenario,equippedWeapon:'EQ003'});
 const control=await auditCards(page,{...scenario,equippedWeapon:'EQ003',remove:['EQ143']});
 for(const result of [both,foil,token,control]){
  expect(result.states[0]).toMatchObject({x:1,actions:2,hp:[30],bonuses:[],discard:['starter-card-1']});
  expect(result.states[1]).toMatchObject({x:1,actions:0,discard:['starter-card-1','starter-card-2']});
 }
 expect(foil.states[1].hp[0]).toBe(control.states[1].hp[0]-1);
 expect(token.states[1].hp[0]).toBe(control.states[1].hp[0]-1);
 expect(both.states[1].hp[0]).toBe(control.states[1].hp[0]-2);
 expect(both.states[1].bonuses).toEqual(['EQ133','EQ143']);
 expect(foil.states[1].bonuses).toEqual(['EQ133']);
 expect(token.states[1].bonuses).toEqual(['EQ143']);
 expect(control.states[1].bonuses).toEqual([]);
});

test('EQ136 and EQ139 stay ready through the paid ranged Arcane Conduit before Fire Bolt',async({page})=>{
 await launch(page);
 const scenario={hero:'Malachar',cardIds:['H011-016','H011-001','H011-001'],foes:[1]};
 const both=await auditCards(page,scenario);
 const robes=await auditCards(page,{...scenario,remove:['EQ139']});
 const focus=await auditCards(page,{...scenario,remove:['EQ136']});
 const control=await auditCards(page,{...scenario,remove:['EQ136','EQ139']});
 for(const result of [both,robes,focus,control]){
  expect(result.states[0]).toMatchObject({actions:2,hp:[30],bonuses:[],discard:['starter-card-1']});
  expect(result.states[1]).toMatchObject({actions:1,discard:['starter-card-1','starter-card-2']});
  expect(result.states[2]).toMatchObject({actions:0,discard:['starter-card-1','starter-card-2','starter-card-3']});
 }
 expect(robes.states[1].hp[0]).toBe(control.states[1].hp[0]-1);
 expect(focus.states[1].hp[0]).toBe(control.states[1].hp[0]-1);
 expect(both.states[1].hp[0]).toBe(control.states[1].hp[0]-2);
 const secondDamage=result=>result.states[1].hp[0]-result.states[2].hp[0];
 for(const result of [both,robes,focus])expect(secondDamage(result)).toBe(secondDamage(control));
 expect(both.states[1].bonuses).toEqual(['EQ136','EQ139']);
 expect(robes.states[1].bonuses).toEqual(['EQ136']);
 expect(focus.states[1].bonuses).toEqual(['EQ139']);
 expect(control.states[1].bonuses).toEqual([]);
});

test('EQ134 buys, equips and uses the physical Common copy from Lost Merchant',async({page})=>{
 await launch(page);
 await page.evaluate(()=>{
  init('Q003',['Lucien']);lobbySetMultiplayerControls('local','LOCALSTARTER','Lucien');lobbyClose();
  g.round=2;g.phase='Hero Phase';g.activeHero='Lucien';g.gold=80;g.reputation=0;
  g.equipped.Lucien.Accessory=[];
  if(!g.equipmentDecks.Common.includes('EQ134'))throw Error('Expected Balanced Daggers in the Common stock.');
  g.equipmentDecks={Common:['EQ134']};
  const origin=structuredClone(LOCS.find(tile=>tile.id==='L001'));
  g.tiles={'0,0':{...origin,visited:true,revealed:true,revealResolved:true,enemies:[],searchCount:0,searchLimit:1,enc:false,edges:{E:true}},
   '1,0':{...origin,id:'L004',name:'Opening Cut target path',traits:[],special:'None.',ongoing:'None.',visited:true,revealed:true,
    revealResolved:true,enc:false,edges:{W:true},enemies:[{...encounterEnemy320('E025'),hp:30,max:30,armor:0,conditions:[]}]}};
  g.searchDeck=[structuredClone(SEARCH.find(card=>card.id==='SD080'))];
  Object.assign(runtimeHeroState('Lucien'),{x:0,y:0,actions:3,conditions:[]});
  render();
 });
 await page.locator('#search').click();
 await page.waitForFunction(()=>pSearch?.card?.id==='SD080');
 await page.locator('#resolveSearch').click();
 await page.locator('#merchantList .invCard').filter({hasText:'EQ134'}).getByRole('button',{name:'Buy 40',exact:true}).click();
 await page.locator('#invTabInventory').click();
 await page.locator('#inventoryList .invCard').filter({hasText:'EQ134'}).getByRole('button',{name:'Equip',exact:true}).click();
 await page.locator('#inventoryOverlay').getByRole('button',{name:'Close',exact:true}).click();
 const result=await page.evaluate(async()=>{
  const hero='Lucien',body=runtimeHeroState(hero);
  const thrust={...HERO_RUNTIME_CARDS[hero].find(card=>card.id==='H015-001'),uid:'daggers-thrust'};
  Object.assign(body,{hand:[thrust],deck:[],discard:[]});
  await runtimeHeroMove(1,0);
  const target=g.tiles['1,0'].enemies[0],before=target.hp;
  // Quick Thrust adds 2 Attack. Include any separate Hero bonus in the control value.
  const ordinaryAttack=extraAttack(hero)+(body.nextAttackBonus||0)+2-effArmor(target);
  await playExtraCard(thrust);
  return {gold:g.gold,stock:g.equipmentDecks.Common,weapon:g.equipped[hero].Weapon,actions:body.actions,
   attackDamage:before-target.hp,ordinaryAttack,bonus:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.[hero]?.EQ134?.round};
 });
 expect(result).toMatchObject({gold:40,stock:[],weapon:'EQ134',actions:0,bonus:2});
 expect(result.ordinaryAttack).toBeGreaterThan(0);
 expect(result.attackDamage).toBe(result.ordinaryAttack+1);
});


test('native solo Twin Blades pays once and prices both Basics independently with EQ133 or EQ134',async({page})=>{
 await launch(page);
 for(const [weapon,chosen,health,bonusIndex,ally] of [
  ['EQ133','1',[30],0],['EQ133','2',[1,30],1],['EQ133','2',[25,30],null],
  ['EQ134','1',[30],0],['EQ134','2',[25,30],0],['EQ134','2',[25,30],null,true],
 ]){
  const before=await page.evaluate(({weapon,health,ally})=>{
   init('Q003',ally?['Lyra','Aldric']:['Lyra']);lobbySetMultiplayerControls('local','LOCALSTARTER','Lyra');lobbyClose();
   g.round=2;g.phase='Hero Phase';g.activeHero='Lyra';
   Object.assign(g.lyra,{x:0,y:0,actions:3,conditions:[],stealth:false});
   if(ally){g.hero.x=0;g.hero.y=0;}
   g.equipped.Lyra={Weapon:weapon,Armor:null,Shield:null,Offhand:null,Accessory:[]};
   const card=LYRA_CARDS.find(item=>item.id==='H002-004');
   g.lyraHand=[{...card,uid:'solo-physical-twin-blades'}];g.lyraDeck=[];g.lyraDiscard=[];
   g.tiles['0,0'].enemies=health.map((hp,index)=>({...encounterEnemy320('E001'),name:'Twin target '+index,hp,max:hp,armor:2}));
   render();
   return g.tiles['0,0'].enemies.map(enemy=>({name:enemy.name,hp:enemy.hp,
    base:lyraAttackValue()+legacyEquipmentAttackBonus('Lyra')-effArmor(enemy)}));
  },{weapon,health,ally});
  await page.locator('#lyraHand').getByRole('button',{name:/^Twin Blades/}).click();
  await finishTwinBlades(page,chosen==='1'?'same':'distinct',health.length);
  const after=await page.evaluate(weapon=>({
   health:g.tiles['0,0'].enemies.map(enemy=>[enemy.name,enemy.hp]),actions:g.lyra.actions,
   hand:g.lyraHand.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
   receipt:g.enemyRules1074?.receipts?.starterAttackBonuses1061?.Lyra?.[weapon],
  }),weapon);
  const expected=before.map(enemy=>({...enemy}));
  for(const index of [0,1]){
   const target=expected[chosen==='1'?0:index],penalty=Number(chosen==='1'&&index===1);
   target.hp-=Math.min(target.hp,Math.max(1,target.base-penalty+Number(index===bonusIndex)));
  }
  expect(after).toMatchObject({health:expected.filter(enemy=>enemy.hp>0).map(enemy=>[enemy.name,enemy.hp]),actions:1,
   hand:[],discard:['solo-physical-twin-blades']});
  expect(after.receipt).toEqual(bonusIndex===null?undefined:{round:2,eventId:expect.any(String)});
 }
});
