/* Monday season finale presentation; preserve future published schedules. */
(function(){
"use strict";
const finale="2026-12-14", byId=id=>document.getElementById(id);
const set=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value};
async function start(){
 let rows;
 try{const res=await fetch("/data/schedules-2026.json",{cache:"no-store"});if(!res.ok)return;rows=(await res.json())?.leagues?.monday;if(!Array.isArray(rows))return;}catch(e){return;}
 const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
 const today=parts.year+"-"+parts.month+"-"+parts.day;
 if(today<=finale||rows.some(r=>r&&!r.off&&r.track&&/^\d{4}-\d{2}-\d{2}$/.test(r.date||"")&&r.date>finale))return;
 const card=document.querySelector(".h10-upcoming-card.monday"),week=document.querySelector(".h10-week-card.monday"),pulse=document.querySelector(".h20-panel.monday");
 if(card){
  const art=byId("hlrnMondayChampionArtwork");
  if(art){
   const ready=()=>{if(art.naturalWidth>0){art.hidden=false;card.classList.add("hlrn-monday-champion-card");}};
   const failed=()=>{card.classList.remove("hlrn-monday-champion-card");art.hidden=true;};
   art.addEventListener("load",ready);art.addEventListener("error",failed);
   if(art.complete){if(art.naturalWidth>0)ready();else failed();}
  }
 }
 function refresh(){
 set(byId("h10UpcomingMondayTrack"),"BILL DANIELS");set(byId("h10UpcomingMondayDate"),"2026 Monday Night League Champion");
 const time=byId("h10UpcomingMondayTime");if(time&&!time.hidden)time.hidden=true;
 if(card){card.setAttribute("aria-label","Bill Daniels — 2026 Monday Night League Champion");const link=card.querySelector("a");if(link){if(link.getAttribute("href")!=="standings/monday.html")link.setAttribute("href","standings/monday.html");link.setAttribute("aria-label","Bill Daniels, 2026 Monday Night League champion — view final standings");set(link,"Monday Final Standings →");}}
 set(byId("v7MondayTrack"),"SEASON COMPLETE");set(byId("v7MondayDate"),"Talladega finale • December 14, 2026");
 const details=byId("v7MondayDetails");if(details&&!details.hidden)details.hidden=true;
 if(week){if(week.getAttribute("href")!=="standings/monday.html")week.setAttribute("href","standings/monday.html");set(week.querySelector("b"),"View Final Standings →");}
 if(pulse){set(pulse.querySelector(".h20-live-label"),"FINAL STANDINGS");set(byId("h20MondayNote"),"2026 driver champion • Highline Racing team champions");set(byId("h20MondayGapLabel"),"Winning margin");}
 }
 refresh();
 for(const node of [card,week,pulse])if(node){let pending=false;new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;refresh()})}}).observe(node,{childList:true,characterData:true,subtree:true});}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();