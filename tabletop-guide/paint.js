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
   $('orderHero').href='order.html?hero='+h.id+(mask===63?'&finish=painted':'');
   $('saveLink').textContent='Copy preview link';
   $('copyLink').hidden=true;
   const hash='#'+h.id+'.'+mask+'.'+view;
   if(location.hash!==hash) {
     try {history.replaceState(null,'',hash)} catch {}
   }
   canvas.setAttribute('aria-label',h.name+' · '+v.label+' · '+(on.length?on.join(', '):'unpainted'));
   if(!atlas) return;
   if(mask===0 || mask===63) {
     const src=mask===0?atlas.bare:atlas.painted;
     context.putImageData(src,-v.x,-v.y,v.x,v.y,v.w,v.h);
   } else {
     if(!pixels || pixels.width!==v.w || pixels.height!==v.h) pixels=context.createImageData(v.w,v.h);
     blend(pixels.data,atlas,v,mask);
     context.putImageData(pixels,0,0);
   }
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
 window.addEventListener('hashchange',follow);
 follow();
})();
