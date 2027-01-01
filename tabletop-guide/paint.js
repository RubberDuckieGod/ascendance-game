'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const heroes = window.HEROES, selected = new Uint8Array(heroes.length);
 const canvas = $('model'), context = canvas.getContext('2d');
 const version = '?v=studio16', W = 1200, H = 1800;
 let current = 0, view = 0, atlas, requested, generation = 0, detailsGeneration = 0;
 let pixels, enlarged = false;
 const element = (tag, cls, text) => {
   const e = document.createElement(tag);
   if(cls) e.className = cls;
   if(text !== undefined) e.textContent = text;
   return e;
 };
 const pressed = (button,state) => button.setAttribute('aria-pressed',String(state));
 const asset = (url,width,height,priority) => new Promise((resolve,reject) => {
   const im = new Image();
   im.decoding = 'async';
   im.fetchPriority = priority;
   im.onload = () => im.naturalWidth===width && im.naturalHeight===height ? resolve(im) : reject();
   im.onerror = reject;
   im.src = url+version;
 });
 function unpack(sheet, encoded) {
   // The one-channel PNG is a data texture. Read at native size, never scale its bytes.
   const work = document.createElement('canvas');
   work.width = W; work.height = H;
   const c = work.getContext('2d',{willReadFrequently:true,alpha:false});
   c.drawImage(encoded,0,0);
   const rgba = c.getImageData(0,0,W,H).data;
   const zones = new Uint8Array(W*H);
   for(let i=0;i<zones.length;i++) zones[i]=rgba[i*4];
   c.drawImage(sheet,0,0,W,H,0,0,W,H);
   const bare = c.getImageData(0,0,W,H);
   c.drawImage(sheet,0,H,W,H,0,0,W,H);
   const painted = c.getImageData(0,0,W,H);
   work.width=work.height=1;
   return {bare,painted,zones};
 }
 function coverage(mask) {
   // Bits 0–2 and 3–5 are the two zone IDs. Bits 6–7 encode the
   // second zone's coverage in steps of 37/255. Slate is the final pass.
   const on=[0,mask&1,(mask>>1)&1,(mask>>2)&1,(mask>>3)&1,(mask>>4)&1,(mask>>5)&1,+(mask===63)];
   const weights=new Uint8Array(256);
   for(let code=0;code<256;code++) {
     const f=(code>>6)*37;
     weights[code]=(255-f)*on[code&7]+f*on[(code>>3)&7];
   }
   return weights;
 }
 function blend(dest,atlas,v,mask) {
   const weights=coverage(mask), bare=atlas.bare.data, paint=atlas.painted.data;
   const bg=new Uint32Array(bare.buffer), fg=new Uint32Array(paint.buffer);
   const packed=new Uint32Array(dest.buffer);
   let out=0;
   for(let y=0;y<v.h;y++) {
     const start=(v.y+y)*W+v.x, stop=start+v.w;
     for(let i=start;i<stop;i++,out++) {
       const a=weights[atlas.zones[i]];
       if(a===0) packed[out]=bg[i];
       else if(a===255) packed[out]=fg[i];
       else {
         const src=i*4,d=out*4,b=255-a;
         dest[d]=(bare[src]*b+paint[src]*a)/255;
         dest[d+1]=(bare[src+1]*b+paint[src+1]*a)/255;
         dest[d+2]=(bare[src+2]*b+paint[src+2]*a)/255;
         dest[d+3]=255;
       }
     }
   }
 }
 function draw() {
   const h=heroes[current],v=h.views[view],mask=selected[current],on=[];
   h.paints.forEach((p,i)=>{
     const flag=!!(mask&(1<<i));
     pressed($('palette').children[i],flag);
     pressed($('quick').children[i],flag);
     if(flag) on.push(p[1]);
   });
   $('n').textContent=on.length+' of 6';
   $('fill').disabled=mask===63;
   $('clear').disabled=!mask;
   $('orderHero').href='order.html?hero='+h.id+(mask===63?'&finish=painted':'')+(previewMode?'&preview=test':'');
   $('saveLink').textContent='Copy preview link';
   $('copyLink').hidden=true;
   const hash='#'+h.id+'.'+mask+'.'+view;
   if(!workshop && location.hash!==hash) {
     try {history.replaceState(null,'',hash)} catch {}
   }
   canvas.setAttribute('aria-label',h.name+' · '+v.label+' · '+(on.length?on.join(', '):'unpainted'));
   if(!atlas){applyToMain();return}
   if(mask===0 || mask===63) {
     const src=mask===0?atlas.bare:atlas.painted;
     context.putImageData(src,-v.x,-v.y,v.x,v.y,v.w,v.h);
   } else {
     if(!pixels || pixels.width!==v.w || pixels.height!==v.h) pixels=context.createImageData(v.w,v.h);
     blend(pixels.data,atlas,v,mask);
     context.putImageData(pixels,0,0);
   }
   applyToMain();
 }
 function camera(i) {
   const h=heroes[current];
   view=Number.isInteger(i) && i>=0 && i<h.views.length ? i : 0;
   const v=h.views[view];
   Array.from($('angles').children).forEach((b,index)=>pressed(b,index===view));
   if(canvas.width!==v.w || canvas.height!==v.h) {
     canvas.width=v.w;canvas.height=v.h;
     pixels=null;
   }
   // Six detail views reuse the active side at native resolution. Keep only
   // one decoded side in memory, even after cycling through the whole roster.
   if(requested===v.src) {draw();return}
   requested=v.src;
   const ticket=++generation;
   atlas=null;pixels=null;
   canvas.hidden=true;
   $('expand').disabled=true;
   $('status').textContent='Loading miniature…';
   $('status').hidden=false;
   draw();
   Promise.all([asset(v.src+'.webp',W,H*2,'high'),asset(v.src+'.png',W,H,'high')])
     .then(([sheet,mask])=>{
       if(ticket!==generation) return;
       atlas=unpack(sheet,mask);
       draw();
       $('status').hidden=true;
       $('expand').disabled=false;
       canvas.hidden=false;
     }).catch(()=>{
       if(ticket!==generation) return;
       requested=null;atlas=null;
       $('status').textContent='Preview unavailable. Select a view to retry.';
     });
 }
 function colour(mask,i) {
   $('myPaint').checked=false;
   const adding=mask&~selected[current];
   selected[current]=mask;
   if(i!==undefined && adding && !heroes[current].views[view].visible[i]) camera(0);
   else draw();
 }
 function colourButton(h,index,quick) {
   const [hex,name,where]=h.paints[index];
   const b=element('button',quick?'fast':'paintButton'), sw=element('span','sample');
   sw.style.backgroundColor=hex;sw.setAttribute('aria-hidden','true');
   b.append(sw);
   if(quick) b.setAttribute('aria-label',name+' · '+where);
   else {
     const desc=element('span','desc'),top=element('span','spread');
     top.append(element('strong','',name),element('code','',hex));
     desc.append(top,element('span','where',where),element('span','match','Fanatic · '+h.fanatic[index]));
     b.append(desc);
   }
   b.title=name+' · '+where+' · '+hex+' · '+h.fanatic[index];
   b.setAttribute('aria-controls','model');
   b.onclick=()=>colour(selected[current]^(1<<index),index);
   return b;
 }
 function resin(h) {
   const ticket=++detailsGeneration;
   const buttons=['Face','Left','Right'].map((caption,index)=>{
     const b=element('button','resinCell'),thumb=element('canvas');
     thumb.width=thumb.height=210;thumb.setAttribute('aria-hidden','true');
     b.append(thumb,element('span','',caption));
     b.setAttribute('aria-label',h.short+' · unpainted '+caption.toLowerCase()+' detail');
     b.setAttribute('aria-haspopup','dialog');
     b.disabled=true;
     return b;
   });
   $('resin').replaceChildren(...buttons);
   $('detailNote').textContent='Unpainted renders';
   asset(h.detail,2520,840,'low').then(sheet=>{
     if(ticket!==detailsGeneration) return;
     buttons.forEach((b,index)=>{
       const t=b.firstElementChild.getContext('2d');
       t.imageSmoothingQuality='high';
       t.drawImage(sheet,840*index,0,840,840,0,0,210,210);
       b.onclick=()=>enlarge(sheet,840*index,840,840,h.short+' · '+b.textContent+' · Unpainted');
       b.disabled=false;
     });
     $('detailNote').replaceChildren('Unpainted renders',element('br'),'Tap to enlarge');
   }).catch(()=>{
     if(ticket===detailsGeneration) $('detailNote').textContent='Detail previews unavailable.';
   });
 }
 function select(i,angle=0) {
   $('myPaint').checked=true;
   current=(i+heroes.length)%heroes.length;
   const h=heroes[current];
   $('name').textContent=h.name;
   $('identity').textContent='Paint studio  /  '+h.job+'  ·  '+String(current+1).padStart(2,'0')+' of '+heroes.length;
   $('chooseHero').value=String(current);
   $('tip').textContent=h.tips;
   $('scheme').textContent=h.title;
   Array.from($('roster').children).forEach((b,k)=>pressed(b,k===current));
   $('angles').replaceChildren(...h.views.map((v,index)=>{
     const b=element('button','angle',v.label);
     b.setAttribute('aria-controls','model');
     b.title=index<2?v.label:v.label+' · '+(v.side==='b'?'Reverse':'Front')+' detail';
     b.onclick=()=>camera(index);
     return b;
   }));
   $('palette').replaceChildren(...h.paints.map((p,k)=>colourButton(h,k,false)));
   $('quick').replaceChildren(...h.paints.map((p,k)=>colourButton(h,k,true)));
   camera(angle);
   resin(h);
 }
 function follow() {
   if($('zoom').open) $('zoom').close();
   const [,id,m,a]=/^#(H\d{3})(?:\.(\d{1,2})(?:\.(\d))?)?$/.exec(location.hash)||[];
   const idx=heroes.findIndex(h=>h.id===id);
   if(idx<0) {select(0);return}
   selected[idx]=Number(m)<=63?Number(m):0;
   select(idx,Number(a)||0);
 }
 function scale(full) {
   enlarged=full;
   const port=$('zoomPort'),art=$('large');
   const room=Math.max(120,innerHeight*.92-$('zoom').querySelector('.toolbar').offsetHeight-8);
   const fit=Math.max(1,Math.floor(Math.min(innerWidth*.94,room*art.width/art.height)));
   const width=full ? Math.max(art.width,fit*2) : fit;
   art.style.width=width+'px';
   port.style.width=fit+'px';
   port.style.maxHeight=room+'px';
   art.classList.toggle('enlarged',full);
   $('magnify').textContent=full?'Fit':'Zoom in';
   port.scrollTop=(port.scrollHeight-port.clientHeight)/2;
   port.scrollLeft=(port.scrollWidth-port.clientWidth)/2;
 }
 function enlarge(source,left,w,h,title) {
   const art=$('large');
   art.width=w;art.height=h;
   art.getContext('2d').drawImage(source,left,0,w,h,0,0,w,h);
   art.setAttribute('aria-label',title);
   $('zoomTitle').textContent=title;
   $('zoom').showModal();
   scale(false);
 }
 function preview() {
   if(!atlas) return;
   const h=heroes[current],v=h.views[view];
   enlarge(canvas,0,v.w,v.h,h.short+' · '+v.label);
   $('large').setAttribute('aria-label',canvas.getAttribute('aria-label'));
 }
 heroes.forEach((h,i)=>{
   const b=element('button','choice'),p=element('span','portrait'),o=element('option','',h.short);
   p.style.backgroundPosition=(i*100/(heroes.length-1))+'% center';
   p.setAttribute('aria-hidden','true');
   b.title=h.name+' · '+h.job;
   b.append(p,element('span','',h.short));
   b.onclick=()=>select(i);
   $('roster').append(b);
   o.value=String(i);
   $('chooseHero').append(o);
 });
 $('chooseHero').onchange=e=>select(Number(e.target.value));
 $('prev').onclick=()=>select(current-1);
 $('next').onclick=()=>select(current+1);
 $('clear').onclick=()=>colour(0);
 $('fill').onclick=()=>colour(63);
 $('saveLink').onclick=async()=>{
   const url=location.href;
   try{
     await navigator.clipboard.writeText(url);
     if(location.href===url) $('saveLink').textContent='Link copied';
   } catch {
     $('copyLink').value=url;$('copyLink').hidden=false;$('copyLink').select();
   }
 };
 $('expand').onclick=preview;canvas.onclick=preview;
 $('closeZoom').onclick=()=>$('zoom').close();
 $('zoom').onclick=e=>{if(e.target===$('zoom')) $('zoom').close()};
 $('zoom').onclose=()=>{$('large').width=$('large').height=1};
 $('magnify').onclick=$('large').onclick=()=>scale(!enlarged);
 window.addEventListener('resize',()=>{if($('zoom').open) scale(enlarged)});

// Keep each side in full-size model coordinates, including strokes made in detail views.
 const atelier=$('atelier'), paper=$('paper'), art=$('brushCanvas'), tip=$('tipRing');
 const opts=new URLSearchParams(location.search), shopOrigin='https://ascendance-orders.onrender.com';
 const workshop=opts.get('workshop')==='1', fromCart=opts.has('cart');
 const offline=location.protocol==='file:', previewMode=opts.get('preview')==='test';
 const keyFor=id=>'ascendance:paint:v1:'+id;
 const cache=new Map(), unsaved=new Set(), historyBySide=new Map(), included=new Map();
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const make=()=>{const el=element('canvas');el.width=W;el.height=H;return el};
 const flat=make(), bareCopy=make(), scratch=make(), result=make();
 const ctx=c=>c.getContext('2d',{willReadFrequently:true});
 let activeKey='',layer,sideRef,tool='paint',comparison=false,rosterImage;
 let factor=1,left=0,top=0,space=false,stroke=null,notice='',lastStroke=0,prevBox;
 const touches=new Map();
 let mode='',origin,dirty=0,newSide=false;
 function validSide(s){
  if(!s||!Number.isInteger(s.mask)||s.mask<0||s.mask>63||!Array.isArray(s.strokes)||s.strokes.length>4000)return false;
  return s.strokes.every(r=>Array.isArray(r)&&r.length===7&&['p','e'].includes(r[0])&&typeof r[1]==='string'&&/^#[a-f\d]{6}$/i.test(r[1])&&
    Number.isInteger(r[2])&&r[2]>=1&&r[2]<=160&&Number.isInteger(r[3])&&r[3]>=5&&r[3]<=100&&
    [0,1].includes(r[4])&&[0,1].includes(r[5])&&Array.isArray(r[6])&&r[6].length>=2&&r[6].length%2===0&&
    r[6].every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i%2?H:W)));
 }
 function validProject(p){
  return p && typeof p.hero==='string' && heroes.some(h=>h.id===p.hero) && (p.f||p.b)&&
    (!('f' in p)||validSide(p.f))&&(!('b' in p)||validSide(p.b));
 }
 function project(id){
  if(!cache.has(id)){
    let data;
    if(!workshop)try{data=JSON.parse(localStorage.getItem(keyFor(id)))}catch{}
    cache.set(id,validProject(data)&&data.hero===id?data:{hero:id});
  }
  return cache.get(id);
 }
 function note(s){$('inkStatus').textContent=s}
 function save(){
  if(workshop)return;
  const p=project(heroes[current].id),s=JSON.stringify(p),has=p.f||p.b;
  let ok=true;
  try{
    if(has)localStorage.setItem(keyFor(p.hero),s);
    else localStorage.removeItem(keyFor(p.hero));
    unsaved.delete(p.hero);
  }catch{ok=false;unsaved.add(p.hero)}
  notice=ok?(has?'Saved on this device.':'No strokes yet. Paint directly on the figure.'):'Storage full or disabled. Use Backup before closing.';
  if(s.length>524200)notice='Too large for checkout. Save a backup and simplify the design.';
  note(notice);
  refreshActions();
 }
 function refreshActions(){
   const h=heroes[current],v=h.views[view],p=project(h.id);
   const any=!!(p.f||p.b),here=!!p[v.side];
   $('handStart').disabled=!atlas;
   $('allPaints').disabled=!atlas;
   $('handStart').hidden=workshop;
   $('handLocal').hidden=!any||workshop;
   $('handHint').textContent=unsaved.has(h.id)?'Draft in memory only. Back up before closing.':(here?'Saved on this device.':'Your design is on the other side.');
   $('askPaint').hidden=workshop||offline||!any||!$('myPaint').checked||unsaved.has(h.id)||JSON.stringify(p).length>524200;
   $('askPaint').href='order.html?hero='+h.id+'&finish=painted&design=1'+(previewMode?'&preview=test':'');
   $('askPaint').textContent=fromCart?'Use my design in the cart →':'Order my design →';
   $('handStartText').textContent=here?'Edit paint':'Hand paint';
   if(workshop)$('orderHero').hidden=true;
 }
 function brushStroke(target,r,partial=false){
   const [op,hex,size,opacity,shade,protect,pts]=r;
   const n=pts.length,i0=partial?Math.max(0,lastStroke-2):0;
   let x1=W,y1=H,x2=0,y2=0;
   for(let i=i0;i<n;i+=2){
    x1=Math.min(x1,pts[i]);x2=Math.max(x2,pts[i]);y1=Math.min(y1,pts[i+1]);y2=Math.max(y2,pts[i+1]);
   }
   const pad=Math.ceil(size/2)+3;
   x1=Math.max(0,x1-pad);y1=Math.max(0,y1-pad);
   const w=Math.min(W,x2+pad)-x1,h=Math.min(H,y2+pad)-y1;
   const m=ctx(scratch);
   if(!partial)m.clearRect(x1,y1,w,h);
   else if(!lastStroke)m.clearRect(0,0,W,H);
   m.beginPath();m.fillStyle=m.strokeStyle='#fff';m.lineWidth=size;m.lineJoin=m.lineCap='round';
   m.moveTo(pts[i0]+.5,pts[i0+1]+.5);
   if(n===2){m.arc(pts[0]+.5,pts[1]+.5,size/2,0,Math.PI*2);m.fill()}
   else{for(let i=i0+2;i<n;i+=2)m.lineTo(pts[i]+.5,pts[i+1]+.5);m.stroke()}
   if(partial)lastStroke=n;
   const mask=m.getImageData(x1,y1,w,h).data;
   const initial=ctx(result).getImageData(x1,y1,w,h),dst=initial.data;
   const src=op==='e'?ctx(flat).getImageData(x1,y1,w,h).data:null;
   const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),neutral=atlas.bare.data;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const off=4*(j*w+i),a=mask[off+3]*opacity/25500;
     if(!a)continue;
     const at=(y1+j)*W+x1+i,label=atlas.zones[at]&7;
     if(op!=='e' && protect && (label===0||label===7))continue;
     const b=at*4;
     const l=shade&&op==='p'?(neutral[b]*.26+neutral[b+1]*.67+neutral[b+2]*.07):160;
     const light=Math.min(1.16,.09+.91*l/160), shine=Math.max(0,l-198)*1.25;
     for(let c=0;c<3;c++){
       const v=src?src[off+c]:Math.min(255,rgb[c]*light+shine);
       dst[off+c]+=(v-dst[off+c])*a;
     }
   }
   ctx(target).putImageData(initial,x1,y1);
 }
 function redrawInk(){
   if(!atlas||!layer)return;
   const mask=layer.mask;
   ctx(bareCopy).putImageData(atlas.bare,0,0);
   if(mask===0||mask===63)ctx(flat).putImageData(mask?atlas.painted:atlas.bare,0,0);
   else{const data=ctx(flat).createImageData(W,H);blend(data.data,atlas,{x:0,y:0,w:W,h:H},mask);ctx(flat).putImageData(data,0,0)}
   ctx(result).drawImage(flat,0,0);
   for(const s of layer.strokes)brushStroke(result,s);
   showInk();
 }
 function showInk(){
   ctx(art).drawImage(comparison?flat:result,0,0);
   pressed($('compareInk'),comparison);
   $('compareInk').textContent=comparison?'Show edits':'Compare';
   const hist=historyBySide.get(activeKey);
   $('undoInk').disabled=!(layer?.strokes.length||hist?.replaced);
   $('redoInk').disabled=!hist?.redo.length;
   $('wipeInk').disabled=!sideRef?.[heroes[current].views[view].side];
 }
 function applyToMain(){
   const h=heroes[current],v=h.views[view],p=project(h.id),key=h.id+v.side;
   refreshActions();
   if(!atlas){$('inkBusy').hidden=false;return}
   $('inkBusy').hidden=true;
   const changing=activeKey!==key||sideRef!==p;
   if(changing||newSide){
    activeKey=key;sideRef=p;layer=p[v.side]||{mask:selected[current],strokes:[]};
    if(!historyBySide.has(key))historyBySide.set(key,{redo:[]});
    comparison=false;
    if(p[v.side]||atelier.open)redrawInk();
   }
   if(atelier.open){
    if(newSide||changing){setGround();fit();historyStatus()}
    $('handView').value=String(view);
   }
   newSide=false;
   if(p[v.side]&&($('myPaint').checked||workshop))context.drawImage(result,v.x,v.y,v.w,v.h,0,0,v.w,v.h);
 }
 function historyStatus(){
   const v=heroes[current].views[view];
   note((v.side==='b'?'Back':'Front')+' · '+(layer.strokes.length?layer.strokes.length+' strokes. ':'')+
     (unsaved.has(heroes[current].id)?'Use Backup before closing.':sideRef[v.side]?'Saved on this device.':'Paint on the figure to start.'));
 }
 function commit(){
   const h=heroes[current],v=h.views[view];
   if(layer.strokes.length||layer.mask!==63)sideRef[v.side]=layer;
   else delete sideRef[v.side];
   $('myPaint').checked=true;
   comparison=false;showInk();save();draw();
 }
 function undo(back){
   finishStroke();
   const hist=historyBySide.get(activeKey);
   if(back && layer.strokes.length)hist.redo.push(layer.strokes.pop());
   else if(back&&hist.replaced){layer=hist.replaced;hist.replaced=null;hist.redo=[];setGround()}
   else if(!back&&hist.redo.length)layer.strokes.push(hist.redo.pop());
   else return;
   redrawInk();commit();
 }
 function chooseTool(t){
  tool=t;
  for(const b of $('brushTools').children)pressed(b,b.dataset.tool===t);
  paper.style.cursor=art.style.cursor=space||t==='move'?'grab':t==='pick'?'copy':'crosshair';
  tip.hidden=true;
 }
 function chooseInk(c,bottle){
   $('ink').value=c;
   $('hexLabel').textContent=c.toUpperCase();
   let a='Custom colour';
   heroes[current].paints.forEach(([hex,name],i)=>{
     const picked=!bottle&&hex.toLowerCase()===c.toLowerCase();
     if(picked)a=name;
     pressed($('pots').children[i],picked);
   });
   activeBottle=bottle?.sku||'';
   $('pigment').textContent=bottle?bottle.name+' · '+bottle.sku:a;
   for(const b of $('paintRecent').children)pressed(b,b.dataset.sku===activeBottle);
   chooseTool('paint');
 }
 function setGround(){
   $('ground').value=layer.mask===63?'full':layer.mask===0?'bare':'mix';
 }
 function position(){
   // Keep some of the painted sheet under the pointer even after a long drag.
   left=clamp(left,Math.min(paper.clientWidth/2,50)-factor*W,paper.clientWidth-40);
   top=clamp(top,Math.min(paper.clientHeight/2,50)-factor*H,paper.clientHeight-40);
   art.style.transform='translate('+left+'px,'+top+'px) scale('+factor+')';
 }
 function fit(){
   const v=heroes[current].views[view],w=paper.clientWidth,h=Math.max(70,paper.clientHeight-45);
   factor=Math.min(w/v.w,h/v.h);
   left=w/2-(v.x+v.w/2)*factor;top=h/2-(v.y+v.h/2)*factor;
   tip.hidden=true;position();
 }
 function zoomBy(amount,x=paper.clientWidth/2,y=paper.clientHeight/2){
   const nf=clamp(factor*amount,Math.min(.1,factor),14);
   left=x-(x-left)*nf/factor;top=y-(y-top)*nf/factor;
   factor=nf;position();tip.hidden=true;
 }
 function loc(e){const r=paper.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function pixel([x,y]){return [clamp(Math.floor((x-left)/factor),0,W-1),clamp(Math.floor((y-top)/factor),0,H-1)]}
 function point(e){
   const a=loc(e),p=pixel(a),s=+$('diameter').value*factor;
   tip.hidden=e.pointerType==='touch'||space||tool==='move'||tool==='pick'||touches.size>1;
   tip.style.left=a[0]+'px';tip.style.top=a[1]+'px';
   tip.style.width=tip.style.height=Math.max(3,s)+'px';
   return p;
 }
 function flush(){
   if(dirty)cancelAnimationFrame(dirty);
   dirty=0;
   if(stroke&&stroke[6].length>lastStroke)brushStroke(art,stroke,true);
 }
 function finishStroke(){
   if(!stroke)return;
   flush();
   brushStroke(result,stroke);
   historyBySide.get(activeKey).redo=[];
   layer.strokes.push(stroke);
   stroke=null;commit();mode='';
 }
 function two(){
   const [a,b]=Array.from(touches.values());
   return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))];
 }
 paper.onpointerdown=e=>{
  if(!atlas||e.target.closest('button')||e.button===2)return;
  e.preventDefault();paper.setPointerCapture(e.pointerId);touches.set(e.pointerId,loc(e));
  if(touches.size>=2){
    if(stroke){stroke=null;flush();showInk()}
    mode='pinch';origin=two();return;
  }
  origin=loc(e);
  if(tool==='move'||space||e.button===1){mode='pan';return}
  if(e.target!==art)return;
  const p=point(e);
  if(tool==='pick'){
   const value=[...ctx(art).getImageData(p[0],p[1],1,1).data.slice(0,3)].map(c=>c.toString(16).padStart(2,'0')).join('');
   chooseInk('#'+value);return;
  }
  if(layer.strokes.length>=4000){note('Stroke limit reached. Use Backup or save a PNG.');return}
  if(comparison){comparison=false;showInk()}
  const m=atlas.zones[p[1]*W+p[0]]&7;
  if(tool!=='erase'&&$('inside').checked&&(m===0||m===7)){
    note('That spot is protected. Turn off Protect edges to paint it.');return;
  }
  mode='stroke';lastStroke=0;
  stroke=[tool==='erase'?'e':'p',$('ink').value,+$('diameter').value,+$('flow').value,+$('tones').checked,+$('inside').checked,p];
  flush();
 };
 paper.onpointermove=e=>{
  if(e.target.closest('button')){tip.hidden=true;return}
  point(e);
  if(!touches.has(e.pointerId))return;
  const q=loc(e);touches.set(e.pointerId,q);
  if(mode==='pinch'&&touches.size>=2){
    const next=two();left+=next[0]-origin[0];top+=next[1]-origin[1];
    zoomBy(next[2]/origin[2],next[0],next[1]);origin=next;
  }else if(mode==='pan'){
    left+=q[0]-origin[0];top+=q[1]-origin[1];origin=q;position();
  }else if(stroke){
    const events=e.getCoalescedEvents?.()||[];
    for(const t of events.length?events:[e]){
      const p=pixel(loc(t)),a=stroke[6];
      if(a.at(-2)!==p[0]||a.at(-1)!==p[1])a.push(...p);
    }
    if(!dirty)dirty=requestAnimationFrame(flush);
  }
 };
 paper.onpointerup=paper.onpointercancel=paper.onlostpointercapture=e=>{
   if(!touches.delete(e.pointerId))return;
   if(mode==='stroke')finishStroke();
   if(!touches.size)mode='';
 };
 paper.onpointerleave=()=>{tip.hidden=true};
 paper.addEventListener('wheel',e=>{e.preventDefault();if(!stroke)zoomBy(Math.exp(-e.deltaY*.002),...loc(e))},{passive:false});
 $('fitView').onclick=fit;$('inward').onclick=()=>zoomBy(1.6);$('outward').onclick=()=>zoomBy(1/1.6);
 $('undoInk').onclick=()=>undo(true);$('redoInk').onclick=()=>undo(false);
 $('compareInk').onclick=()=>{comparison=!comparison;showInk()};
 $('ground').onchange=()=>{
   layer.mask={mix:selected[current],full:63,bare:0}[$('ground').value];
   redrawInk();commit();
 };
 $('ink').oninput=e=>chooseInk(e.target.value);
 $('diameter').oninput=()=>$('widthValue').textContent=$('diameter').value+' px';
 $('flow').oninput=()=>$('flowValue').textContent=$('flow').value+'%';
 $('brushTools').onclick=e=>{if(e.target.dataset.tool)chooseTool(e.target.dataset.tool)};
 $('handView').onchange=e=>{finishStroke();newSide=true;camera(+e.target.value)};
 $('myPaint').onchange=()=>draw();
 $('handStart').onclick=()=>{
   if(!atlas||workshop)return;
   const h=heroes[current];
   $('handName').textContent=h.short;
   $('handView').replaceChildren(...h.views.map((v,i)=>new Option(v.label,String(i))));
   $('pots').replaceChildren(...h.paints.map(([hex,name,area])=>{
     const b=element('button');b.title=name+' · '+area;b.setAttribute('aria-label',name);
     b.style.backgroundColor=hex;b.onclick=()=>chooseInk(hex);return b;
   }));
   chooseInk(h.paints[0][0]);newSide=true;
   atelier.showModal();applyToMain();
   $('handView').blur();
 };
 $('allPaints').onclick=()=>{if(!workshop&&atlas){$('handStart').click();$('browseFanatic').click()}};
 $('handClose').onclick=()=>atelier.close();
 atelier.onclose=()=>{finishStroke();touches.clear();mode='';space=false;draw()};
 new ResizeObserver(()=>{if(atelier.open)fit()}).observe(paper);
 window.addEventListener('keydown',e=>{
   if(!atelier.open||!atlas||$('fanaticBook').open||e.target.matches('button,input:not([type=range]),select:focus-visible')&&[' ','ArrowUp','ArrowDown'].includes(e.key))return;
   const t=e.key.toLowerCase();
   if(e.ctrlKey||e.metaKey){
    if(t==='z'||t==='y'){e.preventDefault();undo(t!=='y'&&!e.shiftKey)}return;
   }
   if(t===' '&&e.target===document.activeElement&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
   if(t===' '){e.preventDefault();space=true;chooseTool(tool)}
   if(['b','e','i'].includes(t))chooseTool({b:'paint',e:'erase',i:'pick'}[t]);
   if(t==='['||t===']'){$('diameter').value=+$('diameter').value+(t==='['?-1:1);$('diameter').oninput()}
 });
 window.addEventListener('keyup',e=>{if(e.key===' '){space=false;chooseTool(tool)}});
 function download(blob,name){
   const a=element('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 $('savePaint').onclick=()=>{
   if(!atlas)return;
   const file=heroes[current].id+'-'+(heroes[current].views[view].side==='b'?'reverse':'front')+'.png';
   result.toBlob(b=>{if(b)download(b,file)},'image/png');
 };
 $('projectOut').onclick=()=>download(new Blob([JSON.stringify(sideRef)],{type:'application/json'}),sideRef.hero+'-paint.json');
 $('projectIn').onclick=()=>$('inkFile').click();
 $('inkFile').onchange=async e=>{
   const f=e.target.files[0];e.target.value='';
   if(!f)return;
   try{
    if(f.size>6000000)throw Error();
    const p=JSON.parse(await f.text());
    if(!validProject(p)||p.hero!==heroes[current].id)throw Error();
    if((sideRef.f||sideRef.b)&&!confirm('Replace your saved design for this hero with this backup?'))return;
    const copy={hero:p.hero};
    for(const k of ['f','b']){
      if(p[k])copy[k]={mask:p[k].mask,strokes:p[k].strokes};
      historyBySide.delete(p.hero+k);
    }
    cache.set(p.hero,copy);newSide=true;$('myPaint').checked=true;draw();save();
   }catch{note('Open a valid backup for this hero. Your painting has not changed.')}
 };
 $('wipeInk').onclick=()=>{
   if(!confirm('Clear your edits on this side and restore the studio colours?'))return;
   const hist=historyBySide.get(activeKey);hist.replaced=layer;hist.redo=[];
   layer={mask:63,strokes:[]};setGround();redrawInk();commit();
 };

 // The Army Painter Warpaints Fanatic. Swatches are estimates from the range chart.
 // Only the paint hex travels with a stroke, preserving existing backups and orders.
 const fanRows=[["WP3001P","Matt Black","#000000","Acrylic"],["WP3002P","Deep Grey","#4D5164","Acrylic"],["WP3003P","Uniform Grey","#6A6F7B","Acrylic"],["WP3004P","Ash Grey","#84888E","Acrylic"],["WP3005P","Company Grey","#BBBDC2","Acrylic"],["WP3006P","Brigade Grey","#D0D0D3","Acrylic"],["WP3007P","Grey Castle","#929188","Acrylic"],["WP3008P","Gargoyle Grey","#A8A293","Acrylic"],["WP3009P","Great Hall Grey","#BCB4A7","Acrylic"],["WP3010P","Worn Stone","#C3BFB1","Acrylic"],["WP3011P","Brainmatter Beige","#DEDBD2","Acrylic"],["WP3012P","Matt White","#FFFFFF","Acrylic"],["WP3013P","Night Sky","#304359","Acrylic"],["WP3014P","Thunderous Blue","#355579","Acrylic"],["WP3015P","Stratos Blue","#33648F","Acrylic"],["WP3016P","Wolf Grey","#4F79A4","Acrylic"],["WP3017P","Runic Cobalt","#7495B3","Acrylic"],["WP3018P","Frost Blue","#9ABEDD","Acrylic"],["WP3019P","Triumphant Navy","#182C54","Acrylic"],["WP3020P","Gothic Blue","#2E3F77","Acrylic"],["WP3021P","Ultramarine Blue","#274D8E","Acrylic"],["WP3022P","Alpha Blue","#667EBF","Acrylic"],["WP3023P","Baron Blue","#7C96CC","Acrylic"],["WP3024P","Augur Blue","#ABBEE1","Acrylic"],["WP3025P","Imperial Navy","#053663","Acrylic"],["WP3026P","Regal Blue","#004F89","Acrylic"],["WP3027P","Royal Blue","#0162B0","Acrylic"],["WP3028P","Crystal Blue","#0073BC","Acrylic"],["WP3029P","Arctic Gem","#1A95D3","Acrylic"],["WP3030P","Bright Sapphire","#84CEF2","Acrylic"],["WP3031P","Deep Ocean Blue","#1A3143","Acrylic"],["WP3032P","Abyssal Blue","#004F6B","Acrylic"],["WP3033P","Tidal Blue","#036C95","Acrylic"],["WP3034P","Phalanx Blue","#0189AE","Acrylic"],["WP3035P","Shieldwall Blue","#08A1C9","Acrylic"],["WP3036P","Aegis Aqua","#32B3D5","Acrylic"],["WP3037P","Deep Azure","#006B79","Acrylic"],["WP3038P","Hydra Turquoise","#129397","Acrylic"],["WP3039P","Turquoise Siren","#29B4B9","Acrylic"],["WP3040P","Aquamarine","#56C5CB","Acrylic"],["WP3041P","Neptune Glow","#76CDD3","Acrylic"],["WP3042P","Marine Mist","#94D5D5","Acrylic"],["WP3043P","Scarab Green","#193B44","Acrylic"],["WP3044P","Temple Gate Teal","#046052","Acrylic"],["WP3045P","Pharaoh Guard","#0D7B62","Acrylic"],["WP3046P","Talisman Teal","#1FAE90","Acrylic"],["WP3047P","Aqua Alchemy","#24BCA3","Acrylic"],["WP3048P","Amulet Aqua","#66C5B4","Acrylic"],["WP3049P","Angel Green","#173E30","Acrylic"],["WP3050P","Guardian Green","#226248","Acrylic"],["WP3051P","Greenskin","#187038","Acrylic"],["WP3052P","Eternal Hunt","#289A4B","Acrylic"],["WP3053P","Wild Green","#46B857","Acrylic"],["WP3054P","Ferocious Green","#74C378","Acrylic"],["WP3055P","Emerald Forest","#5CBB4D","Acrylic"],["WP3056P","Leafy Green","#76C043","Acrylic"],["WP3057P","Rainforest","#8BC63E","Acrylic"],["WP3058P","Electric Lime","#BCD531","Acrylic"],["WP3059P","Vivid Volt","#CFDE50","Acrylic"],["WP3060P","Afterglow","#E4E98E","Acrylic"],["WP3061P","Evergreen Fog","#38635F","Acrylic"],["WP3062P","Medieval Forest","#427C6D","Acrylic"],["WP3063P","Patagon Pine","#61927F","Acrylic"],["WP3064P","Autumn Sage","#74AC98","Acrylic"],["WP3065P","Forest Faun","#A1C8AE","Acrylic"],["WP3066P","Mossy Green","#B1DCC0","Acrylic"],["WP3067P","Woodland Camo","#394938","Acrylic"],["WP3068P","Army Green","#485C3D","Acrylic"],["WP3069P","Camouflage Green","#5C6E4C","Acrylic"],["WP3070P","Olive Drab","#6E8358","Acrylic"],["WP3071P","Necrotic Flesh","#9BA984","Acrylic"],["WP3072P","Grotesque Green","#B1C29D","Acrylic"],["WP3073P","Brigandine Brown","#281F22","Acrylic"],["WP3074P","Bootstrap Brown","#472E30","Acrylic"],["WP3075P","Leather Brown","#634037","Acrylic"],["WP3076P","Paratrooper Tan","#99776C","Acrylic"],["WP3077P","Command Khaki","#B49389","Acrylic"],["WP3078P","Urban Buff","#DBB9AA","Acrylic"],["WP3079P","Tundra Taupe","#4B4E3E","Acrylic"],["WP3080P","Prairie Ochre","#686243","Acrylic"],["WP3081P","Desert Yellow","#826F45","Acrylic"],["WP3082P","Wasteland Clay","#A38754","Acrylic"],["WP3083P","Burnt Turf","#BD9858","Acrylic"],["WP3084P","Barren Dune","#DBBA72","Acrylic"],["WP3085P","Dusty Skull","#8A7C67","Acrylic"],["WP3086P","Tomb King Tan","#A49278","Acrylic"],["WP3087P","Skeleton Bone","#C0B293","Acrylic"],["WP3088P","Ancient Stone","#CFC3A3","Acrylic"],["WP3089P","Bony Spikes","#E6D5BF","Acrylic"],["WP3090P","Pale Sand","#EEE9D3","Acrylic"],["WP3091P","Demigod Flames","#D17A41","Acrylic"],["WP3092P","Fiendish Yellow","#E39C2D","Acrylic"],["WP3093P","Daemonic Yellow","#FECD29","Acrylic"],["WP3094P","Warped Yellow","#FFD548","Acrylic"],["WP3095P","Space Dust","#FFE386","Acrylic"],["WP3096P","Ice Yellow","#FFEDAD","Acrylic"],["WP3097P","Molten Lava","#F05136","Acrylic"],["WP3098P","Burning Ore","#F2642C","Acrylic"],["WP3099P","Lava Orange","#F57F21","Acrylic"],["WP3100P","Flickering Flame","#F58B3C","Acrylic"],["WP3101P","Glowing Inferno","#F89C3D","Acrylic"],["WP3102P","Inner Light","#FECB5E","Acrylic"],["WP3103P","Resplendent Red","#97272E","Acrylic"],["WP3104P","Angelic Red","#D42C38","Acrylic"],["WP3105P","Legendary Red","#EF4B3F","Acrylic"],["WP3106P","Sacred Scarlet","#F1634B","Acrylic"],["WP3107P","Violent Vermilion","#F37A62","Acrylic"],["WP3108P","Raging Rouge","#F48F82","Acrylic"],["WP3109P","Oak Brown","#38262A","Acrylic"],["WP3110P","Tree Ancient","#503531","Acrylic"],["WP3111P","Dryad Brown","#613731","Acrylic"],["WP3112P","Fur Brown","#784545","Acrylic"],["WP3113P","Ruddy Umber","#975A51","Acrylic"],["WP3114P","Buffed Hide","#B17569","Acrylic"],["WP3115P","Basilisk Red","#6D2639","Acrylic"],["WP3116P","Wyvern Fury","#993243","Acrylic"],["WP3117P","Dragon Red","#BF283B","Acrylic"],["WP3118P","Pure Red","#CD151D","Acrylic"],["WP3119P","Blood Chalice","#D94B4E","Acrylic"],["WP3120P","Raging Rose","#E96662","Acrylic"],["WP3121P","Wicked Pink","#CE0786","Acrylic"],["WP3122P","Impish Rouge","#D957A0","Acrylic"],["WP3123P","Pixie Pink","#D96FAC","Acrylic"],["WP3124P","Weird Elixir","#E193BF","Acrylic"],["WP3125P","Pink Potion","#F6B9D4","Acrylic"],["WP3126P","Doomfire Drab","#FAD9E7","Acrylic"],["WP3127P","Terrestrial Titan","#303048","Acrylic"],["WP3128P","Alien Purple","#6054A3","Acrylic"],["WP3129P","Cultist Purple","#6B62AC","Acrylic"],["WP3130P","Hexed Violet","#8D82BD","Acrylic"],["WP3131P","Violet Coven","#AA98C8","Acrylic"],["WP3132P","Kraken Lavender","#D5CBE4","Acrylic"],["WP3133P","Diabolic Plum","#562D72","Acrylic"],["WP3134P","Magecast Magenta","#714099","Acrylic"],["WP3135P","Warlock Magenta","#844C9E","Acrylic"],["WP3136P","Spellbound Fuchsia","#AD4F9F","Acrylic"],["WP3137P","Enchanted Pink","#B56CAC","Acrylic"],["WP3138P","Diviner Light","#D49EC7","Acrylic"],["WP3139P","Mulled Berry","#613448","Acrylic"],["WP3140P","Moldy Wine","#7C3451","Acrylic"],["WP3141P","Elder Flower","#A7577B","Acrylic"],["WP3142P","Forbidden Fruit","#CD89A6","Acrylic"],["WP3143P","Figgy Pink","#E3AEC7","Acrylic"],["WP3144P","Wilted Rose","#ECC5D7","Acrylic"],["WP3145P","Moonstone Skin","#C57A73","Acrylic"],["WP3146P","Agate Skin","#D7867B","Acrylic"],["WP3147P","Barbarian Flesh","#F69A80","Acrylic"],["WP3148P","Ruby Skin","#FAB89D","Acrylic"],["WP3149P","Opal Skin","#FCD3C4","Acrylic"],["WP3150P","Pearl Skin","#FDE3D8","Acrylic"],["WP3151P","Carnelian Skin","#5E3E46","Acrylic"],["WP3152P","Tiger's Eye Skin","#8F4C51","Acrylic"],["WP3153P","Topaz Skin","#B35953","Acrylic"],["WP3154P","Jasper Skin","#BA7573","Acrylic"],["WP3155P","Tourmaline Skin","#E29A8D","Acrylic"],["WP3156P","Leopard Stone Skin","#E8B5B1","Acrylic"],["WP3157P","Obsidian Skin","#493F45","Acrylic"],["WP3158P","Onyx Skin","#6E4F48","Acrylic"],["WP3159P","Mocca Skin","#82655A","Acrylic"],["WP3160P","Amber Skin","#C2A081","Acrylic"],["WP3161P","Dorado Skin","#EEC79F","Acrylic"],["WP3162P","Quartz Skin","#F0D0B2","Acrylic"],["WP3163P","Disgusting Slime","#AFD13C","Effect"],["WP3164P","Dry Blood","#350112","Effect"],["WP3165P","True Blood","#960727","Effect"],["WP3166P","Dark Rust","#381618","Effect"],["WP3167P","Fresh Rust","#C55529","Effect"],["WP3168P","Verdigris","#63C3A3","Effect"],["WP3169P","Oil Stains","#212D33","Effect"],["WP3170P","Oozing Vomit","#9C7D25","Effect"],["WP3176P","Plasma Coil Glow","#36C6F4","Effect"],["WP3177P","Data System Glow","#89C869","Effect"],["WP3178P","Lens Flare Glow","#FFF356","Effect"],["WP3179P","Radiation Glow","#FAAF6D","Effect"],["WP3180P","Power Node Glow","#FF70B1","Effect"],["WP3181P","Rough Iron","#2F2820","Metallic"],["WP3182P","Red Copper","#6B3F41","Metallic"],["WP3183P","Weapon Bronze","#A76215","Metallic"],["WP3184P","True Copper","#8C5B40","Metallic"],["WP3185P","Evil Chrome","#7C5140","Metallic"],["WP3186P","True Brass","#857D73","Metallic"],["WP3187P","Tainted Gold","#605C40","Metallic"],["WP3188P","Greedy Gold","#AB7625","Metallic"],["WP3189P","Bright Gold","#AD8B20","Metallic"],["WP3190P","Mithril","#ADAEB2","Metallic"],["WP3191P","Shining Silver","#8E9094","Metallic"],["WP3192P","Plate Mail Metal","#6B6D71","Metallic"],["WP3193P","Gun Metal","#54565A","Metallic"],["WP3194P","Cobalt Metal","#31474B","Metallic"],["WP3195P","Death Metal","#2A2A2B","Metallic"],["WP3196P","Dark Emerald","#3B4D27","Metallic"],["WP3197P","Glittering Green","#2B7948","Metallic"],["WP3198P","Gemstone Red","#851F25","Metallic"],["WP3199P","Dark Tone","#2F2E2E","Wash"],["WP3200P","Strong Tone","#423021","Wash"],["WP3201P","Soft Tone","#79593C","Wash"],["WP3202P","Light Tone","#B57617","Wash"],["WP3203P","Sepia Tone","#A65E1E","Wash"],["WP3204P","Rust Tone","#67401C","Wash"],["WP3205P","Dark Red Tone","#48212A","Wash"],["WP3206P","Red Tone","#7B2C38","Wash"],["WP3207P","Orange Tone","#A04818","Wash"],["WP3208P","Green Tone","#305135","Wash"],["WP3209P","Military Shade","#434921","Wash"],["WP3210P","Blue Tone","#244E75","Wash"],["WP3211P","Dark Blue Tone","#243247","Wash"],["WP3212P","Purple Tone","#4C3860","Wash"],["WP3213P","Magenta Tone","#9E015E","Wash"],["WP3214P","Strong Skin Shade","#4B2D2A","Wash"],["WP3215P","Dark Skin Shade","#4C3B3E","Wash"]];
 const families=new Map([
   ['Blue','Blues'],['Teal','Turquoise & teal'],['Green','Greens'],
   ['Yellow','Yellows & oranges'],['Red','Reds'],['Pink','Pinks & purples'],
   ['Earth','Browns & bone'],['Neutral','Black, grey & white'],['Skin','Skin tones'],
   ['Metallic','Metallics'],['Wash','Washes'],['Effect','Effects']
 ]);
 function familyFor(sku,kind){
   if(kind!=='Acrylic')return kind;
   const n=Number(sku.slice(2,6));
   if(n<=3012)return 'Neutral';
   if(n<=3036)return 'Blue';
   if(n<=3048)return 'Teal';
   if(n<=3072)return 'Green';
   if(n<=3090||n>=3109&&n<=3114)return 'Earth';
   if(n<=3102)return 'Yellow';
   if(n<=3120)return 'Red';
   if(n<=3144)return 'Pink';
   return 'Skin';
 }
 const tidyPaint=s=>s.toLowerCase().replace(/['’]/g,'').replace(/gray/g,'grey').trim();
 const bottles=fanRows.map(([sku,name,hex,kind])=>{
   const family=familyFor(sku,kind);
   return {sku,name,hex,kind,family,words:tidyPaint([sku,name,hex,kind,families.get(family)].join(' '))};
 });
 const paintMap=new Map(bottles.map(b=>[b.sku,b]));
 const book=$('fanaticBook'),searchPaint=$('paintFind'),filterPaint=$('paintFamily'),gridPaint=$('paintGrid');
 const recentKey='ascendance:brush:recent:v1';
 let activeBottle='',recentPaints=[];
 try {
   const saved=JSON.parse(localStorage.getItem(recentKey));
   if(Array.isArray(saved))recentPaints=[...new Set(saved)].filter(s=>paintMap.has(s)).slice(0,6);
 }catch{}
 $('paintCount').textContent='Browse '+bottles.length+' colours';
 filterPaint.add(new Option('All colours',''));
 filterPaint.add(new Option('Hero matches','Hero'));
 filterPaint.add(new Option('All acrylics','Acrylic'));
 for(const [id,label] of families)filterPaint.add(new Option(label,id));
 function loadBottle(b){
   if(book.open)book.close();
   chooseInk(b.hex,b);
   recentPaints=[b.sku,...recentPaints.filter(k=>k!==b.sku)].slice(0,6);
   try{localStorage.setItem(recentKey,JSON.stringify(recentPaints))}catch{}
   drawRecent();
 }
 function paintTile(b,compact){
   const el=element('button'),chip=element('span','bottleChip');
   el.type='button';el.dataset.sku=b.sku;
   el.title=b.name+' · '+b.sku+' · '+b.hex;
   el.setAttribute('aria-label',b.name+' '+b.sku);
   pressed(el,b.sku===activeBottle);
   chip.style.backgroundColor=b.hex;
   el.append(chip);
   if(!compact)el.append(element('span','bottleName',b.name),element('small','',b.sku));
   el.onclick=()=>loadBottle(b);
   return el;
 }
 function drawRecent(){
   const box=$('paintRecent');
   box.hidden=!recentPaints.length;
   box.replaceChildren(...recentPaints.map(s=>paintTile(paintMap.get(s),true)));
 }
 drawRecent();
 function listPaints(){
   const terms=tidyPaint(searchPaint.value).split(/\s+/),category=filterPaint.value;
   const hero=new Set(heroes[current].fanatic.map(tidyPaint));
   const matches=bottles.filter(b=>(!category||category===b.family||category===b.kind||
     category==='Hero'&&hero.has(tidyPaint(b.name)))&&terms.every(t=>b.words.includes(t)));
   const group=document.createDocumentFragment();
   for(const [key,label] of families){
     const row=matches.filter(b=>b.family===key);
     if(!row.length)continue;
     group.append(element('h3','',label),...row.map(b=>paintTile(b,false)));
   }
   if(!matches.length)group.append(element('p','emptyPaint','No matches. Try another name or reset the filters.'));
   gridPaint.replaceChildren(group);
   gridPaint.scrollTop=0;
   $('paintFound').textContent=matches.length+(matches.length===1?' colour':' colours');
 }
 function resetPaints(){
   searchPaint.value='';filterPaint.value='';listPaints();
 }
 $('browseFanatic').onclick=()=>{
   finishStroke();
   space=false;
   resetPaints();
   book.showModal();
   if(matchMedia('(pointer:fine)').matches)searchPaint.focus({preventScroll:true});
 };
 $('closeBook').onclick=()=>book.close();
 $('paintReset').onclick=resetPaints;
 searchPaint.oninput=filterPaint.onchange=listPaints;
 searchPaint.onkeydown=e=>{
   if(e.key==='Enter'){
     e.preventDefault();
     const visible=gridPaint.querySelectorAll('button');
     if(visible.length===1)visible[0].click();
     else visible[0]?.focus();
   }
 };

// A local download only. The file names match the public paint directory.
async function exportWebsitePaint({hero, side, bare, finish, roster, included = new Map()}) {
  const num = /^H0(0[1-9]|1[0-6])$/.exec(hero?.id)?.[1];
  const validCanvas = c => c instanceof HTMLCanvasElement && c.width === 1200 && c.height === 1800;
  if (!num || !['f','b'].includes(side) || !validCanvas(bare) || !validCanvas(finish))
    throw Error('Select a hero and wait for both layers to load.');
  const front = side === 'f';
  if (front && ((roster?.naturalWidth || roster?.width) !== 2304 ||
                (roster?.naturalHeight || roster?.height) !== 180))
    throw Error('The portrait strip is unavailable. Reload the studio before exporting.');
  if (!(included instanceof Map) || included.size > 33) throw Error('Invalid website pack.');
  function make(w,h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  const sheet = make(1200,3600), ctx = sheet.getContext('2d',{alpha:false});
  ctx.drawImage(bare,0,0);
  ctx.drawImage(finish,0,1800);
  let strip = roster;
  if (front) {
    // Same source crop as gallery.py, including its three framing corrections.
    const anchors = [[337,129],[326,141],[301,135],[322,126],[291,119],[291,108],
      [330,160],[271,105],[277,159],[307,160],[295,204],[365,191],
      [280,162],[302,126],[298,187],[366,157]];
    const idx = Number(num)-1, [x,y] = anchors[idx];
    strip = make(2304,180);
    const dst = strip.getContext('2d',{alpha:false});
    dst.drawImage(roster,0,0);
    dst.imageSmoothingQuality = 'high';
    dst.drawImage(finish,2*x-128,2*y-150,256,320,idx*144,0,144,180);
  }
  async function encode(c) {
    const b = await new Promise(resolve => c.toBlob(resolve,'image/webp',0.97));
    if (b?.type !== 'image/webp') throw Error('This browser cannot export WebP. Try Edge or Chrome.');
    const test = await createImageBitmap(b);
    const ok = test.width === c.width && test.height === c.height;
    test.close();
    if (!ok) throw Error('The exported image dimensions changed. Try again.');
    return new Uint8Array(await b.arrayBuffer());
  }
  const files = new Map(included);
  files.set('sculpt-'+num+side+'.webp', await encode(sheet));
  if (front) files.set('roster.webp', await encode(strip));
  sheet.width = sheet.height = 1;

  // Store the already-compressed WebP data as standard ZIP entries.
  const table = new Uint32Array(256);
  for (let i=0;i<256;i++) {
    let n=i;
    for(let j=0;j<8;j++) n=(n>>>1)^((n&1)?0xedb88320:0);
    table[i]=n;
  }
  function crc32(bytes) {
    let n=0xffffffff;
    for(let i=0;i<bytes.length;i++) n=table[(n^bytes[i])&255]^(n>>>8);
    return (n^0xffffffff)>>>0;
  }
  const local=[], directory=[], enc=new TextEncoder();
  let offset=0, total=0;
  for (const [name,data] of files) {
    if (typeof name!=='string' || !/^(?:sculpt-(?:0[1-9]|1[0-6])[fb]|roster)\.webp$/.test(name) ||
        !(data instanceof Uint8Array) || data.length<24 || data.length>20000000)
      throw Error('Unexpected file in the website pack.');
    const head = new DataView(data.buffer,data.byteOffset,data.byteLength);
    if (head.getUint32(0)!==0x52494646 || head.getUint32(8)!==0x57454250 ||
        head.getUint32(4,true)!==data.length-8) throw Error('A saved WebP is damaged.');
    const label=enc.encode(name);
    const block=new Uint8Array(30+label.length), h=new DataView(block.buffer);
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true);
    h.setUint16(12,0x21,true); // DOS 1980-01-01, no machine or user metadata.
    h.setUint32(14,crc32(data),true);
    h.setUint32(18,data.length,true); h.setUint32(22,data.length,true);
    h.setUint16(26,label.length,true); block.set(label,30);
    const index=new Uint8Array(46+label.length), d=new DataView(index.buffer);
    d.setUint32(0,0x02014b50,true); d.setUint16(4,20,true);
    index.set(block.subarray(4,30),6);
    d.setUint32(42,offset,true); index.set(label,46);
    local.push(block,data); directory.push(index);
    offset+=block.length+data.length; total+=index.length;
  }
  const end=new Uint8Array(22), e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);
  e.setUint16(8,files.size,true); e.setUint16(10,files.size,true);
  e.setUint32(12,total,true); e.setUint32(16,offset,true);
  const link=document.createElement('a');
  const file=new Blob([...local,...directory,end],{type:'application/zip'});
  const blobURL=URL.createObjectURL(file);
  link.href=blobURL;
  const count=files.size-Number(files.has('roster.webp'));
  link.download=['Ascendance - Website paint - '+count+(count===1?' view':' views'),'zip'].join('.');
  document.body.appendChild(link);
  try { link.click(); }
  finally { link.remove(); setTimeout(()=>URL.revokeObjectURL(blobURL),60000); }
  for(const [name,data] of files) included.set(name,data);
  return strip;
}

const packButton=$('websitePack');
 packButton.onclick=async()=>{
   if(!atlas||workshop)return;
   finishStroke();
   const h=heroes[current],v=h.views[view],startKey=activeKey;
   packButton.disabled=true;
   try{
     if(!rosterImage)rosterImage=await asset('paint/roster.webp',2304,180,'low');
     if(activeKey!==startKey)return;
     rosterImage=await exportWebsitePaint({hero:h,side:v.side,bare:bareCopy,finish:result,roster:rosterImage,included});
     note('Website pack downloaded. Includes '+[...included.keys()].filter(n=>n.startsWith('sculpt-')).length+' edited view(s) from this session. Nothing published yet.');
   }catch{note('Could not make the website pack. Save a backup of your design.')}
   finally{packButton.disabled=false}
 };
 const workshopBar=$('workshopBar');
 if(workshop){
   window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('zoom').open&&window!==parent)window.parent.postMessage({type:'paint-close'},shopOrigin)});
   document.body.classList.add('workshop');
   workshopBar.hidden=false;
   const box=$('workshopSelect');
   box.onchange=()=>{const i=+box.value;selected[i]=63;select(i)};
   const acceptPaint=e=>{
     if(e.origin!==shopOrigin||e.source!==window.parent||e.data?.type!=='paint-reference')return;
     const refs=e.data.paint;
     if(!Array.isArray(refs)||!refs.length||refs.length>heroes.length||!refs.every(validProject))return;
     cache.clear();box.replaceChildren();
     for(const r of refs){
       cache.set(r.hero,r);
       const i=heroes.findIndex(h=>h.id===r.hero);
       box.add(new Option(heroes[i].name,String(i)));
     }
     $('refState').textContent='Customer designs';
     box.onchange();
   };
   window.addEventListener('message',acceptPaint);
   if(window!==parent)window.parent.postMessage({type:'paint-ready'},shopOrigin);
 }else{
   if(!offline){
      if(previewMode)document.querySelectorAll('a[href="order.html"]').forEach(a=>a.href='order.html?preview=test');
      $('handFileHelp').textContent='To move a design between devices, save a backup. Open it on the same hero in the other browser.';
      if(fromCart){
         $('toCart').hidden=false;
         $('toCart').href='order.html'+(previewMode?'?preview=test':'');
      }
   }
   window.addEventListener('hashchange',()=>{if(atelier.open)atelier.close();follow()});
   follow();
 }

})();
