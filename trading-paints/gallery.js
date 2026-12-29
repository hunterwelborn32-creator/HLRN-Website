(() => {
  "use strict";
  const profile="https://www.tradingpaints.com/profile/527551/Hunter-Welborn";
  const remote="https://raw.githubusercontent.com/hunterwelborn32-creator/HLRN-Website/main/trading-paints/paints.json";
  const $=id=>document.getElementById(id);
  let paints=[];
  function valid(p){try{const u=new URL(p.url),i=new URL(p.image);return /^\d+$/.test(p.id)&&typeof p.title==="string"&&typeof p.vehicle==="string"&&u.origin==="https://www.tradingpaints.com"&&u.pathname.startsWith("/showroom/view/"+p.id+"/")&&i.origin==="https://showroom-assets.tradingpaints.gg"&&i.pathname.startsWith("/thumbs/"+p.id+"_")}catch{return false}}
  function el(tag,className,txt){const e=document.createElement(tag);if(className)e.className=className;if(txt)e.textContent=txt;return e}
  function card(p){
    const article=el("article","tp-card"),a=el("a"),wrap=el("div","tp-image"),img=el("img"),copy=el("div","tp-card-copy");
    a.href=p.url;a.target="_blank";a.rel="noopener";img.src=p.image;img.alt=p.title+" — "+p.vehicle;img.loading="lazy";img.decoding="async";
    img.addEventListener("error",()=>{img.remove();wrap.textContent="View preview on Trading Paints"},{once:true});
    wrap.append(img);copy.append(el("h3","",p.title),el("p","",p.vehicle),el("span","tp-view","View on Trading Paints ↗"));a.append(wrap,copy);article.append(a);return article;
  }
  function render(){const q=$("tp-search").value.trim().toLowerCase(),v=$("tp-vehicle").value,s=$("tp-sort").value;
    const list=paints.filter(p=>(!v||p.vehicle===v)&&(!q||(p.title+" "+p.vehicle).toLowerCase().includes(q)));
    list.sort((a,b)=>s==="az"?a.title.localeCompare(b.title):s==="old"?Number(a.id)-Number(b.id):Number(b.id)-Number(a.id));
    $("tp-all").replaceChildren(...list.map(card));$("tp-count").textContent=list.length+" of "+paints.length+" paints";
    if(!list.length)$("tp-all").append(el("p","tp-status","No paints match your search."));
  }
  function display(data){paints=data.paints.filter(valid).sort((a,b)=>Number(b.id)-Number(a.id));if(!paints.length)throw Error("Empty collection");
    $("tp-latest").replaceChildren(...paints.slice(0,6).map(card));
    $("tp-hero-img").src=paints[0].image;$("tp-hero-img").alt=paints[0].title+" race car paint preview";
    const select=$("tp-vehicle");select.replaceChildren(new Option("All vehicles",""));for(const v of [...new Set(paints.map(p=>p.vehicle))].sort())select.append(new Option(v,v));render();
  }
  async function load(url){const response=await fetch(url,{cache:"no-cache",signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error("Gallery unavailable");const data=await response.json();if(!Array.isArray(data.paints)||!data.paints.length||!data.paints.every(valid))throw Error("Invalid collection");return data}
  for(const id of ["tp-search","tp-vehicle","tp-sort"]) $(id).addEventListener(id==="tp-search"?"input":"change",render);
  (async()=>{let local=false;try{display(await load("./paints.json"));local=true}catch{}
    try{display(await load(remote));$("tp-status").textContent="Browse the public showroom on Trading Paints for the live source."}
    catch{if(local){$("tp-status").textContent="Showing the last published collection. Visit the profile for new releases."}else{$("tp-latest").replaceChildren(el("p","tp-status","The paint gallery is temporarily unavailable."));$("tp-count").textContent="Collection unavailable.";const a=el("a","","View the complete collection on Trading Paints ↗");a.href=profile;$("tp-status").append(a)}}
  })();
})();