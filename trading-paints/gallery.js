(() => {
  "use strict";
  const profile="https://www.tradingpaints.com/profile/527551/Hunter-Welborn";
  const remote="https://raw.githubusercontent.com/hunterwelborn32-creator/HLRN-Website/main/trading-paints/paints.json";
  const $=id=>document.getElementById(id);
  let paints=[];
  function valid(p){try{const u=new URL(p.url),i=new URL(p.image);return /^\d+$/.test(p.id)&&typeof p.title==="string"&&typeof p.vehicle==="string"&&u.origin==="https://www.tradingpaints.com"&&u.pathname.startsWith("/showroom/view/"+p.id+"/")&&i.origin==="https://showroom-assets.tradingpaints.gg"&&i.pathname.startsWith("/thumbs/"+p.id+"_")}catch{return false}}
  function el(tag,className,txt){const e=document.createElement(tag);if(className)e.className=className;if(txt)e.textContent=txt;return e}
  function card(p,eager=false){
    const article=el("article","tp-card"),a=el("a"),wrap=el("div","tp-image"),img=el("img"),copy=el("div","tp-card-copy");
    a.href="#tp-viewer";a.addEventListener("click",event=>{event.preventDefault();window.HLRNPaintViewer.show(p,true)});img.src=p.image;img.alt=p.title+" — "+p.vehicle;img.loading=eager?"eager":"lazy";img.decoding="async";
    img.addEventListener("error",()=>{img.remove();wrap.textContent="View preview on Trading Paints"},{once:true});
    wrap.append(img);const details=el("div"),arrow=el("span","tp-link-icon","↗");arrow.setAttribute("aria-hidden","true");details.append(el("h3","",p.title),el("p","",p.vehicle.replace(/^NASCAR Cup Series Next Gen\s+/,"")));copy.append(details,arrow);a.setAttribute("aria-label",p.title+" — "+p.vehicle+" — inspect paint");a.append(wrap,copy);article.append(a);return article;
  }
  function render(){const q=$("tp-search").value.trim().toLowerCase(),v=$("tp-vehicle").value,s=$("tp-sort").value;
    const list=paints.filter(p=>(!v||p.vehicle===v)&&(!q||(p.title+" "+p.vehicle).toLowerCase().includes(q)));
    list.sort((a,b)=>s==="az"?a.title.localeCompare(b.title):s==="old"?Number(a.id)-Number(b.id):Number(b.id)-Number(a.id));
    $("tp-all").replaceChildren(...list.map(p=>card(p)));$("tp-count").textContent=list.length+" of "+paints.length+" paints";
    if(!list.length)$("tp-all").append(el("p","tp-status","No paints match your search."));
  }
  function display(data){paints=data.paints.filter(valid).sort((a,b)=>Number(b.id)-Number(a.id));if(!paints.length)throw Error("Empty collection");window.HLRNPaintViewer.setCollection(paints);
    $("tp-latest").replaceChildren(...paints.slice(0,6).map((p,i)=>card(p,i<3)));
    const models=[...new Set(paints.map(p=>p.vehicle))].sort();$("tp-total").textContent=paints.length;$("tp-vehicles").textContent=models.length;const select=$("tp-vehicle"),previous=select.value;select.replaceChildren(new Option("All vehicles",""));for(const v of models)select.append(new Option(v.replace(/^NASCAR Cup Series Next Gen\s+/,""),v));if(models.includes(previous))select.value=previous;render();
  }
  async function load(url){const response=await fetch(url,{cache:"no-cache",signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error("Gallery unavailable");const data=await response.json();if(!Array.isArray(data.paints)||!data.paints.length||!data.paints.every(valid))throw Error("Invalid collection");return data}
  for(const id of ["tp-search","tp-vehicle","tp-sort"]) $(id).addEventListener(id==="tp-search"?"input":"change",render);
  (async()=>{let local=false;try{display(await load("./paints.json"));local=true}catch{}
    try{display(await load(remote));$("tp-status").textContent="Browse the public showroom on Trading Paints for the live source."}
    catch{if(local){$("tp-status").textContent="Showing the last published collection. Visit the profile for new releases."}else{$("tp-latest").replaceChildren(el("p","tp-status","The paint gallery is temporarily unavailable."));$("tp-count").textContent="Collection unavailable.";const a=el("a","","View the complete collection on Trading Paints ↗");a.href=profile;$("tp-status").append(a)}}
  })();
})();
