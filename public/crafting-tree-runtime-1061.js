// Read-only crafting reference opened from actual item names.
(() => {
 'use strict';

 const rules=window.ascCraftingTreeRules1061;
 if(!rules)return;
 let dialog,heading,body,back,view,opener;
 const history=[];

 function element(tag,text,className){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(className)node.className=className;
  return node;
 }

 function buildIndex(){
  const recipes=window.ascDowntimeRules33622?.listRecipes?.()||
   (typeof CRAFTING_RECIPES!=='undefined'?CRAFTING_RECIPES:[]);
  const supported=window.ascMasterworksForge1061?.playerRecipes||[];
  const masterworks=(window.ascMasterworksCatalog1061?.recipes||[]).filter(recipe=>supported.includes(recipe.id));
  return rules.build({recipes,masterworks,lookup:id=>{
   const definition=(typeof lootById==='function'?lootById(id):null)||
    (typeof equipmentById==='function'?equipmentById(id):null);
   return definition?{name:definition.name,sources:definition.tags||[]}:null;
  }});
 }

 function link(id,name,recipeId){
  const button=craftingTreeItemName1061(id,name,recipeId);
  button.removeAttribute('aria-haspopup');
  return button;
 }

 function quantityLabel(quantity){return element('span',`×${quantity}`,'craftingTreeQuantity1061')}

 function renderIngredient(material,quantity,path,depth){
  const row=element('li');
  row.dataset.craftingTreeIngredient=material.id;row.dataset.quantity=quantity;
  row.append(link(material.id,material.name),quantityLabel(quantity));
  const item=view.item(material.id);
  if(material.sameItem||path.has(item.id)){
   row.append(element('div',material.sameItem?'Requires an existing copy.':'This item already appears in this branch.','craftingTreeNote1061'));
  }else if(item.recipes.length){
   if(depth<2)row.append(renderRecipes(item,quantity,path,depth+1));
   else{
    const details=element('details');
    details.append(element('summary',`Show recipes for ${item.name}`));
    function expand(){
     if(!details.open)return;
     details.removeEventListener('toggle',expand);
     details.append(renderRecipes(item,quantity,path,depth+1));
    }
    details.addEventListener('toggle',expand);row.append(details);
   }
  }
  return row;
 }

 function renderRecipes(item,quantity,ancestors,depth,preferred){
  const list=element('ul',null,'craftingTreeList1061'),path=new Set([...ancestors,item.id]);
  const recipes=[...item.recipes];
  const selected=recipes.findIndex(recipe=>recipe.id===preferred);
  if(selected>0)recipes.unshift(...recipes.splice(selected,1));
  for(const recipe of recipes){
   const branch=element('li',null,'craftingTreeBranch1061');
   branch.dataset.craftingTreeBranch=recipe.id;
   if(recipe.id===preferred)branch.dataset.craftingTreePreferred='true';
   branch.append(element('strong',`${recipe.id} · ${recipe.name}`));
   const time=recipe.actions?`${recipe.actions} ${recipe.actions===1?'Action':'Actions'} printed Craft Time`:'';
   const fields=[recipe.profession,recipe.tier&&`Tier ${recipe.tier}`,recipe.tool,`${recipe.gold*quantity} Gold listed`,time].filter(Boolean);
   branch.append(element('div',fields.join(' · '),'craftingTreeMeta1061'));
   if(recipe.unlock&&recipe.unlock!=='None')branch.append(element('div',recipe.unlock,'craftingTreeNote1061'));
   for(const note of recipe.notes||[])branch.append(element('div',note,'craftingTreeNote1061'));
   const inputs=element('ul',null,'craftingTreeList1061');
   for(const material of recipe.materials)inputs.append(renderIngredient(material,material.qty*quantity,path,depth));
   for(const material of recipe.retained){
    const saved=element('li');saved.dataset.craftingTreeRetained=material.id;saved.dataset.quantity=1;
    saved.append(link(material.id,material.name),quantityLabel(1),element('span',' · Retained','craftingTreeNote1061'));
    inputs.append(saved);
   }
   if(inputs.childElementCount)branch.append(inputs);
   for(const alternate of recipe.alternatives){
    const qty=alternate.qty*quantity,option=element('div',null,'craftingTreeNote1061');
    option.dataset.craftingTreeSubstitute=alternate.id;
    if(alternate.asNeeded)option.append(`If needed, use up to ${qty} × `,link(alternate.id,alternate.name),
     ' in place of the same number of ',link(alternate.replaces,alternate.replacesName),'.');
    else option.append(`Replace ${qty} × `,link(alternate.replaces,alternate.replacesName),` with ${qty} × `,link(alternate.id,alternate.name),'.');
    branch.append(option);
   }
   list.append(branch);
  }
  return list;
 }

 function renderUses(item){
  const list=element('ul',null,'craftingTreeList1061');
  for(const {recipe,qty,retained,replacesName,asNeeded} of item.uses){
   const row=element('li',null,'craftingTreeBranch1061');
   row.dataset.craftingTreeUse=recipe.id;row.dataset.quantity=qty;
   const use=asNeeded?`Can replace up to ${qty} × ${replacesName} if needed`:
    replacesName?`Optional: replace ${qty} × ${replacesName} with ${qty} × ${item.name}`:`Uses ${qty} × ${item.name}`;
   const fields=[recipe.id,recipe.name!==recipe.result?recipe.name:'',retained?'Retained':use].filter(Boolean);
   row.append(link(recipe.outputKey,recipe.result,recipe.id),element('div',fields.join(' · '),'craftingTreeMeta1061'));
   list.append(row);
  }
  return list;
 }

 function render(){
  const current=history.at(-1),item=view.item(current.id);
  heading.textContent=item.name;
  dialog.dataset.craftingTreeRoot=item.id;
  back.disabled=history.length<2;
  body.replaceChildren(element('h3','How to craft'));
  if(item.recipes.length){
   body.append(element('p','Listed Gold and Craft Time are shown. Ordinary Downtime crafting uses no Hero Actions.','craftingTreeNote1061'),
    renderRecipes(item,1,new Set(),0,current.recipe));
  }else body.append(element('p','No crafting recipe is listed for this item.','craftingTreeNote1061'));
  if(item.sources.length){
   body.append(element('h3','Loot source tags'),element('p',item.sources.join(' · '),'craftingTreeMeta1061'));
  }
  const gathering=window.ascMasterworksDowntime1061?.mappedGatherSources?.(item.id)||[];
  if(gathering.length){
   const sites=element('ul',null,'craftingTreeList1061');
   for(const {name,region} of gathering)sites.append(element('li',`${name} · ${region}`,'craftingTreeMeta1061'));
   body.append(element('h3','Mapped Gathering sites'),sites);
  }
  body.append(element('h3','What it can make'));
  if(item.uses.length)body.append(renderUses(item));
  else body.append(element('p','No current recipe uses this item.','craftingTreeNote1061'));
  body.scrollTop=current.scroll||0;
  heading.focus({preventScroll:true});
 }

 function restoreFocus(){
  if(opener?.element.getClientRects().length)opener.element.focus({preventScroll:true});
  else if(opener){
   const matching=[...(opener.screen?.querySelectorAll('button[data-crafting-tree-item]')||[])].filter(button=>
    button.dataset.craftingTreeItem===opener.item&&button.dataset.craftingTreeRecipe===opener.recipe&&button.getClientRects().length);
   const fallback=opener.screen?.closest('.inventoryBox')?.querySelector('.inventoryTabs button.active');
   (matching[opener.index]||matching[0]||fallback)?.focus({preventScroll:true});
  }
  history.length=0;view=null;opener=null;
 }

 function ensureDialog(){
  if(dialog)return;
  dialog=element('dialog',null,'craftingTreeDialog1061');
  dialog.id='craftingTreeDialog1061';dialog.setAttribute('aria-labelledby','craftingTreeTitle1061');
  heading=element('h2');heading.id='craftingTreeTitle1061';heading.tabIndex=-1;
  const controls=element('div',null,'craftingTreeControls1061');
  back=element('button','Back');back.id='craftingTreeBack1061';back.type='button';
  back.onclick=()=>{if(history.length>1){history.pop();render()}};
  const close=element('button','Close');close.type='button';close.onclick=()=>dialog.close();
  controls.append(back,close);
  const header=element('header',null,'craftingTreeHeader1061');header.append(heading,controls);
  body=element('div',null,'craftingTreeBody1061');
  dialog.append(header,body);dialog.addEventListener('close',restoreFocus);
  document.body.append(dialog);
 }

 document.addEventListener('click',event=>{
  const button=event.target.closest?.('button[data-crafting-tree-item]');
  if(!button)return;
  ensureDialog();
  const {craftingTreeItem:item,craftingTreeRecipe:recipe}=button.dataset;
  const id=rules.itemKey(item);
  if(!id)return;
  if(dialog.open){
   const current=history.at(-1);
   if(current.id===id&&(!recipe||current.recipe===recipe))return;
   current.scroll=body.scrollTop;
  }else{
   const screen=button.closest('.inventoryScreen');
   const matching=[...(screen?.querySelectorAll('button[data-crafting-tree-item]')||[])].filter(candidate=>
    candidate.dataset.craftingTreeItem===item&&candidate.dataset.craftingTreeRecipe===recipe&&candidate.getClientRects().length);
   opener={element:button,screen,item,recipe,index:matching.indexOf(button)};
   view=buildIndex();
   dialog.showModal();
  }
  history.push({id,recipe,scroll:0});render();
 });
})();
