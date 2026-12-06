const cardTargetDialog=(page,card,second=false)=>page.getByRole('dialog',{
 name:card+': Choose '+(second?'a second Enemy':'an Enemy'),exact:true,
});
const targetButtons=dialog=>dialog.locator('.asc-game-choice-option');
async function chooseTwinBladesPattern(page,mode){
 const dialog=page.getByRole('dialog',{name:'Twin Blades: Choose an attack pattern',exact:true});
 await dialog.getByRole('button',{
  name:mode==='same'?/^Attack the same Enemy twice/:/^Attack up to two different Enemies/,
 }).click();
}
async function finishTwinBlades(page,mode,targetCount,targets=[0,1]){
 await chooseTwinBladesPattern(page,mode);
 if(targetCount===1)return;
 const [first,second]=targets;
 await targetButtons(cardTargetDialog(page,'Twin Blades')).nth(first).click();
 if(mode==='same')return;
 const next=cardTargetDialog(page,'Twin Blades',true);
 if(second===undefined)await next.getByRole('button',{name:'Attack only the first Enemy',exact:true}).click();
 else await targetButtons(next).nth(second-Number(second>first)).click();
}
module.exports={cardTargetDialog,targetButtons,chooseTwinBladesPattern,finishTwinBlades};
