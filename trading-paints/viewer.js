(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage=$("tp-stage"), image=$("tp-view-image"), error=$("tp-view-error"), strip=$("tp-view-frames"), slider=$("tp-frame-slider");
  const asset="https://showroom-assets.tradingpaints.gg";
  let paint=null, collection=[], catalog={}, frames=[], frame=0, full=false, scale=1, tx=0, ty=0, accum=0, previousPinch=null;
  const pointers=new Map(), cache=new Map();
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  function photoOK(src,id){try{const u=new URL(src);return u.origin===asset&&u.pathname.startsWith("/pics/"+id+"_")&&/\.(jpe?g|png|webp)$/i.test(u.pathname)}catch{return false}}
  function turntableURL(src){try{const u=new URL(src,location.href);if(u.origin===location.origin&&u.pathname.startsWith("/trading-paints/turntables/")&&/\.(jpe?g|png|webp)$/i.test(u.pathname))return u.href;if(u.origin===asset&&u.pathname.startsWith("/pics/")&&/\.(jpe?g|png|webp)$/i.test(u.pathname))return u.href}catch{}return null}
  function discover(p){
    const ordered=(Array.isArray(catalog[p.id])?catalog[p.id]:[]).map(turntableURL).filter(Boolean);
    if(ordered.length>=12&&new Set(ordered).size===ordered.length)return {full:true,frames:ordered};
    const photos=[...new Set((Array.isArray(p.photos)?p.photos:[]).filter(src=>photoOK(src,p.id)))];
    return {full:false,frames:photos.length?photos:[p.image.replace("/thumbs/","/pics/")]};
  }
  function preload(src){
    if(!cache.has(src)){const i=new Image();i.decoding="async";i.src=src;cache.set(src,i);
      if(cache.size>100)cache.delete(cache.keys().next().value)}
    return cache.get(src);
  }
  function refreshTransform(){
    const box=stage.getBoundingClientRect();
    const ratio=image.naturalWidth&&image.naturalHeight?image.naturalWidth/image.naturalHeight:16/9;
    const w=Math.min(box.width,box.height*ratio),h=Math.min(box.height,box.width/ratio);
    const maxX=Math.max(0,(w*scale-box.width)/2),maxY=Math.max(0,(h*scale-box.height)/2);
    tx=clamp(tx,-maxX,maxX);ty=clamp(ty,-maxY,maxY);
    image.style.transform="translate("+tx+"px,"+ty+"px) scale("+scale+")";
    $("tp-zoom-level").textContent=Math.round(scale*100)+"%";
    $("tp-zoom-in").disabled=scale>=4;$("tp-zoom-out").disabled=scale<=1;$("tp-zoom-reset").disabled=scale===1;
  }
  function zoom(next,x,y){
    const rect=stage.getBoundingClientRect();
    const cx=typeof x==="number"?x-rect.left-rect.width/2:0,cy=typeof y==="number"?y-rect.top-rect.height/2:0;
    const n=clamp(next,1,4),ratio=n/scale;tx=cx+(tx-cx)*ratio;ty=cy+(ty-cy)*ratio;scale=n;
    if(scale===1)tx=ty=0;refreshTransform();
  }
  function updateCounter(){
    $("tp-view-counter").textContent=frames.length>1?(frame+1)+" / "+frames.length:"";
    slider.value=frame;slider.setAttribute("aria-valuetext",full?"Frame "+(frame+1)+" of "+frames.length:"View "+(frame+1));
    [...strip.querySelectorAll("button")].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===frame)));
  }
  function setFrame(n){
    if(!frames.length)return;frame=((n%frames.length)+frames.length)%frames.length;
    const src=frames[frame];updateCounter();
    const fallback=paint.image;
    image.hidden=false;error.hidden=true;
    image.onerror=()=>{
      if(!full&&frame===0&&image.src!==fallback){image.src=fallback;return}
      image.hidden=true;error.hidden=false;error.textContent="Photo unavailable. View this paint on Trading Paints.";
    };
    image.onload=()=>{image.hidden=false;error.hidden=true;refreshTransform()};
    image.src=src;image.alt=paint.title+" — "+paint.vehicle+" — view "+(frame+1);
    for(const delta of [-2,-1,1,2])if(frames.length>1)preload(frames[(frame+delta+frames.length)%frames.length]);
  }
  function rebuildNavigation(){
    strip.replaceChildren();strip.hidden=full;slider.hidden=!full;
    if(full){slider.max=frames.length-1;slider.value=frame}
    else frames.forEach((src,i)=>{const button=document.createElement("button"),thumb=new Image();button.type="button";button.setAttribute("aria-label","Show angle "+(i+1));button.setAttribute("aria-pressed",String(i===frame));thumb.alt="";thumb.loading="lazy";thumb.src=src;thumb.onerror=()=>{if(i===0&&thumb.src!==paint.image)thumb.src=paint.image;else thumb.remove()};button.append(thumb);button.addEventListener("click",()=>setFrame(i));strip.append(button)});
    $("tp-view-prev").disabled=$("tp-view-next").disabled=frames.length<2;
    $("tp-view-badge").textContent=full?"360° TURNTABLE":frames.length>1?"MULTI-ANGLE":"PHOTO VIEW";
    $("tp-view-mode").textContent=full?"360° interactive turntable":frames.length>1?frames.length+" available angles":"Interactive photo";
    $("tp-view-hint").textContent=frames.length>1?(full?"Drag to rotate / scroll or pinch to zoom":"Drag for angles / scroll or pinch to zoom"):"Scroll or pinch to zoom";
    $("tp-view-note").textContent=full?"Drag horizontally to rotate around the car. Scroll, pinch, or use + / − to zoom.":frames.length>1?"Drag horizontally to switch between the published photos. A full 360° sequence is not available for this paint.":"One published photo is available. Zoom in to inspect it; additional angles require more photos.";
  }
  function show(p,scroll=false){
    if(!p)return;paint=p;const d=discover(p);frames=d.frames;full=d.full;frame=0;scale=1;tx=ty=0;accum=0;pointers.clear();previousPinch=null;
    $("tp-view-name").textContent=p.title;$("tp-view-car").textContent=p.vehicle;$("tp-view-link").href=p.url;
    rebuildNavigation();setFrame(0);refreshTransform();
    if(scroll){$("tp-viewer").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});stage.focus({preventScroll:true})}
  }
  function setCollection(paints){collection=paints;const selected=paint&&paints.find(p=>p.id===paint.id);if(!paint||!selected)show(paints.find(p=>p.id==="1270617")||paints[0]);else{const old=discover(paint),next=discover(selected);if(old.full!==next.full||old.frames.join("\n")!==next.frames.join("\n"))show(selected);else paint=selected}}
  function pan(dx,dy){tx+=dx;ty+=dy;refreshTransform()}
  function distance(){const [a,b]=[...pointers.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
  stage.addEventListener("pointerdown",e=>{
    if(e.target.closest("button")||e.button!==0)return;
    stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});accum=0;
    previousPinch=pointers.size===2?distance():null;
  });
  stage.addEventListener("pointermove",e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const dx=e.clientX-old.x,dy=e.clientY-old.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){const next=distance();if(previousPinch&&previousPinch.d>0){zoom(scale*next.d/previousPinch.d,next.x,next.y);pan(next.x-previousPinch.x,next.y-previousPinch.y)}previousPinch=next;return}
    if(pointers.size!==1)return;
    if(scale>1&&(e.shiftKey||frames.length===1||Math.abs(dy)>Math.abs(dx)*1.3)){pan(dx,dy);return}
    if(frames.length<2)return;
    accum+=dx;const threshold=full?Math.max(6,stage.clientWidth/frames.length):Math.max(65,stage.clientWidth/8);
    const steps=Math.trunc(accum/threshold);if(steps){accum-=steps*threshold;setFrame(frame-steps)}
  });
  function release(e){pointers.delete(e.pointerId);previousPinch=null;accum=0}
  for(const type of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(type,release);
  stage.addEventListener("wheel",e=>{if(!paint||e.target.closest("button"))return;e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);zoom(scale*Math.exp(-delta*.002),e.clientX,e.clientY)},{passive:false});
  stage.addEventListener("keydown",e=>{if(e.target!==stage)return;const k=e.key;if(!["ArrowLeft","ArrowRight","+","=","-","0","Escape"].includes(k))return;e.preventDefault();if(k==="ArrowLeft")setFrame(frame-1);else if(k==="ArrowRight")setFrame(frame+1);else if(k==="+"||k==="=")zoom(scale*1.25);else if(k==="-")zoom(scale/1.25);else zoom(1)});
  $("tp-view-prev").addEventListener("click",()=>setFrame(frame-1));$("tp-view-next").addEventListener("click",()=>setFrame(frame+1));slider.addEventListener("input",()=>setFrame(Number(slider.value)));
  $("tp-zoom-in").addEventListener("click",()=>zoom(scale*1.25));$("tp-zoom-out").addEventListener("click",()=>zoom(scale/1.25));$("tp-zoom-reset").addEventListener("click",()=>zoom(1));
  window.addEventListener("resize",refreshTransform);
  window.HLRNPaintViewer={show,setCollection};
  fetch("./turntables.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{}).then(data=>{if(data&&typeof data==="object"&&!Array.isArray(data)){catalog=data;if(paint){const next=discover(paint);if(next.full!==full||next.frames.join("\n")!==frames.join("\n"))show(paint)}}}).catch(()=>{});
})();
