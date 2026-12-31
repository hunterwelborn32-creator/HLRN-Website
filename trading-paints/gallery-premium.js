(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const profile="https://www.tradingpaints.com/profile/527551/Hunter-Welborn";
  const base="https://hlrn-3d-paint-showroom.cuppedotter9.chatgpt.site";
  const catalog="https://hlrn-published-paint-catalog.cuppedotter9.chatgpt.site/catalog";
  const remote="https://raw.githubusercontent.com/hunterwelborn32-creator/HLRN-Website/main/trading-paints/paints.json";
  const makers={ford:"Ford",chevrolet:"Chevrolet",toyota:"Toyota"};
  const models={mustang:"NASCAR Cup Series Next Gen Ford Mustang",camaro:"NASCAR Cup Series Next Gen Chevrolet Camaro ZL1",camry:"NASCAR Cup Series Next Gen Toyota Camry"};
  const legacy=window.HLRNPaintViewer,frame=$("tp-live-frame"),panel=$("tp-live-showroom"),oldPanel=document.querySelector(".tp-viewer-panel");
  let shown=12,paints=[],approved=new Map(),selected=null,maker="",want3D=false,loaded=false,apiOK=false,showPhotos=false,userPicked=false;
  const norm=s=>String(s).toLowerCase().replace(/['’]/g,"").trim();
  const make=p=>Object.keys(makers).find(k=>norm(p.vehicle).includes(k))||"";
  const car=p=>p.vehicle.replace(/^NASCAR Cup Series Next Gen\s+/,"");
  const el=(tag,cl,txt)=>{const e=document.createElement(tag);if(cl)e.className=cl;if(txt)e.textContent=txt;return e};
  const isApproved=p=>approved.has(String(p?.id));
  function valid(p){
    try{const u=new URL(p.url),i=new URL(p.image);return /^\d+$/.test(p.id)&&typeof p.title==="string"&&typeof p.vehicle==="string"&&u.origin==="https://www.tradingpaints.com"&&u.pathname.startsWith("/showroom/view/"+p.id+"/")&&i.origin==="https://showroom-assets.tradingpaints.gg"&&i.pathname.startsWith("/thumbs/"+p.id+"_")}catch{return false}
  }
  function sorted(list,sort="new"){return [...list].sort((a,b)=>sort==="az"?a.title.localeCompare(b.title)||Number(b.id)-Number(a.id):sort==="old"?Number(a.id)-Number(b.id):Number(b.id)-Number(a.id))}
  function visible(){const q=norm($("tp-search").value);return sorted(paints.filter(p=>(!maker||make(p)===maker)&&(!q||norm(p.title+" "+p.vehicle).includes(q))&&(!$("tp-only-live").checked||isApproved(p))),$("tp-sort").value)}
  function refreshSelection(){
    for(const card of document.querySelectorAll("[data-paint]")){const chosen=card.dataset.paint===String(selected?.id);card.classList.toggle("selected",chosen);card.querySelector(".tp-card-select")?.setAttribute("aria-pressed",String(chosen));}
    const pool=visible();for(const id of ["tp-paint-prev","tp-paint-next"])$(id).disabled=pool.length<2;
  }
  function choose(p,scroll=true){userPicked=true;display(p,scroll,false)}
  function card(p,eager=false){
    const a=el("article","tp-card"),b=el("button","tp-card-select"),wrap=el("div","tp-image"),img=el("img"),copy=el("div","tp-card-copy");
    a.dataset.paint=p.id;a.dataset.make=make(p);b.type="button";b.setAttribute("aria-label","Inspect "+p.title+" — "+car(p));b.setAttribute("aria-pressed","false");b.onclick=()=>choose(p);
    img.src=p.image;img.alt=p.title+" — "+car(p);img.loading=eager?"eager":"lazy";img.decoding="async";
    img.addEventListener("error",()=>{img.remove();wrap.prepend(el("span","tp-image-fallback","Preview on Trading Paints"));},{once:true});
    const badge=el("span","tp-card-tag"+(isApproved(p)?" ready":""),isApproved(p)?"3D READY":"LISTING PHOTOS");
    wrap.append(img,badge);copy.append(el("p","tp-card-make",makers[make(p)]||"Next Gen"),el("h3","",p.title),el("p","",car(p).replace(/^(Ford|Chevrolet|Toyota)\s+/,"")));b.append(wrap,copy);a.append(b);
    const foot=el("div","tp-card-footer"),inspect=el("button","",isApproved(p)?"Inspect in 3D":"View photos"),link=el("a","","Trading Paints");
    inspect.type="button";inspect.onclick=()=>choose(p);link.href=p.url;link.target="_blank";link.rel="noopener";link.setAttribute("aria-label","View "+p.title+" on Trading Paints");foot.append(inspect,link);a.append(foot);return a;
  }
  function renderTabs(){
    const root=$("tp-make-tabs");
    root.replaceChildren(...Object.entries({"":"All paints",...makers}).map(([key,name])=>{const count=key?paints.filter(p=>make(p)===key).length:paints.length;const b=el("button","tp-make-tab",name+" ");b.append(el("span","",String(count)));b.type="button";b.dataset.make=key;b.setAttribute("aria-pressed",String(maker===key));b.onclick=()=>{maker=key;shown=12;render()};return b}));
  }
  function render(){
    for(const b of $("tp-make-tabs").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.make===maker));
    const list=visible();$("tp-all").replaceChildren(...list.slice(0,shown).map(p=>card(p)));$("tp-count").textContent=list.length+" of "+paints.length+" paints";$("tp-more").hidden=list.length<=shown;$("tp-more-count").textContent="Showing "+Math.min(shown,list.length)+" of "+list.length+" paints";
    if(!list.length){const empty=el("div","tp-empty");empty.append(el("strong","","No matching paints"),el("p","","Try another search or manufacturer."));const reset=el("button","tp-cta","Clear filters");reset.type="button";reset.onclick=clear;empty.append(reset);$("tp-all").append(empty);}
    refreshSelection();
  }
  function clear(){maker="";shown=12;$("tp-only-live").checked=false;$("tp-search").value="";$("tp-sort").value="new";render()}
  function url(p,embed=false){const u=new URL(base+"/");u.searchParams.set("paint",approved.get(String(p.id)).id);u.searchParams.set("live","1");if(embed){u.searchParams.set("embed","1");u.searchParams.set("compact","1")}return u.href}
  function sendSelection(){if(want3D&&selected&&isApproved(selected))frame.contentWindow?.postMessage({type:"hlrn:select-paint",paint:approved.get(String(selected.id)).id},base)}
  frame.addEventListener("load",()=>{loaded=true;sendSelection()});
  window.addEventListener("message",event=>{if(event.origin!==base||event.source!==frame.contentWindow||event.data?.type!=="hlrn:showroom-height")return;const h=Number(event.data.height);if(Number.isFinite(h)&&h>=250&&h<=6000)frame.style.height=Math.ceil(Math.max(300,h))+"px"});
  function updateTools(p){
    const candidate=isApproved(p)?p:paints.find(q=>q.id==="1264891"&&isApproved(q))||paints.find(isApproved);
    if(!candidate)return;
    const photo=new URL(url(candidate));photo.searchParams.set("photo","1");
    const compare=new URL(base+"/compare.html");compare.searchParams.set("a",approved.get(String(candidate.id)).id);
    for(const id of ["tp-photo-studio","tp-live-photo"])$(id).href=photo.href;
    for(const id of ["tp-compare-studio","tp-live-compare"])$(id).href=compare.href;
  }
  function display(p,scroll=false,forcePhotos=false){
    if(!p)return;
    selected=p;showPhotos=forcePhotos;const has=isApproved(p);updateTools(p);
    if(scroll||userPicked){const q=new URL(location.href);q.searchParams.set("paint",p.id);history.replaceState(null,"",q);}
    $("tp-selected-name").textContent=p.title;$("tp-selected-car").textContent=car(p);$("tp-selected-link").href=p.url;
    const label=$("tp-view-mode");label.textContent=has&&!forcePhotos?"Live 3D · approved paint":"Listing photos";label.classList.toggle("ready",has&&!forcePhotos);
    want3D=has&&!forcePhotos;panel.hidden=!want3D;oldPanel.hidden=want3D;$("tp-back-live").hidden=!has||want3D;
    if(want3D){
      $("tp-live-open").href=url(p);if(!frame.getAttribute("src")||!loaded){loaded=false;frame.src=url(p,true)}else sendSelection();
    }else{
      if(frame.getAttribute("src")){frame.removeAttribute("src");frame.style.height="";loaded=false}
      legacy?.show(p,false);
    }
    refreshSelection();
    if(scroll)$("tp-viewer").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
  }
  function step(delta){const list=visible();if(!list.length)return;const i=list.findIndex(p=>p.id===selected?.id);choose(list[i<0?(delta===1?0:list.length-1):(i+delta+list.length)%list.length],false)}
  $("tp-paint-prev").onclick=()=>step(-1);$("tp-paint-next").onclick=()=>step(1);
  $("tp-live-photos").onclick=()=>display(selected,false,true);$("tp-back-live").onclick=()=>display(selected,false,false);
  $("tp-feature-open").onclick=()=>choose(paints.find(p=>p.id==="1264891"));
  const resetPage=()=>{shown=12;render()};$("tp-search").addEventListener("input",resetPage);$("tp-sort").addEventListener("change",resetPage);$("tp-only-live").addEventListener("change",resetPage);$("tp-load-more").onclick=()=>{shown+=12;render()};$("tp-clear").onclick=clear;
  async function json(url){const r=await fetch(url,{cache:"no-cache",signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error("Unavailable");return r.json()}
  async function getListing(url){const data=await json(url);if(!Array.isArray(data.paints)||!data.paints.length||!data.paints.every(valid))throw Error("Invalid collection");return data.paints}
  function apply(){
    const records=new Map(paints.map(p=>[String(p.id),p]));
    // Future approved entries can appear even before the static listing refresh.
    for(const [id,r] of approved){
      if(records.has(id))continue;
      const p={id,title:r.name,vehicle:models[r.model],url:r.link,image:"https://showroom-assets.tradingpaints.gg/thumbs/"+id+"_1.jpg"};
      if(valid(p))records.set(id,p);
    }
    paints=sorted([...records.values()]);
    if(!paints.length)return;
    legacy?.setCollection(paints);
    $("tp-live-count").textContent=apiOK?paints.filter(isApproved).length:"—";$("tp-vehicles").textContent=new Set(paints.map(make).filter(Boolean)).size;
    $("tp-feature-open").disabled=!paints.some(p=>p.id==="1264891");
    const latest=[],names=new Set();for(const p of paints){const n=norm(p.title);if(!names.has(n)){names.add(n);latest.push(p)}if(latest.length===3)break}$("tp-latest").replaceChildren(...latest.map(p=>card(p,true)));
    renderTabs();render();
    const p=paints.find(p=>p.id===selected?.id)||paints.find(p=>p.id===new URLSearchParams(location.search).get("paint"))||paints.find(p=>p.id==="1264891")||paints.find(isApproved)||paints[0];
    if(!selected||selected.id!==p.id||want3D!==(!showPhotos&&isApproved(p)))display(p,false,showPhotos&&userPicked);else refreshSelection();
  }
  (async()=>{
    const listing=getListing("./paints.json").catch(()=>getListing(remote));
    const live=json(catalog).then(data=>{if(!Array.isArray(data.records))throw Error("Invalid catalog");approved=new Map(data.records.filter(r=>r.status==="approved"&&r.texture&&models[r.model]&&/^\d+$/.test(String(r.listingId))&&typeof r.id==="string").map(r=>[String(r.listingId),r]));apiOK=true});
    const results=await Promise.allSettled([listing,live]);
    if(results[0].status==="fulfilled")paints=results[0].value;
    apply();
    if(!paints.length){$("tp-latest").replaceChildren(el("p","tp-status","The paint collection is temporarily unavailable."));$("tp-count").textContent="Collection unavailable";const a=el("a","","View all paints on Trading Paints");a.href=profile;$("tp-status").append(a);return}
    if(!apiOK)$("tp-status").textContent="Live 3D is temporarily unavailable. You can still browse the listing photos.";
    try{const fresh=await getListing(remote);const merged=new Map(paints.map(p=>[p.id,p]));fresh.forEach(p=>merged.set(p.id,p));paints=[...merged.values()];apply()}catch{}
  })();
})();


