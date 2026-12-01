const {test,expect}=require('@playwright/test');

test('Solo Pass holds Actions for Interpose and unlocks Rest on the next activation',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/');
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready());
 await page.evaluate(()=>{
  init('Q003',['Aldric','Lyra']);
  for(const tile of Object.values(g.tiles))tile.enemies=[];
  lobbyClose();g.hp=6;g.activeHero='Aldric';
  if(!g.heroHand.some(card=>card.id==='H001-009')){
   const index=g.heroDeck.findIndex(card=>card.id==='H001-009');
   if(index<0)throw Error('The authored Interpose card was missing.');
   g.heroHand.push(g.heroDeck.splice(index,1)[0]);
  }
  render();
 });
 const pass=page.locator('#pass32521');
 const rest=page.locator('#mechanicsActions33621').getByRole('button',{name:'Rest · 2 Actions',exact:true});
 await expect(rest).toBeEnabled();
 await pass.click();
 await expect(rest).toBeDisabled();
 const rejected=await page.evaluate(()=>ascMechanics33621.command('REST',{},'Aldric'));
 expect(rejected.error).toBeTruthy();
 const held=()=>page.evaluate(()=>({hp:g.hp,actions:g.actions,passed:g.passedHeroes32521.Aldric}));
 expect(await held()).toEqual({hp:6,actions:3,passed:true});

 await page.evaluate(()=>{
  const attacker=encounterEnemy320('E051');
  void allyProtectionWindow(attacker,3,attacker.attack,{id:'Lyra'}).then(choice=>window.heldInterpose=choice?.kind);
 });
 await page.getByRole('button',{name:'Use Interpose',exact:true}).click();
 await page.waitForFunction(()=>window.heldInterpose==='Interpose');
 expect(await held()).toEqual({hp:6,actions:2,passed:true});
 expect(await page.evaluate(()=>g.heroDiscard.some(card=>card.id==='H001-009'))).toBe(true);
 await expect(rest).toBeDisabled();

 await page.evaluate(()=>switchHero('Lyra'));
 await pass.click();
 await page.waitForFunction(()=>g.round===2&&controlledHero()==='Aldric');
 await expect(rest).toBeEnabled();
 await rest.click();
 expect(await page.evaluate(()=>({hp:g.hp,actions:g.actions}))).toEqual({hp:9,actions:1});
});
