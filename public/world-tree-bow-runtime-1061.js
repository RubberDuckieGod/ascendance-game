(()=>{
'use strict';
const R=window.ascWorldTreeBow1061,H=window.ascHealingSummonsRules33627;
let pendingCommand=false;
function bloom(g,h){const choice=H?.passiveChoices(g,h)[0];return choice?.type==='livingArrowBloom'?choice:null}
function blocked(){return typeof g!=='undefined'&&g&&typeof controlledHero==='function'&&
 (R.pending(g,controlledHero())||!!bloom(g,controlledHero()))}
async function select(op,args,h){
 if(pendingCommand)return;
 pendingCommand=true;paint();
 try{await window.ascMechanics33621.command(op,args,h)}
 finally{pendingCommand=false;paint()}
}
function paint(){
 const board=document.querySelector('#attack'),game=typeof g==='undefined'?null:g;
 if(!board||!game||!window.ascMechanics33621)return;
 const h=controlledHero(),mode=R.current(game,h),choice=bloom(game,h);
 let panel=document.querySelector('#livingArrow1061');
 if(!panel&&!mode&&!choice)return;
 if(!panel){
  panel=document.createElement('div');panel.id='livingArrow1061';panel.className='notice';
  panel.setAttribute('aria-label','Living Arrow');
  panel.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0';
  const actions=board.parentElement;actions.after(panel);
 }
 panel.replaceChildren();
 panel.style.display=mode||choice?'flex':'none';
 if(!mode&&!choice)return;
 const label=document.createElement('strong');
 label.textContent=choice?'Living Arrow — Bloom: choose an allied Hero':mode.mode?'Living Arrow — '+R.modes[mode.mode]:'Living Arrow: choose a mode for this turn';
 panel.append(label);
 const add=(key,text,action,attribute)=>{
  const button=document.createElement('button');button.type='button';button.dataset[attribute]=key;
  button.textContent=text;
  button.disabled=pendingCommand||(mpMode==='remote'&&mpRoom&&(!mpConnected()||!mpJoinReady));
  button.onclick=action;panel.append(button);
 };
 if(choice){
  for(const hero of H.livingArrowAllies(game,h,choice.tileKey))
   add(hero,heroDisplayName(hero),()=>select('RESOLVE_HEAL_PASSIVE',{choiceId:choice.id,targetHero:hero},h),'livingArrowAlly');
 }else if(!mode.mode){
  for(const [key,name] of Object.entries(R.modes))
   add(key,name,()=>select('CHOOSE_LIVING_ARROW_1061',{token:mode.token,mode:key},h),'livingArrow');
 }
}
function install(){
 const priorBusy=window.busy;window.busy=function(){return blocked()||priorBusy.apply(this,arguments)};
 const priorPass=window.passHero32521;window.passHero32521=function(){
  if(blocked()){log('Finish the current Living Arrow choice before passing.');return}
  return priorPass.apply(this,arguments);
 };
 const priorRender=window.render;window.render=function(){const out=priorRender.apply(this,arguments);paint();return out};
 paint();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
