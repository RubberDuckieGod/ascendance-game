'use strict';
(()=>{
const $=id=>document.getElementById(id),heroes=window.HEROES,canvas=$('model'),ctx=canvas.getContext('2d'),masks=heroes.map(()=>0);
let current=1,view=0,bitmap=null,loadID=0;
const el=(tag,cl,text)=>{const node=document.createElement(tag);node.className=cl;if(text!==undefined)node.textContent=text;return node};
function pressed(node,flag){node.setAttribute('aria-pressed',String(flag))}
function draw(){
 const hero=heroes[current],mask=masks[current],v=hero.views[view],on=[];
 for(let i=0;i<6;i++){
   const enabled=!!(mask&(1<<i));
   pressed($('palette').children[i],enabled);
   if(enabled)on.push(hero.paints[i][1]);
 }
 $('fill').disabled=mask===63;$('clear').disabled=!mask;
 $('n').textContent=on.length+' of 6';
 $('orderHero').href='order.html?hero='+hero.id+(mask===63?'&finish=painted':'');
 $('saveLink').textContent='Copy preview link';$('copyLink').hidden=true;
 try{history.replaceState(null,'','#'+hero.id+'.'+mask+'.'+view)}catch{}
 const descr=hero.name+' · '+v.label+' · '+(on.length?on.join(', '):'unpainted');
 canvas.setAttribute('aria-label',descr);
 if(!bitmap)return;
 ctx.clearRect(0,0,v.w,v.h);
 // Adjacent materials cover disjoint fractions of each supersampled pixel.
 // Add their coverage before putting the resin behind the paint.
 ctx.globalCompositeOperation='lighter';
 for(let t=1;t<8;t++){
   if(t===7?mask===63:mask&(1<<(t-1)))ctx.drawImage(bitmap,0,v.h*t,v.w,v.h,0,0,v.w,v.h);
 }
 ctx.globalCompositeOperation='destination-over';
 ctx.drawImage(bitmap,0,0,v.w,v.h,0,0,v.w,v.h);
 ctx.globalCompositeOperation='source-over';
}
function camera(i){
 const hero=heroes[current];
 view=i>=0&&i<hero.views.length?i:0;
 const v=hero.views[view],request=++loadID;
 for(const [index,b] of Array.from($('angles').children).entries())pressed(b,index===view);
 bitmap=null;canvas.width=v.w;canvas.height=v.h;
 $('expand').disabled=true;$('status').textContent='Loading miniature…';$('status').hidden=false;
 draw();
 const img=new Image();
 img.onload=()=>{
   if(request!==loadID)return;
   if(img.naturalWidth!==v.w||img.naturalHeight!==v.h*8){img.onerror();return}
   bitmap=img;$('status').hidden=true;$('expand').disabled=false;draw();
 };
 img.onerror=()=>{if(request===loadID)$('status').textContent='Preview unavailable. Select a view to retry.'};
 img.src=v.src+'?v=studio8';
}
function colour(mask,idx){
 masks[current]=mask;
 if(idx!==undefined&&view!==0&&!heroes[current].views[view].visible[idx])camera(0);else draw();
}
function select(index,angle=0){
 current=(index+heroes.length)%heroes.length;
 const h=heroes[current];
 $('name').textContent=h.name;
 $('identity').textContent='Paint studio   /   '+h.job+'   ·   '+String(current+1).padStart(2,'0')+' of 16';
 $('chooseHero').value=String(current);$('tip').textContent=h.tips;$('scheme').textContent=h.title;
 for(const [i,b] of Array.from($('roster').children).entries())pressed(b,i===current);
 $('angles').replaceChildren(...h.views.map((v,i)=>{
   const b=el('button','angle',v.label);b.onclick=()=>camera(i);return b;
 }));
 $('palette').replaceChildren(...h.paints.map(([hex,name,where],i)=>{
   const b=el('button','paintButton'),sw=el('span','sample'),description=el('span','desc'),top=el('span','spread');
   sw.style.backgroundColor=hex;sw.setAttribute('aria-hidden','true');
   top.append(el('strong','',name),el('code','',hex));
   description.append(top,el('span','where',where),el('span','match','Fanatic · '+h.fanatic[i]));
   b.append(sw,description);b.onclick=()=>colour(masks[current]^(1<<i),i);
   b.title=where+' · '+hex+' · '+h.fanatic[i];b.setAttribute('aria-controls','model');return b;
 }));
 camera(angle);
}
function follow(){
 const [,code,m,a]=/^#(H0[01][0-9])(?:\.(\d{1,2})(?:\.([0-9]))?)?$/.exec(location.hash)||[];
 const i=heroes.findIndex(h=>h.id===code);
 if(i<0){select(1);return}
 masks[i]=Number(m)<=63?Number(m):0;
 select(i,Number(a)||0);
}
heroes.forEach((h,i)=>{
 const b=el('button','choice'),portrait=el('span','portrait'),opt=el('option','',h.short);
 portrait.style.backgroundPosition=(i*100/15)+'% center';portrait.setAttribute('aria-hidden','true');
 b.title=h.name+' · '+h.job;b.append(portrait,el('span','',h.short));b.onclick=()=>select(i);
 $('roster').append(b);opt.value=String(i);$('chooseHero').append(opt);
});
$('chooseHero').onchange=e=>select(Number(e.target.value));
$('prev').onclick=()=>select(current-1);$('next').onclick=()=>select(current+1);
$('clear').onclick=()=>colour(0);$('fill').onclick=()=>colour(63);
$('saveLink').onclick=async()=>{
 const url=location.href;
 try{await navigator.clipboard.writeText(url);$('saveLink').textContent='Link copied'}
 catch{$('copyLink').value=url;$('copyLink').hidden=false;$('copyLink').select()}
};
function enlarge(){
 if(!bitmap)return;
 const c=$('large');c.width=canvas.width;c.height=canvas.height;
 c.getContext('2d').drawImage(canvas,0,0);
 c.setAttribute('aria-label',canvas.getAttribute('aria-label'));
 $('zoom').showModal();
}
$('expand').onclick=enlarge;canvas.onclick=enlarge;
$('closeZoom').onclick=()=>$('zoom').close();
$('zoom').onclick=e=>{if(e.target===$('zoom'))$('zoom').close()};
window.addEventListener('hashchange',follow);
follow();
})();
